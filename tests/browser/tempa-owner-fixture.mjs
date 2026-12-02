// Compose the actual owner viewer shell around a PUBLIC baked Tempa model.
 // No private R04 GLB, credentials, or alternate UI. Unused R04-only libraries
 // are deliberately empty because reconstruction boot returns before R04 parsing.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {transformSync} from 'esbuild';
const out=process.argv[2],variant=process.argv[3]||'full';
assert(out&&['full','lite'].includes(variant));
const dir='apps/alur-workflow/src/features/publisher/review-runtime/';
const t='.agents/skills/tempa/scripts/';
const read=p=>fs.readFileSync(p,'utf8');
const p=JSON.parse(read('.agents/skills/tempa/references/preset-material.json'));
const name='shinko_gj_80_25'+(variant==='lite'?'-lite':'')+'.json';
const manifest=JSON.parse(read('dist/alur/tempa/shinko/manifest.json'));
assert.equal(manifest.packs[variant].name,name);
const bytes=fs.readFileSync('dist/alur/tempa/shinko/'+name);
const {createHash}=await import('node:crypto');
assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.packs[variant].sha256);
const pack=JSON.parse(bytes);
const slots=Array.from({length:13},()=>'<script>/* R04-only, not used in this fixture */</script>');
slots[0]='<script type="application/json" id="payload">'+JSON.stringify({id:'shinko-gj-sim',catalog:{parts:[]}})+'</script>';
for(const [i,path] of [[1,'dist/assets/three.min.js'],[2,'dist/assets/OrbitControls.js'],[3,'node_modules/three/examples/js/environments/RoomEnvironment.js']])slots[i]='<script>'+read(path)+'</script>';
const libs=[t+'tempa-material.js',t+'contact-ao.js',t+'tempa-stage.js',t+'tempa-casting.js',t+'tempa-model.js',t+'mesin/shinko_gj_80_25.js',dir+'tempa-reconstruction.js'].map(read).join('\n');
const mod={exports:{}};
new Function('module','exports',transformSync(read(dir+'assemble.ts'),{loader:'ts',format:'cjs'}).code)(mod,mod.exports);
const html=mod.exports.assembleReview('shinko-gj-sim',slots.join(''),read(dir+'viewer.html'),JSON.parse(read(dir+'tours.json')),{source:libs,presets:p.preset,environment:p.lingkungan,reconstruction:pack});
fs.writeFileSync(out,html);
