/** HiMSEN S7 offline JSON material-delta helper (NOT a viewer or Tempa bake).
 * Select exact stable node names + primitive count + full expected source material descriptor.
 * Use only on a SHA-verified HiMSEN GLB JSON document, keeping BIN bytes identical.
 * Coordinator must explicitly review each target on actual source; no name heuristics or blanket patch.
 * This helper does not read/write GLB, verify hashes, render, or approve a model.
 * Presets copied from canonical Tempa reference blob 15a6696c01ffbe1ab45261345ed9c4afb02c8e30; appearance only, not OEM materials.
 * On rebase, primitive counts and exact source material semantics must still match. Verify source geometry/ID ownership separately.
 * Author tests: 17/17 synthetic JSON cases executed in JS isolate, not Node CLI/GLB validation.
 */
export const presets = {
  "cat_mesin": {
    "metallicFactor": 0,
    "roughnessFactor": 0.34
  },
  "cat_motor": {
    "metallicFactor": 0,
    "roughnessFactor": 0.34
  },
  "cat_bed": {
    "metallicFactor": 0,
    "roughnessFactor": 0.42
  },
  "cat_pipa": {
    "metallicFactor": 0,
    "roughnessFactor": 0.4
  },
  "baja_poros": {
    "metallicFactor": 1,
    "roughnessFactor": 0.22
  },
  "baja_bantalan": {
    "metallicFactor": 1,
    "roughnessFactor": 0.28
  },
  "baja_gelap": {
    "metallicFactor": 1,
    "roughnessFactor": 0.4
  },
  "baja_seng": {
    "metallicFactor": 1,
    "roughnessFactor": 0.36
  },
  "perunggu": {
    "metallicFactor": 1,
    "roughnessFactor": 0.38
  },
  "kuningan": {
    "metallicFactor": 1,
    "roughnessFactor": 0.3
  },
  "karet": {
    "metallicFactor": 0,
    "roughnessFactor": 0.86
  },
  "gasket": {
    "metallicFactor": 0,
    "roughnessFactor": 0.8
  }
};
function canonical(x){if(x===null||typeof x!=="object")return JSON.stringify(x);if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";return "{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";}
function applyLookdevPatch(doc,patch,presets){
 const fail=m=>{throw new Error(m)};
 if(doc?.asset?.version!=="2.0"||!Array.isArray(doc.nodes)||!Array.isArray(doc.meshes)||!Array.isArray(doc.materials))fail("invalid glTF document");
 if(patch?.schema!==1||patch?.scope!=="HiMSEN 6H21/32 S7"||!Array.isArray(patch.targets)||!patch.targets.length)fail("invalid/empty scoped patch");
 const out=JSON.parse(JSON.stringify(doc)), used=new Set(), groups=new Map(), results=[];
 const getMaterial=(primitive)=>{if(!Number.isInteger(primitive.material)||!doc.materials[primitive.material])fail("explicit material required");return doc.materials[primitive.material]};
 for(const t of patch.targets){
   if(typeof t.node!=="string"||!t.node||!Number.isInteger(t.primitive)||t.primitive<0||!Number.isInteger(t.expectedPrimitiveCount)||!Object.hasOwn(presets,t.appearance)||!t.expectedMaterial||typeof t.expectedMaterial!=="object")fail("invalid target");
   const idx=doc.nodes.flatMap((n,i)=>n.name===t.node?[i]:[]);
   if(idx.length!==1)fail("missing or ambiguous stable node: "+t.node);
   const ni=idx[0], mi=doc.nodes[ni].mesh,m=doc.meshes[mi];
   if(!m||m.primitives?.length!==t.expectedPrimitiveCount||!m.primitives[t.primitive])fail("primitive topology guard failed: "+t.node);
   const key=ni+":"+t.primitive;if(used.has(key))fail("duplicate target");used.add(key);
   const old=getMaterial(m.primitives[t.primitive]);
   if(canonical(old)!==canonical(t.expectedMaterial))fail("material conflict: "+t.node);
   if((old.alphaMode??"OPAQUE")!=="OPAQUE"||old.extensions||old.pbrMetallicRoughness?.metallicRoughnessTexture||old.emissiveTexture||(old.emissiveFactor??[0,0,0]).some(v=>v!==0))fail("special material requires separate review: "+t.node);
   const values=presets[t.appearance];
   if(!values||![values.metallicFactor,values.roughnessFactor].every(v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1))fail("invalid preset");
   const next=JSON.parse(JSON.stringify(old));
   next.pbrMetallicRoughness={...(next.pbrMetallicRoughness??{}),metallicFactor:values.metallicFactor,roughnessFactor:values.roughnessFactor};
   if(canonical(next)===canonical(old)){results.push({node:t.node,primitive:t.primitive,status:"UNCHANGED"});continue;}
   let newIndex=out.materials.findIndex(v=>canonical(v)===canonical(next));if(newIndex<0){newIndex=out.materials.length;out.materials.push(next);}
   if(!groups.has(ni))groups.set(ni,{mi,edits:[]});
   groups.get(ni).edits.push([t.primitive,newIndex]);
   results.push({node:t.node,primitive:t.primitive,status:"CHANGED",appearance:t.appearance,from:m.primitives[t.primitive].material,to:newIndex});
 }
 const meshCache=new Map();
 for(const [ni,g] of groups){g.edits.sort((a,b)=>a[0]-b[0]);const key=canonical([g.mi,g.edits]);let idx=meshCache.get(key);if(idx===undefined){const next=JSON.parse(JSON.stringify(doc.meshes[g.mi]));for(const [pi,mat] of g.edits)next.primitives[pi].material=mat;idx=out.meshes.length;out.meshes.push(next);meshCache.set(key,idx);}out.nodes[ni].mesh=idx;}
 const normalized=JSON.parse(JSON.stringify(out));for(const ni of groups.keys())normalized.nodes[ni].mesh=doc.nodes[ni].mesh;normalized.meshes.length=doc.meshes.length;normalized.materials.length=doc.materials.length;
 if(canonical(normalized)!==canonical(doc))fail("unrelated source mutation");
 return {doc:out,report:{changedNodes:groups.size,changedPrimitives:results.filter(r=>r.status==="CHANGED").length,addedMeshes:out.meshes.length-doc.meshes.length,addedMaterials:out.materials.length-doc.materials.length,targets:results}};
}
export { applyLookdevPatch, canonical };
