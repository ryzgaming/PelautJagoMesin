#!/usr/bin/env node
// Periksa berkas zona kamar mesin (kamar-mesin/zona@1).
//   node .agents/skills/kamar-mesin/scripts/cek-zona.mjs produksi/kamar-mesin-r01/model/zona/purifier.json [--paket produksi/kamar-mesin-r01]
// Exit 0 = lulus, 2 = ada kesalahan. Keep-out: kotak slot/tetap/kolektor GA dan zona lain yang terdaftar di ga.json.
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {resolve, dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..');
await import(join(here, 'rute.js'));
await import(join(here, 'zona.js'));
const R = globalThis.KamarMesinRute, Z = globalThis.KamarMesinZona;

const args = process.argv.slice(2);
const pi = args.indexOf('--paket');
const paket = resolve(repo, pi >= 0 ? args[pi + 1] : 'produksi/kamar-mesin-r01');
const berkas = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--paket').map((f) => resolve(process.cwd(), f));
if (!berkas.length) { console.error('pakai: cek-zona.mjs <zona.json>...'); process.exit(1); }

const model = join(paket, 'model');
const ga = JSON.parse(readFileSync(join(model, 'ga.json'), 'utf8'));
const konf = JSON.parse(readFileSync(join(model, 'konfigurasi', 'standar.json'), 'utf8'));
const kartu = {};
for (const f of readdirSync(join(model, 'kartu')).filter((f) => f.endsWith('.json'))) { const k = JSON.parse(readFileSync(join(model, 'kartu', f), 'utf8')); kartu[k.id] = k; }
const sistem = konf.sistem.map((p) => JSON.parse(readFileSync(join(model, p), 'utf8')));
const w = R.dunia({ga, kartu, sistem, isi: konf.isi});
const keepGA = [];
for (const a of w.alat.values()) if (a.kotak && a.jenis !== 'zona') keepGA.push({id: a.id, min: a.kotak.min, max: a.kotak.max});

let gagal = 0;
for (const f of berkas) {
  const zona = JSON.parse(readFileSync(f, 'utf8'));
  if (zona.schema === 'kamar-mesin/kartu@1') {
    const h = Z.cekKartu(zona), ok = !h.salah.length;
    if (!ok) gagal++;
    console.log(`${ok ? 'LULUS' : 'GAGAL'} kartu ${zona.id}  ${JSON.stringify(h.statistik)}`);
    for (const s of h.salah) console.log('  ✗ ' + s);
    for (const s of h.peringatan) console.log('  ! ' + s);
    continue;
  }
  const pen = (ga.zona || []).find((p) => p.id === zona.id);
  const keepOut = [...keepGA];
  for (const p of ga.zona || []) {
    if (p.id === zona.id) continue;
    const fz = join(model, 'zona', p.id + '.json');
    if (existsSync(fz)) keepOut.push(...Z.kotakDunia(ga, JSON.parse(readFileSync(fz, 'utf8')), p));
  }
  const h = Z.cek(zona, {ga, keepOut, penempatan: pen});
  const ok = h.salah.length === 0;
  if (!ok) gagal++;
  console.log(`${ok ? 'LULUS' : 'GAGAL'} ${zona.id}  ${JSON.stringify(h.statistik)}${pen ? '' : '  (belum terdaftar di ga.zona — keep-out zona lain tetap dicek)'}`);
  for (const s of h.salah) console.log('  ✗ ' + s);
  for (const s of h.peringatan) console.log('  ! ' + s);
}
process.exit(gagal ? 2 : 0);
