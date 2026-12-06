# Format zona — `kamar-mesin/zona@1`

Zona adalah satu area kamar mesin, misalnya purifier room, ECR, generator area atau pump flat. Isinya peralatan **non-rute**: peralatan yang tidak disambung pipa otomatis oleh router. Setiap benda wajib memiliki **kartu makna**.

Zona disimpan di `produksi/<paket>/model/zona/<id>.json`. Pemasangan zona di dunia diatur oleh GA (`ga.json` → `zona[]`), sehingga zona yang sama dapat dipindah pada varian kamar mesin lain.

Benda yang sudah berupa slot atau port di GA (pompa yang dirutekan, purifier LO, kompresor, botol angin, genset) **tidak** digambar ulang di zona. Zona hanya menambah perlengkapan di sekitarnya dan menyebut slot tersebut di `tersambung`.

## Kerangka lokal

- Origin berada di sudut `area.x[0]`, elevasi geladak `lantai`, `area.z[0]`.
- Sumbu x mengarah ke haluan, z ke kanan/starboard, y ke atas. Satuan meter.
- Lantai zona berada di y = 0. Semua benda harus berada di dalam `0..W × 0..H × 0..D` dengan `W = x1-x0`, `D = z1-z0`, `H = tinggi_m`.
- `pos` sebuah item adalah titik dasar item, yaitu tengah tapak di lantai. Primitif item ditulis relatif terhadap `pos`, lalu diputar `rot_y` derajat terhadap sumbu y. Putaran mengikuti aturan tangan kanan: +90 memutar sumbu +x lokal ke arah -z.

## Berkas

```json
{
  "schema": "kamar-mesin/zona@1",
  "id": "purifier",
  "nama": "Purifier room",
  "lantai": "geladak-2",
  "area": {"x": [19.0, 27.6], "z": [2.0, 9.0], "tinggi_m": 4.2},
  "status": "REPRESENTATIF",
  "makna": {"fungsi": "...", "kenapa_di_sini": "...", "bila_gagal": "..."},
  "material": {
    "cat_mesin_hijau": {"preset": "cat_mesin", "warna": "#7fa58a"},
    "cat_merah": {"preset": "cat_merah"}
  },
  "templat": {
    "purifier-hfo": [ {"p": "silinder", "a": [0,0,0], "b": [0,0.9,0], "r": 0.45, "m": "cat_mesin_hijau"} ]
  },
  "ruang": {
    "dinding": [
      {"dari": [0, 0], "ke": [8.6, 0], "tinggi": 4.2, "m": "dinding",
       "bukaan": [{"jenis": "pintu", "t0": 1.0, "t1": 1.9}, {"jenis": "jendela", "t0": 3.0, "t1": 4.2, "y0": 1.1, "y1": 1.9}]}
    ]
  },
  "item": [
    {
      "id": "pur-hfo-1", "tag": "FO-PUR-1", "nama": "HFO purifier No.1", "kategori": "mesin",
      "pos": [1.6, 0, 2.0], "rot_y": 0, "templat": "purifier-hfo",
      "kartu": {
        "fungsi": "Memisahkan air dan kotoran dari HFO dengan gaya sentrifugal.",
        "kenapa_di_sini": "Dekat settling dan service tank FO, di ruang tertutup karena risiko kebakaran.",
        "tersambung": ["FO settling tank (suction)", "FO service tank (discharge)", "sludge tank"],
        "bila_gagal": "HFO kotor ke M/E: filter tersumbat, injector aus, M/E slow down."
      },
      "basis": "ESTIMATED",
      "sumber": ["S1"]
    }
  ],
  "sumber": [{"id": "S1", "judul": "...", "url": "https://...", "dipakai_untuk": "...", "batas": "..."}]
}
```

## Primitif (`bentuk[]` atau `templat[]`)

Semua koordinat relatif terhadap `pos` item.

