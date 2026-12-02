"""Render smoke test of the actual sandboxed owner viewer and baked public Tempa pack.
Not a private R04/auth test or independent OEM/visual QA.
Requires npm run build with the Tempa bake enabled and Playwright Chromium.
"""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / ".agents/skills/tempa/scripts/out/qa/owner-preview-smoke"
OUT.mkdir(parents=True, exist_ok=True)

def probe(frame):
    return frame.evaluate("()=>window.__omTempaReconstructionProbe?.()||null")

def wait_until(frame, condition, timeout, label):
    # Poll via Playwright's direct CDP evaluation, not wait_for_function's
    # string evaluator. Keep the actual viewer CSP (no unsafe-eval).
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        q = probe(frame)
        status = frame.locator("#status").text_content(timeout=5000)
        if status and status.startswith("Model belum dapat dibuka"):
            raise AssertionError((label, status, q))
        if q and condition(q):
            return q
        time.sleep(0.25)
    raise AssertionError((label, "render timeout", probe(frame)))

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
            initial = wait_until(f, lambda q: q["renderedFrames"] > 0, 180, name)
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
                    q = wait_until(f, lambda q: q["lastRenderedMode"] == mode and q["renderedFrames"] > prev, 120, name + ":" + mode)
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
