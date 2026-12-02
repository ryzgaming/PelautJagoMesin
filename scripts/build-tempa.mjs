/** Generate the real Tempa reconstruction from its existing canonical Python definition.
 * Build-time only. Output stays under admin-protected /alur; no private R04 assets,
 * paid services, alternate deployment or user laptop dependencies.
 */
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,mkdir,copyFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const enabled=process.env.CF_PAGES==='1'||process.env.GITHUB_ACTIONS==='true'||process.env.OM_TEMPA_BAKE==='1';
if(!enabled){
 console.log('Tempa bake skipped on local build; use OM_TEMPA_BAKE=1 on an approved cloud worker.');
}else{
 const work=await mkdtemp(join(tmpdir(),'orangmesin-tempa-'));
 const dir=resolve(root,'.agents/skills/tempa/scripts');
 const out=join(work,'out'),venv=join(work,'venv');
 const py=join(venv,process.platform==='win32'?'Scripts/python.exe':'bin/python');
 const run=(bin,args,timeout=300000)=>execFileSync(bin,args,{cwd:root,stdio:'inherit',timeout,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1',OPENBLAS_NUM_THREADS:'1',OMP_NUM_THREADS:'1'}});
 const sha=b=>createHash('sha256').update(b).digest('hex');
 try{
  run(process.env.OM_TEMPA_PYTHON||'python3',['-m','venv',venv],60000);
  // Pinned to versions that publish wheels for the runner interpreter (CPython 3.14 on the hosted
  // runner): numpy from 2.3.2 and scikit-image only from 0.26.0 ship cp314. --only-binary keeps the
  // build free of compilers, so an unavailable wheel fails the build instead of building from source.
  run(py,['-m','pip','install','--disable-pip-version-check','--only-binary=:all:','numpy==2.5.5','scikit-image==0.26.0','pyfqmr==0.5.0'],300000);
  run(py,[join(dir,'bake.py'),'shinko_gj_80_25','--out',out,'--riwayat','0'],480000);
  const report=JSON.parse(await readFile(join(out,'shinko_gj_80_25.laporan.json'),'utf8'));
  if(report.mesin!=='shinko_gj_80_25'||!Array.isArray(report.mesh))throw Error('Tempa bake report invalid');
  const dest=resolve(root,'dist/alur/tempa/shinko');
  await mkdir(dest,{recursive:true});
  const manifest={id:report.mesin,status:'UNVERIFIED',representation:'sdf-mesh-with-baked-ao',
    sourceCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
    sourceSha256:{sdf:sha(await readFile(join(dir,'mesin/shinko_gj_80_25.py'))),details:sha(await readFile(join(dir,'mesin/shinko_gj_80_25.js')))},
    tools:report.alat,packs:{}};
  for(const [key,name] of [['full','shinko_gj_80_25.json'],['lite','shinko_gj_80_25-lite.json']]){
   const bytes=await readFile(join(out,name)),pack=JSON.parse(bytes);
   if(bytes.length>12*1024*1024||pack.id!==manifest.id||!Array.isArray(pack.meshes)||pack.meshes.length<9||sha(bytes)!==report.keluaran?.[name]?.sha256)throw Error('Tempa generated pack verification failed: '+name);
   for(const n of ['casing','cover','bracket','motor','guard','bed','suction','discharge','impeller'])if(!pack.meshes.some(m=>m.name===n))throw Error('Missing reconstructed geometry: '+n);
   for(const n of ['casing_cut','suction_cut','discharge_cut'])if(!pack.meshes.some(m=>m.name===n))throw Error('Missing baked cutaway: '+n);
   manifest.packs[key]={name,bytes:bytes.length,sha256:sha(bytes),meshCount:pack.meshes.length,triangles:pack.meshes.reduce((sum,m)=>sum+m.i/3,0)};
   await copyFile(join(out,name),join(dest,name));
  }
  if(manifest.packs.lite.triangles>=manifest.packs.full.triangles)throw Error('Tempa lite is not lighter');
  await writeFile(join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  await copyFile(join(out,'shinko_gj_80_25.laporan.json'),join(dest,'bake-report.json'));
  console.log('TEMPA_SHINKO_BAKE_VERIFIED '+JSON.stringify(manifest));
 }finally{await rm(work,{recursive:true,force:true});}
}
