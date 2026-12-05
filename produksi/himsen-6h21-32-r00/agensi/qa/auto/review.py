#!/usr/bin/env python3
"""Offline QA for HiMSEN educational GLB. No network, rendering, or OEM certification."""
import argparse,json,hashlib,struct,math,re
from pathlib import Path
from collections import Counter
class Unsupported(ValueError):pass
class Model:
 def __init__(self,b):
    if len(b)<28:raise Unsupported("truncated GLB")
    magic,v,n=struct.unpack_from("<4sII",b)
    nn,k=struct.unpack_from("<I4s",b,12)
    if (magic,v,n,k)!=(b"glTF",2,len(b),b"JSON"):raise Unsupported("invalid GLB header")
    bn,bk=struct.unpack_from("<I4s",b,20+nn)
    if bk!=b"BIN\0" or len(b)!=bn+nn+28:raise Unsupported("invalid GLB BIN chunk")
    self.j=json.loads(b[20:20+nn]);self.binary=memoryview(b)[28+nn:]
    self.live={}; self.parents={}
    def walk(idx,parent):
     if idx in self.parents:raise Unsupported("cycle or multiple parents")
     self.parents[idx]=parent; n=self.j['nodes'][idx]
     if "mesh" in n:
      name=n.get("name","")
      if not name or name in self.live:raise Unsupported("ambiguous active mesh node name")
      self.live[name]=idx
     for child in n.get("children",[]):walk(child,idx)
    for node in self.j["scenes"][self.j.get("scene",0)]["nodes"]:walk(node,None)
 def floats(self,i,shape,n):
    a=self.j['accessors'][i];v=self.j['bufferViews'][a["bufferView"]]
    if a["componentType"]!=5126 or a['type']!=shape or 'sparse' in a or v.get("buffer",0)!=0:raise Unsupported("unsupported accessor")
    stride=v.get('byteStride',4*n);start=v.get('byteOffset',0)+a.get('byteOffset',0);count=a['count']
    extent=start+(count-1)*stride+4*n
    if stride<4*n or count<1 or extent>len(self.binary) or extent>v.get('byteOffset',0)+v['byteLength']:raise Unsupported("invalid accessor range")
    rows=[struct.unpack_from('<'+'f'*n,self.binary,start+i*stride) for i in range(count)]
    if not all(math.isfinite(x) for row in rows for x in row):raise Unsupported("nonfinite geometry")
    return rows
 def node(self,name):
    if name not in self.live:raise Unsupported("active render mesh absent")
    idx=self.live[name];n=self.j["nodes"][idx]
    if self.parents[idx] is not None or "matrix" in n or n.get("scale",[1,1,1])!=[1,1,1] or n.get("rotation",[0,0,0,1])!=[0,0,0,1]:
     raise Unsupported("datum requires a root, unscaled, unrotated node; no implicit conversion")
    return idx,n
 def bore(self,name):
    _,node=self.node(name)
    mesh=self.j['meshes'][node['mesh']]
    points=[p for q in mesh["primitives"] for p in self.floats(q["attributes"]["POSITION"],"VEC3",3)]
    radii=sorted(set(round(math.hypot(x,z),7) for x,y,z in points))
    if len(radii)!=2:raise Unsupported("liner is not a two-radius half-section; annotate an inner-bore datum")
    r=radii[0]
    inner={(round(x,6),round(z,6)) for x,y,z in points if abs(math.hypot(x,z)-r)<1e-6}
    if len(inner)<13 or min(x for x,z in inner)>-r*.99 or max(x for x,z in inner)<r*.99 or max(abs(z) for x,z in inner)<r*.99:raise Unsupported("inner contour lacks a verified diameter")
    return 2*r*1000
 def stroke(self,name):
    idx,_=self.node(name)
    clips=self.j.get('animations',[])
    if len(clips)!=1:raise Unsupported("ambiguous motion clip")
    a=clips[0]; channels=[c for c in a['channels'] if c['target']=={'node':idx,'path':'translation'}]
    if len(channels)!=1:raise Unsupported("piston has no unique translation track")
    samp=a['samplers'][channels[0]['sampler']]
    if samp.get('interpolation','LINEAR')!='LINEAR':raise Unsupported("unsampled interpolation extrema")
    t=self.floats(samp['input'],'SCALAR',1);p=self.floats(samp['output'],'VEC3',3)
    if len(t)!=len(p) or len(t)<30 or any(x>=y for x,y in zip(t,t[1:])):raise Unsupported("incomplete motion samples")
    if any(abs(v[j]-p[0][j])>1e-5 for j in (0,2) for v in p) or any(abs(x-y)>1e-5 for x,y in zip(p[0],p[-1])):raise Unsupported("piston path does not close on its axis")
    return (max(y for x,y,z in p)-min(y for x,y,z in p))*1000
def digest(b):return hashlib.sha256(b).hexdigest()
def safe_asset(root,raw,sha):
 p=(root/raw).resolve()
 if not p.is_relative_to(root) or not p.is_file() or p.stat().st_size>4_000_000:raise Unsupported("reference mask path/size invalid")
 b=p.read_bytes()
 if digest(b)!=sha:raise Unsupported("reference mask hash mismatch")
 return b
