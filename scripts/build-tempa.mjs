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
  const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
  // One publisher, one venv, same admin-protected namespace. Do not copy GLB or lab.
  async function publish({id,definition,details,dest,required,cut,marker,design}){
   run(py,[join(dir,'bake.py'),definition,'--out',out,'--riwayat','0'],480000);
   const report=JSON.parse(await readFile(join(out,id+'.laporan.json'),'utf8'));
   if(report.mesin!==id||!Array.isArray(report.mesh))throw Error('Tempa bake report invalid: '+id);
   await mkdir(dest,{recursive:true});
   const manifest={id,status:'UNVERIFIED',representation:'sdf-mesh-with-baked-ao',sourceCommit,
     sourceSha256:{sdf:sha(await readFile(definition)),details:sha(await readFile(details)),
       ...(design?{design:sha(await readFile(design))}:{})},tools:report.alat,packs:{}};
   if(design){
    manifest.renderer={};
    for(const name of ['three.min.js','OrbitControls.js']){
     const bytes=await readFile(resolve(root,'dist/assets',name));
     manifest.renderer[name]={bytes:bytes.length,sha256:sha(bytes)};
    }
   }
   for(const [key,name] of [['full',id+'.json'],['lite',id+'-lite.json']]){
    const bytes=await readFile(join(out,name)),pack=JSON.parse(bytes),digest=sha(bytes);
    if(!bytes.length||bytes.length>12*1024*1024||pack.id!==id||!Array.isArray(pack.meshes)||
       digest!==report.keluaran?.[name]?.sha256||bytes.length!==report.keluaran?.[name]?.bytes)throw Error('Tempa generated pack verification failed: '+name);
    const names=new Set(pack.meshes.map(m=>m.name));
    if(names.size!==pack.meshes.length||pack.meshes.some(m=>!Number.isSafeInteger(m.i)||m.i<=0||m.i%3!==0))throw Error('Invalid mesh index counts or duplicate names: '+name);
    for(const n of required)if(!names.has(n))throw Error('Missing reconstructed geometry: '+n);
    for(const n of cut)if(!names.has(n+'_cut'))throw Error('Missing baked cutaway: '+n);
    manifest.packs[key]={name,bytes:bytes.length,sha256:digest,meshCount:pack.meshes.length,triangles:pack.meshes.reduce((sum,m)=>sum+m.i/3,0)};
    await copyFile(join(out,name),join(dest,name));
   }
   if(manifest.packs.lite.triangles>=manifest.packs.full.triangles)throw Error('Tempa lite is not lighter: '+id);
   await writeFile(join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
   await copyFile(join(out,id+'.laporan.json'),join(dest,'bake-report.json'));
   console.log(marker+' '+JSON.stringify(manifest));
  }
  await publish({
   id:'shinko_gj_80_25',definition:join(dir,'mesin/shinko_gj_80_25.py'),details:join(dir,'mesin/shinko_gj_80_25.js'),
   dest:resolve(root,'dist/alur/tempa/shinko'),
   required:['casing','cover','bracket','motor','guard','bed','suction','discharge','impeller','motor_terminal_lid','motor_terminal_gasket'],
   cut:['casing','suction','discharge'],marker:'TEMPA_SHINKO_BAKE_VERIFIED'
  });
  // Both educational candidates share the same publisher and protected viewer.
  const shell=resolve(root,'produksi/cooler-heater-shell-tube-r01');
  await publish({
   id:'cooler_heater_shell_tube',definition:join(shell,'agensi/produksi/tempa/cooler_heater_shell_tube.py'),
   details:join(shell,'agensi/produksi/tempa/cooler_heater_shell_tube.js'),design:join(shell,'model/assets/design.json'),
   dest:resolve(root,'dist/alur/tempa/cooler-heater-shell-tube-r01'),
   required:['shell','saddles','sheet_front','sheet_rear','head_front','head_rear','seal_front','seal_rear','baffle_01','baffle_02','baffle_03'],
   cut:['shell','sheet_front','sheet_rear','head_front','head_rear','seal_front','seal_rear','baffle_01','baffle_02','baffle_03'],
   marker:'TEMPA_SHELL_TUBE_BAKE_VERIFIED'
  });
  const plate=resolve(root,'produksi/cooler-heater-plate-r01');
  run(py,[join(plate,'agensi/qa/check_plate_flow.py')],60000);
  const plateParts=['frame','pressure','ports','feet','support','carrying','guiding',
    ...Array.from({length:12},(_,i)=>'plate_'+String(i+1).padStart(2,'0')),
    ...Array.from({length:11},(_,i)=>'gasket_'+String(i+1).padStart(2,'0')),
    'gasket_end_front','gasket_end_rear'];
  await publish({
   id:'cooler_heater_plate',definition:join(plate,'agensi/produksi/tempa/cooler_heater_plate.py'),
   details:join(plate,'agensi/produksi/tempa/cooler_heater_plate.js'),design:join(plate,'model/assets/design.json'),
   dest:resolve(root,'dist/alur/tempa/cooler-heater-plate-r01'),
   required:plateParts,cut:plateParts.filter(id=>!['feet','support','carrying','guiding'].includes(id)),marker:'TEMPA_PLATE_BAKE_VERIFIED'
  });
 }finally{await rm(work,{recursive:true,force:true});}
}
