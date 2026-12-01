"""Exercise the actual fullscreen helper and CSS in Chromium with an opaque fixture iframe.
Pass transpiled ES module and CSS paths. The full authenticated Alur page is a separate test.
"""
import json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
helper=Path(sys.argv[1]).read_text();css=Path(sys.argv[2]).read_text()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1100,'height':760});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<style>body{margin:0}'+css+'</style><main class="publisher-studio"><section class="candidate-review"><div><button id="toggle">Layar penuh</button></div><iframe sandbox="allow-scripts" srcdoc="&lt;script&gt;window.n=Date.now();parent.postMessage({ready:true,n},\'*\')&lt;/script&gt;&lt;p&gt;Private fixture&lt;/p&gt;" ></iframe></section></main>')
 page.add_script_tag(type='module',content=helper+'''
 const host=document.querySelector('.candidate-review'),frame=host.querySelector('iframe');
 window.initialFrame=frame;window.result='';
 document.querySelector('#toggle').onclick=async()=>{if(document.fullscreenElement===host){await leaveCandidateFullscreen(host);window.result='closed';return;}if(host.classList.contains('is-expanded')){host.classList.remove('is-expanded');window.result='closed';return;}const ok=await enterCandidateFullscreen(host);if(!ok)host.classList.add('is-expanded');window.result=ok?'native':'fallback';};window.ready=true;
 ''');page.wait_for_function('window.ready')
 page.locator('#toggle').click();page.wait_for_function('result==="native"||result==="fallback"');first=page.evaluate('result');assert page.evaluate('initialFrame===document.querySelector("iframe")');assert page.evaluate('()=>{const r=document.querySelector(".candidate-review").getBoundingClientRect();return r.width>=innerWidth-2&&r.height>=innerHeight-2}')
 page.locator('#toggle').click();page.wait_for_function('result==="closed"');assert page.evaluate('!document.fullscreenElement&&!document.querySelector(".candidate-review").classList.contains("is-expanded")')
 page.evaluate('()=>{document.querySelector(".candidate-review").requestFullscreen=()=>Promise.reject(new Error("denied fixture"))}');page.locator('#toggle').click();page.wait_for_function('result==="fallback"');assert page.evaluate('initialFrame===document.querySelector("iframe")');assert page.evaluate('document.querySelector(".candidate-review").getBoundingClientRect().height>=innerHeight-2');page.locator('#toggle').click();page.wait_for_function('result==="closed"');assert not errors,errors
 print(json.dumps({'scope':'ACTUAL_HELPER_AND_CSS_CHROMIUM_FIXTURE','initial_mode':first,'forced_denial_fallback':True,'iframe_identity_preserved':True,'exit':True,'page_errors':errors,'authenticated_parent_ui':'UNVERIFIED'}));browser.close()
