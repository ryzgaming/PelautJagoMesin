// Copy only checksums/metadata into the protected Alur draft namespace.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {build} from 'esbuild';
export async function buildObjectReview(root){
 const bundled=await build({entryPoints:[resolve(root,'apps/alur-workflow/src/features/publisher/review-runtime/object-payload.ts')],bundle:true,write:false,format:'esm',platform:'node'});
 const {validateObjectManifest,objectDraftManifest}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
 const registry=JSON.parse(await readFile(resolve(root,'agensi/artefak/registry.json'),'utf8'));
 for(const id of Object.keys(objectDraftManifest)){
  let text;try{text=await readFile(resolve(root,'produksi',id,'model/review-manifest.json'),'utf8');}
  catch(error){if(error.code!=='ENOENT'||registry.artifacts.some(a=>a.id===id))throw error;continue;}
  const m=validateObjectManifest(JSON.parse(text),id);
  if(Object.keys(m).some(k=>!['schema','id','revision','representation','entry','refs','blobs','renderer','counts','totals','catalogApproval'].includes(k)))throw Error('Only declared metadata may enter the draft build');
  for(const b of Object.values(m.blobs))if(Object.keys(b).some(k=>!['bytes','gzipBytes','gzipSha256','type'].includes(k)))throw Error('Draft metadata must not contain model payload');
  if(JSON.parse(text).catalogApproval!==null)throw Error('Draft publication is not authorized by the build');
  const dest=resolve(root,'dist/alur/drafts',id);await mkdir(dest,{recursive:true});await writeFile(resolve(dest,'manifest.json'),text);
  console.log('Private draft metadata verified: '+id);
 }
}
