# Membuat ulang R01

```bash
node .agents/skills/kamar-mesin/scripts/bangun.mjs produksi/kamar-mesin-r01          # validasi + model/rute.json
python3 .agents/skills/kamar-mesin/scripts/lod_dunia.py \
  .agents/skills/tempa/scripts/out/shinko_gj_80_25-lite.json \
  produksi/kamar-mesin-r01/model/aset/shinko_gj_80_25-dunia.json                    # LOD dunia pompa (dari bake Tempa)
python3 .agents/skills/kamar-mesin/scripts/rekam.py --paket produksi/kamar-mesin-r01  # bukti render
node .agents/skills/kamar-mesin/scripts/bundel.mjs produksi/kamar-mesin-r01 --keluar /tmp/km.html  # artefak review
```

Router: 46 link + 10 kolektor, urutan sambungan pendek dulu, lalu cabut-dan-rutekan-ulang untuk link yang bentrok.
LOD Shinko: penyederhanaan berhenti di ±82 ribu segitiga karena banyak komponen kecil tertutup (sirip motor, baut);
viewer memakai `THREE.LOD` (model Tempa saat dekat, bentuk ringan saat jauh).
Dikerjakan satu agen (Claude) tanpa subagen; QA independen belum dijalankan.
