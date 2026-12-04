# HiMSEN: pemeriksaan otomatis setelah ekspor GLB
Jalankan di cloud, bukan di laptop: `python review.py HI-MODEL.glb --report audit.json --strict`.
Status nonnol 2 berarti masih ada gagal atau bukti belum cukup; jangan mempromosikan versi sebagai realistis hanya karena proses render berhasil. Opsi `--expect-sha256` mengikat hasil pada revisi yang ditinjau. Mode tanpa --strict menulis laporan untuk draf ilustratif yang tetap perlu ditinjau.
- Data: jumlah cylinder, diameter minimum geometri liner per cylinder, pergerakan piston dari track ekspor, node komponen A15000 yang benar-benar aktif.
- Bentuk: tampang luar enam sudut serta dua bidang potongan internal. Gunakan pasangan mask PBM P4 yang berversi, diselaraskan dengan sudut, skala, pose dan ruang potong sama. Isi referensi/URL dan titik frame sebagai bukti; jangan masukkan aset pihak lain dalam paket situs tanpa hak. Tes hanya overlap siluet, tidak meluluskan warna, material, atau kekasaran.
- Video pencarian adalah leads. Listing/thumbnail/hasil otomatis tidak menetapkan tipe atau posisi asli; reviewer mengikat sumber yang tepat sebelum angka visual dapat dinilai.
- Temuan R00: 6 bore @ 210 mm dan 6 stroke @ 320 mm lulus secara nominal; water jacket, flame ring, dan sealing ring belum ada sebagai mesh terpisah di R00. Tampak luar dan bahan unit video belum terverifikasi.
- Ambang numerik 0,05 mm adalah ambang pembandingan digital untuk skrip, bukan toleransi maker.
- Fixture synthetic menguji tampangan cocok dan tampangan salah, juga menolak tipe, kamera, hash dan potongan yang berbeda. Fixture itu bukan bukti mesin nyata.
