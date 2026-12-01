/** Private R04 look-development adapter. No model, route, clock or catalogue mutations. */
export const sourceGzip: Record<string,string> = {
  'tanabe-h74':'530725f9e4aea43943cd36526d99e6850e8c84465b9716320f580fbd2f8be3e9',
  'alfa-laval-mab206s':'aedda857b9b65749b734a22ed877e81cb6daa9a442249e749485d2a68b7cfb7e',
  'shinko-gj-sim':'49dfd4e5d33d84961ba94b0cee20c65dac32ca85f519ca7481fe66f9a9afe636',
};

// Reuse the published OrangMesinFlow shader. This adapter only supplies optical
// presets and a thermal colour attribute from the existing R04 heat samples.
const runtime = String.raw`
const OrangMesinCGI=(()=>{
  const palette={process_oil:'#d88732',light_phase:'#ffce65',lube_oil:'#ff9d29',seal_water:'#68caff',heavy_phase:'#348fff',cooling_water:'#3aa8ff',pumped_water:'#3aa8ff',charge_air:'#b9dcf2'};
  const family={process_oil:'lube_oil',light_phase:'lube_oil',lube_oil:'lube_oil',seal_water:'fresh_water',heavy_phase:'fresh_water',cooling_water:'fresh_water',pumped_water:'fresh_water',charge_air:'charge_air'};
  const color=(r,style)=>palette[r.medium]||OrangMesinR04Flow.mediaColor(r.medium,style);
  function studio(T,scene,renderer){
    if(renderer.isSoftware)return;
    renderer.toneMappingExposure=.98;
    const hemi=scene.children.find(o=>o.isHemisphereLight);
    if(hemi)hemi.intensity=.78;
    const lights=scene.children.filter(o=>o.isDirectionalLight);
    if(lights[0]){lights[0].intensity=1.85;lights[0].position.set(3,5,3);}
    if(lights[1])lights[1].intensity=1.55;
    const fill=new T.DirectionalLight(0xe4f0ff,.45);fill.position.set(-4,1,3);scene.add(fill);
  }
  function surface(m){
    // Preserve the source colour, roughness, metalness and every texture.
    if(m.isMeshStandardMaterial)m.envMapIntensity=m.metalness>.45?1.18:.87;
  }
  function flow(opts){
    const {THREE:T,route:r,style}=opts,key=family[r.medium];
    let length=0;const distance=[0];
    for(let i=1;i<r.points.length;i++){
      length+=Math.hypot(...r.points[i].map((v,j)=>v-r.points[i-1][j]));distance.push(length);
    }
    const media={...(style?.media||{})};
    if(key){
      const base={...OrangMesinFlow.MEDIA[key],...media[key]},gas=key==='charge_air',oil=key==='lube_oil';
      media[key]={...base,color:color(r,style),density:Math.max(base.density,Math.min(32,3.3/Math.max(.05,length))),body:gas?base.body:oil?.62:.48,rim:oil?.48:.67,bubbles:gas||oil?0:.32};
    }
    const f=OrangMesinR04Flow.create({...opts,style:{...style,media}});
    const heat=r.heat,known=Array.isArray(heat)&&heat.length===distance.length&&heat.every(Number.isFinite);
    const variable=known&&Math.max(...heat)-Math.min(...heat)>.035;
    const tubes=[],rails=[],markers=[];
    f.group.traverse(o=>{
      if(o.isSprite)markers.push(o);
      if(o.isLineSegments)rails.push(o);
      const m=o.material,g=o.geometry;
      if(!o.isMesh||!m?.uniforms?.uPhase||!g?.attributes?.aS)return;
      tubes.push(m);
      if(!variable||opts.renderer.isSoftware)return;
      // The library stores path distance in metres, not vertex index or UV.
      const attr=g.attributes.aS,a=new Float32Array(attr.count*3),cold=new T.Color(OrangMesinR04Flow.heatColor(heat[0]));
      for(let n=0;n<attr.count;n++){
        const d=attr.getX(n);let k=0;
        while(k<distance.length-2&&d>distance[k+1])k++;
        const u=Math.min(1,Math.max(0,(d-distance[k])/Math.max(1e-9,distance[k+1]-distance[k])));
        new T.Color(OrangMesinR04Flow.heatColor(heat[k]+u*(heat[k+1]-heat[k]))).toArray(a,n*3);
      }
      g.setAttribute('aCgiHeat',new T.BufferAttribute(a,3));
      const marker='void main(){';
      const at=m.fragmentShader.indexOf(marker);
      if(at<0||!m.vertexShader.includes(marker))throw Error('Kontrak shader R04 berubah');
      m.uniforms.uCgiCold={value:cold};m.uniforms.uCgiWarmup={value:1};
      m.vertexShader='attribute vec3 aCgiHeat; varying vec3 vCgiHeat;\n'+m.vertexShader.replace(marker,marker+' vCgiHeat=aCgiHeat;');
      m.fragmentShader='varying vec3 vCgiHeat; uniform vec3 uCgiCold; uniform float uCgiWarmup;\n'+m.fragmentShader.slice(0,at)+marker+' vec3 cgiColor=mix(uColor,mix(uCgiCold,vCgiHeat,uCgiWarmup),0.78);'+m.fragmentShader.slice(at+marker.length).replace(/\buColor\b/g,'cgiColor');
      m.needsUpdate=true;
    });
    return {...f,set(state){
      f.set(state);
      for(const m of tubes){if(m.uniforms.uCgiWarmup)m.uniforms.uCgiWarmup.value=Math.max(0,Math.min(1,state.warmup??1));}
      // Retain direction annotations without letting them obscure the fluid.
      for(const s of markers){s.scale.multiplyScalar(state.emphasis?1:.84);s.material.opacity*=state.emphasis?1:.82;if(!variable)s.material.color.set(color(r,style)).convertSRGBToLinear();}
      for(const rail of rails)rail.material.opacity*=variable?.30:.16;
    }};
  }
  return {studio,surface,flow,color};
})();
`;

