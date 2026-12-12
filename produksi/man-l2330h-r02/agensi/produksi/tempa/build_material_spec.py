"""MAN material data only. P20 family photo, not OEM colour specification."""
import argparse
import json,struct,hashlib,re
from pathlib import Path
import numpy as np
from PIL import Image


def detail_finish_rules():
    """Retain the authored control roles; colours are illustrative, not OEM codes."""
    def finish(linear, rough, metal=0, bump=.02, cc=0):
        rgb=[12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055 for x in linear]
        return {'warna':'#'+''.join(f'{round(x*255):02x}' for x in rgb),
                'rough':rough,'metal':metal,'cc':cc,'ccr':.25,'bump':bump,
                'grime':0,'mottle':0,'rvar':.04 if bump else 0,'env':.8}
    satin=finish((.45,.48,.50),.48,.7,.025)
    rows=[
        ('exterior',r'^EXT_MAN_CONTROL_DISPLAY$',finish((.008,.018,.022),.2,.1,0,.25)),
        ('exterior',r'^EXT_MAN_CONTROL_ESTOP$',finish((.48,.015,.01),.38)),
        ('exterior',r'^EXT_MAN_CONTROL_ESTOP_COLLAR$',finish((.63,.48,.008),.45)),
        ('exterior',r'^EXT_MAN_CONTROL_(GASKET|DISPLAY_BEZEL|SELECTOR_BEZEL_\d+|SELECTOR_HANDLE_\d+|ESTOP_SHAFT)$',finish((.03,.035,.04),.65)),
        ('exterior',r'^EXT_MAN_CONTROL_(HOUSING|DOOR|HINGE_\d+|SUPPORT|SELECTOR_SHAFT_\d+)$',satin),
        ('internal',r'^EXT_MAN_TURBO_(SILENCER_CAP|CAP_BOLT_\d+)$',satin),
    ]
    return [{'asset':asset,'pattern':pattern,'preset':preset} for asset,pattern,preset in rows]