def silhouette(b):
 # Binary PBM P4, deliberately no resizing, rotation, or silent registration.
 m=re.match(rb"P4[ \t\r\n]+([0-9]+)[ \t\r\n]+([0-9]+)\n",b)
 if not m:raise Unsupported("use plain binary PBM masks, P4")
 w,h=map(int,m.groups()); data=b[m.end():]; stride=(w+7)//8
 if not(32<=w<=2048 and 32<=h<=2048) or len(data)!=stride*h:raise Unsupported("invalid mask dimensions")
 active={y*w+x for y in range(h) for x in range(w) if data[y*stride+x//8]&(128>>(x%8))}
 if not active or len(active)==w*h:raise Unsupported("empty or full mask")
 return (w,h),active
def compare(root,pair,asset_sha,kind):
 mandatory=("source_id","view_reference","reference_type","same_variant","reviewed_alignment","scale_id","camera_id","candidate_camera_id","candidate_model_sha256","reference_pbm","reference_sha256","candidate_pbm","candidate_sha256","assessment_threshold")
 if not isinstance(pair,dict) or not all(pair.get(k) for k in mandatory):raise Unsupported("no same-view audited mask pair")
 if (pair["same_variant"] is not True or pair["reviewed_alignment"] is not True or
   pair["reference_type"] not in {"oem_drawing","real_photo","real_video_frame"} or pair["camera_id"]!=pair["candidate_camera_id"] or pair["candidate_model_sha256"]!=asset_sha or pair["reference_sha256"]==pair["candidate_sha256"]):
    raise Unsupported("variant, alignment, evidence origin, or pinned render not established")
 if kind=="interior" and pair.get("section_plane_id")!=pair.get("candidate_section_plane_id"):raise Unsupported("section plane does not match")
 if kind=="interior" and not pair.get("section_plane_id"):raise Unsupported("section plane missing")
 a,x=silhouette(safe_asset(root,pair["reference_pbm"],pair["reference_sha256"]));b,y=silhouette(safe_asset(root,pair["candidate_pbm"],pair["candidate_sha256"]))
 if a!=b:raise Unsupported("mask viewport does not match")
 overlap=len(x&y)/len(x|y);target=pair["assessment_threshold"]
 if type(target) not in (int,float) or not .70<=target<=1:raise Unsupported("missing visual acceptance threshold")
 return overlap,target
def report(b,ref,root):
 model=Model(b); sha=digest(b); rows=[]
 def add(category,name,status,proof,source):rows.append(dict(category=category,check=name,status=status,proof=proof,source=source))
 add('identity','Unit exactly as filmed','PASS' if ref['unit_in_playlist_verified'] else 'UNVERIFIED',ref['assumed_identity_note'],'V1')
 n=len([v for v in model.live if re.fullmatch(r'C0[1-9]-liner-210-mm',v)])
 add('numeric','Cylinder count','PASS' if n==ref['cylinders'] else 'FAIL',n,'S1')
 cyl=range(1,ref['cylinders']+1)
 for label,method,target,name in [('Bore',model.bore,ref['bore_mm'],'liner-210-mm'),('Stroke',model.stroke,ref['stroke_mm'],'piston')]:
  for i in cyl:
   tag='C%02d'%i
   try:
    value=method(tag+'-'+name); d=abs(value-target)
    add('numeric',tag+' '+label,'PASS' if d<=ref['digital_comparison_tolerance_mm'] else 'FAIL',{'measured_mm':round(value,5),'nominal_mm':target},'S1')
   except Unsupported as err:add('numeric',tag+' '+label,'UNVERIFIED',str(err),'S1')
 for x in ref['component_checks']:
   seen=['C%02d'%i for i in cyl if ('C%02d-'%i+x['node_suffix']) in model.live]
   add('internal inventory',x['oem_id']+' '+x['type'],'PASS' if len(seen)==ref['cylinders'] else 'FAIL',{'active_named_meshes':seen,'required':ref['cylinders'],'scope':'distinct mesh identity only; not shape or fit'},x['source'])
 for kind,spec in ref['visual'].items():
  for view in spec['views']:
   pair=spec['pairs'].get(view);source=pair.get('source_id') if isinstance(pair,dict) else None
   try:
    if source not in ref['sources']:raise Unsupported("no documented same-view comparison")
    val,threshold=compare(root,pair,sha,kind)
    add(kind+' shape',view,'PASS' if val>=threshold else 'FAIL',{'intersection_over_union':round(val,5),'configured_minimum':threshold,'scope':'silhouette only; not materials, finish, or hidden internals'},source)
   except (Unsupported,KeyError,TypeError) as e:add(kind+' shape',view,'UNVERIFIED',str(e),source)
 for kind in ref['visual']:
  add(kind+' appearance','Materials, colour and finish','UNVERIFIED','Lighting-matched real unit references and visual review are needed; silhouette is not appearance.',None)
 count=Counter(row['status'] for row in rows)
 return {'baseline':ref['baseline'],'model_sha256':sha,'source_register':ref['sources'],'digital_comparison_tolerance_mm':ref['digital_comparison_tolerance_mm'],'unit_verification':'separate from provisional OEM baseline','gate':'BLOCKED' if count['FAIL'] or count['UNVERIFIED'] else 'PASS','totals':dict(count),'checks':rows}
def main():
 p=argparse.ArgumentParser()
 p.add_argument('glb',type=Path);p.add_argument('--references',type=Path,default=Path(__file__).with_name('references.json'))
 p.add_argument('--report',type=Path,required=True);p.add_argument('--expect-sha256')
 p.add_argument('--strict',action='store_true',help='exit 2 on open evidence or failed checks')
 a=p.parse_args();b=a.glb.read_bytes()
 if a.expect_sha256 and digest(b)!=a.expect_sha256:raise SystemExit('Incorrect model revision')
 out=report(b,json.loads(a.references.read_text()),a.references.resolve().parent)
 a.report.write_text(json.dumps(out,indent=2)+'\n')
 print(out['gate'],out['totals'])
 return 2 if a.strict and out['gate']!='PASS' else 0
if __name__=='__main__':raise SystemExit(main())
