#!/usr/bin/env python3
"""Regression: generated Shinko and Shell & Tube meshes in the production iframe and r128 WebGL.
No private R04 payloads, credentials, external CDN or database changes.
A legacy slot replaces the global flow API as in the private payload. Tempa model, shader,
composer, shell, controls and WebGL renderer are executed.
"""
import io
import json
from PIL import Image, ImageChops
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
// Reproduce the live R12 namespace collision after Tempa has loaded.
// The reconstruction must keep its own clock even when legacy scripts run.
libs[10]='window.OrangMesinFlow={create(){throw Error("Reconstruction used legacy flow")}};';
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


def pixel_difference(a, b):
    """Max absolute RGB-channel difference, not a perceptual/OEM pass metric."""
    left = Image.open(io.BytesIO(a)).convert("RGB")
    right = Image.open(io.BytesIO(b)).convert("RGB")
    assert left.size == right.size
    diff = ImageChops.difference(left, right)
    r, g, b = diff.split()
    peak = ImageChops.lighter(ImageChops.lighter(r, g), b)
    hist = peak.histogram()
    return {"size": list(left.size), "changed_gt_0": sum(hist[1:]),
            "changed_gt_8": sum(hist[9:]), "changed_gt_24": sum(hist[25:]),
            "max_channel_delta": max(i for i, n in enumerate(hist) if n),
            "bounds": peak.getbbox()}


def capture_flow_pixels(page, frame, name, index, info):
    # Diagnostic only: compare identical paused poses with the existing effect
    # group drawn/not drawn. Never modify production shader, route or clock.
    toggle = frame.locator("#tour-label-switch")
    assert toggle.get_attribute("aria-pressed") == "true"
    toggle.click(timeout=60000)
    wait_eval(frame, "()=>!window.__omTempaTourProbe().label", timeout=120000)
    stage = frame.locator("#stage")
    opts = {"timeout": 120000, "animations": "disabled"}
    stem = f"{name}-tour-{index+1}-flow"
    on = stage.screenshot(path=str(OUT/(stem+"-on.png")), **opts)
    # Toggle the group's visibility only inside this smoke fixture. The existing
    # label control requests a real render without changing the camera or clock.
    # Keep labels off in captured images; verify that a new render occurred via
    # triangle count, not a sleep or the visibility flag alone.
    full = info["rendered"]["triangles"]
    before = frame.evaluate("()=>window.__omTempaReconstructionProbe()")
    try:
        frame.evaluate("()=>{window.__flow.group.visible=false}")
        toggle.click(timeout=60000)
        wait_eval(frame, "(n)=>window.__omTempaTourProbe().rendered.triangles<n",
                  arg=full, timeout=120000)
        toggle.click(timeout=60000)
        wait_eval(frame, "()=>!window.__omTempaTourProbe().label", timeout=120000)
        off = stage.screenshot(path=str(OUT/(stem+"-off.png")), **opts)
    finally:
        frame.evaluate("()=>{window.__flow.group.visible=true}")
        # A real render after restoring, with the same label state as on/off.
        toggle.click(timeout=60000)
        wait_eval(frame, "(n)=>window.__omTempaTourProbe().rendered.triangles===n",
                  arg=full, timeout=120000)
        toggle.click(timeout=60000)
        wait_eval(frame, "()=>!window.__omTempaTourProbe().label", timeout=120000)
    again = stage.screenshot(path=str(OUT/(stem+"-restored.png")), **opts)
    after = frame.evaluate("()=>window.__omTempaReconstructionProbe()")
    assert before["paused"] and after["paused"] and before["spin"] == after["spin"]
    for key in ("flowProbe", "dischargeProbe"):
        assert before[key]["phase_m"] == after[key]["phase_m"]
    pose = frame.evaluate("()=>window.__omTempaTourProbe()")
    assert pose["rendered"]["elapsed"] == info["rendered"]["elapsed"]
    assert pose["rendered"]["index"] == index
    result = {"step": info["step"], "flow_on_off": pixel_difference(on, off),
              "repeat_noise_on_on": pixel_difference(on, again),
              "qa": "diagnostic only; not a contrast, direction, or OEM pass"}
    (OUT/(stem+".json")).write_text(json.dumps(result, indent=2))
    # Require a visible signal above the repeat capture noise on the same pose.
    assert result["flow_on_off"]["changed_gt_8"] > result["repeat_noise_on_on"]["changed_gt_8"], result
    toggle.click(timeout=60000)
    print("TEMPA_FLOW_PIXELS", name, json.dumps(result), flush=True)


