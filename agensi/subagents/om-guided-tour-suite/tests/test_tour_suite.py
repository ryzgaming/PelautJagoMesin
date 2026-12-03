"""
test_tour_suite.py — Pengujian unit & integrasi nyata untuk om-guided-tour-suite.
Jalankan: python3 -m unittest discover -s tests -v
"""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

SUITE_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SUITE_ROOT / "tools"))

from tour_builder import build_all_examples, build_shinko_tour
from tour_validator import validate_tour


class TestGuidedTourSuite(unittest.TestCase):
    def test_all_three_machine_tours_pass_validation(self) -> None:
        built = build_all_examples()
        self.assertEqual(len(built), 3)
        for tour_file in built:
            res = validate_tour(tour_file)
            self.assertEqual(res["status"], "pass", msg=f"{tour_file.name} gagal: {res['errors']}")
            self.assertEqual(res["metrics"]["step_count"], 6)

    def test_validator_catches_missing_honesty_badges_and_bad_iso_color(self) -> None:
        bad = build_shinko_tour()
        # Sengaja rusak warna ISO 14726 dan hapus badge GERAK LAMBAT & ILUSTRASI
        bad["media_palette"]["sea_water"] = "#FF00FF"
        bad["steps"][3]["badges"] = []  # rpm_scale=0.25 tanpa GERAK LAMBAT
        bad["steps"][4]["badges"] = ["GERAK LAMBAT"]  # fault_mode tanpa ILUSTRASI

        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "bad_tour.json"
            p.write_text(json.dumps(bad, indent=2), encoding="utf-8")
            res = validate_tour(p)
            self.assertEqual(res["status"], "fail")
            codes = {e["code"] for e in res["errors"]}
            self.assertIn("ISO14726_COLOR_MISMATCH", codes)
            self.assertIn("MISSING_SLOW_MOTION_BADGE", codes)
            self.assertIn("MISSING_ILLUSTRATION_BADGE", codes)

    def test_portable_brain_and_manifest_integrity(self) -> None:
        manifest = json.loads((SUITE_ROOT / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(len(manifest["subagents"]), 4)
        self.assertTrue((SUITE_ROOT / manifest["portable_brain"]["architecture_doc"]).exists())
        self.assertTrue((SUITE_ROOT / manifest["portable_brain"]["structured_memory"]).exists())
        self.assertTrue((SUITE_ROOT / manifest["runtime_engine"]).exists())


if __name__ == "__main__":
    unittest.main()
