#!/usr/bin/env node
// Validasi data paket kamar mesin, jalankan router, tulis model/rute.json + laporan QA rute.
//   node .agents/skills/kamar-mesin/scripts/bangun.mjs [produksi/kamar-mesin-r01] [--konfigurasi standar] [--cek]
// --cek: hanya validasi + rute, tidak menulis berkas (exit 2 bila ada rute bentrok/putus atau data salah).
import {readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve, dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..');
await import(join(here, 'rute.js'));
const R = globalThis.KamarMesinRute;

const args = process.argv.slice(2);
const cekSaja = args.includes('--cek');
const ki = args.indexOf('--konfigurasi');
const namaKonf = ki >= 0 ? args[ki + 1] : 'standar';
const paket = resolve(repo, args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--konfigurasi') || 'produksi/kamar-mesin-r01');
const model = join(paket, 'model');
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const masukan = {};
const baca = (p) => { const b = readFileSync(p); masukan[relative(repo, p)] = sha(b); return JSON.parse(b.toString('utf8')); };

const salah = [];
const ga = baca(join(model, 'ga.json'));
const konf = baca(join(model, 'konfigurasi', namaKonf + '.json'));
const kartu = {};
for (const f of readdirSync(join(model, 'kartu')).filter((f) => f.endsWith('.json')).sort()) {
  const k = baca(join(model, 'kartu', f));
  if (k.schema !== 'kamar-mesin/kartu@1') salah.push(`${f}: schema kartu tidak dikenal`);
  if (k.id + '.json' !== f) salah.push(`${f}: id kartu harus sama dengan nama berkas`);
  for (let i = 0; i < 3; i++) if (!(k.kotak.min[i] < k.kotak.max[i])) salah.push(`${f}: kotak tidak valid`);
  const ids = new Set();
  for (const p of k.port || []) {
    if (ids.has(p.id)) salah.push(`${f}: port ganda ${p.id}`);
    ids.add(p.id);
    const n = p.normal, l = Math.hypot(...n);
    if (Math.abs(l - 1) > 1e-6 || n.filter((v) => v !== 0).length !== 1) salah.push(`${f}.${p.id}: normal harus satu sumbu`);
  }
  kartu[k.id] = k;
}
const sistem = konf.sistem.map((p) => baca(join(model, p)));
if (ga.schema !== 'kamar-mesin/ga@1') salah.push('ga.json: schema tidak dikenal');
const idAlat = new Set();
for (const a of [...ga.tetap, ...ga.slot]) { if (idAlat.has(a.id)) salah.push(`id alat ganda: ${a.id}`); idAlat.add(a.id); }
for (const s of ga.slot) if (!konf.isi[s.id]) salah.push(`konfigurasi ${namaKonf}: slot ${s.id} belum diisi`);

await import(join(here, 'zona.js'));
const Z = globalThis.KamarMesinZona;
const zonaData = {}, rintangan = [];
for (const pen of ga.zona || []) {
  const fz = join(model, 'zona', pen.id + '.json');
  if (!existsSync(fz)) continue;
  const zd = baca(fz);
  zonaData[pen.id] = zd;
  for (const e of Z.cek(zd, {ga, penempatan: pen}).salah) salah.push(`zona ${pen.id}: ${e}`);
  rintangan.push(...Z.kotakDunia(ga, zd, pen));
}
const w = R.dunia({ga, kartu, sistem, isi: konf.isi, rintangan});
salah.push(...w.masalah);
const idLink = new Set(), portDipakai = new Map();
for (const s of sistem) {
  if (s.schema !== 'kamar-mesin/sistem@1') salah.push(`${s.id}: schema sistem tidak dikenal`);
  for (const k of s.kolektor || []) if (!w.alat.has(k) || w.alat.get(k).jenis !== 'kolektor') salah.push(`${s.id}: kolektor ${k} tidak ada`);
  for (const l of s.link) {
    if (idLink.has(l.id)) salah.push(`link ganda: ${l.id}`);
    idLink.add(l.id);
    for (const ref of [l.dari, l.ke]) {
      const c = R.cariPort(w, ref);
      if (c.err) salah.push(`${l.id}: ${ref} — ${c.err}`);
      if (portDipakai.has(ref)) salah.push(`${l.id}: port ${ref} sudah dipakai ${portDipakai.get(ref)}`);
      portDipakai.set(ref, l.id);
    }
  }
  for (const t of s.tur || []) {
    const {jenis, id} = t.target;
    const ada = jenis === 'alat' ? w.alat.has(id) : jenis === 'port' ? !R.cariPort(w, id).err : jenis === 'pipa' ? s.link.some((l) => l.id === id) : false;
    if (!ada) salah.push(`${s.id}: target tur tidak ada ${jenis}:${id}`);
    const kata = t.teks.trim().split(/\s+/).length;
    if (kata > 12 || t.teks.length > 84) salah.push(`${s.id}: label tur terlalu panjang (${kata} kata, ${t.teks.length} karakter): ${t.teks}`);
  }
}

const t0 = performance.now();
const hasil = R.rutekan(w);
const ms = Math.round(performance.now() - t0);
const baris = Object.values(hasil.links).map((l) => `${l.id.padEnd(6)} ${l.status.padEnd(8)} ${String(l.panjang_m ?? '-').padStart(7)} m  belok ${l.belokan ?? '-'}  tembus ${l.penetrasi ?? '-'}${l.bentrok ? '  ← ' + l.bentrok.map((b) => b.jenis + (b.dengan ? ':' + b.dengan : '')).join(', ') : ''}${l.alasan ? '  ← ' + l.alasan : ''}`);
console.log(baris.join('\n'));
console.log(`\nringkasan: ${JSON.stringify(hasil.ringkasan)}  (${ms} ms)`);
const fase2 = hasil.port_bebas.filter((p) => p.fase === 2).length;
const lain = hasil.port_bebas.filter((p) => p.fase !== 2);
console.log(`port belum disambung: ${fase2} milik sistem fase 2${lain.length ? '; lainnya: ' + lain.map((p) => p.port).join(', ') : ''}`);
if (salah.length) console.log('\nDATA SALAH:\n- ' + salah.join('\n- '));

const keluaran = {
  schema: 'kamar-mesin/rute@1', paket: relative(repo, paket), konfigurasi: namaKonf, router: 'kamar-mesin/rute.js@' + R.VERSI,
  status: 'ESTIMASI', catatan: 'Rute dihasilkan otomatis dari GA representatif; bukan isometri pipa kapal nyata.',
  masukan, ringkasan: hasil.ringkasan, links: hasil.links, kolektor: hasil.kolektor, port_bebas: hasil.port_bebas,
};
if (!cekSaja) {
  const isi = JSON.stringify(keluaran) + '\n';
  writeFileSync(join(model, 'rute.json'), isi);
  const qa = join(paket, 'agensi', 'qa', 'r01');
  if (!existsSync(qa)) mkdirSync(qa, {recursive: true});
  writeFileSync(join(qa, 'rute-laporan.json'), JSON.stringify({
    schema: 'kamar-mesin/laporan-rute@1', rute_sha256: sha(Buffer.from(isi)), konfigurasi: namaKonf, ringkasan: hasil.ringkasan,
    data_salah: salah, port_bebas: hasil.port_bebas, waktu_ms: ms,
    link: Object.values(hasil.links).map((l) => ({id: l.id, status: l.status, panjang_m: l.panjang_m, belokan: l.belokan, penetrasi: l.penetrasi, bentrok: l.bentrok || [], alasan: l.alasan || null})),
  }, null, 2) + '\n');
  console.log(`\nditulis: ${relative(repo, join(model, 'rute.json'))} (sha256 ${sha(Buffer.from(isi)).slice(0, 12)}…)`);
}
process.exitCode = salah.length || hasil.ringkasan.bentrok || hasil.ringkasan.putus ? 2 : 0;
