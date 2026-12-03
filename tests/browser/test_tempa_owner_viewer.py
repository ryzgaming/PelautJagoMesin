#!/usr/bin/env python3
"""Regression: real generated Shinko mesh in the production iframe and r128 WebGL.
No private R04 payloads, credentials, external CDN or database changes.
The unused simulation-only slots have empty fixtures; actual Tempa model, shader,
composer, shell, controls and WebGL renderer are executed.
"""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "tempa-viewer-smoke"
OUT.mkdir(exist_ok=True)
COMPOSE = r"""
import fs from 'node:fs';
import {transformSync} from 'esbuild';
const root='apps/alur-workflow/src/features/publisher/review-runtime/';
const t='.agents/skills/tempa/scripts/';
const read=p=>fs.readFileSync(p,'utf8');
const m={exports:{}};
new Function('module','exports',transformSync(read(root+'assemble.ts'),{loader:'ts',format:'cjs'}).code)(m,m.exports);
const isShell=process.argv[3]==='shell';
if(isShell){
 const folder='cooler-heater-shell-tube-r01',id='cooler_heater_shell_tube';
 const p=JSON.parse(read('.agents/skills/tempa/references/preset-material.json'));
 const pack=JSON.parse(read('dist/alur/tempa/'+folder+'/'+id+(process.argv[1]==='full'?'.json':'-lite.json')));
 const libraries=['tempa-material.js','tempa-stage.js','tempa-model.js'].map(x=>read(t+x)).join('\n')+'\n'+read('produksi/'+folder+'/agensi/produksi/tempa/'+id+'.js')+'\n'+read('.agents/skills/animasi-aliran-mesin/scripts/flow-ribbons.js')+'\nwindow.__omTempaFlowStyle='+read('.agents/skills/animasi-aliran-mesin/references/gaya-efek.json')+';\nwindow.__omShellTubeRoutes='+read('produksi/'+folder+'/model/assets/routes.json')+';\nwindow.__omShellTubeTour='+read('produksi/'+folder+'/model/assets/tour.json')+';\n'+read(root+'tempa-review-bindings.js')+'\n'+read(root+'tempa-reconstruction.js');
 fs.writeFileSync(process.argv[4],m.exports.assembleTempaDraft(folder,read(root+'viewer.html'),{source:libraries,presets:p.preset,environment:p.lingkungan,reconstruction:pack},{three:read('dist/assets/three.min.js'),orbit:read('dist/assets/OrbitControls.js')}));
 process.exit(0);
}
const libs=Array(12).fill('');
libs[0]=read('dist/assets/three.min.js');
libs[1]=read('dist/assets/OrbitControls.js');
const room='node_modules/three/examples/js/environments/RoomEnvironment.js';
if(fs.existsSync(room))libs[2]=read(room);
const payload='<script type="application/json" id="payload">'+JSON.stringify({id:'shinko-gj-sim',catalog:{parts:[]}})+'</script>';
const source=payload+libs.map(s=>'<script>'+s+'</script>').join('');
const p=JSON.parse(read('.agents/skills/tempa/references/preset-material.json'));
const pack=JSON.parse(read('dist/alur/tempa/shinko/'+(process.argv[1]==='full'?'shinko_gj_80_25.json':'shinko_gj_80_25-lite.json')));
let libraries=['tempa-material.js','contact-ao.js','tempa-stage.js','tempa-casting.js','tempa-model.js','mesin/shinko_gj_80_25.js'].map(x=>read(t+x)).join('\n')+'\n'+read('.agents/skills/animasi-aliran-mesin/scripts/flow-ribbons.js')+'\nwindow.__omTempaFlowStyle='+read('.agents/skills/animasi-aliran-mesin/references/gaya-efek.json')+';\n'+read(root+'tempa-review-bindings.js')+'\n'+read(root+'tempa-reconstruction.js');
if(process.argv[2]==='fallback')libraries+='\nwindow.TempaStage.create=()=>{throw Error("fixture stage init failure")};';
fs.writeFileSync(process.argv[4],m.exports.assembleReview('shinko-gj-sim',source,read(root+'viewer.html'),JSON.parse(read(root+'tours.json')),{source:libraries,presets:p.preset,environment:p.lingkungan,reconstruction:pack}));
"""