def build_spec(JOB, REPO, baseline, exterior_glb=None, look_config=None, internal_glb=None, flow_glb=None):
    source=json.load(open(JOB/'doc/photos/evidence-foto.json'))
    p20=next(x for x in source['images'] if x['id']=='P20')
    im=np.array(Image.open(JOB/'doc/photos/P20.jpg'))
    rects=[(270,360,310,380),(370,360,410,378),(510,360,545,380),(650,355,665,380),(400,153,450,160)]
    samples=[]
    for x1,y1,x2,y2 in rects:
     rgb=np.median(im[y1:y2,x1:x2,:3].reshape(-1,3),axis=0).astype(int).tolist()
     samples.append({'rect':[x1,y1,x2,y2],'medianRgb':rgb,'hex':'#'+''.join(f'{v:02x}' for v in rgb)})
    rgb=np.median([x['medianRgb'] for x in samples],axis=0).astype(int).tolist()
    paint='#'+''.join(f'{v:02x}' for v in rgb)
    preset_source=json.load(open(REPO/'.agents/skills/tempa/references/preset-material.json'))
    P={k:dict(v) for k,v in preset_source['preset'].items()}
    P['man_cat_p20']={**P['cat_mesin'],'warna':paint,'rough':.42,'cc':.22,'ccr':.3,'grime':.12,'bump':.12,'mottle':.025,'rvar':.14}
    P['man_besi_cor']={'warna':'#565b5c','rough':.78,'metal':.35,'cc':0,'grime':.12,'bump':.48,'mottle':.035,'rvar':.16}
    P['man_insulasi']={'warna':'#b9bcb9','rough':.48,'metal':.8,'cc':0,'grime':.08,'bump':.10,'mottle':.02,'rvar':.12}
    assets={'baseline':baseline,'exterior':exterior_glb or JOB/'model/patches/exterior/exterior-patch.glb','internal':internal_glb or JOB/'model/patches/internal/internal.glb','flow':flow_glb or JOB/'model/patches/flow/flow-patch.glb'}
    paint_names=set(json.load(open(JOB/'package/model/manifest.json'))['materialOverrides'])
    rules=[];hashes={};asset_nodes={};ht_material_nodes={}
    for aid,path in assets.items():
     b=path.read_bytes();j=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]]);hashes[aid]=hashlib.sha256(b).hexdigest()
     asset_nodes[aid]=[n.get('name','') for n in j.get('nodes',[])]
     if aid=='flow':
      for node in j.get('nodes',[]):
       if not node.get('name','').startswith('FLOW-HT-'):continue
       names={j['materials'][p['material']]['name'] for p in j['meshes'][node['mesh']]['primitives']}
       if len(names)!=1:raise ValueError('HT node needs explicit multi-material review: '+node['name'])
       ht_material_nodes.setdefault(next(iter(names)),[]).append(node['name'])
     for m in j.get('materials',[]):
      name=m.get('name','');v=m.get('pbrMetallicRoughness',{});c=v.get('baseColorFactor',[1,1,1,1])[:3];metal=v.get('metallicFactor',1)
      if name in paint_names or 'green enamel' in name: key='man_cat_p20'
      elif 'Cast iron' in name:key='man_besi_cor'
      elif 'insulation' in name:key='man_insulasi'
      elif 'Gasket' in name:key='gasket'
      elif 'Elastomer' in name:key='karet'
      elif 'Brass' in name:key='kuningan'
      elif 'Machined steel' in name:key='baja_poros'
      else:
       key='source_'+hashlib.sha256(json.dumps(v,sort_keys=True).encode()).hexdigest()[:12]
       srgb=[12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055 for x in c]
       P[key]={'warna':'#'+''.join(f'{round(max(0,min(1,x))*255):02x}' for x in srgb),'rough':v.get('roughnessFactor',1),'metal':metal,'cc':0,'grime':0,'bump':.10 if metal>.45 else .07,'mottle':.015,'rvar':.1}
      rules.append({'asset':aid,'material':name,'preset':key})
    used={r['preset'] for r in rules}
    spec={'schemaVersion':1,'machine':'man-l2330h','status':'material candidate; independent QA pending','method':'Tempa material mapping only; no geometry modification or AO bake','sourceGeometryHashes':hashes,'presets':{k:v for k,v in P.items() if k in used},'rules':rules,'lighting':preset_source['lingkungan'],'provenance':{'paint':{'value':paint,'status':'ESTIMATED','sourceId':'P20','url':p20['url'],'sha256':p20['sha256'],'photoVariant':'STX MAN L23/30H family; Mk3/serial unverified','method':'Median of five manually selected mid-tone photo patches, then per-channel median of patches; no white-balance calibration','samples':samples,'notAnOemPaintCode':True}},'limitations':['Material interpretation does not improve geometry accuracy.','Photograph white balance, lighting and repaint history unknown; exact Mk3 colour unverified.','No AO bake or contact AO applied; AUX is neutral.','No per-face cavity/machined segmentation; whole primitive preserves original role.','Before/after is local material lab evidence, not final canonical viewer or independent QA.']}
    if look_config is not None:
     raw=look_config.read_bytes();look=json.loads(raw)
     if look.get('id')!='man-realism-material-candidate':
      raise ValueError('Only the reviewed MAN look configuration is supported')
     # The matched capture changed only three presets and explicit node rules.
     # Keep the previous environment strength on every other material.
     for values in spec['presets'].values():values.setdefault('env',spec['lighting'].get('intensitas_lingkungan',1))
     for key,values in look['presetOverrides'].items():
      if key not in spec['presets']:
       raise ValueError('Unknown material preset: '+key)
      spec['presets'][key].update(values)
     def merge_values(base,updates):
      for key,value in updates.items():
       if isinstance(value,dict) and isinstance(base.get(key),dict):merge_values(base[key],value)
       else:base[key]=value
     merge_values(spec['lighting'],look['lightingOverrides'])
     spec['nodeRules']=look['nodeRules']
     spec['stage']={'enabled':True}
     spec['method']='Tempa MAN material mapping and shared stage lighting; no geometry changes or AO bake'
     spec['status']='limited visual candidate; combined geometry and viewer QA required'
     spec['provenance']['look']={'configId':look['id'],'configSha256':hashlib.sha256(raw).hexdigest(),
      'basis':'P20 family-photo interpretation and matched two-camera look comparison; not measured OEM finishes or illumination.',
      'scope':'MAN only; presets and node rules do not modify shared material defaults.',
      'evidence':'qa/realism-material/config-provenance.json'}
     spec['limitations'].extend(look['limitations'])
    details=[r for r in detail_finish_rules() if any(re.search(r['pattern'],n) for n in asset_nodes.get(r['asset'],[]))]
    if details:
     spec.setdefault('nodeRules',[]).extend(details)
     spec['provenance']['detailFinishes']={
      'status':'ESTIMATED',
      'basis':'D01 p383-385 supports display, hardwired switches and emergency stop; official TCR photograph supports a metallic front cap. Authored linear colours retained; exact finish, layout and serial variant unverified.',
      'scope':'Original control and silencer-cap node IDs only. Opaque dark stopped display, no invented readings or emissive status.',
      'matchedNodes':{r['pattern']:[n for n in asset_nodes[r['asset']] if re.search(r['pattern'],n)] for r in details}}
    if ht_material_nodes:
     # The HT authoring reuses the legacy insulation material on metallic unions,
     # bolts/nuts and thermostat element. Correct only these exact HT node IDs;
     # actual exhaust insulation elsewhere keeps its existing material rule.
     roles={
      'Estimated pale green flow castings':('painted_pipe',{**spec['presets']['man_cat_p20'],'bump':.07}),
      'Estimated compressed HT seal':('elastomer_seal',{**P['karet'],'env':.8}),
      'Estimated exhaust insulation':('satin_metal',{'warna':'#bec4c5','rough':.48,'metal':.8,'cc':0,'grime':0,'bump':.025,'mottle':0,'rvar':.04,'env':.8})}
     unknown=set(ht_material_nodes)-set(roles)
     if unknown:raise ValueError('Unreviewed HT source material: '+', '.join(sorted(unknown)))
     for name,names in ht_material_nodes.items():
      spec.setdefault('nodeRules',[]).append({'asset':'flow','pattern':'^(?:'+'|'.join(re.escape(n) for n in names)+')$','preset':roles[name][1]})
     spec['provenance']['htFinishes']={
      'status':'ESTIMATED','basis':'Source GLB material bindings inspected for all FLOW-HT nodes; D01 HT pipe/seal roles. P20 family paint appearance, not OEM finish specification.',
      'legacyMaterialCorrection':'Estimated exhaust insulation is reused by authored HT metal hardware; only the listed exact HT IDs become satin metal.',
      'bindings':[{'sourceMaterial':name,'role':roles[name][0],'nodes':names} for name,names in ht_material_nodes.items()]}
    return json.dumps(spec,indent=2)+'\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--workdir', type=Path, required=True,
                        help='Private production job with doc/photos, model/patches and package/model')
    parser.add_argument('--repo', type=Path, required=True,
                        help='Repository checkout containing the canonical Tempa preset source')
    parser.add_argument('--baseline', type=Path, required=True,
                        help='Authorized historical baseline GLB; read only')
    parser.add_argument('--exterior-glb', type=Path,
                        help='Optional private candidate exterior; preserves the current model directory')
    parser.add_argument('--internal-glb', type=Path,
                        help='Optional private candidate internals; preserves the current model directory')
    parser.add_argument('--flow-glb', type=Path,
                        help='Optional private candidate pipe/flow geometry; preserves the current model directory')
    parser.add_argument('--look-config', type=Path,
                        help='Reviewed MAN-only look data; omitted preserves the original material recipe')
    parser.add_argument('--output', type=Path,
                        help='Optional private output path for a candidate, instead of the current material JSON')
    parser.add_argument('--check', action='store_true',
                        help='Recompute in memory and compare existing private JSON without writing')
    args = parser.parse_args()
    job, repo, baseline = (p.expanduser().resolve() for p in
                           (args.workdir, args.repo, args.baseline))
    target = args.output.expanduser().resolve() if args.output else job / 'agensi/produksi/tempa/man-materials.json'
    try:
        payload = build_spec(job, repo, baseline,
            args.exterior_glb.expanduser().resolve() if args.exterior_glb else None,
            args.look_config.expanduser().resolve() if args.look_config else None,
            args.internal_glb.expanduser().resolve() if args.internal_glb else None,
            args.flow_glb.expanduser().resolve() if args.flow_glb else None).encode('utf-8')
        if args.check:
            if target.read_bytes() != payload:
                parser.exit(1, 'Material JSON differs from current inputs; no file written.\n')
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(payload)
    except (OSError, KeyError, ValueError, StopIteration, struct.error) as exc:
        parser.exit(1, f'Cannot build material data: {exc}\n')
    digest = hashlib.sha256(payload).hexdigest()
    print(('MATCH (read only)' if args.check else 'WROTE') + f' SHA-256 {digest}')


if __name__ == '__main__':
    main()
