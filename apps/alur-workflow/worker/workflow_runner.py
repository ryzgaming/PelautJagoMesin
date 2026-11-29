#!/usr/bin/env python3
"""Node adapters for the frozen graph. Cloud attempts/leases are persisted by hosted_worker RPC.

This tool never pretends an external AI provider ran. It executes deterministic nodes or a
Yanmar rebuild, and emits a structured result to be submitted to node-finish by the coordinator.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from uuid import UUID


def verify_snapshot(snapshot):
    if not isinstance(snapshot, dict) or set(snapshot) != {"version", "run_id", "document", "sha256"} or snapshot["version"] != 1:
        raise ValueError("Invalid snapshot contract")
    UUID(snapshot["run_id"])
    if hashlib.sha256(snapshot["document"].encode("utf-8")).hexdigest() != snapshot["sha256"]:
        raise ValueError("Snapshot hash mismatch")
    doc = json.loads(snapshot["document"])
    if set(doc) != {"graph", "inputs"} or not isinstance(doc["graph"].get("nodes"), list):
        raise ValueError("Invalid workflow document")
    return doc


def ready_nodes(record):
    """Ready includes inactive branch nodes: server start_node records them as skipped."""
    doc = verify_snapshot(record["workflow"])
    latest = {}
    for a in record["attempts"]:
        if a["node_id"] not in latest or a["attempt"] > latest[a["node_id"]]["attempt"]:
            latest[a["node_id"]] = a
    ready = []
    for n in doc["graph"]["nodes"]:
        old = latest.get(n["id"])
        if old and (old["status"] in ("succeeded", "skipped") or (old["status"] == "running" and not old.get("retryable", False))):
            continue
        incoming = [e for e in doc["graph"]["edges"] if e["to"] == n["id"]]
        if all(latest.get(e["from"], {}).get("status") in ("succeeded", "skipped") for e in incoming):
            ready.append(n)
    return ready


def builtin(attempt):
    if attempt["status"] != "running":
        raise ValueError("Only a running claimed attempt can execute")
    data = attempt["input"]
    node = data["node"]
    fields = dict(data["form"])
    predecessors = data.get("predecessors", [])
    for previous in predecessors:
        fields.update(previous.get("output", {}).get("fields", {}))
    kind = node["kind"]
    if kind == "condition":
        value = str(fields.get(node.get("field", "catatan"), "")).strip()
        op = node.get("operator", "filled")
        yes = bool(value.strip()) if op == "filled" else not value.strip() if op == "empty" else value == node.get("value", "")
        return {"fields": fields, "port": "yes" if yes else "no", "executor": "condition-v1"}
    if kind in ("trigger", "himpun"):
        return {"fields": fields, "artifacts": [a for p in predecessors for a in p.get("output", {}).get("artifacts", [])], "executor": "builtin-v1"}
    raise ValueError("Node requires an assigned worker/provider; deterministic runner does not simulate AI execution")


def yanmar_build(attempt, repo, output):
    if attempt["status"] != "running":
        raise ValueError("Only a running claimed attempt can execute")
    repo, output = Path(repo).resolve(), Path(output).resolve()
    package = repo / "produksi/yanmar-6aym-wet-r06"
    if output == repo or repo in output.parents:
        raise ValueError("Candidate output must be outside the source checkout")
    manifest = json.loads((package / "model/manifest.json").read_text())
    for name, expected in manifest["integrity"].items():
        asset = package / "model" / name
        if not asset.is_file() or hashlib.sha256(asset.read_bytes()).hexdigest() != expected:
            raise ValueError("Input asset missing, changed, or an unhydrated LFS pointer: " + name)
    receipt = output.parent / (output.name + ".node-result.json")
    operation_key = hashlib.sha256(json.dumps(attempt["input"], sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()).hexdigest()
    if receipt.exists():
        previous = json.loads(receipt.read_text())
        if previous.get("operation_key") != operation_key:
            raise ValueError("Output belongs to different frozen node inputs")
        for artifact in previous["artifacts"]:
            if hashlib.sha256(Path(artifact["path"]).read_bytes()).hexdigest() != artifact["sha256"]:
                raise ValueError("Completed output hash changed")
        return dict(previous, attempt_id=attempt["attempt_id"], reused_from_attempt_id=previous["attempt_id"])
    if output.exists():
        raise ValueError("Partial candidate exists without receipt; inspect it and choose a fresh output for retry")
    command = [sys.executable, str(package / "agensi/produksi/tools/build.py"), "--target", "all", "--output", str(output)]
    result = subprocess.run(command, cwd=package, capture_output=True, text=True, check=False)
    log = output.parent / (output.name + ".build.log")
    log.write_text(result.stdout + "\n" + result.stderr)
    if result.returncode:
        raise ValueError("Build failed; log: " + str(log))
    files = sorted(output.rglob("*.glb"))
    if len(files) < 2:
        raise ValueError("Build produced no complete exterior/internal GLB pair")
    answer = {"attempt_id": attempt["attempt_id"], "operation_key": operation_key, "executor": "yanmar-r06-build-v1", "qa": "UNVERIFIED",
              "artifacts": [{"path": str(f), "sha256": hashlib.sha256(f.read_bytes()).hexdigest(), "bytes": f.stat().st_size} for f in files], "log": str(log)}
    receipt.write_text(json.dumps(answer, indent=2) + "\n")
    return answer


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="action", required=True)
    sub.add_parser("ready", help="Read cloud execution JSON from stdin and list eligible nodes")
    sub.add_parser("builtin", help="Read claimed node JSON; execute trigger, condition or gather")
    build = sub.add_parser("yanmar-build", help="Rebuild baseline into a new candidate directory")
    build.add_argument("--repo", required=True)
    build.add_argument("--output", required=True)
    args = p.parse_args()
    data = json.load(sys.stdin)
    result = ready_nodes(data) if args.action == "ready" else builtin(data) if args.action == "builtin" else yanmar_build(data, args.repo, args.output)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
