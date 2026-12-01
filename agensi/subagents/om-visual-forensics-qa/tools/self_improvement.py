"""
self_improvement.py — Mekanisme pembelajaran berversi dan dapat diaudit
untuk subagent om-visual-forensics-qa.

Keamanan:
- Hanya menulis catatan JSONL append-only pada knowledge/lessons_learned.jsonl.
- Dilarang memperluas izin, memasang paket, memanggil API berbayar, atau mengubah produksi.
"""

from __future__ import annotations

import datetime as dt
import json
from pathlib import Path
from typing import Any, Dict, List


def load_lessons(lessons_path: Path) -> List[Dict[str, Any]]:
    if not lessons_path.exists():
        return []
    entries: List[Dict[str, Any]] = []
    for line in lessons_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            entries.append(json.loads(line))
    return entries


def record_lesson(
    lessons_path: Path,
    source_task: str,
    category: str,
    root_cause: str,
    prevention_rule: str,
    regression_test: str,
    version: str = "1.0.0",
) -> Dict[str, Any]:
    existing = load_lessons(lessons_path)
    next_num = len(existing) + 1
    entry = {
        "lesson_id": f"LSN-{next_num:04d}",
        "timestamp_utc": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "version": version,
        "source_task": source_task,
        "category": category,
        "root_cause": root_cause,
        "prevention_rule": prevention_rule,
        "regression_test": regression_test,
        "status": "proposed_for_review",
    }
    lessons_path.parent.mkdir(parents=True, exist_ok=True)
    with lessons_path.open("a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")
    return entry
