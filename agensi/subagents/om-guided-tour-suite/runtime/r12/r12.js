  // R12 operator, functional instruments, moderate X-ray and named assembly inspection.
  // All values use the existing DEMONSTRATION clock; no measured or OEM pressure is asserted.
  let r12Xray=45,r12Assembly=null,r12Gauges=[],r12Drops=[];
  const r12Clamp=v=>Math.max(0,Math.min(1,v));
  function r12Ghost(p){const amount=r12Xray/100;return Math.max(.12,1-amount*(data.id==='alfa-laval-mab206s'&&bowlOccluders.has(p?.node)?.96:.87));}
  function r12SetXray(v){r12Xray=Math.max(0,Math.min(100,Number(v)||0));xray=r12Xray>0;xrayTouched=true;r11Occlusion=null;visual();}
  function r12XrayHUD(){const value=xray?r12Xray:0;$('r12-xray').value=String(value);$('r12-xray-value').textContent=value+'%';}
  const r12Specs={
    'shinko-gj-sim':[['GJ_GAUGE_1__R06-POINTER','GJ_GAUGE_1__R06-DIAL',92,288,'Suction','suction'],['GJ_GAUGE_2__R06-POINTER','GJ_GAUGE_2__R06-DIAL',92,288,'Discharge','discharge']],
    'tanabe-h74':[0,1,2,3].map((i)=>['TH74-INSTRUMENTS__R06-GAUGE-'+i,'TH74-INSTRUMENTS__R06-GAUGE-'+i,20,176,['LP','HP','LO','CW'][i],['lp','hp','lo','cw'][i]]),
    'alfa-laval-mab206s':[['oil220__R06-GAUGE','oil220__R06-GAUGE',36,288,'Clean oil','clean']]
  };
  function r12GaugeCopy(p){
    if(!p)return null;
    const spec=r12Specs[data.id]?.find(([id,dial])=>p.node===id||p.node===dial||(data.id==='shinko-gj-sim'&&p.node===id.split('__R06-')[0]));
    if(!spec)return null;
    const original=R11_TERMS[data.id]?.[p.node];const name=p.node===spec[0]&&data.id==='shinko-gj-sim'?'Jarum manometer '+spec[4]:original?.[0]||p.label;
    return {title:name,description:'Manometer '+spec[4]+': jarum mengikuti respons tekanan relatif dalam skenario operasi. Skala dan persentase demonstrasi bukan pembacaan bar/MPa aktual.',status:'Indikasi edukatif · verifikasi manual dan instrumen unit'};
  }
  function r12InitGauges(){
    root.updateMatrixWorld(true);
    for(const [needle,dial,nf,df,label,kind] of r12Specs[data.id]){
      const candidates=meshes.filter(e=>e.p?.node===needle&&e.o.geometry.index?.count===nf*3);
      const faces=meshes.filter(e=>e.p?.node===dial&&e.o.geometry.index?.count===df*3);
      if(candidates.length!==1||!faces.length)throw Error('R12 instrument mesh contract '+needle);
      const e=candidates[0],o=e.o;
      // The actual circular dial (light-coloured face) fixes the pivot and normal.
      const face=faces.reduce((a,b)=>(b.mats[0].color?.getHSL({}).l||0)>(a.mats[0].color?.getHSL({}).l||0)?b:a);
      face.o.geometry.computeBoundingBox();const db=face.o.geometry.boundingBox.clone().applyMatrix4(face.o.matrixWorld),ext=db.getSize(new T.Vector3()),pivot=db.getCenter(new T.Vector3());
      const axis=['x','y','z'].sort((a,b)=>ext[a]-ext[b])[0];o.geometry.computeBoundingBox();const nb=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);const normal=new T.Vector3();normal[axis]=nb.getCenter(new T.Vector3())[axis]>pivot[axis]?1:-1;pivot[axis]=nb.getCenter(new T.Vector3())[axis];
      const pos=o.geometry.attributes.position;let tip=null,max=-1;for(let i=0;i<pos.count;i++){const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).sub(pivot);v[axis]=0;if(v.lengthSq()>max){max=v.lengthSq();tip=v;}}
      if(!tip||max<1e-8||ext[axis]>Math.max(ext.x,ext.y,ext.z)*.25)throw Error('R12 dial/needle geometry '+needle);
      const inv=o.parent.matrixWorld.clone().invert(),parentPivot=pivot.clone().applyMatrix4(inv),parentAxis=normal.clone().transformDirection(inv),up=new T.Vector3(0,1,0);const right=new T.Vector3().crossVectors(up,normal).normalize();
      const initial=Math.atan2(tip.dot(right),tip.dot(up));
      const row=element('button',label+' · 0%','r12-gauge');row.type='button';row.title='Indikasi relatif demo; bukan bar/MPa';row.onclick=()=>{if(!tourActive){if(r12Assembly)r12CloseAssembly();panel('');choose(catalog.get(needle));}};$('r12-gauges').append(row);
      r12Gauges.push({e,o,label,kind,id:needle,pivot:parentPivot,axis:parentAxis,basePos:o.position.clone(),baseQ:o.quaternion.clone(),initial,row,value:0,angle:0});
    }
  }
  function r12Pressure(kind){
    if(!started)return 0;
    const drive=r12Clamp(t/2),load=r12Clamp((t-2)/2),process=r12Clamp((t-8)/2),cycle=R04Cycle.mechanicalTime(t)*2*Math.PI/3;
    // Qualitative illustrative responses, NOT pump curves or rated pressure settings.
    if(kind==='suction')return .22*drive;if(kind==='discharge')return .72*drive;
    if(kind==='lp')return load*(.42+.05*Math.sin(cycle));if(kind==='hp')return load*(.78-.06*Math.sin(cycle));
    if(kind==='lo')return .46*drive;if(kind==='cw')return .35*drive;if(kind==='clean')return .65*process;return 0;
  }
  function r12UpdateGauges(){
    for(const g of r12Gauges){const v=r12Pressure(g.kind),sweep=g.kind==='suction'?-Math.PI*.24*v:Math.PI*1.5*v;
      // Direction and pivot come from the actual dial plane; zero/sweep are demonstration only.
      const theta=-Math.PI*.75+sweep,delta=g.initial-theta,q=new T.Quaternion().setFromAxisAngle(g.axis,delta);
      g.o.position.copy(g.basePos).sub(g.pivot).applyQuaternion(q).add(g.pivot);g.o.quaternion.copy(q).multiply(g.baseQ);g.value=v;g.angle=delta;
      const label=g.label+' · '+Math.round(v*100)+'%';if(g.row.textContent!==label)g.row.textContent=label;
    }
  }
  function r12InitSplash(){
    // Add a small set of oil droplets to the existing sourced/inferred splash path.
    // Never invent an extra oil route or oil level. CPU and WebGL use the same geometry.
    if(data.id!=='alfa-laval-mab206s')return;const route=routes.find(r=>r.id==='splash');if(!route)throw Error('R12 splash route missing');
    const path=route.points.map(p=>new T.Vector3(...p)),dist=[0];for(let i=1;i<path.length;i++)dist.push(dist[i-1]+path[i].distanceTo(path[i-1]));
    const geo=new T.SphereGeometry(size*.0026,8,6),mat=new T.MeshBasicMaterial({color:'#e7a44b',transparent:false,opacity:1,depthWrite:true});
    for(let i=0;i<16;i++){const o=new T.Mesh(geo,mat);o.name='R12-LO-splash-'+i;o.userData.partEntry=true;o.visible=false;scene.add(o);r12Drops.push({o,path,dist,phase:i/16});}
  }
  function r12Splash(){const enabled=started&&!(solo||group||spread>0)&&((xray&&r12Xray>0)||cutState.enabled)&&showTourFlows();
    for(const d of r12Drops){d.o.visible=enabled;if(!enabled)continue;const len=d.dist.at(-1),s=((R04Cycle.mechanicalTime(t)*.72+d.phase)%1)*len;let i=0;while(i<d.dist.length-2&&s>d.dist[i+1])i++;d.o.position.copy(d.path[i]).lerp(d.path[i+1],(s-d.dist[i])/(d.dist[i+1]-d.dist[i]));}}
  function r12Mcc(){const running=started&&playing,paused=started&&!playing;const state=running?'RUN':paused?'JEDA':'STOP';$('r12-mcc-state').textContent=state;$('r12-mcc').dataset.state=state;
    $('r12-run-lamp').classList.toggle('lit',running);$('r12-stop-lamp').classList.toggle('lit',!started);$('main-play').disabled=!!tourActive||started;$('r12-stop').disabled=!started&&!tourActive;$('r12-pause').disabled=!started&&!tourActive;
    $('r12-pause').textContent=tourActive?(engine.playing?'JEDA':'LANJUT'):(paused?'LANJUT':'JEDA');
    $('r12-phase').textContent=started?R04Cycle.phase(data.id,t)[1]:'Siap · motor berhenti';r12XrayHUD();
  }
  function r12Stop(){if(tourActive)tourExit();if(r12Assembly)r12CloseAssembly();started=false;playing=false;t=0;last=performance.now();visual();showTime();dirty=true;}
  function r12Start(){if(tourActive||started)return;if(r12Assembly)r12CloseAssembly();if(!playing)pressStart();}
  function r12Pause(){if(tourActive){$('tour-play').click();return;}if(started){playing=!playing;last=performance.now();dirty=true;showTime();}}
  function r12ScopeEntries(seed){const parent=children.get(seed)?.length?seed:parents.get(seed);if(parent&&children.get(parent)?.length)return {parent,members:children.get(parent),group:null,title:r11Name(parent)};const members=parts.filter(p=>p.group===seed.group&&(!parents.get(p)||parents.get(p).group!==seed.group));return {parent:null,members:members.length?members:[seed],group:seed.group,title:seed.group};}
  function r12FitAssembly(){root.updateMatrixWorld(true);const box=new T.Box3();for(const e of meshes){if(!e.o.userData.inspectVisible)continue;e.o.geometry.computeBoundingBox();box.union(e.o.geometry.boundingBox.clone().applyMatrix4(e.o.matrixWorld));}if(box.isEmpty())return;const target=box.getCenter(new T.Vector3()),v=box.getSize(new T.Vector3()),dir=camera.position.clone().sub(controls.target).normalize();const angle=Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.min(1,camera.aspect));controls.target.copy(target);camera.position.copy(target).addScaledVector(dir,Math.max(size*.05,v.length()*.60/Math.sin(angle)));controls.update();dirty=true;}
  function r12AssemblyList(){const a=r12Assembly;const el=$('r12-assembly-list');el.replaceChildren();if(!a)return;for(const part of a.members){const b=element('button',r11Name(part),'r12-assembly-name');b.type='button';b.dataset.part=part.node;b.setAttribute('aria-pressed',String(part===selected));b.onclick=()=>{r11Hit=null;choose(part);r12AssemblyList();};el.append(b);} $('r12-assembly-title').textContent=a.title+' · '+a.members.length+' bagian model';$('r12-assembly-spread').value=String(Math.round(spread*100));$('r12-assembly-up').hidden=!a.parent||!parents.get(a.parent);}
  function r12OpenAssembly(seed){if(!seed||tourActive)return;const saved=r12Assembly?.saved||{camera:snapshotCamera(),started,playing,t,speed,spread,xray,xrayTouched,selected,solo,group,cut:{...cutState}};if(r12Assembly)r12CloseAssembly(false);else closeAssembly();resetOffsets();playing=false;const scope=r12ScopeEntries(seed);r12Assembly={...scope,saved};solo=scope.parent;group=scope.group;spread=.45;xray=false;cutState.enabled=false;panel('');r11Hit=null;choose(scope.members.includes(seed)?seed:scope.members[0]);$('r12-assembly-panel').hidden=false;sim.classList.add('r12-assembly-open');r12AssemblyList();visual();resetOffsets();place();r12FitAssembly();dirty=true;}
  function r12CloseAssembly(restore=true){if(!r12Assembly)return;const saved=r12Assembly.saved;r12Assembly=null;resetOffsets();solo=null;group=null;spread=0;sim.classList.remove('r12-assembly-open');$('r12-assembly-panel').hidden=true;$('r12-assembly-list').replaceChildren();if(restore){({started,playing,t,speed,spread,xray,xrayTouched,solo,group}=saved);Object.assign(cutState,saved.cut);controls.target.copy(saved.camera[0]);camera.position.copy(saved.camera[1]);controls.minDistance=saved.camera[2];camera.near=saved.camera[3];camera.updateProjectionMatrix();controls.update();r11Hit=null;choose(saved.selected);last=performance.now();}visual();dirty=true;}
  function r12AssemblyPlace(){const a=r12Assembly;if(!a)return false;root.updateMatrixWorld(true);const n=a.members.length;if(n<2||spread<=0)return true;const nodes=a.members.map(p=>objects.get(p.node));const box=new T.Box3();for(const e of meshes)if(e.o.userData.inspectVisible){e.o.geometry.computeBoundingBox();box.union(e.o.geometry.boundingBox.clone().applyMatrix4(e.o.matrixWorld));}const span=Math.max(size*.16,box.getSize(new T.Vector3()).length()*.46);for(let i=0;i<n;i++){const o=nodes[i];if(!o)continue;const v=new T.Vector3(...(a.members[i].explode||[0,0,0]));if(v.lengthSq()<1e-8)v.set(0,1,0);v.normalize().multiplyScalar((i/(n-1)-.5)*span*spread);const inv=o.parent.matrixWorld.clone().invert(),delta=v.applyMatrix4(inv).sub(new T.Vector3().applyMatrix4(inv));moved.push([o,o.position.clone()]);o.position.add(delta);}root.updateMatrixWorld(true);return true;}
  function r12Init(){
    r12InitGauges();r12InitSplash();$('r12-xray').oninput=e=>{if(r12Assembly)r12CloseAssembly();r12SetXray(e.target.value);};$('r12-stop').onclick=r12Stop;$('r12-pause').onclick=r12Pause;$('main-play').onclick=r12Start;
    $('om-label-more').textContent='Eksplor rakitan';$('om-label-more').onclick=()=>{if(selected)r12OpenAssembly(selected);};$('assembly').onclick=()=>{if(selected)r12OpenAssembly(selected);};
    $('r12-assembly-close').onclick=()=>r12CloseAssembly();$('r12-assembly-up').onclick=()=>{if(r12Assembly?.parent&&parents.get(r12Assembly.parent))r12OpenAssembly(parents.get(r12Assembly.parent));};$('r12-assembly-spread').oninput=e=>{spread=Number(e.target.value)/100;dirty=true;};$('r12-assembly-zoom').onclick=()=>{resetOffsets();place();r12FitAssembly();};
    $('r12-assembly-deeper').onclick=()=>{if(selected&&children.get(selected)?.length)r12OpenAssembly(selected);};
    $('om-label-close').onclick=()=>{if(r12Assembly)r12CloseAssembly();r11Hit=null;choose(null);};
    $('tour-launch').querySelector('small').textContent=tourData.steps.length+' langkah';
    window.__omR12={probe:()=>({renderer:renderer.isSoftware?'CPU':'WebGL',started,playing,time:t,xray,opacity:r12Xray,coverOpacity:meshes.find(e=>isInspectionOccluder(e.p))?.mats[0].opacity,cut:cutState.enabled,assembly:r12Assembly?{title:r12Assembly.title,names:r12Assembly.members.map(p=>r11Name(p)),spread}:null,gauges:r12Gauges.map(g=>({id:g.id,value:g.value,angle:g.angle,rotation:g.o.quaternion.toArray()})),drops:r12Drops.filter(d=>d.o.visible).length,dropPositions:r12Drops.filter(d=>d.o.visible).map(d=>d.o.position.toArray()),routes:routes.filter(r=>started&&R04Cycle.active(r,t)).map(r=>({id:r.id,color:color(r)})),tourSteps:tourData.steps.length,duration:tourTotal})};
  }
