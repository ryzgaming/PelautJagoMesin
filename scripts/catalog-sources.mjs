import {execFileSync} from 'node:child_process';
import {githubFile} from './artifact-package.mjs';

export const legacyCatalogSources = Object.freeze([
 {productId:'shinko-gj-sim',name:'Shinko GJ Simulator',source:'dist/shinko-gj-sim.html'},
 {productId:'man-l2330h',name:'MAN L23/30H Mk3',catalog:'dist/man-l2330h.html'},
 {productId:'tanabe-h74',name:'Tanabe H-74',catalog:'dist/tanabe-h74.html'},
 {productId:'alfa-laval-mab206s',name:'Alfa Laval MAB 206S-24',catalog:'dist/alfa-laval-mab206s.html'},
]);
/** Metadata only: never copies a private runtime, storage URL, or access credential. */
export function buildCatalogSources({root,commit,workingTreeDirty=false}){
 const repository='ryzgaming/PelautJagoMesin';
 if(!/^[a-f0-9]{40}$/.test(commit))throw new Error('Catalog source requires full build commit');
 const verified=new Set();
 const link=path=>{
  if(!verified.has(path)){execFileSync('git',['cat-file','-e',`${commit}:${path}`],{cwd:root,stdio:'pipe'});verified.add(path);}
  return githubFile(repository,commit,path);
 };
 const products=legacyCatalogSources.map(definition=>{
  const repositorySource=!!definition.source;
  const links={...(definition.source?{source:link(definition.source)}:{catalog:link(definition.catalog)}),
   ui:link('dist/assets/studio.js'),adapter:link('dist/assets/premium-workspace.js'),templates:link('dist/assets/machine-templates.js'),
   handoff:link('agensi/ADOPSI-AI.md'),registry:link('produksi/REGISTRY.json')};
  return {
   productId:definition.productId,name:definition.name,
   previewUrl:'/workspace.html?product='+definition.productId,
   sourceAvailability:repositorySource?'repository':'private-storage',
   sourceNotice:repositorySource
    ?'Sumber simulator tersedia di repo. Geometri, data dan runtime lama masih tergabung dalam HTML; belum ada paket model/runtime/UI terpisah seperti Yanmar. Preview membuka workspace aktif dengan pemeriksaan akses, bukan pemutar snapshot commit.'
    :'Runtime model disimpan privat dan dimuat setelah pemeriksaan akses. Repo pada commit ini hanya menyediakan halaman katalog dan UI/adapter bersama; versi model, master, inventaris dan hash runtime belum terdaftar. Tautan repo di bawah bukan berkas model premium.',
   componentCount:null,masterSourceAvailable:false,previewIsVersionPinned:false,
   versions:repositorySource?[{
    id:'repo-'+commit.slice(0,12),label:'Snapshot sumber repo · '+commit.slice(0,7),commit,
    sourceVerified:true,summary:'Snapshot sumber yang benar-benar tersedia pada commit GitHub ini. Ini bukan nomor revisi teknik baru; preview tetap mengikuti workspace aktif.',links,
   }]:[],links,
  };
 });
 return {schemaVersion:1,repository,buildCommit:commit,workingTreeDirty,products};
}
