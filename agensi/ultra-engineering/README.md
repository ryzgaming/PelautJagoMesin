# ORANG MESIN — ULTRA ENGINEERING & REALISTIC CGI PRODUCTION

**Kenapa Yanmar terlihat lebih bagus, dan apa saja yang wajib disalin ke semua mesin Orang Mesin**

Katalog profil: 70 (10 master termasuk Master QA, 45 spesialis baru, 15 profil lama). 175 butir cek wajib/bersyarat di [checklist kanonis v1](../../tools/gpt-production/ultra-checklist-v1.json). Jumlah profil bukan jumlah agen aktif atau ukuran kualitas. Mesin kecil memakai peran yang berlaku, mesin besar dapat membagi task per rakitan/FIG lebih lanjut. Tidak ada batas kedalaman artifisial, tetapi terminal fisik harus dibuktikan. Jangan menambah mesh/part fiktif untuk menaikkan angka.

### Master Production & Coordination

| Profil | Tugas | Kondisi |
|---|---|---|
| [Master Production Director](../../.codex/agents/om_master_production.toml) | Kunci varian dan baseline; bagi tugas, ownership, dependency, batas biaya/slot dan checkpoint; jangan mengerjakan semua produksi sendiri. | Wajib |

### Master Evidence & Research

| Profil | Tugas | Kondisi |
|---|---|---|
| [Master Reference & Evidence](../../.codex/agents/om_master_evidence.toml) | Konsolidasikan dokumen OEM, foto, video, konflik varian, dimensi, dan sumber independen. | Wajib |
| [OEM Documentation Specialist](../../.codex/agents/om_sp_oem_docs.toml) | Cari manual, parts book, gambar GA, drawing, revisi dan sumber OEM/dealer yang sah. | Wajib |
| [FIG & Section Drawing Specialist](../../.codex/agents/om_sp_fig_exploded.toml) | Telusuri callout, potongan dan exploded drawing termasuk kit dan opsi. | Wajib |
| [Real Video & Overhaul Evidence Specialist](../../.codex/agents/om_sp_video_teardown.toml) | Inspeksi frame video nyata, urutan bongkar dan tampak detail; metadata tidak sama dengan menonton. | when real footage exists or is required for likeness |
| [Variant & Dimensional Datum Specialist](../../.codex/agents/om_sp_variant_datum.toml) | Kunci unit, orientasi, unit meter/mm, datum dan sumbu pemasangan. | Wajib |
| [referensi visual](../../.codex/agents/referensi_visual.toml) | Agen foto yang menentukan sudut kamera pembanding dan penanda bentuk yang bisa dinilai dari sumber nyata. | Wajib |

### Master Recursive Component Inventory

| Profil | Tugas | Kondisi |
|---|---|---|
| [Master Deep Recursive Inventory](../../.codex/agents/om_master_inventory.toml) | Susun BOM harapan independen dari mesh; cakup seluruh rakitan sampai leaf fisik. | Wajib |
| [Recursive BOM & Leaf Specialist](../../.codex/agents/om_sp_bom_recursive.toml) | Turunkan mesin → sistem → assembly → subassembly → part hingga leaf; bukti terminal wajib. | Wajib |
| [Fastener & Locking Specialist](../../.codex/agents/om_sp_fastener_locking.toml) | Inventaris baut/stud/nut/washer/pin/circlip/retainer/key dan locking. | when fasteners or locking parts exist |
| [Bearing, Bushing & Sealing Specialist](../../.codex/agents/om_sp_bearing_seals.toml) | Inventaris bearing/race/cage/roller, bush, seal ring, packing, O-ring dan gasket. | when bearings, bushings, or seals exist |
| [Service & Connection Hardware Specialist](../../.codex/agents/om_sp_service_hardware.toml) | Rinci flange, fitting, union, clamp, bracket, plug, drain, vent dan cover. | when service hardware or connections exist |
| [Micro Feature & Part Identity Specialist](../../.codex/agents/om_sp_micro_feature_map.toml) | Bedakan fitur geometri (groove, hole, chamfer, keyway, thread) dari part fisik. | Wajib |

### Master Manufacturing Geometry