def wait_eval(frame, predicate, timeout, arg=None, errors=None):
    # Playwright wait_for_function uses an indirect eval in the page world.
    # The production iframe intentionally forbids unsafe-eval; poll via CDP's
    # direct evaluation of a function instead of weakening its CSP.
    deadline = time.monotonic() + timeout / 1000
    while time.monotonic() < deadline:
        if errors:
            raise AssertionError("Viewer browser errors: " + repr(errors))
        if frame.evaluate(predicate, arg):
            return
        status = frame.locator("#status")
        if status.count():
            msg = status.text_content() or ""
            if msg.startswith(("Model belum dapat dibuka", "Render model gagal")):
                raise AssertionError(msg)
        time.sleep(0.25)
    raise AssertionError("Timed out waiting for actual viewer: " + predicate)


def run(browser, width, height, pack, fallback=False, shell=False):
    name = ("shell-tube-" if shell else "") + f"{width}x{height}" + ("-fallback" if fallback else "")
    # A multi-MB HTML document cannot be written synchronously to a nonblocking
    # subprocess stdout pipe (Node EAGAIN). Use a private temporary regular file.
    with tempfile.TemporaryDirectory(prefix="om-viewer-") as temp:
        output = Path(temp) / "viewer.html"
        subprocess.run(["node", "--input-type=module", "-e", COMPOSE, pack, "fallback" if fallback else "normal", "shell" if shell else "shinko", str(output)], cwd=ROOT, check=True, timeout=120)
        html = output.read_text(encoding="utf-8")
    # The adapter is an IIFE passed window as its root argument. Check its
    # actual assignment, not the window-qualified expression used by Playwright.
    # The runtime readiness assertion below still verifies the real global function.
    assert html.rstrip().endswith("</script></body></html>"), f"Truncated composed viewer HTML ({len(html)} chars, {name})"
    assert html.count("root.__omTempaReconstructionProbe=()=>") == 1, f"Missing/duplicate reconstruction adapter ({name})"
    assert html.count('id="om-tempa-model"') == 1, f"Missing/duplicate geometry payload ({name})"
    ctx = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=1, is_mobile=width<500, has_touch=width<500)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    page.route("**/*", lambda r:r.abort())
    try:
        page.set_content('<meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;width:100%}iframe{border:0;width:100%;height:100%;display:block}</style><iframe id="model" sandbox="allow-scripts"></iframe>')
        page.evaluate('h=>document.querySelector("#model").srcdoc=h', html)
        f = page.frames[1]
        wait_eval(f, "()=>typeof window.__omTempaReconstructionProbe==='function'", timeout=180000, errors=errors)
        wait_eval(f, "()=>window.__omTempaReconstructionProbe().triangles>1000", timeout=120000)
        assert page.evaluate("innerWidth") == width, name
        assert f.evaluate("innerWidth") == width, name
        probe = f.evaluate("()=>window.__omTempaReconstructionProbe()")
        assert probe["renderer"]=="WebGL" and probe["source"]=="canonical-sdf-pack", probe
        assert probe["framing"]["allInFrame"], probe
        assert probe["flow"]==("partial-estimated-exchanger" if shell else "partial-estimated-installation") and not probe["flowVisible"], probe
        assert probe["look"]["active"] is (not fallback), probe
        if shell:
            assert probe["model"]=="cooler_heater_shell_tube", probe
            assert {"shell","shell_cut","head_front","sheet_front","seal_front","baffle_01"}.issubset(probe["bakedMeshes"]), probe
            assert {"tube_bundle","fasteners"}.issubset(probe["parts"]),probe
        else:
            assert "casing" in probe["bakedMeshes"] and "motor_terminal_gasket" in probe["bakedMeshes"], probe
        assert f.locator("#status").text_content()==""
        assert f.evaluate("()=>THREE.REVISION")== "128"
        if shell:
            assert f.locator("#r12-mcc").is_visible()
            assert f.locator("#r12-mcc").get_attribute("aria-label")=="Sirkulasi dua fluida · ilustrasi"
            f.locator('[data-mode=explore]').click(timeout=60000)
            wait_eval(f, "()=>window.__omTempaReconstructionProbe().mode==='urai'", timeout=120000)
            assert f.evaluate("()=>window.__omTempaReconstructionProbe().spread") == .5
            f.locator("#spread").evaluate("(e)=>{e.value='100';e.dispatchEvent(new Event('input',{bubbles:true}));}")
            wait_eval(f, "()=>window.__omTempaReconstructionProbe().spread===1 && window.__omTempaReconstructionProbe().framing.allInFrame", timeout=120000)
            page.locator("#model").screenshot(path=str(OUT/f"{name}-explode.png"),timeout=120000,animations="disabled")
            f.locator('[data-mode=system]').click(timeout=60000)
            wait_eval(f, "()=>window.__omTempaReconstructionProbe().mode==='potongan' && window.__omTempaReconstructionProbe().framing.allInFrame", timeout=120000)
            page.locator("#model").screenshot(path=str(OUT/f"{name}-cut.png"),timeout=120000,animations="disabled")
            f.locator('[data-mode=system]').click(timeout=60000)
            wait_eval(f, "()=>window.__omTempaReconstructionProbe().mode==='rakitan'", timeout=120000)
            f.locator("#r12-xray").evaluate("(e)=>{e.value='80';e.dispatchEvent(new Event('input',{bubbles:true}));}")
            wait_eval(f,"()=>window.__omTempaReconstructionProbe().xray===80",timeout=120000)
            page.locator("#model").screenshot(path=str(OUT/f"{name}-xray.png"),timeout=120000,animations="disabled")
            f.locator("#r12-xray").evaluate("(e)=>{e.value='0';e.dispatchEvent(new Event('input',{bubbles:true}));}")
            f.locator("#parts").click(timeout=60000)
            f.locator("#part").select_option("tube_bundle")
            assert "Tube bundle" in f.locator("#om-label-name").text_content()
            f.locator("#close").click(timeout=60000)
            f.locator("#om-label-close").click(timeout=60000)
            f.locator("#main-play").click(timeout=60000)
            wait_eval(f,"()=>{const p=window.__omTempaReconstructionProbe();return p.mode==='potongan'&&p.running&&p.flowVisible&&p.tubeProbe.phase_m>0&&p.shellProbe.phase_m>0}",timeout=120000,errors=errors)
            f.locator("#r12-pause").click(timeout=60000)
            before=f.evaluate("()=>window.__omTempaReconstructionProbe()")
            time.sleep(.3)
            after=f.evaluate("()=>window.__omTempaReconstructionProbe()")
            assert before["paused"] and after["paused"] and after["spin"]==0
            assert before["tubeProbe"]["phase_m"]==after["tubeProbe"]["phase_m"]
            assert before["shellProbe"]["phase_m"]==after["shellProbe"]["phase_m"]
            page.locator("#model").screenshot(path=str(OUT/f"{name}-both-circuits.png"),timeout=120000,animations="disabled")
            f.locator("#r12-pause").click(timeout=60000)
            wait_eval(f,"(phase)=>window.__omTempaReconstructionProbe().tubeProbe.phase_m>phase",arg=after["tubeProbe"]["phase_m"],timeout=120000,errors=errors)
            f.locator("#r12-stop").click(timeout=60000)
            assert f.evaluate("()=>!window.__omTempaReconstructionProbe().flowVisible&&!window.__omTempaReconstructionProbe().running")
            f.locator('[data-mode=system]').click(timeout=60000)
            # Borrow and restore a paused live flow clock. Use the real engine,
            # inspect every authored step and capture candidate/label evidence.
            f.locator("#main-play").click(timeout=60000)
            wait_eval(f,"()=>window.__omTempaReconstructionProbe().running&&window.__omTempaReconstructionProbe().tubeProbe.phase_m>0",timeout=120000,errors=errors)
            f.locator("#r12-pause").click(timeout=60000)
            saved=f.evaluate("()=>window.__omTempaReconstructionProbe()")
            f.locator("#tour-launch").click(timeout=60000)
            wait_eval(f,"()=>window.__omTempaTourProbe()?.playing===true",timeout=120000,errors=errors)
            assert f.locator("#tour-box").is_hidden()
            f.locator("#tour-play").click(timeout=60000)
            tour_evidence=[]
            for index,sec in enumerate([0,6,13,20,27,35,42]):
                f.locator("#tour-progress").evaluate("(e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));}",sec)
                wait_eval(f,"(i)=>window.__omTempaTourProbe()?.index===i",arg=index,timeout=120000,errors=errors)
                page.locator("#model").screenshot(path=str(OUT/f"{name}-tour-{index+1}.png"),timeout=120000,animations="disabled")
                shot=f.evaluate("()=>window.__omTempaTourProbe()")
                assert len(shot["candidates"])==16,shot
                if shot["label"]:
                    x,y,w,h=shot["label"]["rect"];sw,sh=shot["label"]["stage"]
                    assert x>=0 and y>=0 and x+w<=sw and y+h<=sh,shot
                tour_evidence.append(shot)
            f.locator("#tour-close").click(timeout=60000)
            restored=f.evaluate("()=>window.__omTempaReconstructionProbe()")
            assert restored["mode"]==saved["mode"] and restored["paused"]==saved["paused"]
            for key in ("tubeProbe","shellProbe"):
                assert restored[key]["phase_m"]==saved[key]["phase_m"],(saved,restored)
            assert f.locator("#tour-transport").is_hidden()
            (OUT/f"{name}-tour.json").write_text(json.dumps(tour_evidence,indent=2))
            f.locator("#r12-stop").click(timeout=60000)
        elif fallback:
            assert "Pencahayaan standar" in f.locator("#r12-instrument-strip small").text_content()
        else:
            for selector, mode in [('[data-mode=explore]', 'urai'), ('[data-mode=system]', 'potongan')]:
                f.locator(selector).click(timeout=60000)
                wait_eval(f, "(m)=>window.__omTempaReconstructionProbe().mode===m && window.__omTempaReconstructionProbe().triangles>1000", arg=mode, timeout=120000)
                assert f.evaluate("()=>window.__omTempaReconstructionProbe().framing.allInFrame")
            f.locator("#main-play").click(timeout=60000)
            wait_eval(f, "()=>{const p=window.__omTempaReconstructionProbe();return p.running&&p.flowVisible&&p.flowProbe.phase_m>0.001&&p.dischargeProbe.phase_m>0.001}", timeout=120000)
            f.locator("#r12-pause").click(timeout=60000)
            before=f.evaluate("()=>window.__omTempaReconstructionProbe()")
            time.sleep(.3)
            after=f.evaluate("()=>window.__omTempaReconstructionProbe()")
            assert before["paused"] and not after["running"] and before["spin"]==after["spin"]
            assert before["flowProbe"]["phase_m"]==after["flowProbe"]["phase_m"]
            assert before["dischargeProbe"]["phase_m"]==after["dischargeProbe"]["phase_m"]
            page.locator("#model").screenshot(path=str(OUT/f"{name}-cut-flow.png"), timeout=120000, animations="disabled")
            f.locator("#r12-pause").click(timeout=60000)
            wait_eval(f, "(phase)=>window.__omTempaReconstructionProbe().flowProbe.phase_m>phase", arg=after["flowProbe"]["phase_m"], timeout=120000)
            f.locator("#r12-stop").click(timeout=60000)
            stopped=f.evaluate("()=>window.__omTempaReconstructionProbe()")
            assert not stopped["running"] and not stopped["flowVisible"] and stopped["spin"]==0
            f.locator('[data-mode=system]').click(timeout=60000)
            wait_eval(f, "()=>window.__omTempaReconstructionProbe().mode==='rakitan'", timeout=120000)
        # Capture actual iframe output, not a generated illustration.
        page.locator("#model").screenshot(path=str(OUT/f"{name}.png"), timeout=120000, animations="disabled")
        assert not errors, errors
        (OUT/f"{name}.json").write_text(json.dumps({"probe":probe,"errors":errors,"qa":"technical smoke only; not independent OEM/visual approval"},indent=2))
        print("TEMPA_OWNER_VIEWER_PASS",name,probe["triangles"],probe["look"],flush=True)
    except Exception:
        (OUT/f"{name}-failure.json").write_text(json.dumps({"errors":errors,"status":f.locator("#status").text_content() if "f" in locals() and f.locator("#status").count() else None,"htmlBytes":len(html.encode("utf8"))},indent=2))
        raise
    finally:
        ctx.close()

with sync_playwright() as pw:
    opts = {"headless":True,"args":["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--disable-dev-shm-usage"]}
    if os.environ.get("TEMPA_CHROME"):
        opts["executable_path"]=os.environ["TEMPA_CHROME"]
    browser=pw.chromium.launch(**opts)
    try:
        run(browser, 1180, 720, "full")
        run(browser, 390, 844, "lite")
        run(browser, 800, 600, "lite", True)
        run(browser, 1180, 720, "full", shell=True)
        run(browser, 390, 844, "lite", shell=True)
    finally:
        browser.close()
