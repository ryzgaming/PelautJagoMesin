import {tr} from './catalog.js';
const frame=document.querySelector('#workspace-frame');
frame.src='hatlapa.html';frame.hidden=false;
function translateWorkspace(){document.querySelector('#workspace-note').textContent=tr('Workspace 3D · Model edukasi dengan estimasi visual · Materi teknis sumber dalam bahasa Indonesia · Review HATLAPA V150','3D workspace · Educational model with visual estimates · Source material in Indonesian · HATLAPA V150 review');}
translateWorkspace();document.addEventListener('om-language',translateWorkspace);