def assert_tour_viewport(frame, errors):
    # Geometry checks must precede clicks/screenshots, which can scroll an
    # off-screen control into view and conceal an overflowing iframe layout.
    wait_eval(frame, "()=>{const p=window.__omTempaTourProbe(),s=document.querySelector('#stage');return p?.rendered?.stage[0]===s.clientWidth&&p.rendered.stage[1]===s.clientHeight}", timeout=120000, errors=errors)
    layout = frame.evaluate("""()=>{
      const root=document.querySelector('#simroot');
      const selectors=['.topbar','#stage','.studio-footer','#tour-view-row','#tour-transport','#tour-progress','#tour-prev','#tour-play','#tour-next','#tour-close','#tour-details-toggle','#tour-label-switch','#r12-xray',...Array.from(document.querySelectorAll('#tour-view-controls button'),e=>'[data-tour-view="'+e.dataset.tourView+'"]')];
      if(!document.querySelector('#tour-box').hidden)selectors.push('#tour-box');
      return {width:innerWidth,height:innerHeight,scrollTop:root.scrollTop,scrollHeight:root.scrollHeight,clientHeight:root.clientHeight,
        rects:Object.fromEntries(selectors.map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [s,{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}]}))};
    }""")
    assert layout["scrollTop"] == 0 and layout["scrollHeight"] <= layout["clientHeight"] + 1, layout
    for selector, rect in layout["rects"].items():
        assert rect["width"] > 0 and rect["height"] > 0, (selector, layout)
        assert rect["x"] >= -1 and rect["y"] >= -1 and rect["right"] <= layout["width"] + 1 and rect["bottom"] <= layout["height"] + 1, (selector, layout)
    stage = layout["rects"]["#stage"]
    assert stage["height"] >= 100 and stage["bottom"] <= layout["rects"][".studio-footer"]["y"] + 1, layout
    if "#tour-box" in layout["rects"]:
        assert stage["right"] <= layout["rects"]["#tour-box"]["x"] + 1, layout
    return layout


def capture_landscape_controls(page, frame, name, errors):
    original = page.viewport_size
    if original["width"] <= original["height"] or original["height"] > 550:
        return
    evidence = {"full": assert_tour_viewport(frame, errors)}
    # The owner page's own header reduces a 390 px phone viewport to about
    # 300 px of iframe height. Exercise that real constraint in the same tour.
    page.set_viewport_size({"width": original["width"], "height": 300})
    try:
        evidence["compact"] = assert_tour_viewport(frame, errors)
        frame.locator("#tour-details-toggle").click(timeout=60000)
        evidence["compact_details"] = assert_tour_viewport(frame, errors)
        page.locator("#model").screenshot(path=str(OUT/f"{name}-compact-details.png"), timeout=120000, animations="disabled")
        frame.locator("#tour-details-toggle").click(timeout=60000)
        evidence["compact_closed"] = assert_tour_viewport(frame, errors)
    finally:
        page.set_viewport_size(original)
    evidence["restored"] = assert_tour_viewport(frame, errors)
    (OUT/f"{name}-viewport-controls.json").write_text(json.dumps(evidence, indent=2))


