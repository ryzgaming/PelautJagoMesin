import {api,ready,escapeHtml as esc,tr,money,errorMessage,toast} from './app.js';
let data,tab='customers';
const target=document.querySelector('#admin-table'),status=document.querySelector('#admin-status');
async function load(){await ready;try{data=await api('admin');status.hidden=true;document.querySelector('#admin-content').hidden=false;render();}catch(e){status.textContent=errorMessage(e);status.hidden=false;document.querySelector('#admin-content').hidden=true;}}
function render(){
 if(tab==='customers'){
  target.innerHTML=`<table><thead><tr><th>Email</th><th>Nama</th><th>Status</th><th></th></tr></thead><tbody>${data.customers.map(c=>`<tr><td>${esc(c.email)}</td><td>${esc(c.display_name)}</td><td>${c.blocked?'Restricted':'Active'}</td><td><button class="btn" data-customer="${esc(c.id)}">Edit akses</button></td></tr>`).join('')}</tbody></table>`;
  target.querySelectorAll('[data-customer]').forEach(b=>b.onclick=()=>editCustomer(data.customers.find(c=>c.id===b.dataset.customer)));
 }else{
  target.innerHTML=`<table><thead><tr><th>Order</th><th>Produk</th><th>Harga saat order</th><th>Status</th><th></th></tr></thead><tbody>${data.orders.map(o=>`<tr><td>${esc(o.id)}</td><td>${esc(o.product_id)}</td><td>${money(o.amount_idr)}</td><td>${esc(o.status)}</td><td><button class="btn" data-sync="${esc(o.id)}">Sync Midtrans</button></td></tr>`).join('')}</tbody></table>`;
  target.querySelectorAll('[data-sync]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('admin',{action:'sync',orderId:b.dataset.sync});await load();}catch(e){toast(errorMessage(e));b.disabled=false;}});
 }
}
function editCustomer(c){
 const d=document.querySelector('#edit-dialog'),host=document.querySelector('#edit-content');
 host.innerHTML=`<form><label>Nama<input name="display_name" value="${esc(c.display_name)}"></label><p>${esc(c.email)}</p><label><span><input name="blocked" type="checkbox" ${c.blocked?'checked':''}> Batasi akses</span></label><button class="btn primary">${tr('Simpan','Save')}</button><p role="status" class="error"></p></form>`;
 d.showModal();host.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button');b.disabled=true;try{const f=new FormData(e.currentTarget);await api('admin',{action:'customer',id:c.id,display_name:f.get('display_name'),blocked:f.has('blocked')});d.close();await load();}catch(err){host.querySelector('.error').textContent=errorMessage(err);b.disabled=false;}};
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});document.querySelector('#refresh').onclick=load;load();