| `p` | Kunci | Arti |
|---|---|---|
| `kotak` | `a`, `b` (sudut berlawanan), `r?` (radius tepi, bawaan otomatis), `m` | Balok |
| `silinder` | `a`, `b` (pusat ujung), `r`, `r2?` (jari-jari ujung b, kerucut), `seg?`, `m` | Tabung/kerucut sepanjang a→b |
| `bola` | `c`, `r`, `sy?` (skala y, mis. 0.5 untuk dish end), `m` | Bola/elipsoid |
| `cincin` | `c`, `sumbu`, `R`, `t` (tebal), `m` | Torus: hand wheel, ring |
| `pipa` | `titik` (≥2 titik, belokan siku otomatis), `r`, `m`, `flens?` | Pipa lokal antarbenda dalam zona |
| `flens` | `c`, `n` (arah normal), `r`, `m` | Flens tipis |
| `kaca` | `a`, `b` | Panel kaca/sight glass transparan |
| `papan` | `c`, `n` (arah muka), `w`, `h`, `teks`, `warna?`, `warna_teks?` | Nameplate, rambu, label tag (teks ≤ 28 karakter) |
| `layar` | `c`, `n`, `w`, `h`, `jenis` (`alarm` \| `mimic` \| `grafik` \| `kamera`) | Layar menyala (ECR, panel) |
| `lampu` | `c`, `r?`, `warna` | Lampu indikator/emisi kecil |
| `pagar` | `titik`, `tinggi?` (1.0), `m?` | Handrail dua batang dengan tiang tiap ≤1,2 m |
| `grating` | `a`, `b` | Pelat grating (platform/catwalk), alfa berpola |

`m` merujuk ke kunci di `material` zona. Preset yang diizinkan diambil dari `.agents/skills/tempa/references/preset-material.json`: `cat_mesin`, `cat_motor`, `cat_bed`, `cat_pelindung`, `cat_pipa`, `cat_baut`, `cat_merah`, `perunggu`, `kuningan`, `baja_seng`, `baja_tahan_karat`, `baja_poros`, `baja_gelap`, `karet`, `rumah_manometer`, `gasket`, `plastik_kipas`, `keramik`. Override yang boleh dipakai: `warna`, `rough`, `metal`, `grime`.

Material bawaan tanpa deklarasi:

- `dinding`: sekat abu muda;
- `kaca`;
- `insulasi`: lapisan aluminium untuk pipa panas;
- `hitam`;
- `putih`;
- `kuning_bahaya`.

## Aturan mutu

1. **Bermakna.** Setiap item memiliki `kartu` lengkap: `fungsi`, `kenapa_di_sini`, `tersambung` (≥1), `bila_gagal`. Tiap bidang maksimal 2 kalimat, Bahasa Indonesia, istilah engine room. `nama` maksimal 60 karakter.
2. **Tampak nyata.** Mesin utama zona memakai 25–150 primitif yang meniru siluet nyata: alas/bedplate, motor, kopling, gauge, hand wheel, sight glass, nameplate, pipa lokal dengan flens. Benda kecil memakai 3–25 primitif. Total per zona ≤ 3000 primitif.
3. **Tidak bertumpuk.** Kotak-batas antaritem tidak boleh saling menembus kecuali hubungan sengaja (mis. pipa ke flens), dan item tidak boleh menembus keep-out GA. Sediakan walkway ≥ 0,8 m.
4. **Jujur.** `basis` bernilai `ESTIMATED`, `GENERIC_ONLY` atau `DOCUMENTED`, dengan `sumber` yang benar-benar dipakai. Jangan menulis angka OEM rekaan.
5. **Warna.** Gunakan kebiasaan kapal niaga: mesin hijau muda/abu, rambu keselamatan merah, bahaya kuning-hitam, dan pita pipa ISO 14726 bila ada pipa.

Periksa zona dengan `node .agents/skills/kamar-mesin/scripts/cek-zona.mjs produksi/kamar-mesin-r01/model/zona/<id>.json`.

## Bentuk primitif untuk kartu slot

Mesin di dalam slot GA (genset, purifier LO, kompresor, botol angin, pompa, cooler) digambar dari kartu sambungannya, bukan dari zona. Kartu dapat memakai DSL primitif yang sama:

```json
"bentuk": {"jenis": "primitif", "material": {"cat": {"preset": "cat_mesin", "warna": "#7fa58a"}}, "prim": [ {"p": "kotak", "a": [...], "b": [...], "m": "cat"} ]}
```

- Koordinat mengikuti kerangka lokal kartu, yaitu kerangka yang sama dengan `kotak` dan `port`. Posisi dan putaran slot diterapkan otomatis.
- Semua primitif wajib berada di dalam `kotak` kartu.
- Setiap `port` wajib berada di permukaan bentuk. Flens port digambar otomatis.
- Jangan mengganti `id` port. Bila `kotak` atau posisi port diubah, laporkan ke koordinator agar rute dibangun ulang.
- Periksa dengan `node .agents/skills/kamar-mesin/scripts/cek-zona.mjs produksi/kamar-mesin-r01/model/kartu/<id>.json`.
