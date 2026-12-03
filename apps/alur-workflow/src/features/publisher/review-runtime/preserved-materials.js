/* MAN appearance adapter data helper. Does not edit topology, transforms or IDs.
 * Geometry retains original buffers; neutral shader AUX only. No AO claim.
 * Requires shared TempaMaterial. Caller owns lifecycle/stage/quality controls.
 */
(function(root){
'use strict';
function apply(T, meshes, spec, quality='tinggi'){
 if(!root.TempaMaterial) throw Error('Shared TempaMaterial unavailable');
 const rules=new Map(spec.rules.map(r=>[r.asset+'\0'+r.material,r.preset]));
 const cache=new Map(),changes=[];let auxVertices=0,unmapped=0;
 for(const e of meshes){
  const mesh=e.mesh,asset=e.asset;if(!mesh?.isMesh)continue;
  const old=mesh.material,source=Array.isArray(old)?old:[old];
  const next=source.map(m=>{
   const key=rules.get(asset+'\0'+m.name);if(!key){unmapped++;return m;}
   if(!mesh.geometry.getAttribute('aux')){root.TempaMaterial.withAux(T,mesh.geometry,1);auxVertices+=mesh.geometry.attributes.position.count;}
   const ck=m.uuid+'\0'+key+'\0'+m.side+'\0'+m.transparent+'\0'+m.opacity;
   if(!cache.has(ck)){
    const mat=root.TempaMaterial.create(T,spec.presets[key],{aux:'aux',kualitas:quality,side:m.side,env:spec.lighting.intensitas_lingkungan});
    mat.name=m.name;mat.transparent=m.transparent;mat.opacity=m.opacity;mat.depthWrite=m.depthWrite;mat.visible=m.visible;mat.userData.manPreset=key;
    cache.set(ck,mat);
   }
   return cache.get(ck);
  });
  mesh.material=Array.isArray(old)?next:next[0];changes.push({mesh,old,next:mesh.material});
 }
 return {report:{meshes:changes.length,materials:cache.size,auxVertices,auxBytes:auxVertices*4,unmapped,bakedAO:false,contactAO:false,geometryPositionIndexNormalChanged:false},
  setEnabled(on){for(const e of changes)e.mesh.material=on?e.next:e.old;},
  dispose(){for(const e of changes)e.mesh.material=e.old;for(const m of cache.values())m.dispose();}};
}
root.ManMaterialLook={apply};
})(typeof window!=='undefined'?window:globalThis);
