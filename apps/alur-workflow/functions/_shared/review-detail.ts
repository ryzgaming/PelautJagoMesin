/** R04 Detail: expose real selectable ancestors/children of the pinned GLB.
 * No new physical parts, route changes, model bytes, or OEM quantities. */
function once(html: string, before: string, after: string) {
  const at = html.indexOf(before);
  if (at < 0 || html.indexOf(before, at + before.length) >= 0) throw Error('Kontrak explorer R04 berubah');
  return html.slice(0, at) + after + html.slice(at + before.length);
}

const hierarchy = String.raw`
  const detailParents=new Map(),detailChildren=new Map(parts.map(p=>[p,[]]));
  for(const p of parts){
    const node=objects.get(p.node);
    if(!node)throw Error('ID komponen tidak ada pada GLB: '+p.node);
    let parent=node.parent;
    while(parent&&!owners.has(parent))parent=parent.parent;
    const owner=parent?owners.get(parent):null;
    detailParents.set(p,owner);
    if(owner)detailChildren.get(owner).push(p);
  }
  const detailRoots=parts.filter(p=>!detailParents.get(p));
  const treeSummary=parts.length+' pilihan · '+parts.filter(p=>detailChildren.get(p).length>0).length+' rakitan bertingkat';
  $('detail-summary').textContent=treeSummary;
  function navigateDetail(p){
    closeAssembly();$('search').value='';resetOffsets();spread=0;
    if(p){panelCamera=snapshotCamera();solo=p;choose(p);focus(p);$('restore-focus').hidden=false;}
    else choose(null);
  }
  function renderDetailTree(p,el){
    if(!p){el.append(element('p','Pilih rakitan utama atau cari semua bagian berdasarkan nama, posisi katalog atau ID.','quiet'));return;}
    const chain=[];let ancestor=detailParents.get(p);
    while(ancestor){chain.unshift(ancestor);ancestor=detailParents.get(ancestor);}
    const breadcrumb=element('nav','','detail-breadcrumb');breadcrumb.setAttribute('aria-label','Hierarki node model');
    const all=element('button','Mesin');all.type='button';all.onclick=()=>navigateDetail(null);breadcrumb.append(all);
    for(const a of chain){const b=element('button',a.label);b.type='button';b.onclick=()=>navigateDetail(a);breadcrumb.append(b);}
    const current=element('span',p.label);current.setAttribute('aria-current','location');breadcrumb.append(current);
    el.prepend(breadcrumb);
    const meta=element('dl','','detail-metadata');
    for(const [label,value] of [
      ['ID model',p.node],
      ['Posisi katalog',p.catalogPosition??'Belum terisi'],
      ['Referensi part number',p.partNumber??'Belum terisi'],
      ['Jumlah pada model',p.modelQuantity??p.quantity??'Belum terisi']
    ])meta.append(element('dt',label),element('dd',String(value)));
    el.append(meta);
    const children=detailChildren.get(p)||[];
    if(children.length){
      const tree=element('details','','detail-tree');tree.open=true;
      tree.append(element('summary','Subkomponen model ('+children.length+')'));
      const ul=element('ul','','detail-children');
      children.forEach(c=>{
        const li=element('li',''),b=element('button','');b.type='button';
        b.dataset.detailChild=c.node;b.title=c.node;
        b.append(element('span',c.label));
        const n=detailChildren.get(c).length;
        if(n)b.append(element('small',n+' anak ›'));
        b.onclick=()=>navigateDetail(c);li.append(b);ul.append(li);
      });tree.append(ul);el.append(tree);
    }else el.append(element('p','Tidak ada anak terdaftar pada node ini. Ini bukan bukti bahwa rakitan fisiknya sudah lengkap.','quiet'));
  }
`;

