// Only public hash descriptors are copied; native source/data are private payloads.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {build} from 'esbuild';
export async function buildRoomMetadata(root){
 const bundled=await build({entryPoints:[resolve(root,'apps/alur-workflow/src/features/publisher/review-runtime/room-payload.ts')],bundle:true,write:false,format:'esm',platform:'node'});
 const {validateRoomManifest,roomPrivateId}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
 const source=await readFile(resolve(root,'produksi/kamar-mesin-r01/runtime/review-manifest.json'),'utf8'),m=validateRoomManifest(JSON.parse(source));
 if(Object.keys(m).some(k=>!['schema','id','operation','representation','title','source','workflowStatus','reviewStatus','ownerDecision','catalogApproval','integrationStatus','payload','dependencies','uiScript','dataFiles','missingOptionalData','routing','limits'].includes(k)))throw Error('Only room metadata may enter the Alur build');
 if(m.dependencies.some(s=>Object.keys(s).some(k=>!['path','global','sha256','bytes'].includes(k)))||Object.keys(m.uiScript).some(k=>!['path','sha256'].includes(k)))throw Error('Room runtime source must remain in the private payload');
 const dest=resolve(root,'dist/alur/drafts',roomPrivateId);await mkdir(dest,{recursive:true});await writeFile(resolve(dest,'manifest.json'),source);
 console.log('Private room metadata verified: '+m.id);
}
