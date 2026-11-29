import {createHash} from 'node:crypto';
import {posix} from 'node:path';

export const MAX_ASSET_BYTES=25*1024*1024;
export function safePath(value){
 if(typeof value!=='string'||!value||value.includes('\\')||value.startsWith('/')||value.split('/').some(s=>!s||s==='.'||s==='..'))throw new Error(`Invalid artifact path: ${value}`);
 return value;
}
export function safeId(value){if(typeof value!=='string'||!/^[-a-z0-9]+$/.test(value))throw new Error('Invalid artifact ID');return value}
export function lfsPointer(bytes){
 const text=bytes.length<512?bytes.toString('utf8'):'';
 if(!text.startsWith('version https://git-lfs.github.com/spec/v1'))return null;
 const match=/^version https:\/\/git-lfs\.github\.com\/spec\/v1\noid sha256:([a-f0-9]{64})\nsize (\d+)\n?$/.exec(text);
 if(!match)throw new Error('Malformed LFS pointer');
 return {sha256:match[1],size:Number(match[2])};
}
export function digest(bytes){return createHash('sha256').update(bytes).digest('hex')}
export function verifyBytes(bytes,{sha256,size},label='asset'){
 if(lfsPointer(bytes))throw new Error(`${label}: LFS binary not hydrated`);
 if(bytes.length>MAX_ASSET_BYTES)throw new Error(`${label}: exceeds Pages 25 MiB asset limit`);
 if(size!==undefined&&bytes.length!==size)throw new Error(`${label}: size mismatch`);
 if(sha256&&digest(bytes)!==sha256)throw new Error(`${label}: SHA-256 mismatch`);
 return bytes;
}
export function githubFile(repository,commit,path,kind='blob'){
 if(!/^[\w.-]+\/[\w.-]+$/.test(repository)||!/^[a-f0-9]{40}$/.test(commit))throw new Error('Artifact source must use repository and full commit');
 return `https://github.com/${repository}/${kind}/${commit}/${safePath(path).split('/').map(encodeURIComponent).join('/')}`;
}
export function publicationPath(artifact,version,path){return posix.join(safeId(artifact),safeId(version),'package',safePath(path))}

// A registered version must ship the viewer and its model, not just a source link.
export function verifyInlinePackage(manifest,files){
 if(!manifest.assets||!Object.keys(manifest.assets).length)throw new Error('Inline preview needs model assets');
 for(const entry of ['ui-workspace/index.html','ui-workspace/minimal.html',...Object.values(manifest.assets).map(p=>'model/'+safePath(p))]){
  if(!files.has(entry))throw new Error(`Inline preview is missing ${entry}`);
 }
 if(!Number.isInteger(manifest.componentCount)||manifest.componentCount<1)throw new Error('Inline preview needs an audited component count');
}
