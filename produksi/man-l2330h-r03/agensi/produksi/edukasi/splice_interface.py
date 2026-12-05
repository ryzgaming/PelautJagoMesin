"""Splice exactly 24 mesh definitions into pinned MAN R02; keep other data untouched."""
import argparse, hashlib, json, struct
from pathlib import Path
PIN='4689e3a52fed8fe9b303fadd4d21c9ef26ef6ad7f4341f4b632cebfb7c561ca8'
IDS={f'{part}{i:02}{suffix}' for i in range(1,7) for part,suffix in
     [('INT-LINER-',''),('INT-LINER-SEAL-','-3'),('INT-HEAD-GASKET-',''),('INT-HEAD-CAST-','')]}
TRS=('matrix','translation','rotation','scale')
def sha(b):return hashlib.sha256(b).hexdigest()
def load(path):
    data=path.read_bytes()
    magic,version,length,*_=struct.unpack_from('<4sII',data)
    if (magic,version,length)!=(b'glTF',2,len(data)):raise ValueError('Bad GLB')
    js,t=struct.unpack_from('<I4s',data,12)
    n,k=struct.unpack_from('<I4s',data,20+js)
    if t!=b'JSON' or k!=b'BIN\0' or n+28+js!=len(data):raise ValueError('Unexpected GLB chunks')
    return json.loads(data[20:20+js]),data[28+js:]
def pack(doc,binary):
    js=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
    js+=b' '*(-len(js)%4)
    binary+=b'\0'*(-len(binary)%4)
    return struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(binary),len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary
def main():
    p=argparse.ArgumentParser()
    for k in ['original','donor','output']:p.add_argument('--'+k,required=True,type=Path)
    a=p.parse_args()
    if sha(a.original.read_bytes())!=PIN:raise ValueError('Unexpected R02 internal')
    j,b=load(a.original);d,db=load(a.donor)
    if len(j['buffers'])!=1 or len(d['buffers'])!=1 or d.get('extensionsUsed'):raise ValueError('Unexpected buffer or extension')
    jm={n['name']:n for n in j['nodes']}
    dm={n['name']:n for n in d['nodes']}
    if set(dm)!=IDS or len(dm)!=len(d['nodes']):raise ValueError('Unexpected donor node scope')
    mi=[jm[n]['mesh'] for n in IDS]
    if len(set(mi))!=len(mi) or any(n.get('mesh') in mi for n in j['nodes'] if n['name'] not in IDS):raise ValueError('Shared original mesh')
    v0=len(j['bufferViews']);a0=len(j['accessors'])
    for v in d['bufferViews']:
        assert v['buffer']==0
        j['bufferViews'].append(dict(v,byteOffset=v.get('byteOffset',0)+len(b)))
    for acc in d['accessors']:
        assert 'sparse' not in acc and 'bufferView' in acc
        j['accessors'].append(dict(acc,bufferView=acc['bufferView']+v0))
    gasket_mat=j['meshes'][jm['INT-HEAD-GASKET-01']['mesh']]['primitives'][0]['material']
    for name in sorted(IDS):
        old=jm[name];new=dm[name]
        # Import/export must not move a mesh. Node placement, children and metadata remain R02.
        for k in TRS:
            x,y=old.get(k),new.get(k)
            if x==y:continue
            if x is None or y is None or len(x)!=len(y) or max(abs(i-q) for i,q in zip(x,y))>2e-7:raise ValueError(f'Unexpected transform on {name}: {k}')
        om=j['meshes'][old['mesh']];nm=d['meshes'][new['mesh']]
        assert len(om['primitives'])==len(nm['primitives'])==1
        original=om['primitives'][0]; donor=nm['primitives'][0]
        assert set(donor)<= {'attributes','indices','material','mode'}
        updated=dict(donor,attributes={s:n+a0 for s,n in donor['attributes'].items()},indices=donor['indices']+a0,
            material=gasket_mat if name.startswith('INT-LINER-SEAL-') else original['material'])
        j['meshes'][old['mesh']]=dict(om,primitives=[updated])
    j['buffers'][0]['byteLength']=len(b)+len(db)
    with a.output.open('xb') as f:f.write(pack(j,b+db))
    print(sha(a.output.read_bytes()))
if __name__=='__main__':main()
