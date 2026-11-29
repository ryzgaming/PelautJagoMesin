import hashlib
import json
import unittest
from unittest.mock import patch
from pathlib import Path
import tempfile
from types import SimpleNamespace
from uuid import uuid4
from workflow_runner import verify_snapshot, ready_nodes, builtin, yanmar_build


class WorkflowRunnerTest(unittest.TestCase):
    def snapshot(self):
        doc = json.dumps({"graph": {"nodes": [{"id": "start", "kind": "trigger"}, {"id": "agent", "kind": "custom-agent", "message": "Edited instruction"}], "edges": [{"from": "start", "to": "agent", "port": "out"}]}, "inputs": {"nama": "Yanmar"}})
        return {"version": 1, "run_id": str(uuid4()), "document": doc, "sha256": hashlib.sha256(doc.encode()).hexdigest()}

    def test_hash_and_resume_ready_nodes(self):
        s = self.snapshot()
        self.assertEqual(verify_snapshot(s)["graph"]["nodes"][1]["message"], "Edited instruction")
        record = {"workflow": s, "attempts": []}
        self.assertEqual([n["id"] for n in ready_nodes(record)], ["start"])
        record["attempts"] = [{"node_id": "start", "attempt": 1, "status": "succeeded"}]
        self.assertEqual([n["id"] for n in ready_nodes(record)], ["agent"])
        record["attempts"].append({"node_id": "agent", "attempt": 1, "status": "running", "retryable": False})
        self.assertEqual(ready_nodes(record), [])
        record["attempts"][-1]["retryable"] = True
        self.assertEqual([n["id"] for n in ready_nodes(record)], ["agent"])
        s["document"] = s["document"].replace("Edited", "Other")
        with self.assertRaisesRegex(ValueError, "hash"):
            verify_snapshot(s)

    def test_condition_uses_persisted_predecessor_output_and_ai_is_not_simulated(self):
        attempt = {"status": "running", "input": {"node": {"kind": "condition", "field": "hasil", "operator": "equals", "value": "PASS"}, "form": {}, "predecessors": [{"output": {"fields": {"hasil": "PASS"}}}]}}
        self.assertEqual(builtin(attempt)["port"], "yes")
        attempt["input"]["node"]["kind"] = "custom-agent"
        with self.assertRaisesRegex(ValueError, "does not simulate"):
            builtin(attempt)

    def test_build_receipt_survives_crash_before_node_finish_and_rejects_changed_inputs(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp);repo = root / "repo";model = repo / "produksi/yanmar-6aym-wet-r06/model";model.mkdir(parents=True)
            (model / "fixture.glb").write_bytes(b"fixture")
            (model / "manifest.json").write_text(json.dumps({"integrity": {"fixture.glb": hashlib.sha256(b"fixture").hexdigest()}}))
            output = root / "candidate"
            def build(*args, **kwargs):
                output.mkdir();(output / "exterior.glb").write_bytes(b"built-exterior");(output / "internal.glb").write_bytes(b"built-internal")
                return SimpleNamespace(returncode=0, stdout="built", stderr="")
            attempt = {"attempt_id": str(uuid4()), "status": "running", "input": {"snapshot_sha256": "a" * 64, "node": {"id": "build"}, "form": {}, "predecessors": []}}
            with patch('workflow_runner.subprocess.run', side_effect=build) as process:
                first = yanmar_build(attempt, repo, output)
                resumed = dict(attempt, attempt_id=str(uuid4()))
                replay = yanmar_build(resumed, repo, output)
                self.assertEqual(replay["attempt_id"], resumed["attempt_id"])
                self.assertEqual(replay["reused_from_attempt_id"], first["attempt_id"])
                self.assertEqual(process.call_count, 1)
                changed = dict(resumed, input=dict(resumed["input"], snapshot_sha256="b" * 64))
                with self.assertRaisesRegex(ValueError, "different frozen"):
                    yanmar_build(changed, repo, output)
                (output / "internal.glb").write_bytes(b"tampered")
                with self.assertRaisesRegex(ValueError, "hash changed"):
                    yanmar_build(resumed, repo, output)


if __name__ == "__main__":
    unittest.main()