| Profil | Tugas | Kondisi |
|---|---|---|
| [Master Manufacturing Shape & Geometry](../../.codex/agents/om_master_geometry.toml) | Koordinasi siluet, coran, machining, internal, mating dan datum bersama. | Wajib |
| [Primary Form & Silhouette Specialist](../../.codex/agents/om_sp_primary_form.toml) | Bangun bentuk khas pabrikan dan proporsi volume besar berdasarkan referensi. | Wajib |
| [Casting, Forging & Reinforcement Specialist](../../.codex/agents/om_sp_casting_ribs.toml) | Tangani casing, coran, ribs, bosses, parting line, fillet dan wall transitions. | when cast or forged housings exist |
| [Machining & Precision Surface Specialist](../../.codex/agents/om_sp_machined_features.toml) | Modelkan chamfer, fillet, seat, taper, slot, bore, thread dan machining pads. | when machined or fitted surfaces exist |
| [Hidden Cavity & Cutaway Specialist](../../.codex/agents/om_sp_internal_cavities.toml) | Modelkan ruang internal, passage cor, pocket, lumen, channel dan cutaway asli. | when hidden chambers or internal passages exist |
| [Pipe, Hose & Fitting Geometry Specialist](../../.codex/agents/om_sp_pipe_solid.toml) | Bentuk pipa fisik, bend, flens, sambungan fleksibel, clamp; rute dari spesialis jalur. | when piping or hoses exist |
| [Master Datum Assembly & Fit Specialist](../../.codex/agents/om_sp_assembly_fit.toml) | Rakit mesh dengan datum tunggal, mating surfaces dan clearance. | Wajib |
| [pemodel eksterior](../../.codex/agents/pemodel_eksterior.toml) | Pemodel eksterior mekanis yang mengerjakan bentuk coran, antarmuka dan subkomponen berdasarkan gambar dan foto varian yang dipilih. | Wajib |

### Master Machine System Engineering

| Profil | Tugas | Kondisi |
|---|---|---|
| [Master Machine Systems](../../.codex/agents/om_master_systems.toml) | Tentukan sistem spesifik mesin, pembagian rakitan dan interface; tidak menambahkan sistem diesel ke semua mesin. | Wajib |
| [Valve Mechanism & Internals Specialist](../../.codex/agents/om_sp_valve_engineering.toml) | Globe, gate, butterfly, ball, check, relief dan aktuator sesuai varian. | when valves are within the ordered scope |
| [Marine Compressor Specialist](../../.codex/agents/om_sp_compressor.toml) | Kompresor piston/screw sesuai unit; valve LP/HP, ring, crank, cooler, unloader. | when compressor assemblies exist |
| [Centrifugal Separator Specialist](../../.codex/agents/om_sp_separator.toml) | Purifier, clarifier, bowl, distributor, disc stack, spindle, seal dan pompa. | when separator assemblies exist |
| [Centrifugal Pump Specialist](../../.codex/agents/om_sp_centrifugal_pump.toml) | Pompa volute, impeller, suction/discharge, shaft, wear ring, seal dan coupling. | when centrifugal pumps exist |
| [Heat Exchange & Fresh Water Generation Specialist](../../.codex/agents/om_sp_heat_exchange.toml) | FWG, evaporator, condenser, plate/tube bundle, ejector, demister, vacuum. | when evaporator, condenser, heat exchange, or FWG is in scope |
| [Hydraulic, Pneumatic & Electrical Controls Specialist](../../.codex/agents/om_sp_hydraulic_electrical.toml) | Actuator, regulator, directional valves, sensors, panel/motor/wiring yang berlaku. | when hydraulic, pneumatic, or electrical controls exist |
| [spesialis blok poros piston](../../.codex/agents/spesialis_blok_poros_piston.toml) | Spesialis Blok, poros engkol, liner dan piston untuk bukti bentuk, identitas subkomponen dan kelengkapan internal. | when engine block, crankshaft, liner or piston exist |
| [spesialis injeksi bahan bakar](../../.codex/agents/spesialis_injeksi_bahan_bakar.toml) | Spesialis Pompa injeksi, governor dan injektor untuk bukti bentuk, identitas subkomponen dan kelengkapan internal. | when fuel injection assemblies exist |
| [spesialis kepala katup](../../.codex/agents/spesialis_kepala_katup.toml) | Spesialis Cylinder head dan mekanisme katup untuk bukti bentuk, identitas subkomponen dan kelengkapan internal. | when cylinder head or valve train exists |
| [spesialis pelumasan pompa](../../.codex/agents/spesialis_pelumasan_pompa.toml) | Spesialis Pelumasan, pompa oli dan filter untuk bukti bentuk, identitas subkomponen dan kelengkapan internal. | when lubrication or oil pump systems exist |
| [spesialis pendingin penukar panas](../../.codex/agents/spesialis_pendingin_penukar_panas.toml) | Spesialis Air cooler dan penukar panas untuk bukti bentuk, identitas subkomponen dan kelengkapan internal. | when cooling or heat exchange assemblies exist |
| [spesialis pendingin pompa katup](../../.codex/agents/spesialis_pendingin_pompa_katup.toml) | Spesialis Pompa dan katup air tawar serta air laut untuk bukti bentuk, identitas subkomponen dan kelengkapan internal. | when cooling water pumps or cooling valves exist |
| [spesialis starter pengisian](../../.codex/agents/spesialis_starter_pengisian.toml) | Spesialis Starter, pengisian dan aksesori elektrik untuk bukti bentuk, identitas subkomponen dan kelengkapan internal. | when starter or charging assemblies exist |
| [spesialis transmisi timing](../../.codex/agents/spesialis_transmisi_timing.toml) | Spesialis Penggerak timing dan transmisi yang termasuk pesanan untuk bukti bentuk, identitas subkomponen dan kelengkapan internal. | when transmission or timing mechanisms exist |
| [spesialis turbo udara gas](../../.codex/agents/spesialis_turbo_udara_gas.toml) | Spesialis Turbo, udara masuk dan gas buang untuk bukti bentuk, identitas subkomponen dan kelengkapan internal. | when turbocharger or intake/exhaust assemblies exist |

