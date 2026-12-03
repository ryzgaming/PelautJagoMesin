#!/usr/bin/env python3
"""
tour_validator.py — Validator QA deterministik untuk subagent om-tour-qa-auditor.
Memvalidasi tour.json terhadap:
1. schemas/tour.schema.json
2. Gerbang kejujuran visual GEMINI.md (GERAK LAMBAT & ILUSTRASI)
3. Kepatuhan warna fluida ISO 14726
4. Kelengkapan babak pedagogis 6-Beat Story Arc
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any, Dict, List

SUITE_ROOT = Path(__file__).resolve().parent.parent
SCHEMA_PATH = SUITE_ROOT / "schemas" / "tour.schema.json"
MEMORY_PATH = SUITE_ROOT / "brain" / "MEMORY.json"

try:
    import jsonschema  # type: ignore

    HAS_JSONSCHEMA = True
except Exception:
    HAS_JSONSCHEMA = False


def validate_tour(tour_path: Path) -> Dict[str, Any]:
    raw_bytes = tour_path.read_bytes()
    tour_sha256 = hashlib.sha256(raw_bytes).hexdigest()
    doc = json.loads(raw_bytes.decode("utf-8"))
    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    memory = json.loads(MEMORY_PATH.read_text(encoding="utf-8"))
    iso_palette = memory["runtime_contracts"]["iso_14726_palette"]

    errors: List[Dict[str, str]] = []
    warnings: List[Dict[str, str]] = []

    # 1. Validasi JSON Schema
    if HAS_JSONSCHEMA:
        validator = jsonschema.Draft202012Validator(schema)
        for err in validator.iter_errors(doc):
            errors.append({"code": "SCHEMA_ERROR", "message": f"{list(err.path)}: {err.message}"})
    else:
        for req in schema.get("required", []):
            if req not in doc:
                errors.append({"code": "SCHEMA_ERROR", "message": f"Field wajib hilang: {req}"})

    # 2. Validasi ISO 14726 palette
    for media_key, hex_val in doc.get("media_palette", {}).items():
        expected = iso_palette.get(media_key)
        if expected is None:
            warnings.append({"code": "UNKNOWN_MEDIA", "message": f"Media '{media_key}' tidak ada di tabel ISO 14726 standar."})
        elif hex_val.upper() != expected.upper():
            errors.append(
                {
                    "code": "ISO14726_COLOR_MISMATCH",
                    "message": f"Warna media '{media_key}' ({hex_val}) tidak sesuai ISO 14726 kanonis ({expected}).",
                }
            )

    # 3. Kelengkapan babak wajib + Gerbang kejujuran visual GEMINI.md
    steps = doc.get("steps", [])
    beats_present = {s.get("beat_type") for s in steps}
    for required_beat in ("overview_hook", "xray_reveal", "component_closeup", "takeaway_summary"):
        if required_beat not in beats_present:
            errors.append(
                {
                    "code": "MISSING_STORY_BEAT",
                    "message": f"Babak pedagogis wajib '{required_beat}' tidak ditemukan dalam tur.",
                }
            )

    total_sec = 0.0
    for step in steps:
        sid = step.get("step_id", "<unknown>")
        total_sec += float(step.get("duration_sec", 0))
        vs = step.get("visual_state", {})
        badges = set(step.get("badges", []))

        if float(vs.get("rpm_scale", 1.0)) < 1.0 and "GERAK LAMBAT" not in badges:
            errors.append(
                {
                    "code": "MISSING_SLOW_MOTION_BADGE",
                    "message": f"Step '{sid}' memakai rpm_scale={vs.get('rpm_scale')} (<1.0) tetapi tidak menampilkan badge 'GERAK LAMBAT' (melanggar GEMINI.md).",
                }
            )
        if (vs.get("fault_mode") is not None or vs.get("is_estimated_visual") is True) and "ILUSTRASI" not in badges:
            errors.append(
                {
                    "code": "MISSING_ILLUSTRATION_BADGE",
                    "message": f"Step '{sid}' menampilkan simulasi gangguan/estimasi tanpa badge 'ILUSTRASI' (melanggar GEMINI.md).",
                }
            )

    return {
        "tour_id": doc.get("tour_id", "<unknown>"),
        "tour_path": str(tour_path),
        "sha256": tour_sha256,
        "status": "pass" if not errors else "fail",
        "metrics": {
            "step_count": len(steps),
            "computed_duration_sec": total_sec,
            "error_count": len(errors),
            "warning_count": len(warnings),
        },
        "errors": errors,
        "warnings": warnings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Validator QA tour.json Orang Mesin")
    parser.add_argument("--tour", required=True, help="Path berkas tour.json")
    args = parser.parse_args()
    res = validate_tour(Path(args.tour).resolve())
    print(json.dumps(res, indent=2, ensure_ascii=False))
    return 0 if res["status"] == "pass" else 1


if __name__ == "__main__":
    raise SystemExit(main())
