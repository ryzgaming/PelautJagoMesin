/* Canonical machine UI template registry. Portable copies are checked byte-for-byte.
 * One adapter, one renderer: switching a template never starts/reloads a machine. */
(function (scope) {
  'use strict';
  const preferenceKey = 'orangmesin.machine-template.v1';
  const channel = 'orangmesin:machine-template';
  const templates = Object.freeze([
    Object.freeze({id:'studio-dark',version:1,target:'machine',apiVersion:1,label:'Studio Gelap',layout:'bottom-dock',description:'Kanvas luas, panel kanan dan navigasi bawah.',requiredCapabilities:['viewport'],optionalCapabilities:['selection','operation','xray','exploded']}),
    Object.freeze({id:'light',version:1,target:'machine',apiVersion:1,label:'Studio Terang',layout:'left-inspector',description:'Panel kiri dengan permukaan terang untuk membaca komponen.',requiredCapabilities:['viewport'],optionalCapabilities:['selection','operation','xray','exploded']}),
    Object.freeze({id:'technical',version:1,target:'machine',apiVersion:1,label:'Teknis Ringkas',layout:'top-controls',description:'Kontrol di atas, panel padat untuk inspeksi teknis.',requiredCapabilities:['viewport'],optionalCapabilities:['selection','operation','xray','exploded']})
  ]);
  const ids = new Set(templates.map(item => item.id));
  const instances = new WeakMap();
  const valid = id => typeof id === 'string' && ids.has(id);
  const clone = value => JSON.parse(JSON.stringify(value));
  function readPreference() {
    try { const value=scope.localStorage.getItem(preferenceKey); return valid(value)?value:null; }
    catch { return null; } // An opaque premium iframe intentionally has no storage.
  }
  function mount({root,toolbar,kind='legacy',view=()=>null,readState=()=>({}),capabilities=['viewport'],defaultTemplate='studio-dark'}={}) {
    if (!root || !toolbar) throw new TypeError('Template UI memerlukan root dan toolbar.');
    if (instances.has(root)) return instances.get(root);
    const supported=new Set(capabilities);
    if (!supported.has('viewport')) throw new TypeError('Adapter template memerlukan capability viewport.');
    const label=document.createElement('label');label.className='om-template-picker';
    const caption=document.createElement('span');caption.textContent='Tampilan';
    const select=document.createElement('select');select.setAttribute('aria-label','Template tampilan mesin');
    for (const item of templates) {
      const option=document.createElement('option');option.value=item.id;option.textContent=item.label;
      option.disabled=item.requiredCapabilities.some(key=>!supported.has(key));select.append(option);
    }
    label.append(caption,select);toolbar.append(label);
    root.dataset.machineAdapter=kind;
    let selected='studio-dark',generation=0,disposed=false,settled=Promise.resolve();
    const listeners=new Set();
    function captureView() {
      const context=view();if (!context?.camera || !context?.controls) return null;
      return {position:context.camera.position.toArray(),quaternion:context.camera.quaternion.toArray(),
        zoom:context.camera.zoom,target:context.controls.target.toArray(),maxDistance:context.controls.maxDistance};
    }
    function restoreView(saved) {
      const context=view();if (!saved || !context?.camera || !context?.controls) return;
      context.camera.position.fromArray(saved.position);context.camera.quaternion.fromArray(saved.quaternion);
      context.camera.zoom=saved.zoom;context.camera.updateProjectionMatrix();
      context.controls.target.fromArray(saved.target);context.controls.maxDistance=saved.maxDistance;
      context.controls.update();
    }
    function inspect() {
      return clone({templateId:selected,templateVersion:1,adapter:kind,capabilities:[...supported],
        view:captureView(),state:readState()});
    }
    function tellParent(type,id) {
      if (scope.parent!==scope) scope.parent.postMessage({channel,version:1,type,templateId:id},'*');
    }
    function apply(id,{persist=true,preserve=true}={}) {
      if (disposed || !valid(id)) return Promise.resolve(false);
      const saved=preserve?captureView():null,token=++generation;
      selected=id;select.value=id;root.dataset.machineTemplate=id;
      document.documentElement.dataset.machineTemplate=id;
      label.title=templates.find(item=>item.id===id).description;
      if (persist) {
        try { scope.localStorage.setItem(preferenceKey,id); } catch {}
        tellParent('change',id);
      }
      // ResizeObservers may reframe legacy viewers. Keep the camera/target across
      // their layout work without resetting operation, animation clocks or selection.
      settled=new Promise(resolve=>{
        let frames=0;
        function finish() {
          if (disposed || token!==generation) { resolve(false);return; }
          restoreView(saved);
          if (++frames<4) { requestAnimationFrame(finish);return; }
          const event=Object.freeze({type:'template-change',templateId:id,version:1});
          for (const listener of listeners) listener(event);
          root.dispatchEvent(new CustomEvent('machine-template-change',{bubbles:true,detail:event}));
          resolve(true);
        }
        requestAnimationFrame(finish);
      });
      return settled;
    }
    const changed=()=>apply(select.value);
    const receive=event=>{
      const data=event.data;
      if (scope.parent!==scope && event.source===scope.parent && data?.channel===channel && data.version===1 && data.type==='preference' && valid(data.templateId)) apply(data.templateId,{persist:false});
    };
    select.addEventListener('change',changed);scope.addEventListener('message',receive);
    const api=Object.freeze({setTemplate:apply,inspect,whenSettled:()=>settled,
      subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);},
      unmount(){disposed=true;generation++;label.remove();select.removeEventListener('change',changed);scope.removeEventListener('message',receive);listeners.clear();instances.delete(root);delete root.machineTemplates;}
    });
    instances.set(root,api);root.machineTemplates=api;
    const requested=new URLSearchParams(scope.location?.search||'').get('template');
    const declared=document.documentElement.dataset.workspaceTemplate;
    apply((valid(requested)?requested:null)||readPreference()||(valid(declared)?declared:null)||(valid(defaultTemplate)?defaultTemplate:'studio-dark'),{persist:false,preserve:false});
    tellParent('request');
    return api;
  }
  scope.OrangMesinTemplates=Object.freeze({apiVersion:1,templates,preferenceKey,channel,valid,mount,readPreference});
})(globalThis);
