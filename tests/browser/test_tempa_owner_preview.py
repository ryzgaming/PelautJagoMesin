"""Render smoke test of the actual sandboxed owner viewer and baked public Tempa pack.
Not a private R04/auth test or independent OEM/visual QA.
Requires npm run build with the Tempa bake enabled and Playwright Chromium.
"""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / ".agents/skills/tempa/scripts/out/qa/owner-preview-smoke"
OUT.mkdir(parents=True, exist_ok=True)

def probe(frame):
    return frame.evaluate("()=>window.__omTempaReconstructionProbe?.()||null")

def run(p, name, width, height, mobile, fallback=False):
    with tempfile.TemporaryDirectory(prefix="om-tempa-preview-") as work:
        file = Path(work) / "viewer.html"
        subprocess.run(["node", "tests/browser/tempa-owner-fixture.mjs", str(file),
                        "lite" if mobile else "full"], cwd=ROOT, check=True)
        html = file.read_text(encoding="utf8")
        if fallback:
            # Force only the optional presentation stage to fail. Keep actual
            # baked mesh, constructor, material and WebGL rendering intact.
            html = html.replace("root.TempaStage={floorTextures,environment,layout,shadowEligible,supportsWebGL,create};",
                                "root.TempaStage={floorTextures,environment,layout,shadowEligible,supportsWebGL,create(){throw Error('fixture stage failure')}};")
            assert "fixture stage failure" in html
        browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage",
                                      "--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        try:
            page = browser.new_page(viewport={"width": width, "height": height},
                                    is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.route("**/*", lambda route: route.abort())
            page.set_content('<style>html,body{margin:0;height:100%}iframe{width:100%;height:100%;border:0;display:block}</style><iframe id="model" sandbox="allow-scripts"></iframe>')
            page.evaluate("h=>document.querySelector('iframe').srcdoc=h", html)
            frame = page.frame_locator("#model")
            page.wait_for_function("""()=>{const f=document.querySelector('iframe');return !!f}""")
            # Opaque sandbox: inspect via Playwright frame, not parent contentDocument.
            f = page.frames[1]
            f.wait_for_function("""()=>window.__omTempaReconstructionProbe?.().renderedFrames>0 ||
                 document.querySelector('#status')?.textContent.startsWith('Model belum dapat dibuka')""", timeout=180000)
            initial = probe(f)
            status = f.locator("#status").text_content()
            assert initial and initial["renderedFrames"] > 0 and initial["triangles"] > 0, (name, status, errors, initial)
            assert initial["renderer"] == "WebGL" and initial["mode"] == "rakitan", initial
            assert initial["look"]["active"] is not fallback, initial
            assert f.evaluate("()=>THREE.REVISION") == "128"
            assert not errors, (name, errors)
            page.screenshot(path=str(OUT/f"{name}-rakitan.png"), timeout=120000, animations="disabled")
            cases = [initial]
            if not fallback:
                for mode, selector in [("urai", "[data-mode=explore]"), ("rakitan", "[data-mode=explore]"), ("potongan", "[data-mode=system]")]:
                    prev = probe(f)["renderedFrames"]
                    frame.locator(selector).click()
                    f.wait_for_function("([m,n])=>{const q=window.__omTempaReconstructionProbe();return q.lastRenderedMode===m&&q.renderedFrames>n}",
                                        arg=[mode, prev], timeout=120000)
                    q = probe(f)
                    assert q["triangles"]>0 and q["look"]["active"], (name,q)
                    cases.append(q)
                    if mode != "rakitan":
                        page.screenshot(path=str(OUT/f"{name}-{mode}.png"), timeout=120000, animations="disabled")
            assert not errors, (name, errors)
            (OUT/f"{name}.json").write_text(json.dumps({"fixture":"public SDF owner viewer sandbox","cases":cases,"errors":errors,"visualQA":"UNVERIFIED"},indent=2))
            print("TEMPA_OWNER_VIEWER_PASS", name, initial["triangles"], flush=True)
        finally:
            browser.close()

with sync_playwright() as p:
    run(p,"desktop",1100,700,False)
    run(p,"hp",390,844,True)
    run(p,"stage-fallback",800,600,False,True)