### Master Materials & Look Development

| Profil | Tugas | Kondisi |
|---|---|---|
| [Master Material & Photorealistic Lookdev](../../.codex/agents/om_master_lookdev.toml) | Kelola material fisik, detail permukaan, pencahayaan dan framing, tidak merusak bentuk. | Wajib |
| [Metal & Machined PBR Specialist](../../.codex/agents/om_sp_metal_pbr.toml) | Baja, stainless, bronze, aluminium; variasi roughness/metallic dan refleksi. | when metal surfaces exist |
| [Painted Casting & Coating Specialist](../../.codex/agents/om_sp_cast_paint.toml) | Cat OEM, coran, permukaan kasar, primer/coating hanya bila didukung bukti. | when coated or cast surfaces exist |
| [Elastomer, Gasket & Glass Specialist](../../.codex/agents/om_sp_rubber_glass.toml) | Karet, plastik, gasket, insulator, sight glass, transparency. | when polymers, seals, gasket or transparent surfaces exist |
| [Micro Surface & Texture Specialist](../../.codex/agents/om_sp_surface_texture.toml) | Normal/roughness detail coran dan machining, UV dan texel density. | Wajib |
| [Studio Lighting, Reflection & Camera Specialist](../../.codex/agents/om_sp_lighting_camera.toml) | Pencahayaan, HDRI bila sah, contact shadows, exposure, framing. | Wajib |

### Master Mechanisms & Operation

| Profil | Tugas | Kondisi |
|---|---|---|
| [Master Kinematics & Operation](../../.codex/agents/om_master_motion.toml) | Koordinasi register gerak per mesh, interaksi mekanisme dan lifecycle semua sistem. | when machine has moving parts or operating simulation |
| [Lifecycle & Shared Simulation Clock Specialist](../../.codex/agents/om_sp_operation_clock.toml) | Start→run→stop, pause/resume/reset, conditional phases, deterministik. | when operation simulation is in scope |
| [Rotating Drive, Gear & Coupling Specialist](../../.codex/agents/om_sp_rotating_drive.toml) | Poros, impeller, gear, belt, pulley, coupling, bearing followers. | when rotating mechanisms exist |
| [Reciprocating & Valve Actuation Specialist](../../.codex/agents/om_sp_linear_actuation.toml) | Piston, rod, cam, spring, plunger, stem, valve stroke. | when reciprocating or actuated parts exist |
| [Process State & Thermal Logic Specialist](../../.codex/agents/om_sp_thermal_state.toml) | Model keadaan tekanan/temperatur relatif, bypass, spin-up dan kondisi media. | when flow or thermal/pressure changes are represented |
| [spesialis jalur fluida](../../.codex/agents/spesialis_jalur_fluida.toml) | Merekonstruksi sambungan port, jalur pipa dan lorong cor serta gerak fluida dalam posisi mesin terpasang. | when physical fluid routes exist |
| [spesialis kinematika benturan](../../.codex/agents/spesialis_kinematika_benturan.toml) | Menelusuri rantai penggerak dan memeriksa interferensi pada posisi terpasang selama seluruh siklus operasi. | when moving assemblies exist |

### Master Realistic CGI & VFX

