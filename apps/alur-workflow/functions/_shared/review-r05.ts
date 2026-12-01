import {modelSource} from './review-r05-model.ts';
function once(h:string,a:string,b:string){if(h.split(a).length!==2)throw Error('Kontrak R04 berubah: '+a.slice(0,60));return h.replace(a,()=>b);}
const css=`<style id="r05-css">
#cut-panel{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);width:min(95%,480px);padding:12px 16px;background:#152526f5;border:1px solid #57766d;border-radius:12px;z-index:15;color:#dcebe5;box-shadow:0 8px 24px #0008}#cut-panel[hidden]{display:none}#cut-panel .row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#cut-panel select{width:auto;flex:1;min-width:85px}#cut-panel input{width:100%}#cut-panel small{display:block;font-size:.74rem;color:#a9c4bc;margin:.4rem 0}#cut-panel button{min-height:36px}#cut-panel label{font-size:.8rem}#cut-panel output{float:right}#detail-summary{display:block;margin:.4rem 0;color:#9cbab3;font-size:.8rem}.r05-tree{display:grid;gap:4px;max-height:30vh;overflow:auto}.r05-tree button{display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;min-height:40px;font-size:.82rem}.r05-crumb{display:flex;gap:4px;flex-wrap:wrap;margin:.4rem 0}.r05-crumb button{font-size:.73rem;padding:6px;min-height:32px}.r05-meta{font-size:.76rem;color:#bed3cb;overflow-wrap:anywhere}.r05-tree small{white-space:nowrap}#render-kind{font-size:.72rem;color:#9cbab3}#r05-inspect-note{color:#c8d2bd;font-size:.75rem}.studio-dock{max-width:100%;flex-wrap:wrap!important}.studio-dock button{flex:1;min-width:0}.studio-dock #cut-toggle{font-size:.76rem}@media(max-width:720px){#cut-panel{bottom:10px;padding:10px}#cut-panel .row{gap:6px}.r05-tree{max-height:22vh}}
</style>`;
const tree=String.raw`
  const parents=new Map(),children=new Map(parts.map(p=>[p,[]]));
  for(const p of parts){let o=objects.get(p.node)?.parent;while(o&&!owners.has(o))o=o.parent;const a=p.logicalParent?catalog.get(p.logicalParent):o?owners.get(o):null;parents.set(p,a);if(a)children.get(a).push(p);}
  const roots=parts.filter(p=>!parents.get(p));
  function navigatePart(p){closeAssembly();resetOffsets();spread=0;$('search').value='';if(p){panelCamera=snapshotCamera();solo=p;choose(p);focus(p);$('restore-focus').hidden=false;}else choose(null);}
  function treeDetail(p,el){if(!p)return;
    const nav=element('nav','','r05-crumb'),anc=[];for(let a=parents.get(p);a;a=parents.get(a))anc.unshift(a);
    for(const [label,part] of [['Mesin',null],...anc.map(a=>[a.label,a])]){const b=element('button',label);b.type='button';b.onclick=()=>navigatePart(part);nav.append(b);}nav.append(element('span',p.label));el.prepend(nav);
    el.append(element('p','ID: '+p.node+' · Posisi: '+(p.catalogPosition??'belum terisi')+' · PN: '+(p.partNumber??'belum terisi')+' · Qty: '+(p.modelQuantity??p.quantity??'belum terisi'),'r05-meta'));
    const kids=children.get(p);if(kids.length){el.append(element('strong','Subkomponen ('+kids.length+')'));const row=element('div','','r05-tree');for(const k of kids){const b=element('button',k.label);b.type='button';b.dataset.detailChild=k.node;const count=children.get(k).length;if(count)b.append(element('small',count+' anak ›'));b.onclick=()=>navigatePart(k);row.append(b);}el.append(row);}else el.append(element('p','Tidak ada anak terdaftar; bukan bukti seluruh bagian OEM telah lengkap.','quiet'));
  }
  $('detail-summary').textContent=parts.length+' pilihan model · '+r05.newIds.length+' node inspeksi R05 (termasuk kelompok dan fitur)';
`;
const cut=String.raw`
  const cutPlane=new T.Plane(),cutState={enabled:false,axis:'z',side:-1,percent:50,scope:'machine'};
  renderer.localClippingEnabled=true;
  function updateCut(){
    let box=bounds;if(cutState.scope==='part'&&selected){box=new T.Box3();root.updateMatrixWorld(true);for(const e of meshes)if(matches(e,selected)){if(!e.o.geometry.boundingBox)e.o.geometry.computeBoundingBox();box.union(e.o.geometry.boundingBox.clone().applyMatrix4(e.o.matrixWorld));}if(box.isEmpty())box=bounds;}
    const axis=cutState.axis,point=box.min[axis]+(box.max[axis]-box.min[axis])*cutState.percent/100;
    cutPlane.normal.set(0,0,0);cutPlane.normal[axis]=cutState.side;cutPlane.constant=-cutState.side*point;
    $('cut-value').textContent=cutState.percent+'%';$('cut-toggle').setAttribute('aria-pressed',String(cutState.enabled));
  }
  $('cut-toggle').onclick=()=>{if(cutState.enabled){$('cut-panel').hidden=!$('cut-panel').hidden;return;}cutState.enabled=true;$('cut-panel').hidden=false;xray=false;xrayTouched=true;visual();};
  $('cut-hide').onclick=()=>{$('cut-panel').hidden=true;};
  $('cut-axis').onchange=e=>{cutState.axis=e.target.value;visual();};
  $('cut-scope').onchange=e=>{cutState.scope=e.target.value;if(cutState.scope==='part'&&!selected){cutState.scope='machine';e.target.value='machine';}visual();};
  $('cut-position').oninput=e=>{cutState.percent=Number(e.target.value);visual();};
  $('cut-reverse').onclick=()=>{cutState.side*=-1;visual();};
  $('cut-off').onclick=()=>{cutState.enabled=false;$('cut-panel').hidden=true;visual();};
`;
const list=String.raw`  function list(){
    const q=$('search').value.toLocaleLowerCase('id').trim(),el=$('part'),items=q?parts.filter(p=>[p.label,p.group,p.partNumber,p.catalogPosition,p.node].join(' ').toLocaleLowerCase('id').includes(q)):roots;
    el.replaceChildren(new Option(q?'Hasil pencarian…':'Pilih rakitan utama…',''));const groups=new Map();for(const p of items){if(!groups.has(p.group)){const g=document.createElement('optgroup');g.label=p.group;groups.set(p.group,g);el.append(g);}groups.get(p.group).append(new Option(p.label+(children.get(p).length?' · '+children.get(p).length+' anak':''),p.node));}if(selected&&!items.includes(selected))el.add(new Option('Dipilih: '+selected.label,selected.node));el.value=selected?.node||'';
  }
`;
export function buildR05Review(html:string,product:string){
  let h=html;const rep=(a:string,b:string)=>{h=once(h,a,b);};
  if(!h.includes('<script type="application/json" id="payload">{"id":"'+product+'","catalog":'))throw Error('Produk tidak cocok');
  rep(' / R04</span>',' / R05 DRAF</span>');rep('</head>',css+'</head>');
  rep('<h2>Komponen</h2><label for="search">Cari nama, rakitan, atau nomor</label>','<h2>Komponen bertingkat</h2><small id="detail-summary"></small><p id="r05-inspect-note">Bagian motor baru masih ilustrasi edukatif. Jumlah pilihan tidak sama dengan BOM OEM.</p><label for="search">Cari semua bagian</label>');
  rep('<button id="xray" aria-pressed="false">X-ray</button>','<button id="xray" aria-pressed="false">X-ray</button><button id="cut-toggle" aria-pressed="false">Potongan blok</button>');
  rep('<button id="restore-focus" hidden>Tampilkan mesin utuh</button>','<button id="restore-focus" hidden>Tampilkan mesin utuh</button><div id="cut-panel" hidden><div class="row"><strong>Potongan blok</strong><button id="cut-hide">Sembunyikan kontrol</button><button id="cut-off">Reset</button></div><div class="row"><label for="cut-axis">Sumbu</label><select id="cut-axis"><option value="x">X</option><option value="y">Y</option><option value="z" selected>Z</option></select><label for="cut-scope">Lingkup</label><select id="cut-scope"><option value="machine">Mesin</option><option value="part">Rakitan terpilih</option></select><button id="cut-reverse">Balik sisi</button></div><label for="cut-position">Posisi bidang <output id="cut-value">50%</output></label><input id="cut-position" type="range" min="0" max="100" value="50"><small>Mesh asli dipotong bidang; tidak ada cap potongan. Jalur skematis tetap berlabel.</small></div>');
  rep('<button id="reset">Kembali ke awal</button>','<button id="stop">Stop</button><button id="reset">Kembali ke awal</button>');
  rep("'use strict';\n(async function boot(){","'use strict';\n"+modelSource+'\n(async function boot(){');
  rep('renderer.toneMappingExposure=1.08;','renderer.toneMappingExposure=.76;');
  rep('0x74848c,1.05','0x74848c,.60');rep('[[0xfff2df,2.5,[3,5,4]],[0xcbe6ff,1.4,[-4,2,-4]]]','[[0xfff2df,1.35,[3,5,4]],[0xcbe6ff,.65,[-4,2,-4]]]');
  rep('const root=model.scene;scene.add(root);root.updateMatrixWorld(true);','const root=model.scene;scene.add(root);root.updateMatrixWorld(true);const r05=installR05Model(T,root,data,model);');
  rep('const mats=(Array.isArray(o.material)?o.material:[o.material]).map(m=>m.clone());','const mats=(Array.isArray(o.material)?o.material:[o.material]).map(source=>{const m=source.clone();if(m.isMeshStandardMaterial){m.envMapIntensity=m.metalness>.5?.85:.55;if(m.roughness>=.98)m.roughness=m.metalness>.5?.44:.72;}return m;});');
  rep('z:m.depthWrite}))','z:m.depthWrite,side:m.side}))');
  rep('const p=ancestry[0];o.userData.partEntry=p||true;','const p=ancestry[0];if(p?.logicalParent){const lp=catalog.get(p.logicalParent);if(lp&&!ancestry.includes(lp))ancestry.push(lp);}o.userData.partEntry=p||true;');
  rep('const labels={cooling_water:',tree+'\n'+cut+'\n  const labels={cooling_water:');
  rep('  function visual(){','  function visual(){\n    updateCut();');
  rep('o.userData.inspectVisible=shown;','o.userData.inspectVisible=shown;const clipped=cutState.enabled&&(cutState.scope===\'machine\'||(selected&&ancestry.includes(selected)));o.userData.r05Clip=clipped?cutPlane:null;');
  rep('m.visible=shown;const cover=p?.cover??false,ghost=xray&&cover&&!solo&&(!selected||!ancestry.includes(selected));','m.visible=shown;const nextSide=clipped?T.DoubleSide:orig[i].side;if(m.side!==nextSide||Boolean(m.clippingPlanes)!==clipped)m.needsUpdate=true;m.clippingPlanes=clipped?[cutPlane]:null;m.side=nextSide;const cover=p?.cover??false,ghost=xray&&cover&&!solo&&(!selected||!ancestry.includes(selected));');
  rep('const selected=mat.emissive && mat.emissive.g > .15;','const selected=mat.emissive && mat.emissive.g > .035;');
  rep('m.emissive.setRGB(.025,.21,.145)','m.emissive.setRGB(.012,.065,.039)');
  rep("selected=p||null;$('part').value=p?.node||'';const el=$('detail');el.replaceChildren();","selected=p||null;list();const el=$('detail');el.replaceChildren();");
  rep("    for(const name of ['focus','solo','assembly'])$(name).disabled=!p;visual();","    treeDetail(p,el);for(const name of ['focus','solo','assembly'])$(name).disabled=!p;visual();");
  rep(String.raw`  function list(){
    const q=$('search').value.toLocaleLowerCase('id').trim(), el=$('part');
    el.replaceChildren(new Option('Pilih komponen…',''));
    for(const p of parts){if([p.label,p.group,p.partNumber,p.node].join(' ').toLowerCase().includes(q))el.add(new Option(p.label,p.node));}
    el.value=selected?.node||'';
  }
`,list);
  rep("  $('part').onchange=()=>{closeAssembly();choose(catalog.get($('part').value));};","  $('part').onchange=()=>navigatePart(catalog.get($('part').value)||null);");
  rep('mixer.setTime(R04Cycle.mechanicalTime(t));place();root.updateMatrixWorld(true);','mixer.setTime(R04Cycle.mechanicalTime(t));r05.update();place();root.updateMatrixWorld(true);');
  rep("closeAssembly();resetOffsets();spread=0;choose(null);panel('');home();\n      if(!xrayTouched)xray=true;","if(!cutState.enabled){closeAssembly();resetOffsets();spread=0;choose(null);panel('');home();}\n      if(!xrayTouched&&!cutState.enabled)xray=true;");
  rep("$('reset').onclick=()=>{started=false;playing=false;t=0;","$('stop').onclick=()=>{started=false;playing=false;t=0;dirty=true;};\n  $('reset').onclick=()=>{started=false;playing=false;t=0;");
  rep('const hits=ray.intersectObjects(allowed.map(x=>x.o),false);','const hits=ray.intersectObjects(allowed.map(x=>x.o),false).filter(hit=>!hit.object.userData.r05Clip||hit.object.userData.r05Clip.distanceToPoint(hit.point)>=0);');
  rep("$('status').textContent='';list();choose(null);panel('');resize();home();showTime();","$('status').textContent='';list();choose(null);panel('');resize();home();showTime();document.querySelector('.brand small').append(renderer.isSoftware?' · grafis ringan':' · WebGL');window.__omR05={get count(){return parts.length},newIds:r05.newIds,probe:()=>({time:t,playing,started,cut:cutState.enabled,renderer:renderer.isSoftware?'CPU':'WebGL',active:routes.filter(r=>started&&R04Cycle.active(r,t)).length,rotor:root.getObjectByName(parts.find(p=>p.node.endsWith('__R05-ROTOR')).node).quaternion.toArray()})};");
  // Shared shader retained; distinguish process media, avoid constant-temperature recolouring.
  rep("const initialHeat=heat.find(Number.isFinite)??0;","const initialHeat=heat.find(Number.isFinite)??0;const variableHeat=heat.every(Number.isFinite)&&Math.max(...heat)-Math.min(...heat)>.035;");
  rep("const color=heatColor(hx)||mediumColor;","const color=(variableHeat?heatColor(hx):null)||mediumColor;");
  rep("if(segmentVertices.length) {","if(variableHeat&&segmentVertices.length) {");
  rep("if(heat[i]!==null&&heat[i-1]!==null&&Math.hypot(bx-ax,by-ay)>.2) {","if(variableHeat&&heat[i]!==null&&heat[i-1]!==null&&Math.hypot(bx-ax,by-ay)>.2) {");
  rep('const radius=Math.min(dimension*.0044,length*.042);','const radius=Math.min(dimension*.0058,length*.042);');
  rep("const key=family[medium]||'unknown';","const fixed={process_oil:'#cc8b41',light_phase:'#ffcf77',heavy_phase:'#3d9ce9',seal_water:'#78cbf2',cooling_water:'#39a8ed',pumped_water:'#39a8ed',lube_oil:'#e6a13a',charge_air:'#b9d6e6'};if(fixed[medium])return fixed[medium];const key=family[medium]||'unknown';");
  rep('const official=root.OrangMesinFlow.create(THREE,{routes:{links:{[id]:link}},radius,style,mobile:',"const media={...(style?.media||{})};media[key]={...(root.OrangMesinFlow.MEDIA[key]||{}),...(media[key]||{}),color:mediumColor};const official=root.OrangMesinFlow.create(THREE,{routes:{links:{[id]:link}},radius,style:{...style,media},mobile:");
  rep('rail.material.opacity=last.opacity*.82;','rail.material.opacity=last.opacity*.48;');
  rep("ctx.strokeStyle='rgba(15,28,36,.81)';ctx.lineWidth=last.emphasis?6:4.7;ctx.stroke();","ctx.setLineDash(!/^(OBSERVED|DOCUMENTED)$/i.test(route.geometryBasis||'')||/partial|unverified/i.test(route.geometryStatus||'partial')?[8,4]:[]);ctx.strokeStyle='rgba(15,28,36,.81)';ctx.lineWidth=last.emphasis?6:4.7;ctx.stroke();");
  rep('      for(const m of markers)if(m.visible)drawIcon(ctx,m,1);','      ctx.setLineDash([]);for(const m of markers)if(m.visible)drawIcon(ctx,m,1);');
  // CPU rasterizer: linear light before sRGB, true per-pixel section plane.
  rep('Math.min(1.5, 720 / Math.max(width, height))','Math.min(1.2, 1024 / Math.max(width, height))');
  rep('luminance:new Float32Array(n)}','luminance:new Float32Array(n),plane:new Float32Array(n)}');
  rep('const color=mat.color.clone().convertLinearToSRGB();\n    const rgb=selected?[124,241,178]:[255*color.r,255*color.g,255*color.b];','const color=mat.color.clone(),clip=mesh.userData.r05Clip,wm=mesh.matrixWorld.elements,cp=data.plane;const rgb=selected?[color.r*.85+.025,color.g*.85+.08,color.b*.85+.045]:[color.r,color.g,color.b];');
  rep('sz[i]=inv;','sz[i]=inv;if(clip)cp[i]=(clip.normal.x*(wm[0]*x+wm[4]*y+wm[8]*z+wm[12])+clip.normal.y*(wm[1]*x+wm[5]*y+wm[9]*z+wm[13])+clip.normal.z*(wm[2]*x+wm[6]*y+wm[10]*z+wm[14])+clip.constant)*inv;');
  rep('shade[i]=.57+.43*key+.15*rim+.29*Math.pow(sheen,14);','shade[i]=.24+.66*key+.18*rim+(mat.metalness>.5?.25:.09)*Math.pow(sheen,18);');
  rep('const r=Math.min(255,rgb[0]*lum+3)|0, g=Math.min(255,rgb[1]*lum+4)|0, b=Math.min(255,rgb[2]*lum+5)|0;','const srgb=v=>Math.round(255*Math.min(1,Math.max(0,v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055)));const r=srgb(rgb[0]*lum),g=srgb(rgb[1]*lum),b=srgb(rgb[2]*lum);');
  rep('if (det>=-.001 || Math.min(sz[a],sz[b],sz[c])<=0) continue;','if ((clip?Math.abs(det)<.001:det>=-.001) || Math.min(sz[a],sz[b],sz[c])<=0) continue;');
  rep('if(z<=depths[p] || (mat.opacity < 0.5 && ((x + 2*y) % 5 !== 0))) continue;','if(clip&&cp[a]+s*(cp[b]-cp[a])+t*(cp[c]-cp[a])<0)continue;if(z<=depths[p] || (mat.opacity < 0.5 && ((x + 2*y) % 5 !== 0))) continue;');
  // One-layer X-ray compositing from CGI review, without noisy stipple.
  rep('this.depth = new Float32Array(w*h);','this.depth = new Float32Array(w*h);this.ghostDepth=new Float32Array(w*h);this.ghostColor=new Uint32Array(w*h);this.ghostAlpha=new Uint8Array(w*h);');
  rep('this.depth.fill(-Infinity); this.color.fill(0);','this.depth.fill(-Infinity); this.color.fill(0);this.ghostDepth.fill(-Infinity);this.ghostColor.fill(0);this.ghostAlpha.fill(0);');
  rep('this.ctx.putImageData(this.image, 0, 0);',`for(let i=0;i<this.depth.length;i++){if(this.ghostDepth[i]<=this.depth[i]||!this.ghostAlpha[i])continue;const a=this.ghostAlpha[i]/255,g=this.ghostColor[i],c=this.color[i];if(!c){this.color[i]=(this.ghostAlpha[i]<<24)|(g&0xffffff);continue;}const blend=k=>Math.round(((g>>>k)&255)*a+((c>>>k)&255)*(1-a));this.color[i]=(255<<24)|(blend(16)<<16)|(blend(8)<<8)|blend(0);}this.ctx.putImageData(this.image, 0, 0);`);
  rep('const index=geom.index ? geom.index.array : null, colors=this.color, depths=this.depth;','const ghost=mat.opacity<.5;const index=geom.index ? geom.index.array : null,colors=ghost?this.ghostColor:this.color,depths=ghost?this.ghostDepth:this.depth;');
  rep('if(z<=depths[p] || (mat.opacity < 0.5 && ((x + 2*y) % 5 !== 0))) continue;','if(z<=depths[p])continue;if(ghost)this.ghostAlpha[p]=Math.round(255*Math.max(.04,Math.min(.35,mat.opacity)));');
  return h;
}
