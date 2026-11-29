/** Original kinematics, qualitative fluid animation and render loop. UI supplies readout callbacks. */
export function createHatlapaSimulation(context){
const {T,state,renderer,scene,camera,controls,updateOperation,applyDetailedExplode,updatePins,updateSelectionBox,updateMaterialColors,onReadout,getDynamicState,model,pickable,components,shellMaterials,thermalMaterials,colors,material,paint,dark,steel,black,brass,rubber,geometryCache,cachedGeometry,component,mesh,label,box,cylinder,ring,tube,boltCircle,shell,axisGroup,base,housing,caseShell,castingGeometry,frontCasting,lidMat,inspection,lidRing,lidBolts,oilGlass,drain,crank,rotor,crankRadius,rodLength,crankpin,banks,motor,motorShell,motorBody,motorRotor,motorShaft,fanCover,gland,couplingPart,guard,flywheel,hub,flexible,cooler,coolerMat,tubenest,tubeLocations,plateShape,coolerCover,panelShape,gaugePanel,separator,intake,pipework,valvePort,airRoutes,airPipeMaterial,waterPipeMaterial,waterRoutes,waterPump,pumpBody,pumpMotor,nonreturn,nrv,poppet,nrvPoints,gauges,needles,safety,oilSystem,oilMat,oilSection,oilRadius,oilVerticalRadius,oilAngle,sump,dipper,effects,flows,flowDotGeometry,flow,oilParticles,splashGroup,splashMaterial,splashGeometry}=context;
let last=performance.now(),lastReadout=0;
const crankPoint=new T.Vector3();
const bankAxis=new T.Vector3();
const pistonPoint=new T.Vector3();
const rodDirection=new T.Vector3();
const up=new T.Vector3(0,1,0);
const hot=new T.Color(0xf36b35).convertSRGBToLinear();
function updateMechanism() {
  rotor.rotation.z=-state.angle;
  crankPoint.set(crankRadius*Math.sin(state.angle),1.7+crankRadius*Math.cos(state.angle),0);
  for(const bank of banks) {
    bankAxis.set(-Math.sin(bank.angle),Math.cos(bank.angle),0);
    const projection=(crankPoint.y-1.7)*bankAxis.y+crankPoint.x*bankAxis.x;
    const distance=projection+Math.sqrt(rodLength*rodLength-crankRadius*crankRadius+projection*projection);
    bank.pistonSlide.position.y=distance;
    pistonPoint.copy(bankAxis).multiplyScalar(distance);pistonPoint.y+=1.7;pistonPoint.z=bank.z;
    bank.rodGroup.position.copy(crankPoint);bank.rodGroup.position.z=bank.z;
    rodDirection.copy(pistonPoint).sub(bank.rodGroup.position).normalize();bank.rodGroup.quaternion.setFromUnitVectors(up,rodDirection);
    const phase=((state.angle+bank.angle)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
    bank.phase=phase;
    const gasHeight=Math.max(0.02,2.16-(distance+0.345));
    bank.gas.scale.y=gasHeight;
    bank.gas.position.y=distance+0.345+gasHeight/2;
    bank.gas.visible=state.air&&state.explode===0;
    bank.coolant.visible=state.water;
    const compression=1-(gasHeight/0.95);
    bank.gas.material.opacity=0.08+Math.max(0,compression)*0.18;
    bank.gas.material.color.setHSL(0.53-Math.max(0,compression)*0.47,0.8,0.62);
    bank.suction.position.y=2.19-(state.running&&phase>0.12&&phase<Math.PI?0.055*Math.sin(phase):0);
    bank.discharge.position.y=2.21+(state.running&&phase>Math.PI*1.65?0.055*Math.sin((phase-Math.PI*1.65)/0.35):0);
  }
}
function tick(now) {
  const {renderFailed,coolantEnabled,activeFault,selected}=getDynamicState();
  if(renderFailed)return;
  requestAnimationFrame(tick);
  const dt=Math.min((now-last)/1000,0.05);last=now;
  updateOperation(dt);
  if(state.running) state.angle=(state.angle+dt*state.speed*2*Math.PI*0.45)%(2*Math.PI);
  state.temperature+=( (state.running?((!coolantEnabled||activeFault==='cooling')?1.1:0.74):0)-state.temperature)*Math.min(dt*0.25,1);
  applyDetailedExplode();
  updateMechanism();
  motorRotor.quaternion.setFromEuler(new T.Euler(Math.PI/2,0,-state.angle,'ZYX'));
  flywheel.quaternion.setFromEuler(new T.Euler(Math.PI/2,0,-state.angle,'ZYX'));
  for(const part of components){part.group.position.copy(part.explode).multiplyScalar(state.removed.has(part.id)?2.5:state.explode);part.group.visible=!state.isolate||part===selected;}
  for(const mat of shellMaterials)if(mat.userData.clipPlane){const owner=mat.userData.owner;mat.userData.clipPlane.constant=mat.userData.clipBase+(owner?owner.group.position[mat.userData.clipAxis]:0);}
  updatePins();
  effects.visible=state.explode===0&&state.removed.size===0&&!state.isolate;
  for(const [layer,mat] of [['air',airPipeMaterial],['water',waterPipeMaterial]]){
    const reveal=state.running&&state[layer]&&effects.visible;
    if(mat.transparent!==reveal){mat.transparent=reveal;mat.depthWrite=!reveal;mat.needsUpdate=true;}
    mat.opacity=reveal?0.16:1;
  }
  for(const f of flows) {
    f.group.visible=state[f.layer];
    const bank=f.index<2?banks[0]:banks[1];
    const suction=bank.phase<Math.PI;
    const delivery=bank.phase>Math.PI*1.65;
    const flowing=f.layer==='water'?(coolantEnabled&&activeFault!=='cooling'):(f.index===0?suction:(f.index===1?delivery:(f.index===2?suction:delivery)));
    if(state.running&&flowing) f.offset=(f.offset+dt*state.speed*0.7)%1;
    f.group.children[0].material.opacity=state.running&&flowing?0.24:0.08;
    f.dots.forEach((dot,i)=>{dot.visible=state.running&&flowing;dot.position.copy(f.path.getPointAt((i/f.dots.length+f.offset)%1));});
  }
  oilSystem.group.visible=state.oil&&(!state.isolate||selected===oilSystem);
  splashGroup.visible=state.oil&&state.running&&state.explode===0;
  oilParticles.forEach(p=>{
    const t=((state.angle/(2*Math.PI)+p.phase)%1);
    p.dot.position.set(p.side*Math.sin(t*Math.PI)*0.95,0.89+Math.sin(t*Math.PI)*1.9,p.z);
    p.dot.scale.setScalar(0.65+Math.sin(t*Math.PI)*0.6);
  });
  for(const thermal of thermalMaterials) thermal.material.color.copy(thermal.base).lerp(hot,state.heat?state.temperature:0);
  const lpPressure=state.running?Math.sqrt(state.pressure+1)-1:0;
  needles.forEach((needle,i)=>{const fraction=i?state.pressure/40:lpPressure/10;needle.rotation.z=Math.PI*0.75-Math.min(1,Math.max(0,fraction))*Math.PI*1.5;});
  if(now-lastReadout>120) {
    lastReadout=now;
    onReadout();
  }
  if(selected) updateSelectionBox();
  if(state.material)updateMaterialColors();
  controls.update();renderer.render(scene,camera);
}

return {tick,updateMechanism};
}
