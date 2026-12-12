"""Splice only authored node/mesh IDs into full current GLBs; preserve other nodes, parents and BIN prefix.
Run after both source owners freeze. This is not a runtime adapter or a new scene asset.
"""
import argparse,json,struct,copy,hashlib
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--internal',required=True);p.add_argument('--exterior',required=True);p.add_argument('--delta',required=True);p.add_argument('--output',required=True);a=p.parse_args();D=Path(a.delta);O=Path(a.output);O.mkdir(parents=True,exist_ok=True)
def read(path):
 raw=path.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);ln=struct.unpack_from('<I',raw,20+n)[0];return j,raw[28+n:28+n+ln]
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
contract=json.load(open(D/'delta-contract.json'));deltaInv=json.load(open(D/'inventory.json'))['parts'];reports=[]
for asset in ['internal','exterior']:
 src=Path(getattr(a,asset));dest=O/asset;dest.mkdir(exist_ok=True);j,blob=read(src);z,zblob=read(D/f'{asset}-delta.glb');orig=copy.deepcopy(j);buff=bytearray(blob);nodes={n.get('name'):n for n in j['nodes']};old_indices={n.get('name'):i for i,n in enumerate(j['nodes'])};changed=[];added=[];views={};accessors={};materialmap={};materials=j.setdefault('materials',[])
 for i,m in enumerate(z.get('materials',[])):
  found=next((k for k,x in enumerate(materials)if x.get('name')==m.get('name')),None)
  if found is None:found=len(materials);materials.append(copy.deepcopy(m))
  materialmap[i]=found
 def acc(i):
  if i in accessors:return accessors[i]
  q=copy.deepcopy(z['accessors'][i]);vi=q['bufferView']
  if vi not in views:
   v=copy.deepcopy(z['bufferViews'][vi]);start=v.get('byteOffset',0);buff.extend(b'\0'*((-len(buff))%4));v['byteOffset']=len(buff);buff.extend(zblob[start:start+v['byteLength']]);views[vi]=len(j['bufferViews']);j['bufferViews'].append(v)
  q['bufferView']=views[vi];accessors[i]=len(j['accessors']);j['accessors'].append(q);return accessors[i]
 def remapmesh(m):
  m=copy.deepcopy(m)
  for primitive in m['primitives']:
   primitive['attributes']={k:acc(v)for k,v in primitive['attributes'].items()};primitive['indices']=acc(primitive['indices'])
   if 'material'in primitive:primitive['material']=materialmap[primitive['material']]
  return m
 for n in z['nodes']:
  if 'mesh'not in n:raise ValueError('Only mesh delta nodes accepted')
  id=n['name'];m=remapmesh(z['meshes'][n['mesh']]);expected=contract['replace_existing_'+asset]
  if id in nodes:
   if id not in expected:raise ValueError('Unexpected existing delta ID '+id)
   old=nodes[id];tr=lambda x:{k:x[k]for k in ['matrix','translation','rotation','scale']if k in x}
   assert tr(old)==tr(n),(id,'Target transform changed; convert new vertices to retained local basis first')
   j['meshes'][old['mesh']]=m;changed.append(id)
  else:
   q=copy.deepcopy(n);q['mesh']=len(j['meshes']);j['meshes'].append(m);j['scenes'][j.get('scene',0)]['nodes'].append(len(j['nodes']));j['nodes'].append(q);nodes[id]=q;added.append(id)
 assert set(changed)==set(contract['replace_existing_'+asset])
 j['buffers'][0]['byteLength']=len(buff);buff.extend(b'\0'*((-len(buff))%4));s=json.dumps(j,separators=(',',':')).encode();s+=b' '*((-len(s))%4);body=struct.pack('<II',len(s),0x4e4f534a)+s+struct.pack('<II',len(buff),0x004e4942)+buff;raw=struct.pack('<4sII',b'glTF',2,len(body)+12)+body;output=dest/('internal.glb'if asset=='internal'else'exterior-patch.glb');output.write_bytes(raw)
 originalNodeCount=len(orig['nodes']);assert j['nodes'][:originalNodeCount]==orig['nodes'];unmodified=set(range(len(orig['meshes'])))-{nodes[id]['mesh']for id in changed};assert all(j['meshes'][i]==orig['meshes'][i]for i in unmodified);assert bytes(buff[:len(blob)])==blob
 invpath=src.parent/'inventory.json';inv=json.load(open(invpath));items=inv['parts'];by={p['id']:p for p in items}
 for item in deltaInv:
  if item['asset']!=asset:continue
  item=copy.deepcopy(item);item.pop('asset');id=item['id']
  if id in by:
   # Keep existing motion/explosion routing, but explicitly update geometry/source facts.
   for k in ['name','shell','status','source_refs','basis','triangles','bounds_gltf']:by[id][k]=item[k]
  else:items.append(item)
 json.dump(inv,open(dest/'inventory.json','w'),indent=2)
 for f in ['ports.json','replacements.json']:
  value=json.load(open(src.parent/f))
  if asset=='exterior'and f=='replacements.json':value['replaceNodeIds']=list(dict.fromkeys(value['replaceNodeIds']+contract['replace_baseline']))
  json.dump(value,open(dest/f,'w'),indent=2)
 reports.append({'asset':asset,'source_sha256':digest(src),'delta_sha256':digest(D/f'{asset}-delta.glb'),'candidate_sha256':digest(output),'changed_existing_ids':changed,'added_ids':added,'all_original_node_json_exact':True,'all_unmodified_mesh_json_exact':True,'original_BIN_prefix_exact':True,'parent_transform_port_markers_preserved':True})
json.dump({'assets':reports,'baseline_exclusions':contract['replace_baseline']},open(O/'preservation-proof.json','w'),indent=2)
json.dump({'subassemblies':[{'id':'M19','name':'Unit kontrol lokal SaCoSone · tata letak estimasi','group':'frame','members':[i['id']for i in deltaInv if i['component']=='M19']}],'extend_subassemblies':[{'id':'assembly-turbo','add_members':[i['id']for i in deltaInv if i['asset']=='internal' and i['id'].startswith('EXT_MAN_TURBO_')]}],'legacy_id_map':{'SM_frame_M19_12':'EXT_MAN_CONTROL_HOUSING','SM_tc_P51202-110_11':'EXT_MAN_TURBO_DISCHARGE_SEAL'},'runtime_binding_requests':[{'id':'EXT_MAN_CONTROL_DISPLAY','source':'existing operation.state.phase/displayRpm only','note':'Optional live display; do not fabricate pressure or OEM values. Current glass is dark when unbound.'}]},open(O/'subassemblies.json','w'),indent=2)
print(json.dumps(reports,indent=2))