| Profil | Tugas | Kondisi |
|---|---|---|
| [Master CGI Effects Director](../../.codex/agents/om_master_vfx.toml) | Jadikan gaya efek Yanmar R06 acuan visual minimum untuk media yang relevan, bukan salin efek lintas mesin. | when flow, thermal, combustion, separation, or operating effects are in scope |
| [Liquid & Oil VFX Specialist](../../.codex/agents/om_sp_liquid_vfx.toml) | Water, oil, fuel, lumen ribbons, optical depth dan rim; gunakan shader bersama. | when liquids are visualized |
| [Compressed Air, Gas & Vapor VFX Specialist](../../.codex/agents/om_sp_gas_vfx.toml) | Gas, udara kompresi, uap/knalpot bila relevan; shader ringan. | when gas, vapor, or air is visualized |
| [Thermal Gradient & Heat Transfer VFX Specialist](../../.codex/agents/om_sp_thermal_vfx.toml) | Visualisasi panas-dingin dan heat exchange berbasis state yang tersedia. | when thermal changes are visualized |
| [Centrifugal Separation & Phase VFX Specialist](../../.codex/agents/om_sp_separation_vfx.toml) | Perlihatkan zona fase, aliran minyak/air/sludge dan spin-up purifier. | when centrifugal separation is visualized |
| [Injection, Ignition & Combustion VFX Specialist](../../.codex/agents/om_sp_combustion_vfx.toml) | Efek volume, atomisasi, fase nyala dan bara pada mesin pembakaran saja. | when combustion is part of the target machine |
| [Industrial Mechanical Audio Specialist](../../.codex/agents/om_sp_industrial_audio.toml) | Suara starter/motor/pompa/kompresor/mesin sesuai lifecycle dan speed. | when sound is part of the workspace scope |
| [spesialis efek visual](../../.codex/agents/spesialis_efek_visual.toml) | Spesialis look-dev dan shader WebGL/three.js r128 untuk memoles efek visual aliran fluida kapal dan pembakaran ruang bakar pada pustaka bersama Orang Mesin. | when shared fluid or combustion shader is used or modified |

### Master Runtime, Workspace & Cloud

| Profil | Tugas | Kondisi |
|---|---|---|
| [Master Integration & Cloud Delivery](../../.codex/agents/om_master_integration.toml) | Jaga pemisahan model/runtime/UI/agensi, akses privat Alur, hash dan handoff. | Wajib |
| [Runtime & Model Contract Specialist](../../.codex/agents/om_sp_runtime_contract.toml) | Pisahkan model/runtime/UI; API state, loader, kompatibilitas dan hash. | Wajib |
| [Recursive Assembly Explorer & UX Specialist](../../.codex/agents/om_sp_nested_explorer.toml) | Pohon komponen, drilldown, isolate, cutaway, explode, kembali, hide labels. | Wajib |
| [WebGL, LOD & Mobile Performance Specialist](../../.codex/agents/om_sp_webgl_performance.toml) | Profil GPU, draw calls, tekstur, LOD, lazy loading dan fallback CPU. | Wajib |
| [Cloud Artifact & Private Review Specialist](../../.codex/agents/om_sp_cloud_review.toml) | Simpan sumber/master, hash, preview owner-only dan rollback di Alur. | Wajib |

### Master Independent Quality Assurance

| Profil | Tugas | Kondisi |
|---|---|---|
| [Master Independent QA Director](../../.codex/agents/om_master_qa.toml) | Bertindak sebagai qa_agent_id final, berbeda dari semua pembuat; kumpulkan QA spesialis, buka bukti asli, veto review. | QA independen |
| [Independent Source & Component Coverage Auditor](../../.codex/agents/om_qa_coverage.toml) | Audit terhadap sumber OEM/varian dan BOM harapan; temukan bagian yang diabaikan oleh modeler. | QA independen |
| [Independent Manufacturing Geometry & Fit Auditor](../../.codex/agents/om_qa_geometry.toml) | Impor ulang GLB, ukur dan render sendiri; audit siluet, fitur, rongga, fit dan benturan statis. | QA independen |
| [Independent Kinematic & Operational Auditor](../../.codex/agents/om_qa_motion.toml) | Audit pose, lifecycle, arah, rasio, port, benturan dinamis, kondisi proses; inspeksi bukti runtime. | QA independen |
| [Independent CGI, PBR & Visual Effects Auditor](../../.codex/agents/om_qa_lookdev.toml) | Periksa frame nyata sebelum/sesudah, material, cahaya, aliran, suhu, efek dan artefak shader; bedakan CPU/GPU. | QA independen |
| [Independent Web, Integrity & Access Auditor](../../.codex/agents/om_qa_web_release.toml) | Uji hash, UI, perangkat, akses admin/nonadmin, keamanan preview, rollback dan batas publikasi. | QA independen |
| [qa visual viewer](../../.codex/agents/qa_visual_viewer.toml) | Pemeriksa independen kemiripan model dan hasil interaksi viewer pada revisi GLB yang benar-benar dikirim. | QA independen |

## Kontrak tugas

Gunakan [panduan toolkit](../../tools/gpt-production/docs/ULTRA-ENGINEERING.md). Master QA melapor langsung ke pemilik; QA tidak memperbaiki model yang ia audit. Semua definisi aktif tersedia di lokasi autodiscovery Codex, agen Claude/Gemini/alat lain membaca brief yang sama melalui launcher yang benar-benar tersedia. Ini tidak menginstal runtime eksternal, tidak memanggil agen otomatis hanya dengan adanya profil dan tidak membuktikan QA visual telah berjalan. Arsip agensi historis tidak ditimpa.
