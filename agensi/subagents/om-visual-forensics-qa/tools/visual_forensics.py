"""
visual_forensics.py — Modul Computer Vision & ISO 14726 Color Compliance
untuk subagent om-visual-forensics-qa (Orang Mesin / Pelaut Jago Mesin).
"""

from __future__ import annotations

import colorsys
import hashlib
import json
import math
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image

try:
    import cv2  # type: ignore

    HAS_CV2 = True
except Exception:
    HAS_CV2 = False


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _load_rgb(path: Path) -> np.ndarray:
    with Image.open(path) as img:
        return np.asarray(img.convert("RGB"), dtype=np.uint8)


def _foreground_mask(rgb: np.ndarray, bg_threshold: int = 28) -> np.ndarray:
    """
    Memisahkan siluet mesin dari latar Studio Gelap (dark graphite).
    Piksel dengan luminance atau kanal maksimum > bg_threshold dianggap foreground.
    """
    max_channel = rgb.max(axis=2)
    return max_channel > bg_threshold


def compare_renders(
    baseline_path: Path,
    candidate_path: Path,
    heatmap_out: Optional[Path] = None,
    min_silhouette_iou: float = 0.95,
    min_psnr_db: float = 24.0,
    max_diff_pixel_ratio: float = 0.15,
    pixel_diff_threshold: int = 18,
) -> Dict[str, Any]:
    """
    Membandingkan render baseline (mis. R05) dan kandidat (mis. R06):
    - Silhouette IoU (verifikasi konsistensi kamera & batas geometri)
    - PSNR (dB) dan MAE (Mean Absolute Error)
    - Rasio piksel berubah di atas ambang batas
    - Edge/Contour delta (jika OpenCV tersedia)
    - Peta panas perbedaan (diff heatmap PNG)
    """
    base = _load_rgb(baseline_path)
    cand = _load_rgb(candidate_path)

    resolution_match = base.shape == cand.shape
    if not resolution_match:
        cand_img = Image.fromarray(cand).resize((base.shape[1], base.shape[0]), Image.Resampling.BILINEAR)
        cand = np.asarray(cand_img, dtype=np.uint8)

    mask_a = _foreground_mask(base)
    mask_b = _foreground_mask(cand)
    inter = int(np.logical_and(mask_a, mask_b).sum())
    union = int(np.logical_or(mask_a, mask_b).sum())
    silhouette_iou = float(inter / union) if union > 0 else 1.0

    diff = np.abs(base.astype(np.float32) - cand.astype(np.float32))
    mae = float(diff.mean())
    mse = float((diff ** 2).mean())
    psnr_db = 99.0 if mse < 1e-9 else float(20.0 * math.log10(255.0 / math.sqrt(mse)))

    max_diff_px = diff.max(axis=2)
    changed_ratio = float((max_diff_px > pixel_diff_threshold).mean())

    edge_iou: Optional[float] = None
    if HAS_CV2:
        g_a = cv2.cvtColor(base, cv2.COLOR_RGB2GRAY)
        g_b = cv2.cvtColor(cand, cv2.COLOR_RGB2GRAY)
        e_a = cv2.Canny(g_a, 60, 150) > 0
        e_b = cv2.Canny(g_b, 60, 150) > 0
        e_union = int(np.logical_or(e_a, e_b).sum())
        e_inter = int(np.logical_and(e_a, e_b).sum())
        edge_iou = round(float(e_inter / e_union), 5) if e_union > 0 else 1.0

    heatmap_info: Optional[Dict[str, Any]] = None
    if heatmap_out is not None:
        heatmap_out.parent.mkdir(parents=True, exist_ok=True)
        norm = np.clip(max_diff_px * 3.0, 0, 255).astype(np.uint8)
        heat = np.zeros_like(base)
        # Kanal merah = intensitas perbedaan, biru redup = latar siluet kandidat
        heat[:, :, 0] = norm
        heat[:, :, 1] = np.clip(norm // 3, 0, 255)
        heat[:, :, 2] = np.where(mask_b, 40, 10)
        Image.fromarray(heat, mode="RGB").save(heatmap_out)
        heatmap_info = {
            "path": str(heatmap_out),
            "sha256": sha256_file(heatmap_out),
            "bytes": heatmap_out.stat().st_size,
        }

    issues: List[str] = []
    if not resolution_match:
        issues.append("Resolusi baseline dan kandidat berbeda; kandidat di-resize untuk komparasi.")
    if silhouette_iou < min_silhouette_iou:
        issues.append(
            f"Silhouette IoU {silhouette_iou:.5f} di bawah ambang batas {min_silhouette_iou:.5f} (indikasi pergeseran kamera atau siluet)."
        )
    if psnr_db < min_psnr_db:
        issues.append(f"PSNR {psnr_db:.2f} dB di bawah ambang batas {min_psnr_db:.2f} dB.")
    if changed_ratio > max_diff_pixel_ratio:
        issues.append(
            f"Rasio piksel berubah {changed_ratio:.4f} melebihi batas {max_diff_pixel_ratio:.4f}."
        )

    status = "pass" if not issues else "fail"
    return {
        "status": status,
        "metrics": {
            "resolution_match": resolution_match,
            "silhouette_iou": round(silhouette_iou, 5),
            "psnr_db": round(psnr_db, 2),
            "mae": round(mae, 3),
            "diff_pixel_ratio": round(changed_ratio, 5),
            "edge_iou": edge_iou,
            "opencv_used": HAS_CV2,
        },
        "issues": issues,
        "heatmap": heatmap_info,
    }


def hex_to_hsv_deg(hex_color: str) -> Tuple[float, float, float]:
    cleaned = hex_color.strip().lstrip("#")
    if len(cleaned) != 6:
        raise ValueError(f"Format warna hex tidak valid: {hex_color}")
    r = int(cleaned[0:2], 16) / 255.0
    g = int(cleaned[2:4], 16) / 255.0
    b = int(cleaned[4:6], 16) / 255.0
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    return round(h * 360.0, 2), round(s, 4), round(v, 4)


def check_iso14726_palette(
    palette_path: Path,
    rules_path: Path,
) -> Dict[str, Any]:
    """
    Memvalidasi file palet fluida/efek (mis. gaya-efek.json) terhadap ISO 14726.
    Format palette_json yang didukung:
      { "media": { "sea_water": "#2E7D32", "lube_oil": "#FB8C00", ... } }
    """
    rules_doc = json.loads(rules_path.read_text(encoding="utf-8"))
    rules = rules_doc["media_rules"]
    palette_doc = json.loads(palette_path.read_text(encoding="utf-8"))
    media_map: Dict[str, Any] = palette_doc.get("media", {})

    results: List[Dict[str, Any]] = []
    failures: List[str] = []

    for media_key, entry in media_map.items():
        hex_val = entry["color"] if isinstance(entry, dict) else str(entry)
        if media_key not in rules:
            results.append(
                {
                    "media": media_key,
                    "color": hex_val,
                    "status": "warn",
                    "reason": "Media tidak terdaftar pada basis aturan ISO 14726 lokal.",
                }
            )
            continue

        rule = rules[media_key]
        h_deg, s, v = hex_to_hsv_deg(hex_val)
        h_min, h_max = rule["hue_deg_range"]
        min_s = rule.get("min_saturation", 0.0)
        max_s = rule.get("max_saturation", 1.0)
        min_v = rule.get("min_value", 0.0)
        max_v = rule.get("max_value", 1.0)

        hue_ok = h_min <= h_deg <= h_max
        sat_ok = min_s <= s <= max_s
        val_ok = min_v <= v <= max_v

        if hue_ok and sat_ok and val_ok:
            results.append(
                {
                    "media": media_key,
                    "color": hex_val,
                    "hsv": {"h": h_deg, "s": s, "v": v},
                    "status": "pass",
                    "iso_base_color": rule["iso_base_color"],
                }
            )
        else:
            reason = (
                f"Warna {hex_val} (HSV={h_deg}°, {s}, {v}) menyimpang dari ISO 14726 "
                f"untuk {media_key} ({rule['iso_base_color']}: H={h_min}-{h_max}°, "
                f"S={min_s}-{max_s}, V={min_v}-{max_v})."
            )
            failures.append(reason)
            results.append(
                {
                    "media": media_key,
                    "color": hex_val,
                    "hsv": {"h": h_deg, "s": s, "v": v},
                    "status": "fail",
                    "iso_base_color": rule["iso_base_color"],
                    "reason": reason,
                }
            )

    return {
        "status": "pass" if not failures else "fail",
        "metrics": {
            "checked_media": len(results),
            "failed_media": len(failures),
        },
        "details": results,
        "issues": failures,
    }
