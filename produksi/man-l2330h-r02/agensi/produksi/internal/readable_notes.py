"""Readable Indonesian evidence limits, shared by the builder and metadata refresh."""
def readable_note(part):
    ident=part['id']; component=part['component']; group=part['group']
    common='Model edukasi; bentuk dan posisi yang tidak berdimensi pada sumber merupakan perkiraan. Nomor OEM belum diverifikasi.'
    if ident.startswith('INT-LINER-') and component=='M37':
        return 'Diameter atas 300 mm dan tinggi 587 mm mengikuti D01 halaman 420; bore nominal 225 mm. Profil bertingkat, posisi terpasang dan dudukan flame ring merupakan perkiraan, bukan toleransi manufaktur.'
    if ident.startswith('INT-FLAME'):
        return 'Flame ring tampilan memakai diameter dalam 225 mm dan diameter luar 232 mm agar sesuai dudukan model. Ukuran dudukan dan celah belum didukung gambar OEM.'
    if group=='piston':
        return 'Tinggi piston 300 mm mengikuti ukuran nominal sumber. Diameter tampilan 224,5 mm memberi celah radial edukasi 0,25 mm terhadap bore 225 mm; ini bukan celah kerja OEM. Profil crown, alur ring, dinding skirt dan lubang pin diperkirakan agar bagian model dapat dirakit.'
    if group=='rod':
        return 'Lubang big end dan small end disesuaikan dengan bearing model lama, memakai celah radial tampilan 0,1 mm. Jarak pusat pin 580 mm masih perkiraan model lama. Angka 890 mm pada D01 adalah tinggi keseluruhan connecting rod, bukan jarak pusat pin.'
    if ident.startswith('INT-HEAD-CAST'):
        return 'D01 halaman 97 mendukung hubungan saluran masuk, saluran buang dan katup. Jalur berongga beradius 25 mm pada model merupakan perkiraan edukasi. Lubang guide, injektor dan stud telah dibuka; seluruh water jacket dan lorong cor OEM belum direkonstruksi.'
    if ident.startswith('INT-HEAD-GASKET'):
        return 'Outline 340 × 390 mm mengikuti footprint kepala pada model. Bore 225 mm dan empat lubang stud 35 mm dibuat agar sesuai rakitan; pola gasket serta celah ini belum diverifikasi sebagai ukuran OEM.'
    if ident.startswith('INT-VALVE-GUIDE'):
        return 'Guide memiliki lubang tembus untuk batang katup model. Celah radial 0,5 mm dipakai untuk keterbacaan model edukasi; celah manufaktur belum diketahui.'
    if ident.startswith('INT-VALVE-SEAT'):
        return 'Dudukan dibuat bertirus agar sesuai valve head model lama. Sudut kontak, ukuran lapping dan toleransi belum diverifikasi dari dokumen OEM.'
    if ident.startswith('INT-CAC'):
        return 'D01 halaman 290 mendokumentasikan air cooler tipe tabung dan mist catcher di sisi keluaran. Model menampilkan 36 tabung, dua batas header dan sembilan vane sebagai ilustrasi; jumlah, diameter, susunan laluan dan detail tube sheet OEM belum diketahui. Lubang tube sheet mengikuti tabung yang benar-benar dimodelkan.'
    if ident.startswith('INT-OIL-COOLER'):
        return 'Pelat baja tahan karat didokumentasikan untuk System 2; penerapannya pada pilihan System 1 masih inferensi. Enam belas pelat dan empat port adalah geometri edukasi. Jumlah OEM, seal dan pemisahan saluran oli/air antarpelat belum diverifikasi; jangan dianggap simulasi aliran penukar panas yang tervalidasi.'
    if ident.startswith('INT-TURBO'):
        return 'Fungsi turbo, poros bersama, dua plain bearing bush dan intake berfilter didukung D01 halaman 301. Bentuk casing, jumlah/profil sudu, celah dan kecepatan rotor merupakan ilustrasi, bukan data manufaktur atau CFD. Roda turbin dan poros dipisah untuk pemilihan komponen tetapi bergerak sebagai satu rotor.'
    if ident.startswith('INT-HT'):
        return 'Pompa HT sentrifugal didukung konfigurasi System 1. Bentuk impeller, tujuh sudu tampilan, poros dan casing merupakan perkiraan; jumlah sudu OEM, rasio penggerak dan arah putar belum terverifikasi.'
    if ident.startswith('INT-STARTER'):
        return 'D01 halaman 279–280 mendokumentasikan starter turbin udara, gearbox, safety clutch dan pinion yang masuk ke ring gear. Bentuk internal, jumlah gigi dan travel model adalah ilustrasi. Ring flywheel lama masih annulus halus, sehingga kontak gigi belum dapat dinyatakan tervalidasi.'
    if ident.startswith('INT-OIL-FILTER'):
        return 'Filter duplex didokumentasikan dengan satu atau dua cartridge kertas per ruang dan central safety basket. Model memilih satu cartridge per ruang. Rating kertas 10–15 µm dan safety mesh 60 µm berasal dari dokumen; lipatan dan kisi tampilan tidak memodelkan ukuran mikroskopis tersebut.'
    if ident.startswith('INT-OIL-PUMP') or ident.startswith('INT-OIL-RELIEF'):
        return 'Pompa gearwheel dan relief berpegas yang dapat disetel didukung D01 halaman 203–204. Pasangan roda gigi involute tampilan, poros, casing dan parameter relief bukan ukuran OEM. Pemeriksaan benturan hanya berlaku pada pasangan dan pose yang dicatat dalam laporan QA.'
    if ident.startswith('INT-OIL-THERMOSTAT'):
        return 'Fungsi bypass termostatik dan dua elemen pada ilustrasi sumber digunakan sebagai acuan. Ukuran kapsul, travel, mekanisme dan kalibrasi suhu belum diketahui; model tidak menyatakan respons termal fisik.'
    if ident.startswith('INT-INJECTOR'):
        return 'Bagian dipisahkan per silinder agar dapat dipilih dan diurai. Nozzle dan holder memiliki lubang untuk jarum serta sleeve model. Bentuk internal masih rekonstruksi edukasi karena exploded parts catalog Mk3 belum tersedia; lift jarum 0,4 mm dan timing tampilan bukan data kalibrasi OEM.'
    if group=='fuel':
        return 'D01 halaman 112 mendukung pompa per silinder, rack, gear ring, dua alur heliks plunger dan linkage berpegas. Casing model memiliki rongga barrel serta ruang gear/rack. Profil involute dan ukuran celah dibuat untuk pasangan edukasi yang dapat dirakit; jumlah gigi, travel dan kalibrasi OEM belum diketahui. Rack mengatur perintah bahan bakar, bukan berosilasi setiap putaran.'
    return common
