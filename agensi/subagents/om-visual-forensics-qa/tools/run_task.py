#!/usr/bin/env python3
"""
run_task.py — Entry point CLI kanonis untuk subagent om-visual-forensics-qa.

Contoh pemakaian:
  python3 tools/run_task.py --task examples/task_shinko_gj_80_25.json --output examples/out_shinko_gj_80_25.json
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import platform
import sys
from pathlib import Path
from typing import Any, Dict, List

AGENT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))

from artifact_auditor import audit_inventory_and_provenance, audit_review_bundle
from self_improvement import record_lesson
from visual_forensics import check_iso14726_palette, compare_renders, sha256_file

try:
    import jsonschema  # type: ignore

    HAS_JSONSCHEMA = True
except Exception:
    HAS_JSONSCHEMA = False

AGENT_ID = "om-visual-forensics-qa"
AGENT_VERSION = "1.0.0"


def _validate_schema(payload: Dict[str, Any], schema_path: Path) -> List[str]:
    schema = json.loads(schema_path.read_text(encoding="utf-8"))
    if HAS_JSONSCHEMA:
        validator = jsonschema.Draft202012Validator(schema)
        return [f"{list(err.path)}: {err.message}" for err in validator.iter_errors(payload)]
    # Fallback minimal jika jsonschema tidak terpasang di host target
    missing = [k for k in schema.get("required", []) if k not in payload]
    return [f"Field wajib tidak ditemukan: {k}" for k in missing]


def _resolve_input_path(raw_path: str, task_dir: Path) -> Path:
    p = Path(raw_path)
    if p.is_absolute():
        return p
    cand_task = (task_dir / p).resolve()
    if cand_task.exists():
        return cand_task
    return (AGENT_ROOT / p).resolve()


def execute_task(
    task_path: Path,
    output_path: Path,
    artifact_dir: Path,
    record_lessons: bool = False,
) -> Dict[str, Any]:
    task = json.loads(task_path.read_text(encoding="utf-8"))
    req_errors = _validate_schema(task, AGENT_ROOT / "schemas" / "task_request.schema.json")
    if req_errors:
        raise ValueError(f"TaskRequest tidak sesuai skema: {req_errors}")

    task_dir = task_path.parent
    mode = task.get("mode", "full_audit")
    thresholds = task.get("thresholds", {})
    resume_from = task.get("resume_from") or {}
    already_done = set(resume_from.get("completed_steps", []))

    actions_executed: List[str] = ["Validasi TaskRequest terhadap schemas/task_request.schema.json"]
    tools_used: List[str] = ["python3", "tools/run_task.py"]
    checks: List[Dict[str, Any]] = []
    findings: List[Dict[str, Any]] = []
    limitations: List[str] = [
        "Audit dijalankan pada runtime CPU tanpa rendering Blender GPU langsung; gambar masukan diaudit apa adanya.",
    ]
    recommendations: List[str] = []
    artifacts: List[Dict[str, Any]] = []
    input_hashes: Dict[str, str] = {}
    completed_steps: List[str] = list(already_done)
    pending_steps: List[str] = []

    # Kelompokkan input
    inputs_by_type: Dict[str, List[Dict[str, Any]]] = {}
    missing_inputs: List[str] = []

    for inp in task.get("inputs", []):
        resolved = _resolve_input_path(inp["path"], task_dir)
        if not resolved.exists():
            missing_inputs.append(f"{inp['id']} ({inp['path']})")
            findings.append(
                {
                    "severity": "critical",
                    "code": "MISSING_INPUT_FILE",
                    "message": f"Berkas masukan '{inp['id']}' tidak ditemukan di {inp['path']}.",
                    "evidence_ref": inp["path"],
                }
            )
            continue
        actual_hash = sha256_file(resolved)
        input_hashes[inp["id"]] = actual_hash
        expected_hash = inp.get("expected_sha256")
        if expected_hash and expected_hash != actual_hash:
            findings.append(
                {
                    "severity": "critical",
                    "code": "INPUT_HASH_MISMATCH",
                    "message": f"SHA-256 masukan '{inp['id']}' tidak cocok (expected={expected_hash[:12]}..., actual={actual_hash[:12]}...).",
                    "evidence_ref": inp["path"],
                }
            )
        inp_copy = dict(inp)
        inp_copy["_resolved"] = resolved
        inputs_by_type.setdefault(inp["type"], []).append(inp_copy)

    # 1. Visual Forensics (Baseline vs Candidate Render)
    if mode in {"full_audit", "visual_diff", "resume"}:
        step_name = "visual_diff"
        if step_name not in already_done:
            baselines = {i.get("camera_id", "default"): i for i in inputs_by_type.get("baseline_render", [])}
            candidates = {i.get("camera_id", "default"): i for i in inputs_by_type.get("candidate_render", [])}
            if baselines or candidates:
                tools_used.append("tools/visual_forensics.py")
                for cam_id, base_item in baselines.items():
                    if cam_id not in candidates:
                        pending_steps.append(f"visual_diff:{cam_id}")
                        findings.append(
                            {
                                "severity": "major",
                                "code": "MISSING_CANDIDATE_CAMERA",
                                "message": f"Render kandidat untuk kamera '{cam_id}' belum tersedia; pekerjaan bersifat parsial.",
                            }
                        )
                        continue
                    heatmap_file = artifact_dir / f"{task['task_id']}_{cam_id}_diff_heatmap.png"
                    res = compare_renders(
                        baseline_path=base_item["_resolved"],
                        candidate_path=candidates[cam_id]["_resolved"],
                        heatmap_out=heatmap_file,
                        min_silhouette_iou=thresholds.get("min_silhouette_iou", 0.95),
                        min_psnr_db=thresholds.get("min_psnr_db", 24.0),
                        max_diff_pixel_ratio=thresholds.get("max_diff_pixel_ratio", 0.15),
                    )
                    actions_executed.append(f"Komparasi visual kamera '{cam_id}' (IoU={res['metrics']['silhouette_iou']}, PSNR={res['metrics']['psnr_db']} dB)")
                    checks.append(
                        {
                            "check_id": f"visual_diff_{cam_id}",
                            "category": "visual_forensics",
                            "status": res["status"],
                            "metrics": res["metrics"],
                            "message": "Konsistensi kamera & siluet terverifikasi." if res["status"] == "pass" else "; ".join(res["issues"]),
                        }
                    )
                    if res["heatmap"]:
                        artifacts.append(
                            {
                                "id": f"diff_heatmap_{cam_id}",
                                "type": "image/png",
                                "path": str(heatmap_file),
                                "sha256": res["heatmap"]["sha256"],
                                "bytes": res["heatmap"]["bytes"],
                            }
                        )
                    for iss in res["issues"]:
                        findings.append(
                            {
                                "severity": "major",
                                "code": "VISUAL_DRIFT_DETECTED",
                                "message": f"[{cam_id}] {iss}",
                                "evidence_ref": str(heatmap_file),
                            }
                        )
                        recommendations.append(f"Periksa kembali posisi kamera/siluet '{cam_id}' pada heatmap {heatmap_file.name}.")
                if not any(p.startswith("visual_diff:") for p in pending_steps):
                    completed_steps.append(step_name)
            elif mode == "visual_diff":
                pending_steps.append(step_name)

    # 2. ISO 14726 Palette Compliance
    if mode in {"full_audit", "iso14726_audit", "resume"}:
        step_name = "iso14726_audit"
        if step_name not in already_done and inputs_by_type.get("palette_json"):
            tools_used.append("tools/visual_forensics.py::check_iso14726_palette")
            rules_path = AGENT_ROOT / "knowledge" / "iso-14726-marine-colors.json"
            for pal in inputs_by_type["palette_json"]:
                res = check_iso14726_palette(pal["_resolved"], rules_path)
                actions_executed.append(f"Audit kepatuhan warna ISO 14726 pada {pal['id']}")
                checks.append(
                    {
                        "check_id": f"iso14726_{pal['id']}",
                        "category": "iso14726_compliance",
                        "status": res["status"],
                        "metrics": res["metrics"],
                        "message": "Semua warna media sesuai ISO 14726." if res["status"] == "pass" else "; ".join(res["issues"]),
                    }
                )
                for iss in res["issues"]:
                    findings.append(
                        {
                            "severity": "major",
                            "code": "ISO14726_VIOLATION",
                            "message": iss,
                            "evidence_ref": pal["path"],
                        }
                    )
                    recommendations.append("Sesuaikan warna hex fluida di gaya-efek.json dengan standar ISO 14726 pada knowledge/iso-14726-marine-colors.json.")
            completed_steps.append(step_name)

    # 3. 3D Artifact Inventory & OEM Provenance Honesty
    if mode in {"full_audit", "artifact_integrity", "resume"}:
        step_name = "inventory_audit"
        if step_name not in already_done and inputs_by_type.get("inventory_json"):
            tools_used.append("tools/artifact_auditor.py")
            for inv in inputs_by_type["inventory_json"]:
                res = audit_inventory_and_provenance(
                    inv["_resolved"],
                    min_oem_provenance_ratio=thresholds.get("min_oem_provenance_ratio", 0.5),
                )
                actions_executed.append(f"Audit inventaris komponen & provenance OEM pada {inv['id']}")
                checks.append(
                    {
                        "check_id": f"inventory_{inv['id']}",
                        "category": "artifact_integrity",
                        "status": res["status"],
                        "metrics": res["metrics"],
                        "message": "Inventaris komponen & kejujuran OEM lulus." if res["status"] == "pass" else "; ".join(res["issues"] + res["warnings"]),
                    }
                )
                for iss in res["issues"]:
                    findings.append(
                        {
                            "severity": "critical",
                            "code": "INVENTORY_PROVENANCE_ERROR",
                            "message": iss,
                            "evidence_ref": inv["path"],
                        }
                    )
                    recommendations.append("Lengkapi source_ref untuk klaim OEM dan pastikan seluruh pipa berongga memenuhi watertight=true serta annular_ends=true.")
                for warn in res["warnings"]:
                    findings.append(
                        {
                            "severity": "minor",
                            "code": "LOW_OEM_COVERAGE",
                            "message": warn,
                            "evidence_ref": inv["path"],
                        }
                    )
            completed_steps.append(step_name)

        step_rev = "review_bundle_audit"
        if step_rev not in already_done and inputs_by_type.get("review_bundle_json"):
            if "tools/artifact_auditor.py" not in tools_used:
                tools_used.append("tools/artifact_auditor.py")
            for rev in inputs_by_type["review_bundle_json"]:
                res = audit_review_bundle(
                    rev["_resolved"],
                    forbid_self_review=thresholds.get("forbid_self_review", True),
                )
                actions_executed.append(f"Audit gerbang QA independen pada {rev['id']}")
                checks.append(
                    {
                        "check_id": f"review_gate_{rev['id']}",
                        "category": "qa_governance",
                        "status": res["status"],
                        "metrics": res["metrics"],
                        "message": "Gerbang QA independen terpenuhi." if res["status"] == "pass" else "; ".join(res["issues"] + res["warnings"]),
                    }
                )
                for iss in res["issues"]:
                    findings.append(
                        {
                            "severity": "critical",
                            "code": "QA_GATE_VIOLATION",
                            "message": iss,
                            "evidence_ref": rev["path"],
                        }
                    )
                    recommendations.append("Tetapkan auditor_agent yang berbeda dari maker_agent dan sertakan bukti terverifikasi (PR #53).")
                for warn in res["warnings"]:
                    limitations.append(warn)
            completed_steps.append(step_rev)

    passed_cnt = sum(1 for c in checks if c["status"] == "pass")
    failed_cnt = sum(1 for c in checks if c["status"] == "fail")
    warn_cnt = sum(1 for c in checks if c["status"] == "warn")

    if missing_inputs and not checks:
        final_status = "failed"
    elif pending_steps or missing_inputs:
        final_status = "partial"
    elif failed_cnt > 0 or any(f["severity"] in {"critical", "major"} for f in findings):
        final_status = "completed_with_findings"
    else:
        final_status = "completed"

    resume_token = None
    if final_status in {"partial", "failed"}:
        seed = f"{task['task_id']}:{','.join(sorted(completed_steps))}:{','.join(sorted(pending_steps))}"
        resume_token = hashlib.sha256(seed.encode("utf-8")).hexdigest()[:16]

    if record_lessons and (failed_cnt > 0 or final_status == "failed"):
        tools_used.append("tools/self_improvement.py")
        record_lesson(
            lessons_path=AGENT_ROOT / "knowledge" / "lessons_learned.jsonl",
            source_task=task["task_id"],
            category="automated_audit_finding",
            root_cause=f"Ditemukan {failed_cnt} kegagalan pemeriksaan pada {task['machine']['brand']} {task['machine']['model']} ({task['machine']['revision']}).",
            prevention_rule="Jalankan preflight om-visual-forensics-qa sebelum pengajuan review PR atau unggah ke Alur.",
            regression_test="tests/test_subagent.py",
        )

    summary_text = (
        f"Audit {mode} untuk {task['machine']['brand']} {task['machine']['model']} "
        f"(revisi {task['machine']['revision']}) selesai dengan status '{final_status}': "
        f"{passed_cnt} lulus, {failed_cnt} gagal, {warn_cnt} peringatan."
    )

    response: Dict[str, Any] = {
        "task_id": task["task_id"],
        "agent_id": AGENT_ID,
        "agent_version": AGENT_VERSION,
        "status": final_status,
        "machine": task["machine"],
        "analysis": summary_text,
        "actions_executed": actions_executed,
        "tools_used": sorted(set(tools_used)),
        "references": [
            "AGENTS.md",
            "GEMINI.md",
            "knowledge/iso-14726-marine-colors.json",
            "knowledge/qa-gates-orangmesin.md",
        ],
        "artifacts": artifacts,
        "test_results": {
            "passed": passed_cnt,
            "failed": failed_cnt,
            "warnings": warn_cnt,
            "checks": checks,
        },
        "findings": findings,
        "limitations": limitations,
        "correction_recommendations": sorted(set(recommendations)),
        "execution_evidence": {
            "timestamp_utc": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "runtime": f"Python {platform.python_version()} ({platform.system()})",
            "input_hashes": input_hashes,
            "completed_steps": sorted(set(completed_steps)),
            "pending_steps": sorted(set(pending_steps)),
            "resume_token": resume_token,
            "independent_qa_status": "UNVERIFIED_BUILDER_ONLY",
        },
    }

    resp_errors = _validate_schema(response, AGENT_ROOT / "schemas" / "task_response.schema.json")
    if resp_errors:
        raise RuntimeError(f"TaskResponse internal melanggar skema: {resp_errors}")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(response, indent=2, ensure_ascii=False), encoding="utf-8")
    return response


def main() -> int:
    parser = argparse.ArgumentParser(description="CLI eksekusi subagent om-visual-forensics-qa")
    parser.add_argument("--task", required=True, help="Path berkas JSON TaskRequest")
    parser.add_argument("--output", required=True, help="Path berkas JSON TaskResponse keluaran")
    parser.add_argument("--artifact-dir", default="", help="Direktori keluaran artefak heatmap")
    parser.add_argument("--record-lesson", action="store_true", help="Catat lesson learned jika ditemukan kegagalan")
    args = parser.parse_args()

    task_path = Path(args.task).resolve()
    output_path = Path(args.output).resolve()
    artifact_dir = Path(args.artifact_dir).resolve() if args.artifact_dir else output_path.parent / "artifacts"

    res = execute_task(task_path, output_path, artifact_dir, record_lessons=args.record_lesson)
    print(json.dumps({"task_id": res["task_id"], "status": res["status"], "output": str(output_path)}, ensure_ascii=False))
    return 0 if res["status"] in {"completed", "completed_with_findings", "partial"} else 1


if __name__ == "__main__":
    raise SystemExit(main())