function once(html:string,old:string,value:string){
  const at=html.indexOf(old);
  if(at<0||html.indexOf(old,at+old.length)>=0)throw Error('Kontrak viewer R04 berubah');
  return html.slice(0,at)+value+html.slice(at+old.length);
}
export function buildCgiReview(html:string,product:string){
  if(!Object.hasOwn(sourceGzip,product)||!html.includes('<script type="application/json" id="payload">{"id":"'+product+'","catalog":'))throw Error('Produk tidak cocok');
  html=once(html,' / R04</span>',' / R04 CGI</span>');
  html=once(html,'<p id="system-intro">Pilih jalur untuk menyorotnya. Semua jalur yang aktif tetap berjalan.</p>','<p id="system-intro">Pilih jalur untuk menyorotnya. Semua jalur aktif tetap berjalan. Ketebalan pita dan suhu relatif adalah ilustrasi, bukan ukuran lumen atau CFD. Garis estimasi tetap putus-putus.</p>');
  html=once(html,'const radius=Math.min(dimension*.0044,length*.042);','const radius=Math.min(dimension*.0066,length*.042);');
  html=once(html,"'use strict';\n(async function boot(){","'use strict';\n"+runtime+'\n(async function boot(){');
  html=once(html,'const camera=new T.PerspectiveCamera(36,1,.001,120),controls=new T.OrbitControls(camera,canvas);','OrangMesinCGI.studio(T,scene,renderer);\n  const camera=new T.PerspectiveCamera(36,1,.001,120),controls=new T.OrbitControls(camera,canvas);');
  html=once(html,'o.material=mats.length===1?mats[0]:mats;','mats.forEach(OrangMesinCGI.surface);\n    o.material=mats.length===1?mats[0]:mats;');
  html=once(html,'routes.map(route=>OrangMesinR04Flow.create({THREE:T,scene,camera,renderer,route,size,style:sty}))','routes.map(route=>OrangMesinCGI.flow({THREE:T,scene,camera,renderer,route,size,style:sty}))');
  html=once(html,'const color=r=>OrangMesinR04Flow.mediaColor(r.medium,sty);','const color=r=>OrangMesinCGI.color(r,sty);');
  // Match the fallback annotations to the GPU palette; constant/unknown
  // temperatures must not erase the identity of water and oil.
  html=once(html,'const initialHeat=heat.find(Number.isFinite)??0;','const initialHeat=heat.find(Number.isFinite)??0; const variableHeat=heat.every(Number.isFinite)&&Math.max(...heat)-Math.min(...heat)>.035;');
  html=once(html,'const color=heatColor(hx)||mediumColor;','const color=(variableHeat?heatColor(hx):null)||mediumColor;');
  html=once(html,'ctx.save();ctx.scale(zoom,height/cssHeight);ctx.lineCap=\'round\';ctx.lineJoin=\'round\';ctx.globalAlpha=last.opacity;',`ctx.save();ctx.scale(zoom,height/cssHeight);ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=last.opacity;
      let traveled=0;const schematic=!/^(OBSERVED|DOCUMENTED)$/i.test(route.geometryBasis||'')||/partial|unverified/i.test(route.geometryStatus||'partial');`);
  html=once(html,"ctx.strokeStyle='rgba(15,28,36,.81)';ctx.lineWidth=last.emphasis?6:4.7;ctx.stroke();\n        ctx.strokeStyle=mediumColor;ctx.lineWidth=last.emphasis?4.6:3.3;ctx.stroke();",`const segmentPixels=Math.hypot(bx-ax,by-ay);
        ctx.setLineDash(schematic?[9,4]:[]);ctx.lineDashOffset=-traveled;
        ctx.strokeStyle='rgba(10,22,29,.7)';ctx.lineWidth=last.emphasis?7.4:5.8;ctx.stroke();
        ctx.strokeStyle=mediumColor;ctx.lineWidth=last.emphasis?5.8:4.2;ctx.stroke();`);
  html=once(html,'if(heat[i]!==null&&heat[i-1]!==null&&Math.hypot(bx-ax,by-ay)>.2) {','if(variableHeat&&heat[i]!==null&&heat[i-1]!==null&&segmentPixels>.2) {');
  html=once(html,'grad.addColorStop(1,heatColor(end));ctx.strokeStyle=grad;ctx.lineWidth=last.emphasis?2.2:1.55;ctx.stroke();','grad.addColorStop(1,heatColor(end));ctx.strokeStyle=grad;ctx.lineWidth=last.emphasis?4.6:3.3;ctx.stroke();');
  html=once(html,'      }\n      for(const m of markers)if(m.visible)drawIcon(ctx,m,1);',`        ctx.setLineDash(schematic?[2,11]:[4,12]);ctx.lineDashOffset=-traveled-last.t*14;
        ctx.strokeStyle='rgba(235,249,255,.62)';ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);traveled+=segmentPixels;
      }
      for(const m of markers)if(m.visible)drawIcon(ctx,m,1);`);
  // CPU fallback: composite the nearest translucent shell over opaque internals.
  // One-layer approximation, not a replacement for WebGL PBR.
  html=once(html,'Math.min(1.5, 720 / Math.max(width, height))','Math.min(1.25, 960 / Math.max(width, height))');
  html=once(html,'this.depth = new Float32Array(w*h);','this.depth = new Float32Array(w*h); this.ghostDepth=new Float32Array(w*h); this.ghostColor=new Uint32Array(w*h); this.ghostAlpha=new Uint8Array(w*h);');
  html=once(html,'this.depth.fill(-Infinity); this.color.fill(0);','this.depth.fill(-Infinity); this.color.fill(0); this.ghostDepth.fill(-Infinity); this.ghostColor.fill(0); this.ghostAlpha.fill(0);');
  html=once(html,'this.ctx.putImageData(this.image, 0, 0);',`for(let i=0;i<this.depth.length;i++){
      if(this.ghostDepth[i]<=this.depth[i]||!this.ghostAlpha[i])continue;
      const a=this.ghostAlpha[i]/255,g=this.ghostColor[i],c=this.color[i];
      if(!c){this.color[i]=(this.ghostAlpha[i]<<24)|(g&0xffffff);continue;}
      const mix=shift=>Math.round(((g>>>shift)&255)*a+((c>>>shift)&255)*(1-a));
      this.color[i]=(255<<24)|(mix(16)<<16)|(mix(8)<<8)|mix(0);
    }
    this.ctx.putImageData(this.image, 0, 0);`);
  html=once(html,'const index=geom.index ? geom.index.array : null, colors=this.color, depths=this.depth;',`const ghost=mat.opacity<.5;
    const index=geom.index ? geom.index.array : null, colors=ghost?this.ghostColor:this.color, depths=ghost?this.ghostDepth:this.depth;`);
  html=once(html,'if(z<=depths[p] || (mat.opacity < 0.5 && ((x + 2*y) % 5 !== 0))) continue;','if(z<=depths[p]) continue; if(ghost)this.ghostAlpha[p]=Math.round(255*Math.max(.04,Math.min(.35,mat.opacity)));');
  html=once(html,'renderer=new ValveSoftwareRenderer({canvas});','renderer=new ValveSoftwareRenderer({canvas}); document.querySelector(".brand small").append(" · grafis ringan");');
  html=once(html,'#3c4448,#22272b 70%,#191d20','#333e44,#20282d 70%,#131a1f');
  return html;
}
