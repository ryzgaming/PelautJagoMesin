import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const patch='produksi/man-l2330h-r03/agensi/produksi/patch_liner_seal.py';
const r02='produksi/man-l2330h-r02/agensi/produksi/internal/build_internal.py';
function cli(args){
 const done=spawnSync('python3',[patch,...args],{encoding:'utf8',timeout:25000});
 assert.equal(done.error,undefined,String(done.error));
 return done;
}

test('MAN R03 analytic liner/seal correction has measurable source-bound clearance',()=>{
 const result=cli(['--check']);
 assert.equal(result.status,0,result.stderr);
 const qa=JSON.parse(result.stdout);
 assert.equal(qa.qa,'ANALYTICAL_PREFLIGHT_ONLY');
 assert.equal(qa.affectedInstances,6);
 assert.equal(qa.topSealInstances,6);
 assert(Math.abs(qa.upperOldSealBurial_m-.007)<1e-10);
 assert(Math.abs(qa.upperNewProtrusionAboveLand_m-.003)<1e-10);
 assert(qa.upperRemainingWall_m>.025);
 assert.equal(qa.nominalBoreRadius_m,.1125);
 assert(qa.unknown.includes('mesh Boolean intersections'));
});

test('MAN R03 writes new private generator and copies dependencies without mutating R02',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'om-man-r03-'));
 try{
   const dest=path.join(dir,'source');
   const before=fs.readFileSync(r02);
   const result=cli(['--output',dest]);
   assert.equal(result.status,0,result.stderr);
   const report=JSON.parse(result.stdout);
   const candidate=fs.readFileSync(path.join(dest,'build_internal.py'),'utf8');
   assert(candidate.includes('(.138,top-.073),(.138,top-.063)'));
   assert(candidate.includes("seal_ri,seal_ro=(.138,.144) if j==3 else (.131,.134)"));
   assert.deepEqual(fs.readFileSync(r02),before,'R02 input must remain frozen');
   assert.equal(fs.readdirSync(dest).length,6,'build source + four helpers + provenance');
   assert.equal(Object.keys(report.helperSha256).length,4);
   assert.equal(cli(['--output',dest]).status!==0,true,'overwrite of private source denied');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('MAN R03 refuses unapproved parent source drift',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'om-man-r03-reject-'));
 try{
   const bad=path.join(dir,'changed.py');
   fs.writeFileSync(bad,fs.readFileSync(r02,'utf8').replace('(.141,top-.046)','(.142,top-.046)'));
   const result=cli(['--check','--source',bad]);
   assert.notEqual(result.status,0);
   assert.match(result.stderr,/blob changed/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
