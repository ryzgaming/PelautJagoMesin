const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');const root='/workspace/sites/hatlapa-v150-workspace/dist/';
for(const mode of ['missing','webgl']){
 const dom=new JSDOM(fs.readFileSync(root+'hatlapa.html','utf8'),{url:'https://hatlapa.test/hatlapa.html',runScripts:'outside-only'}),w=dom.window;
 w.PV_STANDALONE=true;if(mode==='webgl')w.THREE={OrbitControls:function(){},WebGLRenderer:function(){throw Error('No WebGL');}};
 w.eval(fs.readFileSync(root+'assets/viewer-shell.js','utf8'));w.eval(fs.readFileSync(root+'assets/hatlapa.js','utf8'));
 assert(!w.document.getElementById('error').hidden);assert(w.document.querySelector('.fallback-model'));assert(w.document.getElementById('bSpin').disabled);assert(w.document.querySelector('#learnMore a').href.endsWith('referensi.html'));w.close();
}
console.log('PASS: missing library and unavailable WebGL show static model, disable 3D controls, preserve references.');
