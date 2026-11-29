var ICONS={
 learn:'<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
 op:'<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l4-5"/><circle cx="12" cy="16" r="1.4"/>',
 ex:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/><path d="M3 17.5l9 5 9-5" opacity=".5"/>',
 ws:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8 6.2 21l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
 mt:'<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 rot:'<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
 zi:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M11 8v6M8 11h6"/>',
 zo:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M8 11h6"/>',
 reset:'<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
 xray:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 sec:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16"/><path d="M13 5h6v14h-6z" fill="currentColor" opacity=".35" stroke="none"/>',
 mat:'<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="16" cy="10" r="1.3"/>',
 iso:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
 pins:'<circle cx="12" cy="10" r="6"/><path d="M12 16v5"/>',
 run:'<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z"/>',
 panel:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
 close:'<path d="M6 6l12 12M18 6L6 18"/>',
 back:'<path d="M15 5l-7 7 7 7"/>',
 sys:'<path d="M3 8h5v8H3M8 12h4M12 6h4v12h-4M16 12h5"/><circle cx="18.5" cy="12" r="1.2"/>',
 tr:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M10.5 7.5v3.5M10.5 13.4v.1"/>',
 mot:'<rect x="5" y="7" width="12" height="10" rx="2"/><path d="M17 12h4M8 7V5h6v2M7 17v2M15 17v2"/>',
 disc:'<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L20 20M7.5 10h5M10 7.5v5"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 land:'<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 4l-2 2 2 2M5 6h5"/>'};
function ico(n){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+ICONS[n]+'</svg>';}
var MODES=[["learn","Learn","Belajar komponen"],["op","Operation","Operasi dan putaran"],["ex","Disassembly","Bongkar bertingkat"],["ws","Workshop","Bengkel virtual"],["mt","Maintenance","Perawatan"]];
function buildDom(cfg){
  var U=cfg.unitName||"Pompa",u=U.toLowerCase();
  if(cfg.separator&&MODES.length===5){MODES.splice(1,0,["sys","System","System: proses separasi purifier"]);MODES.push(["tr","Troubleshoot","Troubleshooting purifier"]);}
  if(cfg.aircomp&&MODES.length===5){MODES.splice(1,0,["sys","System","System: alur udara start langkah demi langkah"]);MODES.push(["tr","Troubleshoot","Troubleshooting kompresor udara"]);
    if(window.PelautCompDisc&&window.PPCompCatalog)MODES.push(["disc","Pilih Merek","Pilih merek dan model kompresor: data resmi, bandingkan, terapkan"]);}
  if(cfg.plant&&MODES.length===5){MODES.splice(1,0,["sys","System","System Overview: jalur air laut"]);MODES.push(["tr","Troubleshoot","Troubleshooting"],["mot","Motor","Motor Configuration"]);
    if(window.PelautSimDiscovery&&window.PPCatalog)MODES.push(["disc","Pump Discovery","Pump Discovery Center: cari, bandingkan, dan terapkan pompa"]);}
  var vb=cfg.variants.length>1?'<div class="seg" role="group" aria-label="'+cfg.variantLabel+'">'+cfg.variants.map(function(v,i){return '<button id="var'+i+'" aria-pressed="'+(i===0)+'">'+v.label+'</button>'}).join("")+'</div>':'';
  var hint=cfg.hint||'Seret untuk memutar, cubit atau scroll untuk zoom, ketuk komponen untuk memilih.';
  var cb=function(id,ic,t,pr,title){return '<button class="btn cb" id="'+id+'" type="button"'+(pr!==undefined?' aria-pressed="'+pr+'"':'')+(title?' title="'+title+'"':'')+'>'+ico(ic)+'<span>'+t+'</span></button>';};
  var legst='<ul class="legst"><li><span class="st st-resmi">Data resmi</span> tertulis di dokumen pabrikan: nomor, nama, jumlah, material, dimensi.</li><li><span class="st st-int">Interpretasi</span> fungsi, lokasi, dan hubungan antarbagian yang disusun dari dokumen dan pengetahuan teknik umum.</li><li><span class="st st-est">Estimasi visual</span> bentuk dan posisi 3D yang disederhanakan; bukan gambar kerja pabrik.</li><li><span class="st st-belum">Belum tersedia</span> tidak tercantum di dokumen sumber, dan sengaja tidak diisi dengan tebakan.</li></ul>';
  $("app").innerHTML='<div class="simapp" id="simroot">'+
   '<header class="topbar"><button class="btn cb icon" id="bMenu" type="button" aria-pressed="true" aria-controls="modebar" aria-label="Tampilkan atau sembunyikan menu mode">'+ico("menu")+'</button>'+(window.PV_STANDALONE?'':'<a class="tback" href="../../" aria-label="Semua model">'+ico("back")+'</a>')+
    '<div class="brand"><span class="eyebrow">'+cfg.eyebrow+'</span><h1>'+cfg.title+'</h1></div>'+
    '<div class="stats"><div class="stat"><span class="k">Mode</span><span id="stMode">Learn</span></div>'+
    '<div class="stat"><span class="k">'+U+'</span><span id="stRun" class="st st-est">Berhenti</span></div>'+
    '<div class="stat ssel"><span class="k">Komponen</span><span id="stSel">–</span></div></div>'+
    '<button class="btn cb" id="bLand" type="button" hidden title="Masuk mode landscape">'+ico("land")+'<span>Landscape</span></button>'+
    '<button class="btn cb" id="bPanel" type="button" aria-pressed="true" aria-controls="shop">'+ico("panel")+'<span>Panel</span></button></header>'+
   '<div class="orihint" id="oriHint" hidden role="note"><span>Putar perangkat ke posisi landscape agar area 3D lebih luas. Mode portrait tetap bisa dipakai.</span><button class="btn" id="oriGo" type="button">Rotate Device</button><button class="btn icon" id="oriX" type="button" aria-label="Tutup saran">'+ico("close")+'</button></div>'+
   '<nav class="modebar" id="modebar" aria-label="Mode simulator">'+MODES.map(function(m){return '<button type="button" class="mode" id="m-'+m[0]+'" aria-pressed="false" title="'+m[2]+'">'+ico(m[0])+'<span>'+m[1]+'</span></button>';}).join("")+'</nav>'+
   '<main class="center"><div class="stage" id="stage">'+
    '<canvas id="gl" role="img" aria-label="Model 3D '+cfg.title+'. Seret untuk memutar."></canvas><div class="pins" id="pins"><svg class="leaders" id="leaders" xmlns="http://www.w3.org/2000/svg"></svg></div><div class="legend" id="legend" hidden></div><div class="tip" id="tip" hidden></div>'+
    '<div class="pumpnote" id="pumpNote" hidden></div><div class="selchip" id="selchip"><span id="selname"></span><button class="btn primary" id="selgo">Detail</button></div><p class="hint" id="hint">'+hint+'</p></div>'+
    '<div class="toolbar ctrl" id="ctrl" aria-label="Kontrol tampilan">'+cb("bRot","rot","Rotate",false,"Putar kamera otomatis")+cb("bZo","zo","Zoom −")+cb("bZi","zi","Zoom +")+
     '<div class="exwrap">'+ico("ex")+'<label for="ex">Explode</label><input type="range" id="ex" min="0" max="1" step="0.01" value="0"></div>'+cb("bReset","reset","Reset",undefined,"Reset kamera dan explode")+
     '<span class="sep" aria-hidden="true"></span>'+cb("bXray","xray","X-ray",false,"Rumah komponen tembus pandang")+cb("bSection","sec","Potong",false,cfg.unitName?"Belah "+u+" di bidang vertikal sumbu":"Belah pompa di bidang vertikal poros")+
     cb("bMat","mat","Material",false,"Warnai tiap komponen menurut materialnya")+cb("bIso","iso","Isolasi",false,"Tampilkan hanya bagian terpilih")+cb("bPins","pins","Nomor",true,"Pin nomor bagian")+
     '<span class="sep" aria-hidden="true"></span>'+cb("bSpin","run","Play",false,"Jalankan "+u)+vb+'</div></main>'+
   '<aside class="ipanel" id="shop" aria-label="Panel informasi"><div class="rsz" id="rsz" role="separator" aria-orientation="vertical" aria-label="Ubah lebar panel" tabindex="0"></div><div class="grab" aria-hidden="true"></div><div class="ph"><h2 id="pTitle">Learn</h2><button class="btn cb icon" id="bClose" type="button" aria-label="Tutup panel">'+ico("close")+'</button></div>'+
    '<div class="pbody" id="pbody"><div id="shopBody"></div>'+
     '<div id="browse"><div class="card" id="detail"></div><div id="treeWrap"><h3 class="th">Component tree</h3><ol class="pl tree" id="plist" aria-label="Pohon komponen"></ol></div></div>'+
     '<div id="quizbox" class="card quiz" hidden></div><button class="btn primary" id="bQuiz">Mulai mode kuis</button>'+
     '<div id="learnMore">'+cfg.cards.map(function(c,i){return '<details class="card"'+(/Tentang/.test(c.title)?' open':'')+'><summary>'+c.title+'</summary>'+c.html+'</details>'}).join("")+
     '<details class="card"><summary>Cara membaca status data</summary>'+legst+'</details></div></div></aside></div>';
  document.title=cfg.title;
}

