const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v:Record<string,unknown>,list:string[])=>Object.keys(v).length===list.length&&list.every(k=>k in v);
const string=(v:unknown,min:number,max:number)=>typeof v==='string'&&Array.from(v).length>=min&&Array.from(v).length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
export function safeUrl(v:unknown,empty=false){
 if(typeof v!=='string'||v.length>2048||/[\u0000-\u0020\u007f]/.test(v))return false;
 if(v==='')return empty;
 try{const u=new URL(v);return ['http:','https:','mailto:','tel:'].includes(u.protocol)&&!u.username&&!u.password&&(/^https?:/.test(v)?!!u.hostname:/^mailto:/.test(v)?/^[^@]+@[^@]+$/.test(u.pathname):/^tel:[+0-9().-]+$/.test(v));}catch{return false;}
}
export function validDocument(v:unknown):boolean{
 if(!object(v)||!keys(v,['schema','profile','theme','accent','items'])||v.schema!==1||!['dark','light','technical'].includes(v.theme as string)||typeof v.accent!=='string'||!/^#[a-f\d]{6}$/i.test(v.accent)||!Array.isArray(v.items)||v.items.length>100||!object(v.profile)||!keys(v.profile,['name','bio','youtube','instagram','logoText']))return false;
 const p=v.profile;
 if(!string(p.name,1,80)||!(p.name as string).trim()||!string(p.bio,0,500)||!string(p.logoText,1,8)||!(p.logoText as string).trim()||!safeUrl(p.youtube,true)||!safeUrl(p.instagram,true)||[p.youtube,p.instagram].some(x=>x!==''&&!/^https?:\/\//.test(x as string))||Object.values(p).some(x=>(x as string).trim()!==x))return false;
 const ids=new Set(),products=new Set();
 for(const i of v.items){
  if(!object(i)||typeof i.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(i.id)||ids.has(i.id)||!string(i.title,1,120)||!(i.title as string).trim()||!string(i.description,0,500)||typeof i.visible!=='boolean')return false;ids.add(i.id);
  if(i.type==='machine'){
   if(!keys(i,['id','type','title','description','visible','productId','access','priceIdr','template'])||typeof i.productId!=='string'||!/^[a-z0-9-]{1,80}$/.test(i.productId)||products.has(i.productId)||!['free','paid'].includes(i.access as string)||!['studio-dark','light','technical'].includes(i.template as string)||!Number.isSafeInteger(i.priceIdr)||(i.priceIdr as number)<0||(i.access==='free'?i.priceIdr!==0:(i.priceIdr as number)<1))return false;products.add(i.productId);
  }else if(!['link','video'].includes(i.type as string)||!keys(i,['id','type','title','description','visible','url'])||!safeUrl(i.url))return false;
 }
 return true;
}
export const uuid=(v:unknown)=>typeof v==='string'&&/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(v);
export function validMutation(v:unknown):v is Record<string,unknown>{
 if(!object(v)||!Number.isSafeInteger(v.expectedRevision)||(v.expectedRevision as number)<1||!uuid(v.requestId))return false;
 if(v.action==='save')return keys(v,['action','expectedRevision','requestId','document'])&&validDocument(v.document);
 if(v.action==='trash'||v.action==='restore')return keys(v,['action','expectedRevision','requestId','machineId'])&&typeof v.machineId==='string'&&v.machineId.length>=1&&v.machineId.length<=1000&&!/[\u0000-\u001f\u007f]/.test(v.machineId);
 if(v.action==='publish')return keys(v,['action','expectedRevision','requestId']);
 return v.action==='register'&&keys(v,['action','expectedRevision','requestId','candidateId','versionId','reviewed'])&&v.reviewed===true&&typeof v.candidateId==='string'&&typeof v.versionId==='string';
}
