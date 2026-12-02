import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

await import('../../.agents/skills/kamar-mesin/scripts/rute.js');
const R = globalThis.KamarMesinRute;
const m = 'produksi/kamar-mesin-r01/model/';
const J = (p) => JSON.parse(readFileSync(m + p, 'utf8'));
const ga = J('ga.json'), konf = J('konfigurasi/standar.json'), kartu = {};
for (const f of readdirSync(m + 'kartu')) { const k = J('kartu/' + f); kartu[k.id] = k; }
const sistem = konf.sistem.map(J);

test('kamar mesin R01: semua pipa terutekan tanpa bentrok dan deterministik', () => {
  const a = R.rutekan(R.dunia({ga, kartu, sistem, isi: konf.isi}));
  const b = R.rutekan(R.dunia({ga, kartu, sistem, isi: konf.isi}));
  assert.equal(a.ringkasan.bentrok, 0);
  assert.equal(a.ringkasan.putus, 0);
  assert.equal(a.ringkasan.link, sistem.reduce((n, s) => n + s.link.length, 0));
  assert.deepEqual(a.links, b.links);
  const tersimpan = J('rute.json');
  assert.deepEqual(tersimpan.links, JSON.parse(JSON.stringify(a.links)), 'model/rute.json basi: jalankan bangun.mjs');
});

test('kamar mesin R01: tukar slot menghitung ulang spool dan melaporkan port yang hilang', () => {
  const pompa = R.rutekan(R.dunia({ga, kartu, sistem, isi: {...konf.isi, 'pompa-air-laut-1': 'pompa-sentrifugal-generik'}}));
  assert.equal(pompa.ringkasan.bentrok + pompa.ringkasan.putus, 0);
  const yanmar = R.rutekan(R.dunia({ga, kartu, sistem, isi: {...konf.isi, 'mesin-induk': 'yanmar-6aym-wet'}}));
  const putus = Object.values(yanmar.links).filter((l) => l.status === 'putus').map((l) => l.id).sort();
  assert.deepEqual(putus, ['fw-01', 'fw-10', 'lo-08', 'ud-07']);
});

test('kamar mesin R01: label tur ringkas dan payload aliran memakai media yang dikenal', () => {
  for (const s of sistem) for (const t of s.tur) {
    assert.ok(t.teks.split(/\s+/).length <= 12 && t.teks.length <= 84, t.teks);
  }
  const w = R.dunia({ga, kartu, sistem, isi: konf.isi});
  const f = R.aliran(w, R.rutekan(w));
  for (const l of Object.values(f.routes.links)) {
    assert.match(l.medium, /^(sea_water|fresh_water|lube_oil|start_air)$/);
    assert.equal(l.geometry_basis, 'ESTIMATED');
  }
});