const treeList = String.raw`  function list(){
    const q=$('search').value.toLocaleLowerCase('id').trim(),el=$('part');
    el.replaceChildren(new Option(q?'Hasil pencarian…':'Pilih rakitan utama…',''));
    const candidates=q?parts.filter(p=>[p.label,p.group,p.partNumber,p.catalogPosition,p.node].join(' ').toLocaleLowerCase('id').includes(q)):detailRoots;
    const groups=new Map();
    for(const p of candidates){
      if(!groups.has(p.group)){
        const g=document.createElement('optgroup');g.label=p.group;groups.set(p.group,g);el.append(g);
      }
      const n=detailChildren.get(p).length;
      groups.get(p.group).append(new Option(p.label+(n?' ('+n+' anak)':''),p.node));
    }
    if(selected&&!candidates.includes(selected))el.add(new Option('Dipilih: '+selected.label,selected.node));
    el.value=selected?.node||'';
    $('detail-summary').textContent=treeSummary+(q?' · '+candidates.length+' hasil':'');
  }
`;
const css = `<style id="om-detail-css">
#detail-summary{display:block;margin:.3rem 0 .65rem;color:#b0cbc3;font-size:.78rem}
.detail-breadcrumb{display:flex!important;flex-wrap:wrap;gap:5px;align-items:center;margin:.4rem 0 .6rem;font-size:.75rem}
.detail-breadcrumb button{padding:3px 8px;min-height:44px;font-size:.75rem;background:#203c35;border-color:#476b60;white-space:normal;text-align:left}
.detail-breadcrumb span{color:#b4e7d8;overflow-wrap:anywhere}
.detail-metadata{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:4px 9px;padding:8px 0;margin:.5rem 0;border-top:1px solid #445350;border-bottom:1px solid #445350;font-size:.77rem}
.detail-metadata dt{color:#a6bdb6}.detail-metadata dd{margin:0;overflow-wrap:anywhere;color:#e7efed}
.detail-tree summary{font-weight:650;color:#b4e7d8;min-height:38px;padding-top:7px}
.detail-children{list-style:none;margin:3px 0 8px;padding:0;display:grid;gap:4px;max-height:clamp(110px,28vh,310px);overflow:auto}
.detail-children button{width:100%;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:5px;font-size:.82rem;background:#253330;padding:7px 9px}
.detail-children button small{flex-shrink:0;color:#9bdec8}
</style>`;

export function buildDetailReview(html: string, product: string) {
  // Called only after server verifies admin session and the fixed R04 gzip hash.
  if (!html.includes('<script type="application/json" id="payload">{"id":"'+product+'","catalog":')) throw Error('Produk tidak cocok');
  html=once(html,' / R04</span>',' / R04 DETAIL</span>');
  html=once(html,'</head>',css+'</head>');
  html=once(html,'<h2>Komponen</h2><label for="search">Cari nama, rakitan, atau nomor</label>',
    '<h2>Komponen bertingkat</h2><small id="detail-summary"></small><p class="quiet">Hierarki node GLB yang tersedia, bukan BOM OEM lengkap.</p><label for="search">Cari semua bagian</label>');
  html=once(html,'  for(const p of parts){const o=objects.get(p.node);if(o)owners.set(o,p);}',
    '  for(const p of parts){const o=objects.get(p.node);if(o)owners.set(o,p);}\n'+hierarchy);
  html=once(html,"    selected=p||null;$('part').value=p?.node||'';const el=$('detail');el.replaceChildren();",
    "    selected=p||null;list();const el=$('detail');el.replaceChildren();");
  html=once(html,"      const qty=p.modelQuantity??p.quantity;\n      if(qty!=null)el.append(element('small','Jumlah pada model · '+qty));\n      if(p.partNumber)el.append(element('small','Referensi bagian · '+p.partNumber));\n      if(p.evidence)el.append(element('small',p.evidence));\n    }",
    "      if(p.evidence)el.append(element('small',p.evidence));\n    }\n    renderDetailTree(p,el);");
  const oldList=String.raw`  function list(){
    const q=$('search').value.toLocaleLowerCase('id').trim(), el=$('part');
    el.replaceChildren(new Option('Pilih komponen…',''));
    for(const p of parts){if([p.label,p.group,p.partNumber,p.node].join(' ').toLowerCase().includes(q))el.add(new Option(p.label,p.node));}
    el.value=selected?.node||'';
  }
`;
  html=once(html,"  $('part').onchange=()=>{closeAssembly();choose(catalog.get($('part').value));};",
    "  $('part').onchange=()=>navigateDetail(catalog.get($('part').value)||null);");
  return once(html,oldList,treeList);
}
