import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildCatalogSources} from './catalog-sources.mjs';
import {MAX_ASSET_BYTES,digest,lfsPointer,verifyBytes,safePath,safeId,githubFile,publicationPath,verifyInlinePackage} from './artifact-package.mjs';

const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:30*1024*1024});
const definitions=JSON.parse(await readFile(resolve(root,'agensi/artefak/registry.json'),'utf8'));
if(definitions.schemaVersion!==1||!Array.isArray(definitions.artifacts))throw new Error('Unsupported artifact registry');
const currentCommit=git('rev-parse','HEAD').toString().trim();
if(process.env.CF_PAGES_COMMIT_SHA&&process.env.CF_PAGES_COMMIT_SHA!==currentCommit)throw new Error('Cloudflare commit does not match checkout');
const dirty=git('status','--porcelain','--untracked-files=normal').toString().trim().length>0;
const destination=resolve(root,process.env.ARTIFACT_OUTPUT||'dist/alur/artifacts');
if(destination===root||!destination.startsWith(root+'/'))throw new Error('Artifact output must be a repo subdirectory');
await rm(destination,{recursive:true,force:true});await mkdir(destination,{recursive:true});
const published={schemaVersion:1,repository:definitions.repository,buildCommit:currentCommit,workingTreeDirty:dirty,artifacts:[]};
const contentCache=new Map();
const artifactIds=new Set();
const localBinary=async path=>{try{return await readFile(resolve(root,path))}catch{return null}};
async function materialize(commit,path,working){
 safePath(path);
 let bytes=working?await readFile(resolve(root,path)):git('show',`${commit}:${path}`);
 const pointer=lfsPointer(bytes);
 if(pointer){
  if(pointer.size>MAX_ASSET_BYTES)throw new Error(`${path}: exceeds Pages 25 MiB asset limit`);
  if(contentCache.has(pointer.sha256))return contentCache.get(pointer.sha256);
  const existing=await localBinary(path);
  if(existing&&!lfsPointer(existing)&&existing.length===pointer.size&&digest(existing)===pointer.sha256)bytes=existing;
  else{
   const url=`https://media.githubusercontent.com/media/${definitions.repository}/${commit}/${path.split('/').map(encodeURIComponent).join('/')}`;
   // curl honors managed-environment HTTP(S) proxy settings; native fetch may not.
   if(process.env.HTTPS_PROXY||process.env.https_proxy){
    bytes=execFileSync('curl',['--fail','--silent','--show-error','--location','--retry','2','--max-time','120','--max-filesize',String(MAX_ASSET_BYTES),url],{maxBuffer:MAX_ASSET_BYTES+1024});
   }else{
    const response=await fetch(url,{signal:AbortSignal.timeout(120000)});
    if(!response.ok)throw new Error(`Cannot hydrate ${path}: HTTP ${response.status}`);
    bytes=Buffer.from(await response.arrayBuffer());
   }
  }
  verifyBytes(bytes,pointer,path);contentCache.set(pointer.sha256,bytes);
 }
 verifyBytes(bytes,{},path);return bytes;
}
for(const definition of definitions.artifacts){
 const id=safeId(definition.id),basePackage=safePath(definition.package);
 if(artifactIds.has(id)||!Array.isArray(definition.versions)||!['review-not-catalog','incomplete'].includes(definition.status))throw new Error('Invalid or duplicate artifact definition');
 artifactIds.add(id);
 if(definition.status==='incomplete'&&definition.versions.length)throw new Error('Incomplete artifact cannot publish versions');
 if(definition.status!=='incomplete'&&!definition.versions.length)throw new Error('Review artifact needs a source version');
 const versionIds=new Set();
 if(definition.externalWorkspaceUrl!==undefined){
  const external=new URL(definition.externalWorkspaceUrl);
  if(typeof definition.externalWorkspaceUrl!=='string'||definition.externalWorkspaceUrl.length>2048||external.protocol!=='https:'||external.username||external.password)throw new Error('Invalid external workspace URL');
 }
 const artifact={...definition,versions:[]};
 delete artifact.sourceCommit;
 if(definition.status==='incomplete'){
  const sourceCommit=definition.sourceFromBuild===true?currentCommit:definition.sourceCommit;
  delete artifact.sourceFromBuild;
  artifact.sourceUrl=githubFile(definitions.repository,sourceCommit,basePackage,'tree');
  published.artifacts.push(artifact);continue;
 }
 for(const version of definition.versions){
  safeId(version.id);if(versionIds.has(version.id))throw new Error('Duplicate artifact version');versionIds.add(version.id);
  const pkg=safePath(version.package||basePackage);
  const working=version.commit==='workspace';
  const commit=working?currentCommit:version.commit;
  if(!/^[a-f0-9]{40}$/.test(commit))throw new Error('Version must pin a full commit');
  // Pages may clone shallow history. Fetch the exact public baseline, never a floating branch.
  try{git('cat-file','-e',`${commit}^{commit}`)}catch{git('fetch','--depth=1','origin',commit)}
  const manifest=JSON.parse((await materialize(commit,`${pkg}/model/manifest.json`,working)).toString());
  const prefixes=['runtime/','ui-workspace/','agensi/referensi/viewer/','agensi/qa/viewer-r06/'];
  const treeArgs=working?['ls-files','--cached','--others','--exclude-standard','--',pkg]:['ls-tree','-r','--name-only',commit,pkg];
  const packageFiles=git(...treeArgs).toString().trim().split('\n').filter(Boolean).map(p=>p.slice(pkg.length+1));
  const selected=[...new Set(['model/manifest.json',...Object.values(manifest.assets).map(p=>'model/'+safePath(p)),...packageFiles.filter(p=>prefixes.some(prefix=>p.startsWith(prefix))&&!p.endsWith('README.md'))])];
  const integrity={};
  for(const relative of selected){
   const data=await materialize(commit,`${pkg}/${safePath(relative)}`,working);
   const expected=manifest.integrity?.[relative.replace(/^model\//,'')];
   if(relative.startsWith('model/assets/')&&!expected)throw new Error(`${relative}: model hash missing`);
   if(expected)verifyBytes(data,{sha256:expected},relative);
   const target=resolve(destination,publicationPath(id,version.id,relative));
   await mkdir(dirname(target),{recursive:true});await writeFile(target,data);
   integrity[relative]={sha256:digest(data),size:data.length};
  }
  verifyInlinePackage(manifest,new Set(Object.keys(integrity)));
  const prefix=`/alur/artifacts/${id}/${version.id}/package/`;
  const links={package:githubFile(definitions.repository,commit,pkg,'tree'),model:githubFile(definitions.repository,commit,`${pkg}/model`,'tree'),master:githubFile(definitions.repository,commit,`${pkg}/model/masters`,'tree'),production:githubFile(definitions.repository,commit,`${pkg}/agensi/produksi`,'tree'),runtime:githubFile(definitions.repository,commit,`${pkg}/runtime`,'tree'),ui:githubFile(definitions.repository,commit,`${pkg}/ui-workspace`,'tree'),references:githubFile(definitions.repository,commit,`${pkg}/agensi/referensi`,'tree'),qa:githubFile(definitions.repository,commit,`${pkg}/agensi/qa`,'tree'),handoff:githubFile(definitions.repository,commit,'agensi/ADOPSI-AI.md')};
  if(manifest.masterSourceAvailable===false)delete links.master;
  const release={...version,package:pkg,commit,sourceVerified:!(working&&dirty),modelRevision:manifest.revision,componentCount:manifest.componentCount,componentCountUnit:manifest.componentCountUnit,modelIntegrity:manifest.integrity,previewUrl:prefix+'ui-workspace/index.html',previewMinimalUrl:prefix+'ui-workspace/minimal.html',links,integrityUrl:`/alur/artifacts/${id}/${version.id}/integrity.json`};
  await mkdir(resolve(destination,id,version.id),{recursive:true});
  await writeFile(resolve(destination,id,version.id,'integrity.json'),JSON.stringify({schemaVersion:1,artifactId:id,versionId:version.id,sourceCommit:commit,sourceVerified:release.sourceVerified,files:integrity},null,2)+'\n');
  artifact.versions.push(release);
 }
 published.artifacts.push(artifact);
}
await writeFile(resolve(destination,'registry.json'),JSON.stringify(published,null,2)+'\n');
await writeFile(resolve(destination,'catalog-sources.json'),JSON.stringify(buildCatalogSources({root,commit:currentCommit,workingTreeDirty:dirty}),null,2)+'\n');
console.log(`Artifact publication verified: ${published.artifacts.length} entries, ${published.artifacts.reduce((n,a)=>n+a.versions.length,0)} version previews; model hashes verified.`);