def capture_automatic_transition(page, frame, name, errors):
    # Both authored tours start with a six-second step. Seek through the UI,
    # then let the real clock cross the boundary; do not set engine state.
    frame.locator("#tour-progress").evaluate("(e)=>{e.value='5.5';e.dispatchEvent(new Event('input',{bubbles:true}));}")
    wait_eval(frame, "()=>{const p=window.__omTempaTourProbe();return p?.index===0&&p.rendered?.index===0&&p.rendered.elapsed===5.5&&!p.rendered.playing&&p.rendered.triangles>1000}", timeout=120000, errors=errors)
    before = frame.evaluate("()=>window.__omTempaTourProbe()")
    frame.locator("#tour-play").click(timeout=60000)
    wait_eval(frame, "()=>{const p=window.__omTempaTourProbe();return p?.index===1&&p.rendered?.index===1&&p.rendered.elapsed>=6&&p.rendered.playing&&p.rendered.triangles>1000}", timeout=120000, errors=errors)
    playing = frame.evaluate("()=>window.__omTempaTourProbe()")
    frame.locator("#tour-play").click(timeout=60000)
    wait_eval(frame, "()=>{const p=window.__omTempaTourProbe();return p?.index===1&&p.rendered?.index===1&&p.rendered.elapsed>=6&&!p.rendered.playing&&p.rendered.triangles>1000}", timeout=120000, errors=errors)
    paused = frame.evaluate("()=>window.__omTempaTourProbe()")
    assert paused["step"] != before["step"] and paused["view"] == "detail", paused
    assert len(paused["candidates"]) == 16, paused
    page.locator("#model").screenshot(path=str(OUT/f"{name}-automatic-1-to-2.png"), timeout=120000, animations="disabled")
    (OUT/f"{name}-automatic-1-to-2.json").write_text(json.dumps({"before":before,"playing":playing,"paused":paused}, indent=2))
    # The caller still exits this same tour and verifies its original saved
    # live clock. No second launch or replacement snapshot hides restore bugs.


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
    mobile = min(width, height) < 500
    ctx = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    page.route("**/*", lambda r:r.abort())
    try:
        # Match the real Alur host: without a parent viewport meta, mobile Chromium
        # lays out the iframe at 980 CSS px even with a 390 px device viewport.
        page.set_content('<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body{margin:0;height:100%;width:100%}iframe{border:0;width:100%;height:100%;display:block}</style><iframe id="model" sandbox="allow-scripts"></iframe>')
        page.evaluate('h=>document.querySelector("#model").srcdoc=h', html)
        f = page.frames[1]
        wait_eval(f, "()=>typeof window.__omTempaReconstructionProbe==='function'", timeout=180000, errors=errors)
        wait_eval(f, "()=>window.__omTempaReconstructionProbe().triangles>1000", timeout=120000)
        layout = f.evaluate("()=>({width:innerWidth,height:innerHeight,stageWidth:document.querySelector('#stage').clientWidth,stageHeight:document.querySelector('#stage').clientHeight})")
        assert page.evaluate("()=>innerWidth")==width, layout
        assert layout["width"]==width and layout["height"]==height, layout
        assert 0<layout["stageWidth"]<=width and 0<layout["stageHeight"]<=height, layout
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
            # The Alur fixture consists of one viewport-filling iframe. With
            # software WebGL, locator.screenshot can wait indefinitely for the
            # iframe element to be stable after the two flow clocks are paused.
            # Capture the same real pixels from the host viewport, but first
            # assert that the iframe fills it, so a blank host cannot pass QA.
            iframe_rect = page.evaluate("""() => {
                const box = document.querySelector('#model').getBoundingClientRect();
                return {x: box.x, y: box.y, width: box.width, height: box.height};
            }""")
            assert all(abs(iframe_rect[key] - expected) <= 1 for key, expected in (
                ("x", 0), ("y", 0), ("width", width), ("height", height)
            )), iframe_rect
            shot_path = OUT/f"{name}-both-circuits.png"
            page.screenshot(path=str(shot_path), timeout=120000,
                            animations="disabled", full_page=False)
            with Image.open(shot_path) as captured:
                assert captured.size == (width, height), captured.size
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
                wait_eval(f,"([i,sec])=>{const p=window.__omTempaTourProbe();return p?.index===i&&p.rendered?.index===i&&p.rendered.elapsed===sec&&!p.rendered.playing&&p.rendered.triangles>1000}",arg=[index,sec],timeout=120000,errors=errors)
                page.locator("#model").screenshot(path=str(OUT/f"{name}-tour-{index+1}.png"),timeout=120000,animations="disabled")
                shot=f.evaluate("()=>window.__omTempaTourProbe()")
                assert len(shot["candidates"])==16,shot
                if shot["label"]:
                    x,y,w,h=shot["label"]["rect"];sw,sh=shot["label"]["stage"]
                    assert x>=0 and y>=0 and x+w<=sw and y+h<=sh,shot
                tour_evidence.append(shot)
            capture_automatic_transition(page, f, name, errors)
            capture_landscape_controls(page, f, name, errors)
            f.locator("#tour-close").click(timeout=60000)
            restored=f.evaluate("()=>window.__omTempaReconstructionProbe()")
            assert restored["mode"]==saved["mode"] and restored["paused"]==saved["paused"]
            for key in ("tubeProbe","shellProbe"):
                assert restored[key]["phase_m"]==saved[key]["phase_m"],(saved,restored)
            assert f.locator("#tour-transport").is_hidden()
            (OUT/f"{name}-tour.json").write_text(json.dumps(tour_evidence,indent=2))
            f.locator("#r12-stop").click(timeout=60000)
        else:
            assert f.locator("#r12-xray").is_visible()
            def set_xray(value):
                f.locator("#r12-xray").evaluate("(e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}", value)
                wait_eval(f, "(v)=>window.__omTempaReconstructionProbe().xray.amount===v", arg=value, timeout=120000)
            assert probe["xray"]["amount"]==0 and probe["xray"]["impeller"]==1
            assert probe["xray"]["impellerVisible"] is False,probe
            # First START must reveal both installation links without a prior mode change.
            assert probe["mode"]=="rakitan"
            f.locator("#main-play").click(timeout=60000)
            wait_eval(f, "()=>{const p=window.__omTempaReconstructionProbe();return p.mode==='potongan'&&p.running&&p.spin>0&&p.flowVisible&&p.flowProbe.phase_m>0&&p.dischargeProbe.phase_m>0}", timeout=120000)
            f.locator("#r12-stop").click(timeout=60000)
            f.locator('[data-mode=system]').click(timeout=60000)
            set_xray(70)
            ghost=f.evaluate("()=>window.__omTempaReconstructionProbe().xray")
            assert len(ghost["shells"])==6 and all(abs(v-.384)<1e-6 for v in ghost["shells"].values()),ghost
            assert ghost["impeller"]==1 and ghost["impellerVisible"] is True,ghost
            page.locator("#model").screenshot(path=str(OUT/f"{name}-xray-70.png"), timeout=120000, animations="disabled")
            # Verify the existing installation effect follows X-ray without resetting
            # the shared clock. No new route, medium or visual contrast claim.
            assert not f.evaluate("()=>window.__omTempaReconstructionProbe().flowVisible")
            f.locator("#main-play").click(timeout=60000)
            wait_eval(f, "()=>{const p=window.__omTempaReconstructionProbe();return p.running&&p.flowVisible&&p.flowProbe.phase_m>0.001&&p.dischargeProbe.phase_m>0.001}", timeout=120000)
            f.locator("#r12-pause").click(timeout=60000)
            xray_paused=f.evaluate("()=>window.__omTempaReconstructionProbe()")
            assert xray_paused["paused"] and xray_paused["flowVisible"]
            page.locator("#model").screenshot(path=str(OUT/f"{name}-xray-flow-70.png"), timeout=120000, animations="disabled")
            set_xray(0)
            assert not f.evaluate("()=>window.__omTempaReconstructionProbe().flowVisible")
            set_xray(70)
            xray_restored=f.evaluate("()=>window.__omTempaReconstructionProbe()")
            assert xray_restored["flowVisible"] and xray_restored["paused"]
            for key in ("flowProbe","dischargeProbe"):
                assert xray_restored[key]["phase_m"]==xray_paused[key]["phase_m"]
            f.locator("#r12-stop").click(timeout=60000)
            assert not f.evaluate("()=>window.__omTempaReconstructionProbe().flowVisible")
            if fallback:
                set_xray(0)
                assert f.evaluate("()=>window.__omTempaReconstructionProbe().xray.impellerVisible") is False
                assert "Pencahayaan standar" in f.locator("#r12-instrument-strip small").text_content()
            else:
                for selector, mode in [('[data-mode=explore]', 'urai'), ('[data-mode=system]', 'potongan')]:
                    f.locator(selector).click(timeout=60000)
                    wait_eval(f, "(m)=>window.__omTempaReconstructionProbe().mode===m && window.__omTempaReconstructionProbe().triangles>1000", arg=mode, timeout=120000)
                    assert f.evaluate("()=>window.__omTempaReconstructionProbe().framing.allInFrame")
                    assert f.evaluate("()=>window.__omTempaReconstructionProbe().xray.amount") == 70
                    assert f.evaluate("()=>window.__omTempaReconstructionProbe().xray.impellerVisible") is True
                set_xray(0)
                assert all(v==1 for v in f.evaluate("()=>window.__omTempaReconstructionProbe().xray.shells").values())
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
                # Same actual iframe: shared transport and geometry-aware tour.
                f.locator("#main-play").click(timeout=60000)
                wait_eval(f, "()=>window.__omTempaReconstructionProbe().spin>0.01", timeout=120000)
                f.locator("#r12-pause").click(timeout=60000)
                # Return to assembled view to verify X-ray and tour restoration.
                f.locator('[data-mode=system]').click(timeout=60000)
                set_xray(35)
                saved=f.evaluate("()=>window.__omTempaReconstructionProbe()")
                assert saved["paused"] and saved["spin"]>0 and saved["flowVisible"]
                f.locator("#tour-launch").click(timeout=60000)
                wait_eval(f, "()=>window.__omTempaTourProbe()?.candidates.length===16", timeout=120000)
                f.locator("#tour-play").click(timeout=60000)
                assert f.locator("#r12-xray").is_visible()
                set_xray(0)
                for i in range(6):
                    f.locator("#tour-progress").evaluate("(e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));}", i*6+2)
                    wait_eval(f, "(i)=>{const p=window.__omTempaTourProbe();return p?.index===i&&p.rendered?.index===i&&p.rendered.elapsed===i*6+2&&!p.rendered.playing&&p.rendered.triangles>1000}", arg=i, timeout=120000)
                    info=f.evaluate("()=>window.__omTempaTourProbe()")
                    assert len(info["candidates"])==16 and info["qa"]=="UNVERIFIED",info
                    assert 0<info["rendered"]["stage"][0]<=width and 0<info["rendered"]["stage"][1]<=height,info
                    if info["selected"]:
                        choice=info["selected"]
                        picked=next(c for c in info["candidates"] if all(c[k]==choice[k] for k in ("az","el","zoom")))
                        assert not picked["cameraInside"],picked
                    if info["label"]:
                        label=info["label"]
                        assert label["leaderLength"]>=49 and label["copy"] and len(label["copy"])<=84, label
                        if i in (2,5):
                            assert label["anchorKind"]=="route",label
                            assert label["route"]==("suction_demo" if i==2 else "discharge_demo"),label
                    page.locator("#model").screenshot(path=str(OUT/f"{name}-tour-{i+1}.png"), timeout=120000, animations="disabled")
                    (OUT/f"{name}-tour-{i+1}.json").write_text(json.dumps(info,indent=2))
                    if i in (2,5):
                        capture_flow_pixels(page, f, name, i, info)
                capture_automatic_transition(page, f, name, errors)
                capture_landscape_controls(page, f, name, errors)
                f.locator("#tour-close").click(timeout=60000)
                assert f.evaluate("()=>window.__omTempaTourProbe()===null")
                restored=f.evaluate("()=>window.__omTempaReconstructionProbe()")
                assert restored["mode"]==saved["mode"] and restored["spin"]==saved["spin"] and restored["running"]==saved["running"]
                assert restored["paused"]==saved["paused"] and restored["flowVisible"]==saved["flowVisible"]
                assert restored["xray"]==saved["xray"] and restored["xray"]["impellerVisible"] is True
                set_xray(0)
                assert not f.evaluate("()=>window.__omTempaReconstructionProbe().flowVisible")
                assert f.evaluate("()=>window.__omTempaReconstructionProbe().xray.impellerVisible") is False
                assert restored["flowProbe"]["phase_m"]==saved["flowProbe"]["phase_m"]
                assert restored["dischargeProbe"]["phase_m"]==saved["dischargeProbe"]["phase_m"]
                f.locator("#r12-stop").click(timeout=60000)
        if fallback:
            f.locator("#tour-launch").click(timeout=60000)
            wait_eval(f, "()=>window.__omTempaTourProbe()?.rendered?.triangles>1000", timeout=120000)
            f.locator("#tour-progress").evaluate("(e)=>{e.value='14';e.dispatchEvent(new Event('input',{bubbles:true}));}")
            wait_eval(f, "()=>{const p=window.__omTempaTourProbe();return p?.rendered?.index===2&&p.rendered.elapsed===14&&!p.rendered.playing}", timeout=120000)
            page.locator("#model").screenshot(path=str(OUT/f"{name}-tour-3.png"), timeout=120000, animations="disabled")
            (OUT/f"{name}-tour-3.json").write_text(json.dumps(f.evaluate("()=>window.__omTempaTourProbe()"),indent=2))
            f.locator("#tour-close").click(timeout=60000)
            assert f.evaluate("()=>window.__omTempaTourProbe()===null")
        # Capture actual iframe output, not a generated illustration.
        page.locator("#model").screenshot(path=str(OUT/f"{name}.png"), timeout=120000, animations="disabled")
        assert not errors, errors
        (OUT/f"{name}.json").write_text(json.dumps({"probe":probe,"layout":layout,"errors":errors,"qa":"technical smoke only; not independent OEM/visual approval"},indent=2))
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
        run(browser, 844, 390, "lite")
        run(browser, 800, 600, "lite", True)
        run(browser, 1180, 720, "full", shell=True)
        run(browser, 390, 844, "lite", shell=True)
        run(browser, 844, 390, "lite", shell=True)
    finally:
        browser.close()
