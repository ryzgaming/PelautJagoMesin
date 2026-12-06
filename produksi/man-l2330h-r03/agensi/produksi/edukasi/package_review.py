"""Assemble R03 private blob descriptors, retaining R02 and shared viewer."""
import argparse, gzip, hashlib, json
from pathlib import Path
from splice_interface import IDS, load
p=argparse.ArgumentParser()
for x in ('glb','old_inventory','old_inner','old_outer','out'):p.add_argument('--'+x.replace('_','-'),type=Path,required=True)
a=p.parse_args()
def j(path):return json.loads(path.read_text())
def serial(x):return (json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n').encode()
def sha(x):return hashlib.sha256(x).hexdigest()
doc,_=load(a.glb)
nodes={n['name']:n for n in doc['nodes']}
inv=j(a.old_inventory)
count=0
for part in inv['parts']:
 n=part['id']
 if n.startswith('INT-LINER-SEAL-') and n.endswith(('-1','-2')):
    part['name']='O-ring liner '+n.removeprefix('INT-LINER-SEAL-')
    part['source_refs']=['Mk3 P50610:043, guide PDF p419'];part['notes']='Identitas kelompok sesuai parts list; profil dan posisi model ilustratif.'
 if n not in IDS:continue
 count+=1;node=nodes[n];pr=doc['meshes'][node['mesh']]['primitives'][0]
 pos=doc['accessors'][pr['attributes']['POSITION']]
 tr=node.get('translation',[0,0,0]);assert not any(k in node for k in ['matrix','rotation','scale'])
 part['bounds_m']={side:[v+t for v,t in zip(pos[side],tr)] for side in ['min','max']}
 part['triangle_count']=doc['accessors'][pr['indices']]['count']//3
 if n.startswith('INT-HEAD-CAST'):
    part['notes']+=' Dudukan annular model edukasi berdasarkan antarmuka L23/30H Working Card 506-01.45; dimensi/profile Mk3 belum terverifikasi.'
 if n.startswith('INT-HEAD-GASKET'):
    part['notes']='Bukaan untuk ring flange edukatif; ukuran, material, dan clearance OEM belum terverifikasi.'
 if n.startswith('INT-LINER-') and not n.startswith('INT-LINER-SEAL-'):
    part['notes']+=' Alur annular atas adalah estimasi model edukasi.'
 if n.startswith('INT-LINER-SEAL'):
    part['name']='Sealing ring flange liner '+n.removeprefix('INT-LINER-SEAL-').split('-')[0]
    # Withdraw upward relative to the liner in isolated assembly. The overview remains group-bound.
    part['explosion']={'axis':[0,1,0],'offset_m':.43,'status':'ILLUSTRATIVE_SPREAD_NOT_SERVICE_TRAVEL'}
    part['source_refs']=['Mk3 P50610:031, guide PDF p419','L23/30H Working Card 506-01.45 p278']
    part['notes']='Terpisah dari O-ring frame dan flame ring. Profil, ukuran dan warna ring edukatif; tidak mewakili spesifikasi Mk3.'
assert count==24
outer=j(a.old_outer);inner=j(a.old_inner)
assert outer['id']=='man-l2330h-r02' and inner['id']=='man-l2330h'
assert sha(a.old_inner.read_bytes())==outer['refs']['manifest.json']
assert sha(a.old_inventory.read_bytes())==outer['refs']['patches/internal/inventory.json']
outer.update(id='man-l2330h-r03',revision='R03 edukasi',qa='PARTIAL_UNVERIFIED')
inner['revision']='R03 edukasi'
inner['gaps'].insert(0,'R03: profil muka dudukan kepala dan sealing ring adalah estimasi edukasi; kontak model diuji pada enam silinder, bukan spesifikasi OEM.')
def add(path,data,kind):
 raw=sha(data);z=gzip.compress(data,compresslevel=9,mtime=0);gz=sha(z)
 outer['refs'][path]=raw
 outer['blobs'][raw]={'gzipSha256':gz,'bytes':len(data),'gzipBytes':len(z),'type':kind}
 (a.out/(raw+'.gz')).write_bytes(z)
 return raw
for path,data,kind in [('patches/internal/internal.glb',a.glb.read_bytes(),'glb'),('patches/internal/inventory.json',serial(inv),'json')]:
 inner['integrity'][path]=add(path,data,kind)
add('manifest.json',serial(inner),'json')
live=set(outer['refs'].values())|set(outer['renderer'].values())
outer['blobs']={key:val for key,val in outer['blobs'].items() if key in live}
outer['totals']={'rawBytes':sum(x['bytes'] for x in outer['blobs'].values()),'gzipBytes':sum(x['gzipBytes'] for x in outer['blobs'].values())}
(a.out/'review-manifest.json').write_text(json.dumps(outer,ensure_ascii=False,indent=2)+'\n')
print(outer['totals'])
