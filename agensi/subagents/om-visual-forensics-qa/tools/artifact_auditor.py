"""
artifact_auditor.py — Audit integritas inventaris komponen 3D, kejujuran sumber OEM,
status pipa berongga/watertight, dan gerbang anti-self-review Orang Mesin.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List


VALID_PROVENANCE = {"oem_manual", "oem_photo_video", "estimated"}


def audit_inventory_and_provenance(
    inventory_path: Path,
    min_oem_provenance_ratio: float = 0.5,
) -> Dict[str, Any]:
    """
    Memeriksa inventaris komponen 3D:
    - Setiap komponen punya id, name, assembly, provenance yang sah.
    - Tidak ada komponen berlabel 'oem_manual' tanpa referensi halaman/dokumen.
    - Komponen bertipe hollow_pipe wajib mencantumkan watertight=True dan annular_ends=True.
    - Menghitung rasio cakupan OEM vs estimasi untuk transparansi teknis (AGENTS.md).
    """
    doc = json.loads(inventory_path.read_text(encoding="utf-8"))
    components: List[Dict[str, Any]] = doc.get("components", [])
    issues: List[str] = []
    warnings: List[str] = []

    if not components:
        issues.append("Inventaris komponen kosong (0 komponen).")
        return {
            "status": "fail",
            "metrics": {"total_components": 0, "oem_ratio": 0.0, "watertight_pipes": 0},
            "issues": issues,
            "warnings": warnings,
        }

    oem_count = 0
    estimated_count = 0
    hollow_pipes_total = 0
    hollow_pipes_watertight = 0
    seen_ids = set()

    for comp in components:
        cid = comp.get("id", "<missing-id>")
        if cid in seen_ids:
            issues.append(f"Duplikasi ID komponen terdeteksi: {cid}.")
        seen_ids.add(cid)

        prov = comp.get("provenance")
        if prov not in VALID_PROVENANCE:
            issues.append(f"Komponen {cid} memiliki provenance tidak valid: {prov!r}.")
        elif prov in {"oem_manual", "oem_photo_video"}:
            oem_count += 1
            if not comp.get("source_ref"):
                issues.append(
                    f"Pelanggaran kejujuran teknis (AGENTS.md): komponen {cid} mengklaim '{prov}' tanpa source_ref."
                )
        else:
            estimated_count += 1
            if comp.get("claimed_as_oem") is True:
                issues.append(
                    f"Pelanggaran kejujuran teknis: komponen {cid} bertanda 'estimated' tetapi claimed_as_oem=True."
                )

        if comp.get("geometry_type") == "hollow_pipe":
            hollow_pipes_total += 1
            if comp.get("watertight") is True and comp.get("annular_ends") is True:
                hollow_pipes_watertight += 1
            else:
                issues.append(
                    f"Pipa berongga {cid} gagal syarat geometri PR #58 (watertight={comp.get('watertight')}, annular_ends={comp.get('annular_ends')})."
                )

    total = len(components)
    oem_ratio = round(oem_count / total, 4)
    if oem_ratio < min_oem_provenance_ratio:
        warnings.append(
            f"Rasio komponen berdasar OEM ({oem_ratio:.2%}) lebih rendah dari target {min_oem_provenance_ratio:.2%}; pastikan bagian estimasi diberi label visual jelas."
        )

    status = "fail" if issues else ("warn" if warnings else "pass")
    return {
        "status": status,
        "metrics": {
            "total_components": total,
            "oem_components": oem_count,
            "estimated_components": estimated_count,
            "oem_ratio": oem_ratio,
            "hollow_pipes_total": hollow_pipes_total,
            "hollow_pipes_watertight": hollow_pipes_watertight,
        },
        "issues": issues,
        "warnings": warnings,
    }


def audit_review_bundle(
    review_path: Path,
    forbid_self_review: bool = True,
) -> Dict[str, Any]:
    """
    Memeriksa bundel review (selaras dengan PR #53 toolkit.py check-review schema 5):
    - Memblokir self-review (maker_agent == auditor_agent).
    - Memastikan bukti tidak kosong dan tidak menggunakan referensi video AI terlarang (GEMINI.md).
    - Mencatat bila render dilakukan via CPU fallback.
    """
    doc = json.loads(review_path.read_text(encoding="utf-8"))
    issues: List[str] = []
    warnings: List[str] = []

    maker = str(doc.get("maker_agent", "")).strip()
    auditor = str(doc.get("auditor_agent", "")).strip()

    if not maker or not auditor:
        issues.append("Field maker_agent dan auditor_agent wajib terisi pada review bundle.")
    elif forbid_self_review and maker.lower() == auditor.lower():
        issues.append(
            f"Pelanggaran gerbang QA independen (PR #53): self-review terdeteksi (maker_agent == auditor_agent == '{maker}')."
        )

    evidence = doc.get("evidence_items", [])
    if not evidence:
        issues.append("Bukti review kosong (evidence_items=[]); gerbang QA menolak review tanpa bukti.")

    banned_sources = ("veo", "pinterest_ai", "sora", "runway_ai")
    for ref in doc.get("reference_sources", []):
        low = str(ref).lower()
        if any(b in low for b in banned_sources):
            issues.append(
                f"Pelanggaran GEMINI.md: sumber referensi '{ref}' terindikasi video/gambar AI generatif yang dilarang sebagai acuan bentuk/data."
            )

    render_backend = str(doc.get("render_backend", "unknown")).lower()
    if "cpu" in render_backend or "fallback" in render_backend:
        warnings.append(
            f"Render menggunakan '{render_backend}' (bukan GPU/Blender penuh); tandai keterbatasan visual pada laporan akhir."
        )

    status = "fail" if issues else ("warn" if warnings else "pass")
    return {
        "status": status,
        "metrics": {
            "maker_agent": maker,
            "auditor_agent": auditor,
            "evidence_count": len(evidence),
            "render_backend": render_backend,
        },
        "issues": issues,
        "warnings": warnings,
    }
