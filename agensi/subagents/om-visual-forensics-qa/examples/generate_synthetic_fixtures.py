#!/usr/bin/env python3
"""
generate_synthetic_fixtures.py — Membuat fixture sintetis (NON-PRODUKSI)
untuk mendemonstrasikan dan menguji om-visual-forensics-qa pada 3 mesin kandidat:
1. Shinko GJ 80-25 (kasus lulus bersih — R05 vs R06 + ISO 14726 + OEM inventory)
2. Tanabe H-74 (kasus deteksi kegagalan — self-review, warna ISO 14726 salah, pipa non-watertight)
3. Alfa Laval MAB 206S-24 (kasus parsial & resume lintas-AI)
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw

EXAMPLES_DIR = Path(__file__).resolve().parent
FIXTURES_DIR = EXAMPLES_DIR / "fixtures"


def _draw_machine_render(
    out_path: Path,
    body_color: tuple[int, int, int],
    pipe_color: tuple[int, int, int],
    shift_x: int = 0,
    extra_gauge: bool = False,
) -> None:
    img = Image.new("RGB", (320, 200), (14, 16, 20))  # Studio Gelap (dark graphite)
    draw = ImageDraw.Draw(img)
    # Blok/casing mesin sintetis
    draw.rectangle([70 + shift_x, 55, 220 + shift_x, 155], fill=body_color, outline=(200, 210, 220), width=2)
    # Pipa fluida berongga sintetis
    draw.rectangle([220 + shift_x, 85, 290 + shift_x, 115], fill=pipe_color, outline=(220, 230, 235), width=2)
    # Flens
    draw.rectangle([216 + shift_x, 78, 226 + shift_x, 122], fill=(160, 170, 180))
    if extra_gauge:
        draw.ellipse([130 + shift_x, 30, 162 + shift_x, 62], fill=(225, 230, 235), outline=(90, 100, 110), width=2)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path)


def build_all() -> None:
    FIXTURES_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Shinko GJ 80-25 (LULUS)
    _draw_machine_render(FIXTURES_DIR / "shinko_r05_cam01.png", (64, 96, 128), (46, 125, 50), shift_x=0)
    _draw_machine_render(FIXTURES_DIR / "shinko_r06_cam01.png", (66, 98, 130), (46, 125, 50), shift_x=0)
    (FIXTURES_DIR / "shinko_palette.json").write_text(
        json.dumps({"media": {"sea_water": "#2E7D32", "fresh_water": "#1E88E5"}}, indent=2),
        encoding="utf-8",
    )
    (FIXTURES_DIR / "shinko_inventory.json").write_text(
        json.dumps(
            {
                "machine": "Shinko GJ 80-25",
                "components": [
                    {
                        "id": "shinko-casing-01",
                        "name": "Volute Casing",
                        "assembly": "pump_body",
                        "provenance": "oem_manual",
                        "source_ref": "Shinko GJ Instruction Manual Sec. 3.1 (synthetic fixture)",
                        "geometry_type": "solid_casting",
                    },
                    {
                        "id": "shinko-suction-pipe-01",
                        "name": "Sea Water Suction Pipe",
                        "assembly": "piping",
                        "provenance": "oem_photo_video",
                        "source_ref": "Engine room reference frame #12 (synthetic fixture)",
                        "geometry_type": "hollow_pipe",
                        "watertight": True,
                        "annular_ends": True,
                    },
                    {
                        "id": "shinko-gauge-bracket-01",
                        "name": "Pressure Gauge Bracket",
                        "assembly": "instruments",
                        "provenance": "estimated",
                        "geometry_type": "bracket",
                    },
                ],
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    (FIXTURES_DIR / "shinko_review.json").write_text(
        json.dumps(
            {
                "maker_agent": "codex-threejs-builder",
                "auditor_agent": "om-visual-forensics-qa",
                "render_backend": "headless-blender-cycles",
                "evidence_items": ["shinko_r05_cam01.png", "shinko_r06_cam01.png"],
                "reference_sources": ["OEM Manual Shinko GJ Series"],
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    (EXAMPLES_DIR / "task_shinko_gj_80_25.json").write_text(
        json.dumps(
            {
                "task_id": "demo-shinko-gj80-25-r06",
                "requested_by": "chatgpt",
                "target_agent": "om-visual-forensics-qa",
                "mode": "full_audit",
                "machine": {
                    "brand": "Shinko",
                    "model": "GJ 80-25",
                    "revision": "R06-synthetic-demo",
                    "branch": "review/tiga-mesin-r06-skill-adoption",
                },
                "objective": "Verifikasi konsistensi kamera R05 vs R06, kepatuhan warna ISO 14726, dan integritas inventaris Shinko GJ 80-25 pada fixture sintetis.",
                "inputs": [
                    {"id": "base_cam01", "type": "baseline_render", "path": "fixtures/shinko_r05_cam01.png", "camera_id": "cam01"},
                    {"id": "cand_cam01", "type": "candidate_render", "path": "fixtures/shinko_r06_cam01.png", "camera_id": "cam01"},
                    {"id": "palette", "type": "palette_json", "path": "fixtures/shinko_palette.json"},
                    {"id": "inventory", "type": "inventory_json", "path": "fixtures/shinko_inventory.json"},
                    {"id": "review", "type": "review_bundle_json", "path": "fixtures/shinko_review.json"},
                ],
                "constraints": ["Fixture sintetis non-produksi; dilarang menyentuh aset produksi."],
                "required_outputs": ["task_response.json", "diff_heatmap_cam01.png"],
                "acceptance_criteria": ["Silhouette IoU >= 0.95", "ISO 14726 pass", "No self-review"],
                "status": "pending",
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    # 2. Tanabe H-74 (DETEKSI KEGAGALAN SENGAJA: pergeseran kamera, ISO salah, pipa non-watertight, self-review)
    _draw_machine_render(FIXTURES_DIR / "tanabe_r05_cam01.png", (75, 85, 95), (207, 216, 220), shift_x=0)
    _draw_machine_render(FIXTURES_DIR / "tanabe_r06_cam01.png", (75, 85, 95), (207, 216, 220), shift_x=26, extra_gauge=True)
    (FIXTURES_DIR / "tanabe_palette_bad.json").write_text(
        json.dumps({"media": {"lube_oil": "#9C27B0", "compressed_air": "#CFD8DC"}}, indent=2),
        encoding="utf-8",
    )
    (FIXTURES_DIR / "tanabe_inventory_bad.json").write_text(
        json.dumps(
            {
                "machine": "Tanabe H-74",
                "components": [
                    {
                        "id": "tanabe-hp-pipe-01",
                        "name": "HP Air Delivery Pipe",
                        "assembly": "piping",
                        "provenance": "oem_manual",
                        "source_ref": "",
                        "geometry_type": "hollow_pipe",
                        "watertight": False,
                        "annular_ends": False,
                    }
                ],
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    (FIXTURES_DIR / "tanabe_review_bad.json").write_text(
        json.dumps(
            {
                "maker_agent": "codex-builder-01",
                "auditor_agent": "codex-builder-01",
                "render_backend": "cpu-fallback",
                "evidence_items": ["tanabe_r06_cam01.png"],
                "reference_sources": ["OEM Manual Tanabe H-74"],
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    (EXAMPLES_DIR / "task_tanabe_h74_negative.json").write_text(
        json.dumps(
            {
                "task_id": "demo-tanabe-h74-defect-check",
                "requested_by": "codex",
                "target_agent": "om-visual-forensics-qa",
                "mode": "full_audit",
                "machine": {
                    "brand": "Tanabe",
                    "model": "H-74",
                    "revision": "R06-synthetic-defect",
                    "branch": "review/tiga-mesin-r06-skill-adoption",
                },
                "objective": "Menguji deteksi kegagalan (pergeseran kamera, pelanggaran ISO 14726, pipa tidak watertight, self-review) pada fixture sintetis Tanabe H-74.",
                "inputs": [
                    {"id": "base_cam01", "type": "baseline_render", "path": "fixtures/tanabe_r05_cam01.png", "camera_id": "cam01"},
                    {"id": "cand_cam01", "type": "candidate_render", "path": "fixtures/tanabe_r06_cam01.png", "camera_id": "cam01"},
                    {"id": "palette", "type": "palette_json", "path": "fixtures/tanabe_palette_bad.json"},
                    {"id": "inventory", "type": "inventory_json", "path": "fixtures/tanabe_inventory_bad.json"},
                    {"id": "review", "type": "review_bundle_json", "path": "fixtures/tanabe_review_bad.json"},
                ],
                "constraints": ["Fixture negatif sintetis untuk pengujian deteksi cacat."],
                "required_outputs": ["task_response.json"],
                "acceptance_criteria": ["Semua pelanggaran terdeteksi tanpa false-pass"],
                "status": "pending",
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    # 3. Alfa Laval MAB 206S-24 (PARSIAL -> RESUME)
    _draw_machine_render(FIXTURES_DIR / "alfalaval_r05_cam01.png", (52, 84, 118), (121, 85, 72), shift_x=0)
    _draw_machine_render(FIXTURES_DIR / "alfalaval_r06_cam01.png", (52, 84, 118), (121, 85, 72), shift_x=0)
    (FIXTURES_DIR / "alfalaval_palette.json").write_text(
        json.dumps({"media": {"fuel_oil": "#795548", "lube_oil": "#FB8C00"}}, indent=2),
        encoding="utf-8",
    )
    (EXAMPLES_DIR / "task_alfa_laval_mab206s_partial.json").write_text(
        json.dumps(
            {
                "task_id": "demo-alfalaval-mab206s-step1",
                "requested_by": "claude-code",
                "target_agent": "om-visual-forensics-qa",
                "mode": "full_audit",
                "machine": {
                    "brand": "Alfa Laval",
                    "model": "MAB 206S-24",
                    "revision": "R06-synthetic-partial",
                    "branch": "review/tiga-mesin-r06-skill-adoption",
                },
                "objective": "Simulasi pekerjaan parsial ketika render kandidat cam01 belum diunggah untuk Alfa Laval MAB 206S-24.",
                "inputs": [
                    {"id": "base_cam01", "type": "baseline_render", "path": "fixtures/alfalaval_r05_cam01.png", "camera_id": "cam01"},
                    {"id": "palette", "type": "palette_json", "path": "fixtures/alfalaval_palette.json"},
                ],
                "constraints": ["Harus mengembalikan status partial dan resume_token."],
                "required_outputs": ["task_response.json"],
                "acceptance_criteria": ["ISO 14726 lulus", "Status partial dengan resume_token"],
                "status": "pending",
            },
            indent=2,
        ),
        encoding="utf-8",
    )


if __name__ == "__main__":
    build_all()
    print("Synthetic fixtures generated successfully.")
