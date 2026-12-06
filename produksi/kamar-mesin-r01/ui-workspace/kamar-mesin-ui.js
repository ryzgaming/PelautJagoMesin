/* UI kamar mesin R01: tombol, panel sistem/tur/slot/info. Runtime 3D ada di KamarMesinDunia (dunia.js). */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const PAKET = '../';

  async function ambilJSON(path) {
    const B = window.__KM_BUNDEL;
    if (B) {
      if (B.berkas && Object.prototype.hasOwnProperty.call(B.berkas,path)) return B.berkas[path];
      throw new Error('Data tidak tersedia dalam kandidat privat: ' + path);
    }
    const r = await fetch(PAKET + path);
    if (!r.ok) throw new Error('gagal memuat ' + path + ' (' + r.status + ')');
    return r.json();
  }
  async function ambilRepo(path) {
    const B = window.__KM_BUNDEL;
    if (B) {
      if (B.berkas && Object.prototype.hasOwnProperty.call(B.berkas,path)) return B.berkas[path];
      throw new Error('Dependensi data tidak tersedia dalam kandidat privat: ' + path);
    }
    const r = await fetch('../../../' + path);
    if (!r.ok) throw new Error('gagal memuat ' + path);
    return r.json();
  }

  const sheets = ['sistem', 'slot', 'info', 'sudut', 'tentang', 'tur'];
  function tutupSemua(kecuali) { for (const s of sheets) if (s !== kecuali) $('#km-sheet-' + s).classList.remove('buka'); }
  function buka(nama, html) {
    const el = $('#km-sheet-' + nama);
    if (html !== undefined) el.innerHTML = html;
    tutupSemua(nama); el.classList.add('buka');
    el.querySelectorAll('[data-tutup]').forEach((b) => b.onclick = () => el.classList.remove('buka'));
    return el;
  }
  const kepala = (judul) => `<h3><span>${esc(judul)}</span><button class="km-x" data-tutup aria-label="Tutup">×</button></h3>`;

  async function mulai() {
    const man = await ambilJSON('runtime/manifest.json');
    const ga = await ambilJSON(man.data.ga), konf = await ambilJSON(man.data.konfigurasi);
    const kartu = {};
    for (const p of man.data.kartu) { const k = await ambilJSON(p); kartu[k.id] = k; }
    const zona = {};
    for (const p of man.data.zona || []) { try { const z = await ambilJSON(p); zona[z.id] = z; } catch (e) { console.warn('zona tidak termuat', p, e); } }
    const sistem = [];
    for (const p of konf.sistem) sistem.push(await ambilJSON('model/' + p));
    const aset = {};
    for (const p of man.data.aset) { try { aset[p.replace(/^model\//, '')] = await ambilJSON(p); } catch (e) { console.warn(e); } }
    let gaya = null;
    try { gaya = await ambilRepo(man.gaya); } catch (e) { /* gaya bawaan pustaka aliran */ }
    let presetTempa = null;
    try { presetTempa = await ambilRepo(man.preset_tempa); } catch (e) { console.warn('preset Tempa tidak termuat', e); }
    const mobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
    const d = await KamarMesinDunia.mulai({kanvas: $('#km-kanvas'), lapisLabel: $('#km-label'), lapisAnotasi: $('#km-anotasi'),
      data: {ga, kartu, sistem, konfigurasi: konf, zona}, aset, gaya, presetTempa, mobile});
    $('#km-memuat').remove();

    const btn = {sistem: $('#km-btn-sistem'), tur: $('#km-btn-tur'), slot: $('#km-btn-slot'), label: $('#km-btn-label'), xray: $('#km-btn-xray')};
    let pilihSistem = null, alir = true;

    function panelSistem() {
      const baris = [`<button class="km-baris" data-sys="" aria-pressed="${!pilihSistem}"><span class="km-titik" style="background:#c9d1d5"></span><span>Semua sistem</span></button>`]
        .concat(d.sistem.map((s) => `<button class="km-baris" data-sys="${s.id}" aria-pressed="${pilihSistem === s.id}"><span class="km-titik" style="background:${s.warna}"></span><span><b>${esc(s.nama)}</b><br><span class="km-kecil">${esc(s.varian)}</span></span></button>`));
      const el = buka('sistem', kepala('Sistem perpipaan') + baris.join('') +
        `<button class="km-baris" id="km-alir" aria-pressed="${alir}"><span>Animasikan aliran di pipa sistem terpilih</span></button>` +
        `<button class="km-btn" id="km-mulai-tur" style="width:100%;margin-top:6px">Telusuri ${esc(pilihSistem ? d.sistem.find((s) => s.id === pilihSistem).nama.toLowerCase() : 'air laut')}</button>` +
        `<p class="km-catatan">Warna mengikuti keluarga warna ISO 14726. Rute dan ukuran pipa adalah estimasi pada tata letak representatif.</p>`);
      el.querySelectorAll('[data-sys]').forEach((b) => b.onclick = () => { pilihSistem = b.dataset.sys || null; d.setSistem(pilihSistem); btn.sistem.setAttribute('aria-pressed', String(!!pilihSistem)); panelSistem(); });
      $('#km-alir').onclick = () => { alir = !alir; d.setAlir(alir); panelSistem(); };
      $('#km-mulai-tur').onclick = () => mulaiTur();
    }
    function mulaiTur() { tutupSemua(); d.tur.mulai(pilihSistem || 'air-laut'); }
    btn.sistem.onclick = () => ($('#km-sheet-sistem').classList.contains('buka') ? tutupSemua() : panelSistem());
    btn.tur.onclick = () => (btn.tur.getAttribute('aria-pressed') === 'true' ? d.tur.tutup() : mulaiTur());
    btn.label.onclick = () => { const on = btn.label.getAttribute('aria-pressed') !== 'true'; btn.label.setAttribute('aria-pressed', String(on)); d.setLabel(on); };
    btn.xray.onclick = () => { const on = btn.xray.getAttribute('aria-pressed') !== 'true'; btn.xray.setAttribute('aria-pressed', String(on)); d.setXray(on); };

    // tur
    let turTerakhir = null;
    d.on('tur', (t) => {
      turTerakhir = t;
      $('#km-tur').classList.toggle('buka', !!t);
      btn.tur.setAttribute('aria-pressed', String(!!t));
      if (!t) { $('#km-sheet-tur').classList.remove('buka'); return; }
      pilihSistem = t.sistem; btn.sistem.setAttribute('aria-pressed', 'true');
      $('#km-tur-no').textContent = `${t.i + 1}/${t.n} · ${t.nama}${t.tersedia === false ? ' · target tidak tersedia' : ''}`;
      if ($('#km-sheet-tur').classList.contains('buka')) detailTur();
    });
    function detailTur() {
      const t = turTerakhir; if (!t) return;
      const s = d.sistem.find((x) => x.id === t.sistem);
      const sys = window.__kamar.data.sistem.find((x) => x.id === t.sistem);
      const el = buka('tur', kepala('Telusuri: ' + s.nama) + sys.tur.map((l, i) =>
        `<button class="km-baris" data-i="${i}" aria-pressed="${i === t.i}"><span class="km-kecil">${i + 1}</span><span>${esc(l.teks)}</span></button>`).join('') +
        (t.tersedia === false ? '<p class="km-putus">Target langkah ini tidak tersedia setelah pergantian slot. Penunjuk disembunyikan; kamera tidak diarahkan ke lokasi pengganti.</p>' : `<p class="km-catatan">Sudut kamera langkah ini dipilih dari ${t.pilihan.kandidat} kandidat (azimut ${t.pilihan.az}°, elevasi ${t.pilihan.el}°, ${Math.round(t.pilihan.terlihat * 100)}% titik sampel terlihat).</p>`));
      el.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => d.tur.ke(+b.dataset.i));
    }
    $('#km-tur-maju').onclick = () => d.tur.maju();
    $('#km-tur-mundur').onclick = () => d.tur.mundur();
    $('#km-tur-tutup').onclick = () => d.tur.tutup();
    $('#km-tur-detail').onclick = () => { const b = $('#km-sheet-tur').classList.contains('buka'); if (b) tutupSemua(); else detailTur(); $('#km-tur-detail').setAttribute('aria-expanded', String(!b)); };

    // slot & tukar
    function panelSlot() {
      const el = buka('slot', kepala('Slot mesin') + `<p class="km-catatan" style="margin-top:0">Slot adalah tempat dudukan. Mengganti isi slot menghitung ulang pipa penghubung; kolektor dan pipa utama tetap.</p>` +
        d.slot().map((s) => `<div class="km-baris" style="display:block;cursor:default"><b>${esc(s.nama)}</b><br><span class="km-kecil">${esc(s.namaIsi)}</span>
          ${s.kandidat.length > 1 ? '<div style="margin-top:6px">' + s.kandidat.map((k) => `<button class="km-btn" style="min-height:32px;margin:2px;font-size:12px" data-slot="${s.id}" data-kartu="${k.id}" aria-pressed="${k.id === s.isi}">${esc(k.nama.replace(/ \(.*\)$/, ''))}</button>`).join('') + '</div>' : ''}</div>`).join('') +
        `<button class="km-btn" id="km-kembali" style="width:100%;margin-top:6px">Kembalikan konfigurasi standar</button>`);
      el.querySelectorAll('[data-slot]').forEach((b) => b.onclick = async () => { b.disabled = true; await d.tukar(b.dataset.slot, b.dataset.kartu); });
      $('#km-kembali').onclick = async () => { await d.kembalikan(); panelSlot(); };
    }
    btn.slot.onclick = () => ($('#km-sheet-slot').classList.contains('buka') ? tutupSemua() : panelSlot());
    d.on('tukar', (r) => {
      btn.slot.setAttribute('aria-pressed', String(!!r));
      if (!r) return;
      const putus = r.pipa.filter((p) => p.status === 'putus');
      const bentrok = r.pipa.filter((p) => p.status === 'bentrok');
      const totalBentrok = r.ringkasan ? r.ringkasan.bentrok : bentrok.length;
      buka('info', kepala('Isi slot ditukar') + `<p><b>${esc(r.nama)}</b><br><span class="km-kecil">${esc(r.status)}</span></p>
        <p class="km-kecil">Ukuran (P × T × L): ${r.ukuran.join(' × ')} m — standar slot ${r.ukuran_standar.join(' × ')} m</p>
        <p>${r.pipa.length} pipa tersambung ke slot ini; ${r.dirutekan_ulang.length} pipa dirutekan ulang di seluruh ruang.</p>
        ${putus.length ? `<p class="km-putus">${putus.length} pipa putus: port tidak ada di kartu sambungan mesin ini.</p>` + putus.map((p) => `<div class="km-port"><span>${esc(p.label)}</span><span class="km-putus">putus</span></div>`).join('') : ''}
        ${totalBentrok ? `<p class="km-putus">${totalBentrok} rute masih bentrok di ruang ini.</p>` + bentrok.map((p) => `<div class="km-port"><span>${esc(p.label)}</span><span class="km-putus">bentrok</span></div>`).join('') : ''}
        ${!putus.length && !totalBentrok && !(r.ringkasan && r.ringkasan.putus) ? '<p class="km-ok">Semua pipa tersambung tanpa bentrok menurut router.</p>' : ''}
        ${r.catatan ? `<p class="km-catatan">${esc(r.catatan)}</p>` : ''}
        <button class="km-btn" id="km-kembali2" style="width:100%;margin-top:8px">Kembalikan konfigurasi standar</button>`);
      $('#km-kembali2').onclick = () => d.kembalikan();
    });

    // info pilih
    d.on('pilih', (x) => {
      if (!x) { $('#km-sheet-info').classList.remove('buka'); return; }
      if (x.jenis === 'pipa') {
        buka('info', kepala(x.nama) + `<p><span class="km-chip">${esc(x.media || '')}</span><span class="km-chip">DN${x.dn}</span>${x.panjang_m ? `<span class="km-chip">${x.panjang_m.toFixed(1)} m</span>` : ''}</p>` +
          (x.dari ? `<p class="km-kecil">Dari <b>${esc(x.dari)}</b><br>ke <b>${esc(x.ke)}</b></p>` : '') + `<p class="km-catatan">Rute dihasilkan router dari tata letak representatif (estimasi).</p>`);
        return;
      }
      if (x.jenis === 'zona') {
        const k = x.kartu || {}, BAS = {ESTIMATED: 'estimasi', GENERIC_ONLY: 'umum (generik)', DOCUMENTED: 'terdokumentasi'};
        buka('info', kepala(x.nama) +
          `<p><span class="km-chip">${esc(x.zona.nama)}</span>${x.tag ? `<span class="km-chip">${esc(x.tag)}</span>` : ''}<span class="km-lencana">${esc(BAS[x.basis] || x.basis)}</span></p>` +
          `<dl class="km-makna"><dt>Fungsi</dt><dd>${esc(k.fungsi || '')}</dd><dt>Kenapa di sini</dt><dd>${esc(k.kenapa_di_sini || '')}</dd>` +
          `<dt>Tersambung ke</dt><dd>${(k.tersambung || []).map((t) => `<span class="km-chip">${esc(t)}</span>`).join('')}</dd><dt>Bila gagal</dt><dd>${esc(k.bila_gagal || '')}</dd></dl>` +
          (x.sumber && x.sumber.length ? `<p class="km-catatan">Sumber: ${x.sumber.map((s) => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.judul)}</a>` : esc(s.judul)).join(' · ')}</p>` : '') +
          `<p class="km-catatan">Ukuran dan posisi representatif, belum QA independen.</p>`);
        return;
      }
      const sistemNama = (x.sistem || []).map((id) => (d.sistem.find((s) => s.id === id) || {nama: id}).nama);
      const mk = x.makna ? `<dl class="km-makna"><dt>Fungsi</dt><dd>${esc(x.makna.fungsi)}</dd><dt>Kenapa di sini</dt><dd>${esc(x.makna.kenapa_di_sini)}</dd><dt>Bila gagal</dt><dd>${esc(x.makna.bila_gagal)}</dd></dl>` : '';
      buka('info', kepala(x.nama) + mk + (x.kartu ? `<p><b>${esc(x.kartu.nama)}</b><br><span class="km-lencana">${esc(x.kartu.status)}</span></p><p class="km-kecil">${esc(x.kartu.basis)}</p>${x.kartu.catatan ? `<p class="km-catatan">${esc(x.kartu.catatan)}</p>` : ''}` : '') +
        `<p>${sistemNama.map((n) => `<span class="km-chip">${esc(n)}</span>`).join('')}</p>` +
        (x.ports.length ? '<div>' + x.ports.map((p) => `<div class="km-port"><span>${esc(p.id.replace(/_/g, ' '))} · DN${p.dn}</span><span class="${p.status === 'ok' ? 'km-ok' : p.status === 'fase 2' ? 'km-fase' : 'km-putus'}">${esc(p.label || p.status)}</span></div>`).join('') + '</div>' : '') +
        (x.kandidat && x.kandidat.length > 1 ? `<p class="km-kecil" style="margin-top:10px">Isi slot lain yang cocok:</p>` + x.kandidat.map((k) => `<button class="km-btn" style="margin:2px;min-height:34px" data-kartu="${k.id}" aria-pressed="${k.aktif}">${esc(k.nama.replace(/ \(.*\)$/, ''))}</button>`).join('') : ''));
      document.querySelectorAll('#km-sheet-info [data-kartu]').forEach((b) => b.onclick = () => d.tukar(x.slot, b.dataset.kartu));
    });

    // mode POV: joystick, naik/turun flat, petunjuk
    const joy = $('#km-joy'), knop = $('#km-joy-knop'), lvl = $('#km-level'), tip = $('#km-petunjuk');
    let joyId = null;
    const joyGerak = (e) => {
      const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2 - 18;
      let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy); if (m > R) { dx *= R / m; dy *= R / m; }
      knop.style.transform = `translate(${dx}px, ${dy}px)`; d.gerak(dx / R, dy / R);
    };
    joy.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); joyGerak(e); e.preventDefault(); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyGerak(e); });
    const joyLepas = (e) => { if (e.pointerId !== joyId) return; joyId = null; knop.style.transform = ''; d.gerak(0, 0); };
    joy.addEventListener('pointerup', joyLepas); joy.addEventListener('pointercancel', joyLepas);
    lvl.onclick = () => d.pindahLevel();
    let tipT = null;
    d.on('mode', (m) => {
      const pov = m.mode === 'pov';
      joy.classList.toggle('buka', pov); lvl.classList.toggle('buka', pov);
      lvl.textContent = 'Pakai tangga';
      if (pov && !tipT) { tip.textContent = mobile ? 'Geser layar untuk menoleh · joystick untuk berjalan' : 'Seret untuk menoleh · WASD untuk berjalan · Shift lari'; tip.classList.add('buka'); tipT = setTimeout(() => tip.classList.remove('buka'), 6000); }
    });
    { const st0 = d.status(); if (st0.mode === 'pov') { joy.classList.add('buka'); lvl.classList.add('buka'); tip.textContent = mobile ? 'Geser layar untuk menoleh · joystick untuk berjalan' : 'Seret untuk menoleh · WASD untuk berjalan · Shift lari'; tip.classList.add('buka'); tipT = setTimeout(() => tip.classList.remove('buka'), 6000); } }

    // sudut & tentang
    $('#km-btn-sudut').onclick = () => {
      const el = buka('sudut', kepala('Sudut pandang') + `<button class="km-baris" data-m="pov"><span><b>Berdiri di kamar mesin</b><br><span class="km-kecil">Sudut pandang orang, berjalan di antara mesin</span></span></button>` +
        ['3/4', 'depan', 'belakang', 'kiri', 'kanan', 'atas'].map((s) => `<button class="km-baris" data-s="${s}">Ikhtisar ${s === '3/4' ? 'tiga perempat' : 'dari ' + s}</button>`).join(''));
      el.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => { d.sudut(b.dataset.s); tutupSemua(); });
      el.querySelector('[data-m]').onclick = () => { d.mode('pov'); tutupSemua(); };
    };
    $('#km-judul').onclick = () => buka('tentang', kepala('Tentang kamar mesin R01') +
      `<p>Kamar mesin kapal kargo umum dengan <b>tata letak representatif</b>: lambung, gading, slot, kolektor dan rute pipa adalah estimasi untuk belajar alur sistem, bukan gambar kapal tertentu.</p>
      <p>Pompa air laut memakai model Tempa Shinko GJ 80-25. Mesin lain masih bentuk perwakilan sampai modelnya dibuat dan kartu sambungannya diverifikasi.</p>
      <p class="km-kecil">Sistem aktif: air laut, air tawar jacket, minyak lumas, udara start. Bahan bakar dan gas buang menyusul.</p>
      ${(window.__KM_BUNDEL && window.__KM_BUNDEL.missingOptionalData || []).length ? '<p class="km-catatan">Zona FWG belum tersedia pada snapshot sumber ini. Kandidat tidak menambahkan bentuk pengganti.</p>' : ''}
      <p class="km-catatan">Belum lulus QA independen. Sumber dan status data: produksi/kamar-mesin-r01/agensi/referensi/SUMBER.md</p>`);

    window.__kamar = {d, siap: true, data: {ga, kartu, sistem, konfigurasi: konf, zona}};
  }
  mulai().catch((e) => { console.error(e); const m = $('#km-memuat'); if (m) m.textContent = 'Kamar mesin gagal dimuat: ' + e.message; window.__kamar = {siap: false, galat: String(e)}; });
})();
