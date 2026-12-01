#!/usr/bin/env python3
"""
tour_builder.py — Pembangkit skenario tour.json 6 babak untuk model 3D Orang Mesin.
Menghasilkan contoh siap pakai untuk Shinko GJ 80-25, Tanabe H-74, dan Alfa Laval MAB 206S-24.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any, Dict

SUITE_ROOT = Path(__file__).resolve().parent.parent
EXAMPLES_DIR = SUITE_ROOT / "examples"


def build_shinko_tour() -> Dict[str, Any]:
    return {
        "schema_version": "1.0.0",
        "tour_id": "shinko-gj-80-25-guided-tour",
        "machine": {
            "machine_id": "shinko-gj-80-25",
            "brand": "Shinko",
            "model": "GJ 80-25",
            "revision": "R06-tour-v1",
        },
        "title": "Cara Kerja Pompa Air Laut Shinko GJ 80-25 & Penyebab Kavitasi",
        "language": "id",
        "target_duration_sec": 56,
        "media_palette": {
            "sea_water": "#2E7D32",
            "fresh_water": "#1E88E5",
        },
        "steps": [
            {
                "step_id": "step-01-hook",
                "beat_type": "overview_hook",
                "duration_sec": 8,
                "headline": "Pompa bergetar keras, tekanan air laut turun?",
                "subtitle": "Motor berputar normal, tapi aliran air laut melemah dan terdengar suara seperti kerikil di dalam casing. Yuk kita bedah bagian dalamnya.",
                "camera": {"position": [2.8, 1.8, 3.2], "target": [0.0, 0.9, 0.0], "fov": 42, "transition_sec": 1.2},
                "visual_state": {"xray_opacity": 0.0, "cutaway_plane": "none", "rpm_scale": 1.0, "flow_active": False, "fault_mode": None, "highlight_components": ["volute_casing"]},
                "callouts": [{"label": "Shinko GJ 80-25", "anchor_xyz": [0.0, 1.4, 0.0], "accent_hex": "#2E7D32"}],
                "badges": ["DATA OEM"],
                "hud_card": {"title": "Tekanan Keluar", "gauge_label": "Discharge Bar", "gauge_level": 0.35, "bullets": ["Getaran meningkat", "Suara gemeretak"]},
            },
            {
                "step_id": "step-02-xray",
                "beat_type": "xray_reveal",
                "duration_sec": 8,
                "headline": "Membuka casing dengan X-Ray & Cutaway",
                "subtitle": "Di dalam rumah pompa vertikal ini terdapat poros utama, mechanical seal, dan impeller yang memutar air laut berkecepatan tinggi.",
                "camera": {"position": [2.1, 1.3, 2.3], "target": [0.0, 0.85, 0.0], "fov": 40, "transition_sec": 1.4},
                "visual_state": {"xray_opacity": 0.55, "cutaway_plane": "half_x", "rpm_scale": 1.0, "flow_active": True, "fault_mode": None, "highlight_components": ["main_shaft", "impeller"]},
                "callouts": [
                    {"label": "poros utama", "anchor_xyz": [0.0, 1.15, 0.0], "accent_hex": "#FB8C00"},
                    {"label": "impeller", "anchor_xyz": [0.0, 0.55, 0.15], "accent_hex": "#2E7D32"},
                ],
                "badges": [],
                "hud_card": None,
            },
            {
                "step_id": "step-03-flow",
                "beat_type": "flow_trace",
                "duration_sec": 10,
                "headline": "Aliran air laut (ISO 14726: Hijau)",
                "subtitle": "Air laut masuk dari sisi hisap (suction) menuju mata impeller, lalu dilempar ke dinding volute hingga tekanannya naik dan keluar ke pipa discharge.",
                "camera": {"position": [1.8, 0.9, 2.0], "target": [0.0, 0.55, 0.0], "fov": 38, "transition_sec": 1.2},
                "visual_state": {"xray_opacity": 0.65, "cutaway_plane": "half_x", "rpm_scale": 0.8, "flow_active": True, "fault_mode": None, "highlight_components": ["suction_pipe", "volute_casing", "discharge_pipe"]},
                "callouts": [
                    {"label": "hisap air laut", "anchor_xyz": [-0.65, 0.55, 0.0], "accent_hex": "#2E7D32"},
                    {"label": "keluar bertekanan", "anchor_xyz": [0.65, 0.72, 0.0], "accent_hex": "#2E7D32"},
                ],
                "badges": ["GERAK LAMBAT"],
                "hud_card": {"title": "Kondisi Normal", "gauge_label": "Discharge Bar", "gauge_level": 0.85, "bullets": ["Aliran penuh & stabil"]},
            },
            {
                "step_id": "step-04-closeup",
                "beat_type": "component_closeup",
                "duration_sec": 10,
                "headline": "Dekat ke sudu impeller & mechanical seal",
                "subtitle": "Gerakan diperlambat agar terlihat cara sudu impeller mendorong air sambil mechanical seal menahan air laut agar tidak naik ke bantalan motor.",
                "camera": {"position": [0.95, 0.68, 1.05], "target": [0.0, 0.55, 0.0], "fov": 34, "transition_sec": 1.2},
                "visual_state": {"xray_opacity": 0.7, "cutaway_plane": "quarter_cut", "rpm_scale": 0.25, "flow_active": True, "fault_mode": None, "highlight_components": ["impeller", "mechanical_seal"]},
                "callouts": [
                    {"label": "sudu impeller", "anchor_xyz": [0.18, 0.52, 0.12], "accent_hex": "#2E7D32"},
                    {"label": "mechanical seal", "anchor_xyz": [0.0, 0.78, 0.0], "accent_hex": "#1E88E5"},
                ],
                "badges": ["GERAK LAMBAT"],
                "hud_card": None,
            },
            {
                "step_id": "step-05-fault",
                "beat_type": "fault_simulation",
                "duration_sec": 12,
                "headline": "Apa yang terjadi saat terjadi kavitasi?",
                "subtitle": "Jika saringan hisap tersumbat, tekanan di mata impeller turun drastis. Gelembung uap terbentuk lalu pecah menghantam sudu dan mengikis logam.",
                "camera": {"position": [1.05, 0.62, 1.15], "target": [0.0, 0.52, 0.0], "fov": 35, "transition_sec": 1.0},
                "visual_state": {"xray_opacity": 0.7, "cutaway_plane": "quarter_cut", "rpm_scale": 0.3, "flow_active": True, "fault_mode": "impeller_cavitation", "highlight_components": ["impeller"], "is_estimated_visual": True},
                "callouts": [{"label": "gelembung kavitasi", "anchor_xyz": [0.1, 0.5, 0.15], "accent_hex": "#D84315"}],
                "badges": ["GERAK LAMBAT", "ILUSTRASI"],
                "hud_card": {"title": "Gejala Kavitasi", "gauge_label": "Tekanan Hisap", "gauge_level": 0.18, "bullets": ["Tekanan hisap drop", "Sudu impeller terkikis"]},
            },
            {
                "step_id": "step-06-summary",
                "beat_type": "takeaway_summary",
                "duration_sec": 8,
                "headline": "3 langkah cepat mencegah kavitasi",
                "subtitle": "Bersihkan sea chest strainer, pastikan katup hisap terbuka penuh, dan pantau tekanan hisap sebelum getaran merusak impeller serta mechanical seal.",
                "camera": {"position": [2.6, 1.6, 2.9], "target": [0.0, 0.85, 0.0], "fov": 42, "transition_sec": 1.2},
                "visual_state": {"xray_opacity": 0.3, "cutaway_plane": "none", "rpm_scale": 1.0, "flow_active": True, "fault_mode": None, "highlight_components": []},
                "callouts": [],
                "badges": [],
                "hud_card": {
                    "title": "Cek Kamar Mesin",
                    "gauge_label": "Kesehatan Pompa",
                    "gauge_level": 0.92,
                    "bullets": ["Bersihkan strainer hisap", "Cek bukaan katup suction", "Pantau tekanan & getaran"],
                },
            },
        ],
    }


def build_tanabe_tour() -> Dict[str, Any]:
    return {
        "schema_version": "1.0.0",
        "tour_id": "tanabe-h74-guided-tour",
        "machine": {
            "machine_id": "tanabe-h-74",
            "brand": "Tanabe",
            "model": "H-74",
            "revision": "R06-tour-v1",
        },
        "title": "Cara Kerja Kompresor Udara Start Tanabe H-74 & Katup Bocor",
        "language": "id",
        "target_duration_sec": 56,
        "media_palette": {
            "compressed_air": "#CFD8DC",
            "fresh_water": "#1E88E5",
            "lube_oil": "#FB8C00",
        },
        "steps": [
            {
                "step_id": "step-01-hook",
                "beat_type": "overview_hook",
                "duration_sec": 8,
                "headline": "Pengisian botol angin lama & silinder cepat panas?",
                "subtitle": "Kompresor Tanabe H-74 berputar penuh, tapi tekanan botol udara start naik sangat lambat. Mari kita bedah mekanisme dua tingkatnya.",
                "camera": {"position": [2.9, 1.7, 3.1], "target": [0.0, 0.8, 0.0], "fov": 42, "transition_sec": 1.2},
                "visual_state": {"xray_opacity": 0.0, "cutaway_plane": "none", "rpm_scale": 1.0, "flow_active": False, "fault_mode": None, "highlight_components": ["compressor_block"]},
                "callouts": [{"label": "Tanabe H-74", "anchor_xyz": [0.0, 1.35, 0.0], "accent_hex": "#CFD8DC"}],
                "badges": ["DATA OEM"],
                "hud_card": {"title": "Tekanan Start Air", "gauge_label": "Air Receiver", "gauge_level": 0.4, "bullets": ["Pengisian lambat", "Suhu discharge naik"]},
            },
            {
                "step_id": "step-02-xray",
                "beat_type": "xray_reveal",
                "duration_sec": 8,
                "headline": "Membedah blok silinder LP & HP",
                "subtitle": "Dengan mode X-ray terlihat poros engkol menggerakkan piston tingkat rendah (LP) dan tingkat tinggi (HP) bersama jalur oli pelumas dan air pendingin.",
                "camera": {"position": [2.2, 1.35, 2.3], "target": [0.0, 0.8, 0.0], "fov": 40, "transition_sec": 1.3},
                "visual_state": {"xray_opacity": 0.55, "cutaway_plane": "half_x", "rpm_scale": 1.0, "flow_active": True, "fault_mode": None, "highlight_components": ["lp_cylinder", "hp_cylinder"]},
                "callouts": [
                    {"label": "silinder LP", "anchor_xyz": [-0.35, 1.05, 0.0], "accent_hex": "#CFD8DC"},
                    {"label": "silinder HP", "anchor_xyz": [0.35, 1.05, 0.0], "accent_hex": "#CFD8DC"},
                ],
                "badges": [],
                "hud_card": None,
            },
            {
                "step_id": "step-03-flow",
                "beat_type": "flow_trace",
                "duration_sec": 10,
                "headline": "Udara dikompresi 2 tahap + didinginkan",
                "subtitle": "Udara ditekan di silinder LP, didinginkan lewat intercooler air tawar (biru), lalu ditekan ulang di silinder HP hingga mencapai tekanan udara start.",
                "camera": {"position": [1.9, 1.15, 2.1], "target": [0.0, 0.9, 0.0], "fov": 38, "transition_sec": 1.2},
                "visual_state": {"xray_opacity": 0.65, "cutaway_plane": "half_x", "rpm_scale": 0.7, "flow_active": True, "fault_mode": None, "highlight_components": ["intercooler", "hp_pipe"]},
                "callouts": [
                    {"label": "intercooler", "anchor_xyz": [0.0, 0.95, 0.35], "accent_hex": "#1E88E5"},
                    {"label": "oli pelumas", "anchor_xyz": [0.0, 0.35, 0.0], "accent_hex": "#FB8C00"},
                ],
                "badges": ["GERAK LAMBAT"],
                "hud_card": None,
            },
            {
                "step_id": "step-04-closeup",
                "beat_type": "component_closeup",
                "duration_sec": 10,
                "headline": "Katup hisap & katup tekan di kepala silinder",
                "subtitle": "Dalam gerak lambat terlihat pelat katup membuka saat langkah hisap dan menutup rapat ketika piston menekan udara keluar.",
                "camera": {"position": [0.95, 1.25, 1.1], "target": [0.3, 1.1, 0.0], "fov": 34, "transition_sec": 1.1},
                "visual_state": {"xray_opacity": 0.7, "cutaway_plane": "quarter_cut", "rpm_scale": 0.25, "flow_active": True, "fault_mode": None, "highlight_components": ["hp_valve_assembly", "piston_rings"]},
                "callouts": [
                    {"label": "katup tekan HP", "anchor_xyz": [0.32, 1.22, 0.05], "accent_hex": "#CFD8DC"},
                    {"label": "ring piston", "anchor_xyz": [0.32, 0.96, 0.05], "accent_hex": "#FB8C00"},
                ],
                "badges": ["GERAK LAMBAT"],
                "hud_card": None,
            },
            {
                "step_id": "step-05-fault",
                "beat_type": "fault_simulation",
                "duration_sec": 12,
                "headline": "Saat katup tekan berkerak karbon & bocor",
                "subtitle": "Udara panas bertekanan bocor balik ke silinder saat langkah hisap. Udara dikompresi berulang-ulang sehingga suhu melonjak dan tekanan tidak naik.",
                "camera": {"position": [1.0, 1.2, 1.15], "target": [0.3, 1.1, 0.0], "fov": 35, "transition_sec": 1.0},
                "visual_state": {"xray_opacity": 0.7, "cutaway_plane": "quarter_cut", "rpm_scale": 0.3, "flow_active": True, "fault_mode": "hp_discharge_valve_leak", "highlight_components": ["hp_valve_assembly"], "is_estimated_visual": True},
                "callouts": [{"label": "kebocoran balik", "anchor_xyz": [0.32, 1.22, 0.08], "accent_hex": "#D84315"}],
                "badges": ["GERAK LAMBAT", "ILUSTRASI"],
                "hud_card": {"title": "Indikasi Katup Bocor", "gauge_label": "Suhu Discharge", "gauge_level": 0.9, "bullets": ["Udara bocor balik", "Kerak karbon di pelat katup"]},
            },
            {
                "step_id": "step-06-summary",
                "beat_type": "takeaway_summary",
                "duration_sec": 8,
                "headline": "Checklist perawatan cepat Tanabe H-74",
                "subtitle": "Periksa dan bersihkan pelat katup LP/HP dari kerak karbon, buang kondensat intercooler secara rutin, dan jaga level oli crankcase.",
                "camera": {"position": [2.7, 1.6, 2.9], "target": [0.0, 0.85, 0.0], "fov": 42, "transition_sec": 1.2},
                "visual_state": {"xray_opacity": 0.3, "cutaway_plane": "none", "rpm_scale": 1.0, "flow_active": True, "fault_mode": None, "highlight_components": []},
                "callouts": [],
                "badges": [],
                "hud_card": {
                    "title": "Aksi Perawatan",
                    "gauge_label": "Efisiensi Kompresi",
                    "gauge_level": 0.94,
                    "bullets": ["Overhaul & lapping katup", "Drain air intercooler", "Cek level oli & pendingin"],
                },
            },
        ],
    }


def build_alfalaval_tour() -> Dict[str, Any]:
    return {
        "schema_version": "1.0.0",
        "tour_id": "alfa-laval-mab206s-24-guided-tour",
        "machine": {
            "machine_id": "alfa-laval-mab-206s-24",
            "brand": "Alfa Laval",
            "model": "MAB 206S-24",
            "revision": "R06-tour-v1",
        },
        "title": "Cara Kerja Purifier Alfa Laval MAB 206S-24 & Water Seal Hilang",
        "language": "id",
        "target_duration_sec": 56,
        "media_palette": {
            "fuel_oil": "#795548",
            "lube_oil": "#FB8C00",
            "fresh_water": "#1E88E5",
        },
        "steps": [
            {
                "step_id": "step-01-hook",
                "beat_type": "overview_hook",
                "duration_sec": 8,
                "headline": "Bahan bakar malah keluar lewat saluran air?",
                "subtitle": "Purifier Alfa Laval MAB 206S-24 berputar kencang, tapi minyak ikut terbuang di outlet air. Apa yang terjadi di dalam bowl?",
                "camera": {"position": [2.6, 1.7, 2.8], "target": [0.0, 0.95, 0.0], "fov": 42, "transition_sec": 1.2},
                "visual_state": {"xray_opacity": 0.0, "cutaway_plane": "none", "rpm_scale": 1.0, "flow_active": False, "fault_mode": None, "highlight_components": ["purifier_hood"]},
                "callouts": [{"label": "Alfa Laval MAB 206S-24", "anchor_xyz": [0.0, 1.45, 0.0], "accent_hex": "#795548"}],
                "badges": ["DATA OEM"],
                "hud_card": {"title": "Peringatan Overflow", "gauge_label": "Minyak di Outlet Air", "gauge_level": 0.82, "bullets": ["Minyak terbuang", "Water seal gagal"]},
            },
            {
                "step_id": "step-02-xray",
                "beat_type": "xray_reveal",
                "duration_sec": 8,
                "headline": "Membedah bowl dan tumpukan disc stack",
                "subtitle": "Di dalam hood terdapat bowl berputar ribuan RPM berisi tumpukan piringan kerucut (disc stack) untuk memisahkan minyak, air, dan lumpur.",
                "camera": {"position": [1.9, 1.35, 2.0], "target": [0.0, 1.0, 0.0], "fov": 38, "transition_sec": 1.3},
                "visual_state": {"xray_opacity": 0.55, "cutaway_plane": "half_x", "rpm_scale": 1.0, "flow_active": True, "fault_mode": None, "highlight_components": ["bowl_body", "disc_stack"]},
                "callouts": [
                    {"label": "disc stack", "anchor_xyz": [0.0, 1.02, 0.15], "accent_hex": "#795548"},
                    {"label": "gravity disc", "anchor_xyz": [0.0, 1.25, 0.05], "accent_hex": "#1E88E5"},
                ],
                "badges": [],
                "hud_card": None,
            },
            {
                "step_id": "step-03-flow",
                "beat_type": "flow_trace",
                "duration_sec": 10,
                "headline": "Pemisahan gaya sentrifugal (ISO 14726)",
                "subtitle": "Air yang lebih berat (biru) terdorong ke dinding luar bowl membentuk water seal, sementara bahan bakar bersih (cokelat) naik lewat celah disc menuju outlet.",
                "camera": {"position": [1.65, 1.2, 1.75], "target": [0.0, 1.05, 0.0], "fov": 36, "transition_sec": 1.2},
                "visual_state": {"xray_opacity": 0.68, "cutaway_plane": "half_x", "rpm_scale": 0.6, "flow_active": True, "fault_mode": None, "highlight_components": ["disc_stack", "water_outlet", "oil_outlet"]},
                "callouts": [
                    {"label": "minyak bersih", "anchor_xyz": [-0.22, 1.32, 0.0], "accent_hex": "#795548"},
                    {"label": "water seal (air)", "anchor_xyz": [0.28, 1.05, 0.0], "accent_hex": "#1E88E5"},
                ],
                "badges": ["GERAK LAMBAT"],
                "hud_card": None,
            },
            {
                "step_id": "step-04-closeup",
                "beat_type": "component_closeup",
                "duration_sec": 10,
                "headline": "Peran krusial gravity disc & garis interface",
                "subtitle": "Diameter dalam gravity disc mengatur posisi batas (interface) antara air dan minyak agar selalu berada tepat di luar tepi top disc.",
                "camera": {"position": [0.85, 1.32, 0.95], "target": [0.0, 1.22, 0.0], "fov": 32, "transition_sec": 1.1},
                "visual_state": {"xray_opacity": 0.72, "cutaway_plane": "quarter_cut", "rpm_scale": 0.2, "flow_active": True, "fault_mode": None, "highlight_components": ["gravity_disc", "top_disc"]},
                "callouts": [
                    {"label": "gravity disc", "anchor_xyz": [0.08, 1.28, 0.06], "accent_hex": "#1E88E5"},
                    {"label": "garis interface", "anchor_xyz": [0.22, 1.15, 0.06], "accent_hex": "#FB8C00"},
                ],
                "badges": ["GERAK LAMBAT"],
                "hud_card": None,
            },
            {
                "step_id": "step-05-fault",
                "beat_type": "fault_simulation",
                "duration_sec": 12,
                "headline": "Gravity disc terlalu besar → water seal pecah",
                "subtitle": "Jika diameter gravity disc terlalu besar atau air segel kurang, garis interface bergeser keluar melewati tepi top disc sehingga minyak langsung tumpah ke saluran air.",
                "camera": {"position": [0.9, 1.3, 1.0], "target": [0.0, 1.22, 0.0], "fov": 34, "transition_sec": 1.0},
                "visual_state": {"xray_opacity": 0.72, "cutaway_plane": "quarter_cut", "rpm_scale": 0.25, "flow_active": True, "fault_mode": "broken_water_seal", "highlight_components": ["gravity_disc", "water_outlet"], "is_estimated_visual": True},
                "callouts": [{"label": "minyak lolos ke air", "anchor_xyz": [0.25, 1.26, 0.05], "accent_hex": "#D84315"}],
                "badges": ["GERAK LAMBAT", "ILUSTRASI"],
                "hud_card": {"title": "Penyebab Overflow", "gauge_label": "Integritas Water Seal", "gauge_level": 0.12, "bullets": ["Gravity disc terlalu besar", "Suhu minyak terlalu rendah"]},
            },
            {
                "step_id": "step-06-summary",
                "beat_type": "takeaway_summary",
                "duration_sec": 8,
                "headline": "3 cek wajib sebelum start purifier",
                "subtitle": "Cocokkan ukuran gravity disc dengan densitas & suhu bahan bakar, isi air water seal penuh sebelum membuka feed minyak, dan jaga putaran nominal.",
                "camera": {"position": [2.5, 1.65, 2.7], "target": [0.0, 0.95, 0.0], "fov": 42, "transition_sec": 1.2},
                "visual_state": {"xray_opacity": 0.3, "cutaway_plane": "none", "rpm_scale": 1.0, "flow_active": True, "fault_mode": None, "highlight_components": []},
                "callouts": [],
                "badges": [],
                "hud_card": {
                    "title": "SOP Cepat Purifier",
                    "gauge_label": "Kestabilan Interface",
                    "gauge_level": 0.95,
                    "bullets": ["Pilih gravity disc sesuai nomogram", "Isi water seal sebelum feed", "Cek suhu heater & RPM"],
                },
            },
        ],
    }


def build_all_examples() -> list[Path]:
    EXAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    outputs = [
        (EXAMPLES_DIR / "tour_shinko_gj_80_25.json", build_shinko_tour()),
        (EXAMPLES_DIR / "tour_tanabe_h74.json", build_tanabe_tour()),
        (EXAMPLES_DIR / "tour_alfa_laval_mab206s_24.json", build_alfalaval_tour()),
    ]
    written: list[Path] = []
    for path, data in outputs:
        path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
        written.append(path)
    return written


def main() -> int:
    parser = argparse.ArgumentParser(description="Builder skenario tur animasi universal Orang Mesin")
    parser.add_argument("--all-examples", action="store_true", help="Bangun contoh tour.json untuk 3 mesin kandidat")
    args = parser.parse_args()
    if args.all_examples:
        files = build_all_examples()
        print(json.dumps({"built": [str(f) for f in files]}, ensure_ascii=False))
        return 0
    parser.print_help()
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
