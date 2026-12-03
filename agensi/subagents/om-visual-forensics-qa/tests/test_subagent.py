"""
test_subagent.py — Pengujian unit & integrasi nyata untuk om-visual-forensics-qa.
Jalankan: python3 -m unittest discover -s tests -v
"""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

AGENT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AGENT_ROOT / "tools"))

from run_task import execute_task
from self_improvement import load_lessons, record_lesson


class TestSubagentPackage(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.tmp_path = Path(self.tmp.name)

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_shinko_gj_80_25_full_pass(self) -> None:
        task_path = AGENT_ROOT / "examples" / "task_shinko_gj_80_25.json"
        out_path = self.tmp_path / "out_shinko.json"
        res = execute_task(task_path, out_path, self.tmp_path / "art_shinko")
        self.assertEqual(res["status"], "completed")
        self.assertEqual(res["test_results"]["failed"], 0)
        self.assertGreaterEqual(res["test_results"]["passed"], 4)
        self.assertEqual(len(res["artifacts"]), 1)
        self.assertEqual(res["execution_evidence"]["independent_qa_status"], "UNVERIFIED_BUILDER_ONLY")

    def test_tanabe_failure_detection_self_review_and_iso(self) -> None:
        task_path = AGENT_ROOT / "examples" / "task_tanabe_h74_negative.json"
        out_path = self.tmp_path / "out_tanabe.json"
        res = execute_task(task_path, out_path, self.tmp_path / "art_tanabe")
        self.assertEqual(res["status"], "completed_with_findings")
        self.assertGreaterEqual(res["test_results"]["failed"], 4)
        codes = {f["code"] for f in res["findings"]}
        self.assertIn("VISUAL_DRIFT_DETECTED", codes)
        self.assertIn("ISO14726_VIOLATION", codes)
        self.assertIn("INVENTORY_PROVENANCE_ERROR", codes)
        self.assertIn("QA_GATE_VIOLATION", codes)

    def test_alfa_laval_partial_and_resume(self) -> None:
        partial_task = AGENT_ROOT / "examples" / "task_alfa_laval_mab206s_partial.json"
        out_step1 = self.tmp_path / "out_alfa_step1.json"
        res1 = execute_task(partial_task, out_step1, self.tmp_path / "art_alfa1")
        self.assertEqual(res1["status"], "partial")
        self.assertIsNotNone(res1["execution_evidence"]["resume_token"])
        self.assertIn("iso14726_audit", res1["execution_evidence"]["completed_steps"])

        # Lanjutkan pekerjaan dengan menambahkan render kandidat cam01
        resumed_payload = json.loads(partial_task.read_text(encoding="utf-8"))
        resumed_payload["task_id"] = "demo-alfalaval-mab206s-step2"
        resumed_payload["mode"] = "resume"
        resumed_payload["status"] = "resumed"
        resumed_payload["inputs"].append(
            {
                "id": "cand_cam01",
                "type": "candidate_render",
                "path": str((AGENT_ROOT / "examples" / "fixtures" / "alfalaval_r06_cam01.png").resolve()),
                "camera_id": "cam01",
            }
        )
        # Ubah path relatif menjadi absolut untuk file temporary
        for inp in resumed_payload["inputs"]:
            if not Path(inp["path"]).is_absolute():
                inp["path"] = str((AGENT_ROOT / "examples" / inp["path"]).resolve())
        resumed_payload["resume_from"] = {
            "previous_task_id": res1["task_id"],
            "resume_token": res1["execution_evidence"]["resume_token"],
            "completed_steps": res1["execution_evidence"]["completed_steps"],
        }
        resumed_task_path = self.tmp_path / "task_alfa_step2.json"
        resumed_task_path.write_text(json.dumps(resumed_payload, indent=2), encoding="utf-8")

        out_step2 = self.tmp_path / "out_alfa_step2.json"
        res2 = execute_task(resumed_task_path, out_step2, self.tmp_path / "art_alfa2")
        self.assertEqual(res2["status"], "completed")
        self.assertEqual(res2["test_results"]["failed"], 0)
        self.assertIsNone(res2["execution_evidence"]["resume_token"])

    def test_self_improvement_append_only(self) -> None:
        temp_log = self.tmp_path / "lessons.jsonl"
        entry = record_lesson(
            lessons_path=temp_log,
            source_task="unit-test-task",
            category="visual_qa",
            root_cause="Simulasi kegagalan uji unit",
            prevention_rule="Tambahkan cek regresi sebelum PR",
            regression_test="tests/test_subagent.py",
        )
        self.assertEqual(entry["lesson_id"], "LSN-0001")
        loaded = load_lessons(temp_log)
        self.assertEqual(len(loaded), 1)
        self.assertEqual(loaded[0]["status"], "proposed_for_review")

    def test_manifest_and_reconciliation_integrity(self) -> None:
        manifest = json.loads((AGENT_ROOT / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["agent_id"], "om-visual-forensics-qa")
        self.assertIn("verified_tested", manifest["capabilities"])
        self.assertIn("designed_ready_for_integration", manifest["capabilities"])
        self.assertIn("unavailable_in_current_sandbox", manifest["capabilities"])


if __name__ == "__main__":
    unittest.main()
