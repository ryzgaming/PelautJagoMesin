import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("pack", Path(__file__).parents[1] / "produksi/pack_review.py")
pack = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pack)


class PrivatePackTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.model, self.vendor, self.out = [self.root / x for x in ("model", "vendor", "out")]
        self.model.mkdir()
        self.vendor.mkdir()
        for name in ("three.min.js", "OrbitControls.js", "GLTFLoader.js"):
            (self.vendor / name).write_text("/* fixture " + name + " */")
        self.raw = b'{"nodes":[]}'
        for name in ("a.json", "b.json"):
            (self.model / name).write_bytes(self.raw)
        self.manifest = {"id": "man-l2330h", "assets": {"a": "a.json", "b": "b.json"},
                         "integrity": {x: pack.digest(self.raw) for x in ("a.json", "b.json")}}
        self.save()

    def save(self):
        (self.model / "manifest.json").write_text(json.dumps(self.manifest))

    def test_deduplicates_and_repeats_exactly(self):
        first = pack.package(self.model, self.vendor, self.out)
        manifest = json.loads((self.out / "manifest.json").read_text())
        self.assertEqual(manifest["refs"]["a.json"], manifest["refs"]["b.json"])
        self.assertEqual(first["uniqueBlobs"], 5)
        self.assertEqual(first, pack.package(self.model, self.vendor, self.out))
        self.assertIsNone(manifest["catalogApproval"])
        for raw_sha, meta in manifest["blobs"].items():
            data = (self.out / "blobs" / (meta["gzipSha256"] + ".gz")).read_bytes()
            self.assertEqual(pack.digest(data), meta["gzipSha256"])
            self.assertEqual(pack.digest(pack.gzip.decompress(data)), raw_sha)

    def test_stale_hash_fails_before_any_output(self):
        (self.model / "a.json").write_text('{}')
        with self.assertRaisesRegex(ValueError, "checksum"):
            pack.package(self.model, self.vendor, self.out)
        self.assertFalse(self.out.exists())

    def test_traversal_symlink_and_identity_rejected(self):
        self.manifest["assets"]["escape"] = "../secret.json"
        self.save()
        with self.assertRaisesRegex(ValueError, "path"):
            pack.package(self.model, self.vendor, self.out)
        self.manifest["assets"]["escape"] = "escape.json"
        (self.root / "secret.json").write_text('{}')
        (self.model / "escape.json").symlink_to(self.root / "secret.json")
        self.save()
        with self.assertRaisesRegex(ValueError, "Symlink"):
            pack.package(self.model, self.vendor, self.out)
        self.manifest["id"] = "other"
        self.save()
        with self.assertRaisesRegex(ValueError, "identity"):
            pack.package(self.model, self.vendor, self.out)


if __name__ == "__main__":
    unittest.main()
