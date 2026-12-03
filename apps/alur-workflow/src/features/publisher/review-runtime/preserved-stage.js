/* MAN-only presentation adapter. Shared TempaStage owns its environment,
 * floor, shadows and cleanup; this adds only the reviewed data overrides. */
(function(root){
'use strict';
function create(T,renderer,scene,bounds,entries,spec,quality){
 if(spec?.machine!=='man-l2330h'||spec.stage?.enabled!==true)return null;
 if(!root.TempaStage)throw Error('Shared TempaStage unavailable');
 const env=spec.lighting,stage=root.TempaStage.create(T,renderer,scene,bounds,entries,env,quality);
 let hemi=null,disposed=false,shadowBudget=quality==='tinggi'?2048:1024;
 try{
  stage.setEnabled(true);
  if(env.ambient){const a=env.ambient;hemi=new T.HemisphereLight(root.TempaMaterial.warna(T,a.sky),root.TempaMaterial.warna(T,a.ground),a.intensity);hemi.name='__man_soft_fill';scene.add(hemi);}
  const floor=scene.getObjectByName('__tempa_diamond_deck');
  if(floor&&env.floor){const f=env.floor,m=floor.material;m.color.copy(root.TempaMaterial.warna(T,f.color));m.metalness=f.metalness;m.roughness=f.roughness;m.roughnessMap=null;m.normalScale.setScalar(f.normalScale);m.envMapIntensity=f.envMapIntensity;m.needsUpdate=true;}
 }catch(error){if(hemi)scene.remove(hemi);stage.dispose();throw error;}
 const sun=scene.getObjectByName('__tempa_presentation_only')?.children.find(o=>o.isDirectionalLight&&o.shadow?.mapSize.x>=1024);
 return {setQuality(next){const size=next==='tinggi'?2048:1024;if(size===shadowBudget)return;shadowBudget=size;
    if(sun){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size);renderer.shadowMap.needsUpdate=true;}
  },beforeRender(camera,state){if(!disposed)stage.beforeRender(camera,state);},
  probe:()=>({...stage.probe(),shadowMap:shadowBudget,ambient:env.ambient,floor:env.floor,scope:'MAN presentation only; geometry unchanged'}),
  dispose(){if(disposed)return;disposed=true;if(sun){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapPass?.dispose();sun.shadow.mapPass=null;}if(hemi){scene.remove(hemi);hemi.dispose?.();}stage.dispose();}};
}
root.OrangMesinPreservedStage={create};
})(globalThis);
