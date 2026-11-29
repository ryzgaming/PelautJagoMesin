import {startHatlapaWorkspace} from './workspace.js';
try {
  const response=await fetch(new URL('../model/assets/casting.json',import.meta.url));
  if(!response.ok)throw new Error('CASTING_UNAVAILABLE');
  startHatlapaWorkspace(await response.json());
} catch(error) {
  const notice=document.createElement('p');notice.setAttribute('role','alert');notice.style.cssText='padding:24px;color:#e5eeee;background:#172123';
  notice.textContent='Model Hatlapa belum dapat dimuat. Muat ulang halaman atau buka versi sumber untuk pemeriksaan.';
  document.body.prepend(notice);
  if(parent!==window)parent.postMessage({type:'om-model-status',ready:false},location.origin);
}
