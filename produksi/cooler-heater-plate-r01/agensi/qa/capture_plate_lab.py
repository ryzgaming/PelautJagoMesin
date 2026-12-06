#!/usr/bin/env python3
"""Capture unchanged Plate model in the canonical lab, including neutral SDF QA.

Uses existing Tempa server/renderer. A neutral override exists only in this QA
browser context; it does not change production code, geometry or source presets.
"""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import sys
import threading

from playwright.sync_api import sync_playwright

PACKAGE=Path(__file__).resolve().parents[2]
ROOT=PACKAGE.parents[1]
sys.path.insert(0,str(ROOT/'.agents/skills/tempa/scripts'))
spec=importlib.util.spec_from_file_location('plate_qa_tempa',ROOT/'.agents/skills/tempa/scripts/tempa.py')
tempa=importlib.util.module_from_spec(spec)
spec.loader.exec_module(tempa)
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium',help='Existing Chromium executable, no download')
parser.add_argument('--neutral',action='store_true',help='Grey nonmetal SDF surfaces in QA context only')
parser.add_argument('--hp',action='store_true')
parser.add_argument('--label',default='',help='Suffix for a distinct before/after evidence folder')
args=parser.parse_args()
if args.chromium:
    os.environ['TEMPA_CHROME']=args.chromium
machine=tempa.cari_mesin('cooler_heater_plate')
output=Path(machine['out'])/'qa'/('plate-neutral'+('-hp' if args.hp else '') if args.neutral else 'plate-network-diagnostic')
if args.label:
    assert args.label.replace('-','').isalnum(), 'Use letters/digits/hyphens for label'
    output=output.with_name(output.name+'-'+args.label)
output.mkdir(parents=True,exist_ok=True)
app=tempa.mulai_server()
threading.Thread(target=app.server.serve_forever,daemon=True).start()
errors=[]
requests=[]
screens=[]
report={}
try:
    with sync_playwright() as p:
        browser=tempa.buka_browser(p,True)
        page=browser.new_page(viewport={'width':390,'height':844} if args.hp else {'width':1600,'height':1000},
                              device_scale_factor=1)
        page.on('console',lambda msg: errors.append({'type':msg.type,'text':msg.text,'location':msg.location})
                if msg.type in ('error','warning') else None)
        page.on('pageerror',lambda err: errors.append({'type':'pageerror','text':str(err)}))
        page.on('requestfailed',lambda req: requests.append({'url':req.url,'resource_type':req.resource_type,
                                                            'error':req.failure}))
        if args.neutral:
            page.add_init_script("""(()=>{let api;
              Object.defineProperty(window,'TempaMaterial',{configurable:true,get:()=>api,set(value){
                api=value;const original=value.create;
                value.create=function(T,preset,options){
                  window.__plateNeutralCount=(window.__plateNeutralCount||0)+1;
                  return original.call(this,T,{...preset,warna:'#a7aaad',raw:'#a7aaad',mach:'#a7aaad',cut:'#a7aaad',
                    rough:.7,metal:0,cc:0,grime:0,mottle:0,bump:0,rvar:0},options);
                };
              }});
            })();""")
        url=f'http://127.0.0.1:{app.port}'+machine['lab_url']+'&bersih&kualitas='+('hemat' if args.hp else 'tinggi')
        page.goto(url,wait_until='load',timeout=120000)
        page.wait_for_function('window.__tempa && (window.__tempa.siap || window.__tempa.galat)',timeout=120000)
        assert not page.evaluate('window.__tempa.galat || null')
        views=page.evaluate('window.__tempa.sudut()')
        for name in ['depan','belakang','kiri','kanan','atas','tigaperempat']:
            v=views[name]
            page.evaluate('([p,t])=>window.__tempa.view(p,t,true)',[v['p'],v['t']])
            page.wait_for_function('window.__tempa.tenang()',timeout=120000)
            file=output/(name+'.png')
            page.screenshot(path=str(file),animations='disabled')
            screens.append({'name':name,'file':file.name,'sha256':tempa.sha256(file)})
        # Source coordinates for the upper-left flange; fixed closeup with no
        # fit so the reviewer can inspect the same mesh at high image scale.
        page.evaluate('window.__tempa.view([-.61,1.08,-.59],[-.175,.92,-.17],false)')
        page.wait_for_function('window.__tempa.tenang()',timeout=120000)
        file=output/'flange-closeup.png'
        page.screenshot(path=str(file),animations='disabled')
        screens.append({'name':'flange-closeup','file':file.name,'sha256':tempa.sha256(file)})
        info=page.evaluate('window.__tempa.info()')
        neutral_count=page.evaluate('window.__plateNeutralCount||0')
        if args.neutral:
            assert neutral_count>0, 'Neutral override did not affect SDF material creation'
        browser.close()
    report={'schemaVersion':1,'modelId':'cooler_heater_plate','neutral_sdf_materials':bool(args.neutral),
            'neutral_create_calls':neutral_count,'viewport':'390x844' if args.hp else '1600x1000',
            'renderer':info,'images':screens,'console':errors,'request_failures':requests,
            'source_sha256':{str(path.relative_to(ROOT)):hashlib.sha256(path.read_bytes()).hexdigest()
                for path in [PACKAGE/'agensi/produksi/tempa/cooler_heater_plate.py',
                             PACKAGE/'agensi/produksi/tempa/cooler_heater_plate.js',
                             PACKAGE/'agensi/produksi/tempa/out/cooler_heater_plate.json',Path(__file__)]},
            'review_status':'UNVERIFIED','notes':[
                'SDF materials are grey nonmetal only in this diagnostic browser; procedural hardware retains its source material.',
                'Capture does not validate OEM geometry, shared Alur runtime or physical-phone performance.',
                'Console/request failures are retained; generated pictures alone do not imply a passing command.']}
    (output/'qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
finally:
    app.server.shutdown()
print(json.dumps({'output':str(output),'images':len(screens),'request_failures':requests,'console':errors},ensure_ascii=False))
sys.exit(1 if any(e['type'] in ('error','pageerror') for e in errors) else 0)
