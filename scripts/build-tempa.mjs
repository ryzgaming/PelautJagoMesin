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
  run(py,['-m','pip','install','--disable-pip-version-check','--only-binary=:all:','numpy==2.2.6','scikit-image==0.25.2','pyfqmr==0.5.0'],180000);
  run(py,[join(root,'tools/gpt-production/check_shinko_tempa_b1.py')],30000);
  run(py,[join(root,'tools/gpt-production/check_cooler_heater.py')],30000);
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
   for(const n of ['casing','cover','bracket','motor','guard','bed','suction','discharge','impeller','motor_terminal_lid','motor_terminal_gasket'])if(!pack.meshes.some(m=>m.name===n))throw Error('Missing reconstructed geometry: '+n);
   for(const n of ['casing_cut','suction_cut','discharge_cut'])if(!pack.meshes.some(m=>m.name===n))throw Error('Missing baked cutaway: '+n);
   manifest.packs[key]={name,bytes:bytes.length,sha256:sha(bytes),meshCount:pack.meshes.length,triangles:pack.meshes.reduce((sum,m)=>sum+m.i/3,0)};
   await copyFile(join(out,name),join(dest,name));
  }
  if(manifest.packs.lite.triangles>=manifest.packs.full.triangles)throw Error('Tempa lite is not lighter');
  await writeFile(join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  await copyFile(join(out,'shinko_gj_80_25.laporan.json'),join(dest,'bake-report.json'));
  console.log('TEMPA_SHINKO_BAKE_VERIFIED '+JSON.stringify(manifest));
  const folder='cooler-heater-shell-tube-r01',modelId='cooler_heater_shell_tube';
  const def=resolve(root,'produksi',folder,'agensi/produksi/tempa',modelId);
  const shellOut=join(work,'shell-tube'),shellDest=resolve(root,'dist/alur/tempa',folder);
  run(py,[join(dir,'bake.py'),def+'.py','--out',shellOut,'--riwayat','0'],480000);
  const shellReport=JSON.parse(await readFile(join(shellOut,modelId+'.laporan.json'),'utf8'));
  if(shellReport.mesin!==modelId||!Array.isArray(shellReport.mesh))throw Error('Shell-and-tube bake report invalid');
  const details=await readFile(def+'.js');
  const source=details.toString('utf8'),begin=source.indexOf('const def=')+10,end=source.indexOf(';\ndef.build=function(c){',begin);
  if(begin<10||end<begin)throw Error('Shell-and-tube definition invalid');
  const definition=JSON.parse(source.slice(begin,end)),expected=Object.keys(definition.mesh);
  const shellManifest={id:modelId,status:'UNVERIFIED',representation:'sdf-mesh-with-baked-ao',
    sourceCommit:manifest.sourceCommit,sourceSha256:{sdf:sha(await readFile(def+'.py')),details:sha(details),
      design:sha(await readFile(resolve(root,'produksi',folder,'model/assets/design.json')))},
    tools:shellReport.alat,renderer:{},packs:{}};
  if(definition.id!==modelId||expected.length<11)throw Error('Shell-and-tube definition incomplete');
  await mkdir(shellDest,{recursive:true});
  for(const name of ['three.min.js','OrbitControls.js']){
    const bytes=await readFile(resolve(root,'dist/assets',name));
    shellManifest.renderer[name]={bytes:bytes.length,sha256:sha(bytes)};
  }
  for(const [key,name] of [['full',modelId+'.json'],['lite',modelId+'-lite.json']]){
    const bytes=await readFile(join(shellOut,name)),pack=JSON.parse(bytes);
    if(bytes.length>12*1024*1024||pack.id!==modelId||!Array.isArray(pack.meshes)||sha(bytes)!==shellReport.keluaran?.[name]?.sha256)throw Error('Shell-and-tube pack verification failed: '+name);
    const names=new Set(pack.meshes.map(m=>m.name));
    if(names.size!==pack.meshes.length||expected.some(n=>!names.has(n)))throw Error('Missing or duplicate shell-and-tube geometry');
    for(const n of ['shell','head_front','head_rear','sheet_front','sheet_rear','seal_front','seal_rear','baffle_01','baffle_02','baffle_03'])if(!names.has(n+'_cut'))throw Error('Missing shell-and-tube cut mesh: '+n);
    shellManifest.packs[key]={name,bytes:bytes.length,sha256:sha(bytes),meshCount:names.size,triangles:pack.meshes.reduce((sum,m)=>sum+m.i/3,0)};
    await copyFile(join(shellOut,name),join(shellDest,name));
  }
  if(shellManifest.packs.lite.triangles>=shellManifest.packs.full.triangles)throw Error('Shell-and-tube lite is not lighter');
  await writeFile(join(shellDest,'manifest.json'),JSON.stringify(shellManifest,null,2)+'\n');
  await copyFile(join(shellOut,modelId+'.laporan.json'),join(shellDest,'bake-report.json'));
  console.log('TEMPA_SHELL_TUBE_BAKE_VERIFIED '+JSON.stringify(shellManifest));
 }finally{await rm(work,{recursive:true,force:true});}
}
