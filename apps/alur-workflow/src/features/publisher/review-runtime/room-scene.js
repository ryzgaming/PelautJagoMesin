/* Dispatch before the individual-machine renderer: one native room, one canvas. */
(function(root){'use strict';
 async function mount(){
  const p=root.__omRoomScene;
  if(!p||p.schema!=='orangmesin-room-native@1'||p.id!=='kamar-mesin-r01'||p.operation!=='mount-native-room')throw Error('Identitas Kamar Mesin tidak cocok.');
  for(const el of document.head.querySelectorAll('style,link[rel="stylesheet"]'))el.remove();
  const style=document.createElement('style');style.textContent=p.css;document.head.append(style);
  document.body.innerHTML=p.htmlBody;document.body.dataset.reviewMode='room';root.__KM_BUNDEL=p.data;
  function run(source){const script=document.createElement('script');script.textContent=source;document.body.append(script);}
  function value(path){return path.split('.').reduce((object,key)=>object?.[key],root);}
  for(const spec of p.scripts){if(!value(spec.global))run(spec.source);if(!value(spec.global))throw Error('Pustaka Kamar Mesin gagal: '+spec.global);}
  root.__omRoomReviewProbe=()=>({mode:'native-room',canvases:document.querySelectorAll('canvas').length,ready:!!root.__kamar?.siap,status:root.__kamar?.d?.status?.()??null,missingOptionalData:p.data.missingOptionalData,ownerDecision:'PENDING',limits:p.limits});
  run(p.uiScript.source);
 }
 root.OrangMesinRoomScene={mount};
})(window);
