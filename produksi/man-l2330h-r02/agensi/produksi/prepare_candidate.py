#!/usr/bin/env python3
"""Private, immutable-input diagnostic staging. No promotion, upload or deployment."""
import argparse,copy,gzip,hashlib,json,os,struct,subprocess
from pathlib import Path

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def enc(d):return (json.dumps(d,ensure_ascii=False,indent=2)+'\n').encode()
def atomic(p,data):
 p.parent.mkdir(parents=True,exist_ok=True);tmp=p.with_name(p.name+'.pending');tmp.write_bytes(data);os.replace(tmp,p)
def link(src,dst):
 dst.parent.mkdir(parents=True,exist_ok=True);tmp=dst.with_name(dst.name+'.pending');tmp.unlink(missing_ok=True);os.link(src,tmp);os.replace(tmp,dst)
def glb(p):
 b=p.read_bytes();assert b[:4]==b'glTF';size=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+size])

def main():
 ap=argparse.ArgumentParser(description=__doc__)
 ap.add_argument('--workdir',type=Path,required=True)
 ap.add_argument('--repo',type=Path,required=True)
 ap.add_argument('--output',type=Path,required=True)
 ap.add_argument('--pack',action='store_true',help='Build separate private diagnostic transport after CPU checks')
 a=ap.parse_args();j=a.workdir.resolve();repo=a.repo.resolve();out=a.output.resolve();m=j/'package/model';active=j/'preserved-dev'
 assert out.is_relative_to(j/'qa') and out!=j/'qa', 'Diagnostic output must stay in the private QA directory'
 oldpacksha=sha(active/'manifest.json');assert oldpacksha=='5c5d799da5e3520ced3093dd1c8f882b791f624ec4211d98a26d8f94039b3c90',oldpacksha
 original=read(m/'manifest.json');before={p:sha(m/p)for p in original['assets'].values()};assert all(before[p]==original['integrity'][p]for p in before)
 original_manifest_sha=sha(m/'manifest.json');oldpack=read(active/'manifest.json')
 for raw,entry in oldpack['blobs'].items():
  path=active/'blobs'/(entry['gzipSha256']+'.gz');assert sha(path)==entry['gzipSha256'];assert hashlib.sha256(gzip.decompress(path.read_bytes())).hexdigest()==raw
 composed=j/'model/patches/exterior-detail/composed';flow=j/'model/patches/flow-cooling-candidate'
 candidates={'exterior':composed/'exterior','internal':composed/'internal','flow':flow}
 files={'exterior':'exterior-patch.glb','internal':'internal.glb','flow':'flow-patch.glb'}
 overrides={}
 for name,path in candidates.items():
  for f in [files[name],'inventory.json','replacements.json','ports.json']:overrides[f'patches/{name}/{f}']=path/f
 for name in ['routes','scope']:overrides[f'flow/{name}.json']=flow/f'viewer/{name}.json'
 inv=read(m/'inventory.json');original_inv=copy.deepcopy(inv);baseline={n['id']for n in inv['nodes']}
 assert sha(m/'assets/baseline.glb')=='98f39b187b2d454a6de109929783fd5fb937b2be6b8b8ca4b14180023348424c'
 assert next(n for n in inv['nodes']if n['id']=='SM_base_M1_0')['shell'] is True
 removed=set();parts=set(baseline);per_asset={};all_nodes={};old_removed=set()
 for name,path in candidates.items():
  old_removed.update(read(m/f'patches/{name}/replacements.json')['replaceNodeIds'])
  r=read(path/'replacements.json')['replaceNodeIds'];assert len(r)==len(set(r));assert not(removed&set(r));assert set(r)<=baseline;removed.update(r)
  entries=read(path/'inventory.json')['parts'];ids=[p['id']for p in entries];assert len(ids)==len(set(ids));assert not(parts&set(ids));parts.update(ids)
  assert all(p['group']in inv['groups']for p in entries)
  d=glb(path/files[name]);meshids=[n['name']for n in d['nodes']if 'mesh'in n];assert set(meshids)==set(ids),(name,set(meshids)^set(ids));assert len(meshids)==len(ids)
 active_ids=parts-removed
 assert removed-old_removed=={'SM_frame_M19_12','SM_tc_P51202-110_11','SM_head_M50_14','SM_head_M50_31','SM_head_P50501-184_15','SM_head_P50501-184_32'}
 for asset in original['sceneAssets']:
  p=overrides.get(asset['url'],m/asset['url']);d=glb(p);count=0;nodes=0
  for n in d['nodes']:
   if 'mesh'not in n or n['name']not in active_ids:continue
   assert n['name']not in all_nodes;all_nodes[n['name']]=asset['url'];nodes+=1
   for prim in d['meshes'][n['mesh']]['primitives']:
    assert prim.get('mode',4)==4;indices=d['accessors'][prim['indices']]['count'];assert indices%3==0;count+=indices//3
  per_asset[asset['url']]={'nodes':nodes,'triangles':count,'sha256':sha(p),'bytes':p.stat().st_size}
 assert set(all_nodes)==active_ids
 sub=read(composed/'subassemblies.json');existing={s['id']:s for s in inv['subassemblies']}
 for new in sub['subassemblies']:
  s={k:v for k,v in new.items()if k not in ('members','id')};s.update(id='assembly-control-'+new['id'].lower(),object_ids=new['members']);assert s['id']not in existing;inv['subassemblies'].append(s);existing[s['id']]=s
 for extension in sub.get('extend_subassemblies',[]):
  target=existing[extension['id']]['object_ids'];assert not(set(target)&set(extension['add_members']));target.extend(extension['add_members'])
 for s in read(flow/'viewer/subassemblies.json')['assemblies']:
  assert s['id']not in existing;inv['subassemblies'].append(s);existing[s['id']]=s
 for s in inv['subassemblies']:
  assert len(s['object_ids'])==len(set(s['object_ids']));assert set(s['object_ids'])<=active_ids,(s['id'],set(s['object_ids'])-active_ids)
 assert inv['nodes']==original_inv['nodes'] and inv['hierarchy']==original_inv['hierarchy']
 for c in read(m/'motion/runtime-channels.json')['channels']:assert set(c['object_ids'])<=active_ids
 for step in read(m/'tour.json')['steps']:assert {step['target'],*step.get('context',[])}<=active_ids,step['step_id']
 oldroutes=read(m/'flow/routes.json');newroutes=read(overrides['flow/routes.json'])
 assert all(newroutes['links'].get(k)==v for k,v in oldroutes['links'].items()),'Existing route changed: must be explicitly coordinated'
 assert len(newroutes['links'])==70
 out.mkdir(parents=True,exist_ok=True);model=out/'model';model.mkdir(exist_ok=True)
 # Source links are immutable. Every changed JSON is replaced with a fresh inode.
 for p in original['assets'].values():link(overrides.get(p,m/p),model/p)
 atomic(model/'inventory.json',enc(inv))
 tool=repo/'produksi/man-l2330h-r02/agensi/produksi/tempa/build_material_spec.py'
 assert sha(tool)=='6e9f0dee6c95a9583c73661ae55a29e96d781cd699af63ff92db415df44ba29d'
 material_tmp=out/'materials-pending.json'
 subprocess.run(['python3',str(tool),'--workdir',str(j),'--repo',str(repo),'--baseline',str(m/'assets/baseline.glb'),'--exterior-glb',str(candidates['exterior']/files['exterior']),'--internal-glb',str(candidates['internal']/files['internal']),'--flow-glb',str(candidates['flow']/files['flow']),'--look-config',str(tool.parent/'realism-look.json'),'--output',str(material_tmp)],check=True,capture_output=True,text=True)
 atomic(model/'materials.json',material_tmp.read_bytes());material_tmp.unlink()
 material=read(model/'materials.json');assert all(material['sourceGeometryHashes'][k]==sha(v/files[k])for k,v in candidates.items())
 manifest=copy.deepcopy(original);manifest['componentCount']=len(active_ids);manifest['renderer']={'antialias':'supersample'}
 manifest['integrity']={p:sha(model/p)for p in manifest['assets'].values()};atomic(model/'manifest.json',enc(manifest))
 preserved=['assets/baseline.glb','baseline-inventory.json','baseline-motion.json','motion/runtime-channels.json','tour.json','combustion.json']
 assert all(sha(model/p)==before[p]for p in preserved)
 report={'status':'PREFLIGHT_DIAGNOSTIC_NOT_PROMOTED','recoverableActivePackSha256':oldpacksha,'modelManifestSha256':sha(model/'manifest.json'),'perAsset':per_asset,'activeNodes':len(active_ids),'actualTriangles':sum(v['triangles']for v in per_asset.values()),'triangleSoftTarget':450000,'triangleTargetIsHardGate':False,'extraExcludedBaselineIds':sorted(removed-old_removed),'newSubassemblies':[s['id']for s in inv['subassemblies']if s['id']not in {q['id']for q in original_inv['subassemblies']}],'turboMemberCount':len(existing['assembly-turbo']['object_ids']),'flowLinks':len(newroutes['links']),'preservedBytes':{p:before[p]for p in preserved},'inputHashes':{str(p.relative_to(j)):sha(p)for p in overrides.values()},'materialProducerSha256':sha(tool),'materialsSha256':sha(model/'materials.json'),'catalogChanged':False}
 if a.pack:
  pack=out/'pack';(pack/'blobs').mkdir(parents=True,exist_ok=True)
  for blob in (active/'blobs').glob('*.gz'):
   dest=pack/'blobs'/blob.name
   if not dest.exists():os.link(blob,dest)
  cmd=['python3',str(repo/'produksi/man-l2330h-r02/agensi/produksi/pack_review.py'),'--model-dir',str(model),'--vendor-dir',str(j/'package/runtime/vendor'),'--out',str(pack)]
  p=subprocess.run(cmd,check=True,capture_output=True,text=True);report['pack']=json.loads(p.stdout)
  atomic(out/'recovery-5c5-manifest.json',(active/'manifest.json').read_bytes())
 assert sha(active/'manifest.json')==oldpacksha and sha(m/'manifest.json')==original_manifest_sha
 assert all(sha(m/p)==v for p,v in before.items()),'Active package was mutated'
 atomic(out/'preflight.json',enc(report));print(json.dumps(report,indent=2))
if __name__=='__main__':main()
