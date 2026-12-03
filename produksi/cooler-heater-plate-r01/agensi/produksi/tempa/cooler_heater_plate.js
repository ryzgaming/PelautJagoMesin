/* Tempa A definition; no OEM identity or dimensions claimed. */
(function(){'use strict';
const def={
  "id": "cooler_heater_plate",
  "fitVisibleBounds": true,
  "judul": "Plate Heat Exchanger",
  "catatan": "Model generik edukatif. Dimensi, material dan jumlah estimasi. OEM, revisi bake dan QA independen belum terverifikasi.",
  "data": {
    "penuh": "out/cooler_heater_plate.json",
    "lite": "out/cooler_heater_plate-lite.json"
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
    "frame": {
      "grup": "frame"
    },
    "pressure": {
      "grup": "pressure"
    },
    "ports": {
      "grup": "ports"
    },
    "feet": {
      "grup": "feet"
    },
    "support": {
      "grup": "support"
    },
    "carrying": {
      "grup": "carrying"
    },
    "guiding": {
      "grup": "guiding"
    },
    "plate_01": {
      "grup": "plate_01"
    },
    "gasket_01": {
      "grup": "gasket_01"
    },
    "plate_02": {
      "grup": "plate_02"
    },
    "gasket_02": {
      "grup": "gasket_02"
    },
    "plate_03": {
      "grup": "plate_03"
    },
    "gasket_03": {
      "grup": "gasket_03"
    },
    "plate_04": {
      "grup": "plate_04"
    },
    "gasket_04": {
      "grup": "gasket_04"
    },
    "plate_05": {
      "grup": "plate_05"
    },
    "gasket_05": {
      "grup": "gasket_05"
    },
    "plate_06": {
      "grup": "plate_06"
    },
    "gasket_06": {
      "grup": "gasket_06"
    },
    "plate_07": {
      "grup": "plate_07"
    },
    "gasket_07": {
      "grup": "gasket_07"
    },
    "plate_08": {
      "grup": "plate_08"
    },
    "gasket_08": {
      "grup": "gasket_08"
    },
    "plate_09": {
      "grup": "plate_09"
    },
    "gasket_09": {
      "grup": "gasket_09"
    },
    "plate_10": {
      "grup": "plate_10"
    },
    "gasket_10": {
      "grup": "gasket_10"
    },
    "plate_11": {
      "grup": "plate_11"
    },
    "gasket_11": {
      "grup": "gasket_11"
    },
    "plate_12": {
      "grup": "plate_12"
    },
    "gasket_end_front": {
      "grup": "gasket_end_front"
    },
    "gasket_end_rear": {
      "grup": "gasket_end_rear"
    }
  },
  "bagian": {
    "frame": {
      "n": "Frame plate",
      "f": "Pelat tetap dengan empat port.",
      "m": "Baja bercat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "pressure": {
      "n": "Pressure plate",
      "f": "Menekan susunan pelat.",
      "m": "Baja bercat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "ports": {
      "n": "Empat nozzle dan flange",
      "f": "Sambungan dua sirkuit fluida.",
      "m": "Logam (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "feet": {
      "n": "Dudukan",
      "f": "Menopang frame.",
      "m": "Baja (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "support": {
      "n": "Support column",
      "f": "Menopang carrying bar.",
      "m": "Baja (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "carrying": {
      "n": "Carrying bar",
      "f": "Menggantung pelat dan pressure plate.",
      "m": "Baja (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "guiding": {
      "n": "Guiding bar",
      "f": "Menjaga posisi pelat di bawah.",
      "m": "Baja (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_01": {
      "n": "Heat transfer plate 01",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_01": {
      "n": "Gasket channel 01",
      "f": "Perapat tepi dan dua port B; channel A terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_02": {
      "n": "Heat transfer plate 02",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_02": {
      "n": "Gasket channel 02",
      "f": "Perapat tepi dan dua port A; channel B terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_03": {
      "n": "Heat transfer plate 03",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_03": {
      "n": "Gasket channel 03",
      "f": "Perapat tepi dan dua port B; channel A terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_04": {
      "n": "Heat transfer plate 04",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_04": {
      "n": "Gasket channel 04",
      "f": "Perapat tepi dan dua port A; channel B terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_05": {
      "n": "Heat transfer plate 05",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_05": {
      "n": "Gasket channel 05",
      "f": "Perapat tepi dan dua port B; channel A terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_06": {
      "n": "Heat transfer plate 06",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_06": {
      "n": "Gasket channel 06",
      "f": "Perapat tepi dan dua port A; channel B terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_07": {
      "n": "Heat transfer plate 07",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_07": {
      "n": "Gasket channel 07",
      "f": "Perapat tepi dan dua port B; channel A terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_08": {
      "n": "Heat transfer plate 08",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_08": {
      "n": "Gasket channel 08",
      "f": "Perapat tepi dan dua port A; channel B terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_09": {
      "n": "Heat transfer plate 09",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_09": {
      "n": "Gasket channel 09",
      "f": "Perapat tepi dan dua port B; channel A terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_10": {
      "n": "Heat transfer plate 10",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_10": {
      "n": "Gasket channel 10",
      "f": "Perapat tepi dan dua port A; channel B terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_11": {
      "n": "Heat transfer plate 11",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "gasket_11": {
      "n": "Gasket channel 11",
      "f": "Perapat tepi dan dua port B; channel A terbuka.",
      "m": "Elastomer (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "plate_12": {
      "n": "Heat transfer plate 12",
      "f": "Pelat bergelombang dengan empat lubang port; detail distributor belum lengkap.",
      "m": "Baja tahan karat (estimasi)",
      "e": "Rekonstruksi edukatif; bukan data OEM.",
      "k": false
    },
    "tie_bolts": {
      "n": "Tie bolts / nuts / washers",
      "f": "Menjaga kompresi susunan plate; ulir belum dimodelkan.",
      "m": "Baja (estimasi)",
      "e": "8 batang ilustratif; bukan jumlah OEM.",
      "k": false
    },
    "gasket_end_front": {
      "n": "Frame port seals",
      "f": "Empat ring menutup sambungan frame ke plate pertama.",
      "m": "Material perapat (estimasi)",
      "e": "Susunan generik edukatif; bukan part OEM.",
      "k": false
    },
    "gasket_end_rear": {
      "n": "End port seals",
      "f": "Empat ring mengakhiri manifold pada pressure plate.",
      "m": "Material perapat (estimasi)",
      "e": "Susunan generik edukatif; bukan part OEM.",
      "k": false
    }
  },
  "urai": {
    "frame": [
      -0.58,
      0,
      0
    ],
    "pressure": [
      0.6,
      0,
      0
    ],
    "ports": [
      -0.77,
      0,
      0
    ],
    "feet": [
      0,
      -0.1,
      0
    ],
    "support": [
      0.78,
      0,
      0
    ],
    "carrying": [
      0,
      0.2,
      0
    ],
    "guiding": [
      0,
      -0.12,
      0
    ],
    "plate_01": [
      -0.375,
      0,
      0
    ],
    "gasket_01": [
      -0.35,
      0,
      0
    ],
    "plate_02": [
      -0.3,
      0,
      0
    ],
    "gasket_02": [
      -0.27499999999999997,
      0,
      0
    ],
    "plate_03": [
      -0.22499999999999998,
      0,
      0
    ],
    "gasket_03": [
      -0.19999999999999998,
      0,
      0
    ],
    "plate_04": [
      -0.15,
      0,
      0
    ],
    "gasket_04": [
      -0.125,
      0,
      0
    ],
    "plate_05": [
      -0.075,
      0,
      0
    ],
    "gasket_05": [
      -0.049999999999999996,
      0,
      0
    ],
    "plate_06": [
      0,
      0,
      0
    ],
    "gasket_06": [
      0.025,
      0,
      0
    ],
    "plate_07": [
      0.075,
      0,
      0
    ],
    "gasket_07": [
      0.1,
      0,
      0
    ],
    "plate_08": [
      0.15,
      0,
      0
    ],
    "gasket_08": [
      0.175,
      0,
      0
    ],
    "plate_09": [
      0.22499999999999998,
      0,
      0
    ],
    "gasket_09": [
      0.24999999999999997,
      0,
      0
    ],
    "plate_10": [
      0.3,
      0,
      0
    ],
    "gasket_10": [
      0.325,
      0,
      0
    ],
    "plate_11": [
      0.375,
      0,
      0
    ],
    "gasket_11": [
      0.4,
      0,
      0
    ],
    "plate_12": [
      0.44999999999999996,
      0,
      0
    ],
    "tie_bolts": [
      0,
      0,
      0.24
    ],
    "gasket_end_front": [
      -0.48,
      0,
      0
    ],
    "gasket_end_rear": [
      0.52,
      0,
      0
    ]
  },
  "sembunyiRakitan": [],
  "views": {
    "rakitan": {
      "t": [
        0.08,
        0.58,
        0
      ],
      "p": [
        -1.85,
        1.48,
        -2.2
      ]
    },
    "urai": {
      "t": [
        0.13,
        0.58,
        0
      ],
      "p": [
        -2.6,
        1.65,
        -3.25
      ],
      "fit": 1.18
    },
    "potongan": {
      "t": [
        0.08,
        0.58,
        0
      ],
      "p": [
        -0.7,
        1.12,
        -2.85
      ]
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
        0.08,
        0.58,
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
        0.08,
        0.58,
        0
      ]
    },
    "kiri": {
      "p": [
        0,
        0.65,
        -3
      ],
      "t": [
        0.08,
        0.58,
        0
      ]
    },
    "kanan": {
      "p": [
        0,
        0.65,
        3
      ],
      "t": [
        0.08,
        0.58,
        0
      ]
    },
    "atas": {
      "p": [
        0,
        3,
        0.01
      ],
      "t": [
        0.08,
        0.58,
        0
      ]
    },
    "tigaperempat": {
      "t": [
        0.08,
        0.58,
        0
      ],
      "p": [
        -1.85,
        1.48,
        -2.2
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
const {THREE,G,grp,mat,mesh,addInst}=c;
    const g=grp('tie_bolts'),metal=mat('baja_seng'),red=mat('cat_merah');
    for(const z of [-.302,.302])for(const y of [.22,.45,.68,.91]){
      const rod=mesh(G.ring(0,.010,-.15,.37,20),metal,g,'tie_bolts');rod.position.set(0,y,z);if(z<0)c.hideInCut.push(rod);
      const end=mesh(G.ring(0,.013,.30,.37,20),red,g,'tie_bolts');end.position.set(0,y,z);if(z<0)c.hideInCut.push(end);
      for(const x of [-.113,.2205]){
        const washer=mesh(G.ring(.0105,.022,x-.003,x+.003,24),metal,g,'tie_bolts');washer.position.set(0,y,z);if(z<0)c.hideInCut.push(washer);
        const nut=mesh(G.hexPrism(.028,.018).rotateZ(-Math.PI/2),metal,g,'tie_bolts');nut.position.set(x,y,z);G.withAux(nut.geometry);if(z<0)c.hideInCut.push(nut);
      }
    }
    return {};
};
TempaLab.daftar(def);
})();
