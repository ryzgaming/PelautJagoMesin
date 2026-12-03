#!/usr/bin/env node
// Gabungkan ui-workspace paket + pustaka + data menjadi satu HTML (untuk artefak review atau dibuka tanpa server).
//   node .agents/skills/kamar-mesin/scripts/bundel.mjs [produksi/kamar-mesin-r01] [--keluar <file.html>]
// Berkas hasil adalah turunan; jangan di-commit. Sumber kanonis tetap paket + skill.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve, dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..');
const args = process.argv.slice(2);
const ki = args.indexOf('--keluar');
const paket = resolve(repo, args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--keluar') || 'produksi/kamar-mesin-r01');
const keluar = ki >= 0 ? resolve(args[ki + 1]) : join(paket, 'agensi', 'qa', 'r01', 'kamar-mesin-r01-bundel.html');
const ui = join(paket, 'ui-workspace');
const aman = (t) => t.replace(/<\/script/gi, '<\\/script');
const J = (p) => JSON.parse(readFileSync(join(paket, p), 'utf8'));

const man = J('runtime/manifest.json'), konf = J(man.data.konfigurasi);
const berkas = {'runtime/manifest.json': man};
for (const p of [man.data.ga, man.data.konfigurasi, ...man.data.kartu, ...man.data.aset, ...(man.data.zona || []).filter((p) => existsSync(join(paket, p))), ...konf.sistem.map((s) => 'model/' + s)]) berkas[p] = J(p);
for (const r of [man.gaya, man.preset_tempa].filter(Boolean)) berkas[r] = JSON.parse(readFileSync(join(repo, r), 'utf8'));

let html = readFileSync(join(ui, 'index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, h) => `<style>\n${readFileSync(join(ui, h), 'utf8')}\n</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, s) => `<script>\n${aman(readFileSync(resolve(ui, s), 'utf8'))}\n</script>`);
html = html.replace('<!-- pustaka bersama', `<script>window.__KM_BUNDEL=${aman(JSON.stringify({paket: relative(repo, paket), berkas}))};</script>\n<!-- pustaka bersama`);
writeFileSync(keluar, html);
console.log(relative(repo, keluar), (html.length / 1e6).toFixed(2) + ' MB');
