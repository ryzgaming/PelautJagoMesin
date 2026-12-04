/* Tempa A definition; no OEM identity or dimensions claimed. */
(function(){'use strict';
const def={
  "id": "cooler_heater_shell_tube",
  "fitVisibleBounds": true,
  "judul": "Shell-and-Tube Cooler / Heater",
  "catatan": "Model generik edukatif. Dimensi, material dan jumlah estimasi. OEM, revisi bake dan QA independen belum terverifikasi.",
  "data": {
    "penuh": "out/cooler_heater_shell_tube.json",
    "lite": "out/cooler_heater_shell_tube-lite.json"
  },
  "potong": {
    "n": [
      0,
      0,
      1
    ],
    "w": 0
  },
  "mesh": {
    "shell": {
      "grup": "shell"
    },
    "saddles": {
      "grup": "saddles"
    },
    "sheet_front": {
      "grup": "sheet_front"
    },
    "sheet_rear": {
      "grup": "sheet_rear"
    },
    "head_front": {
      "grup": "head_front"
    },
    "head_rear": {
      "grup": "head_rear"
    },
    "baffle_01": {
      "grup": "baffle_01"
    },
    "baffle_02": {
      "grup": "baffle_02"
    },
    "baffle_03": {
      "grup": "baffle_03"
    },
    "seal_front": {
      "grup": "seal_front"
    },
    "seal_rear": {
      "grup": "seal_rear"
    }
  },
  "bagian": {
    "shell": {
      "n": "Shell dan nozzle shell-side",
      "f": "Menampung fluida di luar tube.",
      "m": "Baja bercat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "saddles": {
      "n": "Saddle support",
      "f": "Menopang badan horizontal.",
      "m": "Baja (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "sheet_front": {
      "n": "Front tube sheet",
      "f": "Menahan ujung tube dan memisahkan dua media.",
      "m": "Logam (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "sheet_rear": {
      "n": "Rear tube sheet",
      "f": "Menahan ujung tube dan memisahkan dua media.",
      "m": "Logam (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "head_front": {
      "n": "Inlet water box",
      "f": "Membagi fluida tube-side ke tube lurus.",
      "m": "Baja bercat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "head_rear": {
      "n": "Outlet water box",
      "f": "Mengumpulkan fluida tube-side.",
      "m": "Baja bercat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "baffle_01": {
      "n": "Segmental baffle 1",
      "f": "Mengarahkan shell-side melewati tube dan menyangga tube.",
      "m": "Logam (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "baffle_02": {
      "n": "Segmental baffle 2",
      "f": "Mengarahkan shell-side melewati tube dan menyangga tube.",
      "m": "Logam (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "baffle_03": {
      "n": "Segmental baffle 3",
      "f": "Mengarahkan shell-side melewati tube dan menyangga tube.",
      "m": "Logam (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "tube_bundle": {
      "n": "Tube bundle (37 tube ilustratif)",
      "f": "Dua fluida dipisahkan dinding tube; panas berpindah melaluinya.",
      "m": "Logam (estimasi)",
      "e": "Susunan fixed tubesheet satu pass; bukan data OEM.",
      "k": false
    },
    "fasteners": {
      "n": "Baut flange tembus (24 posisi ilustratif)",
      "f": "Mengikat head dan tube sheet pada flange shell.",
      "m": "Baja (estimasi)",
      "e": "Panjang/jumlah dari konstruksi visual, bukan part OEM.",
      "k": false
    },
    "head_washers": {
      "n": "Ring di bawah kepala baut (24 ilustratif)",
      "f": "Menyebarkan gaya tekan kepala baut pada water box.",
      "m": "Baja (estimasi)",
      "e": "Ring berlubang terpisah, bukan part number OEM.",
      "k": false
    },
    "nut_washers": {
      "n": "Ring sisi mur (24 ilustratif)",
      "f": "Menyebarkan gaya tekan mur ke flange shell.",
      "m": "Baja (estimasi)",
      "e": "Tebal/posisi perkiraan untuk pembelajaran.",
      "k": false
    },
    "nuts": {
      "n": "Mur heksagonal berlubang (24 ilustratif)",
      "f": "Menjepit rakitan flange melalui batang baut.",
      "m": "Baja (estimasi)",
      "e": "Lubang asli model, tanpa ulir/akurasi OEM.",
      "k": false
    },
    "seal_front": {
      "n": "Inlet head gasket",
      "f": "Perapat water box ke tube sheet; bore tetap terbuka.",
      "m": "Material perapat (estimasi)",
      "e": "Susunan generik edukatif; bukan part OEM.",
      "k": false
    },
    "seal_rear": {
      "n": "Outlet head gasket",
      "f": "Perapat water box ke tube sheet; bore tetap terbuka.",
      "m": "Material perapat (estimasi)",
      "e": "Susunan generik edukatif; bukan part OEM.",
      "k": false
    }
  },
  "urai": {
    "shell": [
      0,
      0.42,
      0
    ],
    "saddles": [
      0,
      -0.12,
      0
    ],
    "sheet_front": [
      -0.28,
      0,
      0
    ],
    "sheet_rear": [
      0.28,
      0,
      0
    ],
    "head_front": [
      -0.54,
      0,
      0
    ],
    "head_rear": [
      0.54,
      0,
      0
    ],
    "baffle_01": [
      -0.2,
      0.12,
      0
    ],
    "baffle_02": [
      0,
      0.12,
      0
    ],
    "baffle_03": [
      0.2,
      0.12,
      0
    ],
    "tube_bundle": [
      0,
      0,
      -0.38
    ],
    "fasteners": [
      0,
      0.15,
      0
    ],
    "head_washers": [0, 0.12, 0.10],
    "nut_washers": [0, 0.20, -0.10],
    "nuts": [0, 0.25, 0],
    "seal_front": [
      -0.41,
      0,
      0
    ],
    "seal_rear": [
      0.41,
      0,
      0
    ]
  },
  "sembunyiRakitan": [],
  "views": {
    "rakitan": {
      "t": [
        0,
        0.36,
        0
      ],
      "p": [
        -2.8,
        1.7,
        -3.4
      ]
    },
    "urai": {
      "t": [
        0,
        0.36,
        0
      ],
      "p": [
        -2.6,
        2,
        -5.2
      ],
      "fit": 1.15
    },
    "potongan": {
      "t": [
        0,
        0.36,
        0
      ],
      "p": [
        -1.8,
        1.3,
        -4.8
      ],
      "fit": 1.1
    }
  },
  "sudutQA": {
    "depan": {
      "p": [
        -3,
        0.65,
        0
      ],
      "t": [
        0,
        0.36,
        0
      ]
    },
    "belakang": {
      "p": [
        3,
        0.65,
        0
      ],
      "t": [
        0,
        0.36,
        0
      ]
    },
    "kiri": {
      "p": [
        0,
        0.8240000000000001,
        -4.800000000000001
      ],
      "t": [
        0,
        0.36,
        0
      ]
    },
    "kanan": {
      "p": [
        0,
        0.8240000000000001,
        4.800000000000001
      ],
      "t": [
        0,
        0.36,
        0
      ]
    },
    "atas": {
      "p": [
        0,
        4.5840000000000005,
        0.016
      ],
      "t": [
        0,
        0.36,
        0
      ]
    },
    "tigaperempat": {
      "t": [
        0,
        0.36,
        0
      ],
      "p": [
        -2.8,
        1.7,
        -3.4
      ]
    }
  },
  "labels": [],
  "catatanMode": {
    "rakitan": "Rakitan terpasang (estimasi).",
    "urai": "Ilustrasi urai rakitan, bukan prosedur overhaul.",
    "potongan": "Muka potong dan komponen dalam.",
    "animasi": "Heat exchanger statis; dua rute fluida belum terverifikasi."
  }
};
def.build=function(c){
const {THREE,G,grp,mat,mesh,addInst,polarPlaces}=c;
    const tubeGroup=grp('tube_bundle'),metal=mat('baja_tahan_karat'),steel=mat('baja_seng'),g=grp('fasteners');
    const headWashers=grp('head_washers'),nutWashers=grp('nut_washers'),nuts=grp('nuts');
    const tube=G.ring(.0125,.016,-.947,.947,32,.0004);
    // Section the central tube physically, exposing its lumen and two wall lands.
    // This is a display cut, not a tube deformation or a leak.
    const sh=new THREE.Shape();
    for(let i=0;i<=24;i++){const a=i*Math.PI/24,u=-.016*Math.sin(a),v=.016*Math.cos(a);if(i===0)sh.moveTo(u,v);else sh.lineTo(u,v);}
    for(let i=24;i>=0;i--){const a=i*Math.PI/24;sh.lineTo(-.0125*Math.sin(a),.0125*Math.cos(a));}
    sh.closePath();
    const section=G.withAux(new THREE.ExtrudeGeometry(sh,{depth:1.894,bevelEnabled:false,steps:1,curveSegments:1}).rotateY(Math.PI/2).translate(-.947,0,0));
    for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++)if(Math.abs(q+r)<=3){
      const y=0.34+0.048*(q+r/2),z=0.048*Math.sqrt(3)*r/2;
      const o=mesh(tube,metal,tubeGroup,'tube_bundle');o.position.set(0,y,z);
      // The negative-Z tubes are removed in the section view, not clipped into a fictitious solid.
      if(z<-.0001)c.hideInCut.push(o);
      if(q===0&&r===0){
        const cut=mesh(section,metal,tubeGroup,'tube_bundle');cut.position.copy(o.position);c.both(o,cut);
      }
    }
    // Educational joint, not an OEM schedule. Existing head flange seat |X|=.975
    // and inner shell flange seat |X|=.884 retain their SDF geometry.
    const outerFace=.92+.055,innerFace=.92-.036,headT=.0025,tailT=.003,nutT=.012;
    const washerHead=G.washerGeom(.0073,.0135,headT),washerNut=G.washerGeom(.0073,.0135,tailT);
    const hex=new THREE.Shape(),rHex=.022/Math.sqrt(3);
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3+Math.PI/6,xx=rHex*Math.cos(a),yy=rHex*Math.sin(a);
      if(k===0)hex.moveTo(xx,yy);else hex.lineTo(xx,yy);
    }
    hex.closePath();
    // A bored hexagon does not falsely intersect the solid bolt shank.
    const hole=new THREE.Path();hole.absarc(0,0,.0073,0,2*Math.PI,true);hex.holes.push(hole);
    const nutGeo=G.withAux(new THREE.ExtrudeGeometry(hex,{
      depth:nutT,steps:1,bevelEnabled:false,curveSegments:24
    }).rotateX(-Math.PI/2),.95);
    for(const s of [-1,1]){
      const stations=x=>polarPlaces(12,.226,Math.PI/12,'x',[s*x,.34,0],[s,0,0]);
      c.tag(addInst(g,G.boltGeom(.022,.010,.007,.110),steel,stations(outerFace+headT)),'fasteners');
      c.tag(addInst(headWashers,washerHead,steel,stations(outerFace)),'head_washers');
      c.tag(addInst(nutWashers,washerNut,steel,stations(innerFace-tailT)),'nut_washers');
      c.tag(addInst(nuts,nutGeo,steel,stations(innerFace-tailT-nutT)),'nuts');
    }
    return {};
};
TempaLab.daftar(def);
})();
