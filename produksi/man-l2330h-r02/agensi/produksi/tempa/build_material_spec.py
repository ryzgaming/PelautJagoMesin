"""MAN material data only. P20 family photo, not OEM colour specification."""
import argparse
import json,struct,hashlib
from pathlib import Path
import numpy as np
from PIL import Image


def build_spec(JOB, REPO, baseline):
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
    assets={'baseline':baseline,'exterior':JOB/'model/patches/exterior/exterior-patch.glb','internal':JOB/'model/patches/internal/internal.glb','flow':JOB/'model/patches/flow/flow-patch.glb'}
    paint_names=set(json.load(open(JOB/'package/model/manifest.json'))['materialOverrides'])
    rules=[];hashes={}
    for aid,path in assets.items():
     b=path.read_bytes();j=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]]);hashes[aid]=hashlib.sha256(b).hexdigest()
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
    return json.dumps(spec,indent=2)+'\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--workdir', type=Path, required=True,
                        help='Private production job with doc/photos, model/patches and package/model')
    parser.add_argument('--repo', type=Path, required=True,
                        help='Repository checkout containing the canonical Tempa preset source')
    parser.add_argument('--baseline', type=Path, required=True,
                        help='Authorized historical baseline GLB; read only')
    parser.add_argument('--check', action='store_true',
                        help='Recompute in memory and compare existing private JSON without writing')
    args = parser.parse_args()
    job, repo, baseline = (p.expanduser().resolve() for p in
                           (args.workdir, args.repo, args.baseline))
    target = job / 'agensi/produksi/tempa/man-materials.json'
    try:
        payload = build_spec(job, repo, baseline).encode('utf-8')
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
