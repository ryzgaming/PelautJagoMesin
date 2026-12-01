  // Display copy is separate from the pinned OEM evidence/catalogue.
  let r11Hit=null,r11Occlusion=null; const r11Ray=new T.Raycaster();
  function r11Copy(p){
    if(!p)return null;
    const text=R11_TERMS[data.id]?.[p.node];
    if(text)return {title:text[0],description:text[1],status:'Penjelasan edukatif · cek manual unit'};
    const desc=String(p.description||'Fungsi belum terdata.').replace(/\s+/g,' ').trim();
    // Do not rewrite unreviewed component identity or silently invent missing details.
    const short=desc.length<=240?desc:desc.slice(0,237).replace(/\s+\S*$/,'')+'…';
    return {title:p.label,description:short,status:'Keterangan model · terminologi belum diaudit'};
  }
  function r11Name(p){return r11Copy(p)?.title||'';}
  function r11Sync(){
    const card=$('om-part-caption');
    const show=!!selected&&!tourActive&&$('shop').hidden;
    card.hidden=!show;sim.classList.toggle('om-label-open',show);
    if(!show){$('om-part-leader').setAttribute('hidden','');return;}
    const c=r11Copy(selected);$('om-label-name').textContent=c.title;$('om-label-desc').textContent=c.description;$('om-label-status').textContent=c.status;
    if(!r11Hit||r11Hit.id!==selected.node){
      const obj=objects.get(selected.node);root.updateMatrixWorld(true);
      const b=new T.Box3();for(const e of meshes){if(!e.ancestry.includes(selected))continue;if(!e.o.geometry.boundingBox)e.o.geometry.computeBoundingBox();b.union(e.o.geometry.boundingBox.clone().applyMatrix4(e.o.matrixWorld));}
      r11Hit=obj&&!b.isEmpty()?{id:selected.node,obj,point:b.getCenter(new T.Vector3()).applyMatrix4(obj.matrixWorld.clone().invert())}:null;
    }
    r11Occlusion=null;dirty=true;
  }
  function r11Leader(){
    const svg=$('om-part-leader');if($('om-part-caption').hidden||!r11Hit||!selected||r11Hit.id!==selected.node){svg.setAttribute('hidden','');return;}
    const pt=r11Hit.point.clone().applyMatrix4(r11Hit.obj.matrixWorld);const plane=r11Hit.obj.userData.r05Clip;
    if(plane&&plane.distanceToPoint(pt)<0){svg.setAttribute('hidden','');return;}
    // Only point to a part when the projected anchor is not hidden behind an opaque part.
    // Cache the ray test during motion; selection changes invalidate it.
    const now=performance.now(),key=selected.node+'|'+xray+'|'+cutState.enabled;
    if(!r11Occlusion||r11Occlusion.key!==key||now-r11Occlusion.when>200){
      const direction=pt.clone().sub(camera.position),distance=direction.length();
      r11Ray.set(camera.position,direction.normalize());r11Ray.far=distance;
      const targets=meshes.filter(e=>e.o.userData.inspectVisible!==false&&e.mats.some(m=>m.visible!==false&&m.opacity>=.85));
      const hits=r11Ray.intersectObjects(targets.map(e=>e.o),false).filter(hit=>!hit.object.userData.r05Clip||hit.object.userData.r05Clip.distanceToPoint(hit.point)>=0);
      const first=hits[0],entry=first?targets.find(e=>e.o===first.object):null;
      r11Occlusion={key,when:now,blocked:!!entry&&!entry.ancestry.includes(selected)};
    }
    const msg=r11Copy(selected).status+(r11Occlusion.blocked?' · di balik penutup, gunakan X-ray':'');if($('om-label-status').textContent!==msg)$('om-label-status').textContent=msg;
    if(r11Occlusion.blocked){svg.setAttribute('hidden','');return;}
    const v=pt.project(camera),w=stage.clientWidth,h=stage.clientHeight;
    if(![v.x,v.y,v.z].every(Number.isFinite)||v.z < -1||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1){svg.setAttribute('hidden','');return;}
    const x=(v.x+1)*w/2,y=(1-v.y)*h/2;const a=stage.getBoundingClientRect(),b=$('om-part-caption').getBoundingClientRect();const mobile=b.top>=a.bottom-1;
    const end=mobile?[Math.max(10,Math.min(w-10,b.left+b.width/2-a.left)),h]:[w,Math.max(10,Math.min(h-10,b.top+b.height/2-a.top))];
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.querySelector('polyline').setAttribute('points',`${x},${y} ${mobile?x:end[0]-14},${mobile?end[1]-14:end[1]} ${end[0]},${end[1]}`);
    const dot=svg.querySelector('circle');dot.setAttribute('cx',String(x));dot.setAttribute('cy',String(y));svg.removeAttribute('hidden');
  }
  function r11Init(){
    $('om-label-close').onclick=()=>{r11Hit=null;choose(null);};
    $('om-label-more').onclick=()=>{if(selected){panel('parts');list();}};
    // Use actual metadata and state for tests, not simulated QA agent execution.
    window.__omR11={probe:()=>({part:selected?.node||null,mode,solo:solo?.node||null,label:!$('om-part-caption').hidden,shop:!$('shop').hidden,title:$('om-label-name').textContent,description:$('om-label-desc').textContent,reviewed:Object.keys(R11_TERMS[data.id]||{}).length,renderer:renderer.isSoftware?'CPU':'WebGL'}),project:()=>{root.updateMatrixWorld(true);camera.updateMatrixWorld();return meshes.filter(e=>e.p&&e.o.userData.inspectVisible&&!isInspectionOccluder(e.p)).slice(0,35).map(e=>{if(!e.o.geometry.boundingBox)e.o.geometry.computeBoundingBox();const v=e.o.geometry.boundingBox.getCenter(new T.Vector3()).applyMatrix4(e.o.matrixWorld).project(camera);return {id:e.p.node,x:(v.x+1)*stage.clientWidth/2,y:(1-v.y)*stage.clientHeight/2,z:v.z};});}};
  }
