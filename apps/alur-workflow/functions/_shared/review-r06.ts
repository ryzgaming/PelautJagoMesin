import {buildR05Review} from './review-r05.ts';
import {detailSource} from './review-r06-model.ts';
const once=(s:string,a:string,b:string)=>{if(s.split(a).length!==2)throw Error('R06 source contract '+a.slice(0,80));return s.replace(a,()=>b)};
export function buildR06Review(html:string,product:string){
 let h=buildR05Review(html,product);
 h=once(h,' / R05 DRAF</span>',' / R06 DRAF</span>');
 h=once(h,'(async function boot(){',detailSource+'\n(async function boot(){');
 h=once(h,'const r05=installR05Model(T,root,data,model);','const r05=installR05Model(T,root,data,model);const r06=installR06Details(T,root,data,r05);');
 h=once(h,'Bagian motor baru masih ilustrasi edukatif. Jumlah pilihan tidak sama dengan BOM OEM.','Motor, lumen pipa dan dimensi internal baru adalah rekonstruksi edukatif. Jumlah pilihan bukan BOM OEM.');
 h=once(h,' node inspeksi R05 (termasuk kelompok dan fitur)',' node tambahan (termasuk kelompok dan fitur)');
 h=once(h,'window.__omR05={get count()','window.__omR05={pipeGeometry:r06.metrics,get count()');
 return h;
}
