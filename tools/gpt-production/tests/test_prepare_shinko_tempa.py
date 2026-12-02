import base64
import copy
import gzip
import json
import struct
import unittest

from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import prepare_shinko_tempa as bridge


def glb(doc, binary):
    j = json.dumps(doc, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    binary += b"\0" * (-len(binary) % 4)
    return (struct.pack("<4sII", b"glTF", 2, 28+len(j)+len(binary)) +
            struct.pack("<II", len(j), 0x4e4f534a)+j+
            struct.pack("<II", len(binary), 0x004e4942)+binary)


class ShinkoTempaBridgeTests(unittest.TestCase):
    def setUp(self):
        self.binary = struct.pack("<9f", 0,0,0,1,0,0,0,1,0)
        self.doc = {"asset":{"version":"2.0"},"buffers":[{"byteLength":36}],
                    "bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":36}],
                    "accessors":[{"bufferView":0,"componentType":5126,"count":3,"type":"VEC3"}],
                    "meshes":[{"primitives":[{"attributes":{"POSITION":0}}]}],
                    "nodes":[{"name":"GJ_CASING_01","mesh":0}],
                    "scenes":[{"nodes":[0]}],"scene":0}
        self.original = glb(self.doc,self.binary)

    def candidate(self):
        d=copy.deepcopy(self.doc)
        d["buffers"][0]["byteLength"]=48
        d["bufferViews"].append({"buffer":0,"byteOffset":36,"byteLength":12,"target":34962})
        d["accessors"].append({"bufferView":1,"componentType":5121,"count":3,"type":"VEC4","normalized":True})
        p=d["meshes"][0]["primitives"][0]
        p["attributes"]["_AUX"]=1
        p["extras"]={"tempa_preset":"cat"}
        d["nodes"][0]["extras"]={"preset":"cat"}
        d["extras"]={"tempa":{"sumber":{"sha256":bridge.sha(self.original)}}}
        return d,self.binary+b"\xff\0\0\0"*3

    def test_real_manifest_discovered(self):
        spec=bridge.source_spec()
        self.assertEqual(len(spec["gzip"]),64)
        self.assertGreater(spec["bytes"],0)

    def test_verified_envelope_extract(self):
        payload={"id":bridge.PRODUCT,"catalog":{"parts":[{"node":"GJ_CASING_01"}]},
                 "glb":base64.b64encode(gzip.compress(self.original)).decode()}
        raw=('<script type="application/json" id="payload">'+json.dumps(payload)+'</script>').encode()
        packed=gzip.compress(raw)
        spec={"gzip":bridge.sha(packed),"html":bridge.sha(raw),"bytes":len(raw)}
        env=json.dumps({"gzipSha256":spec["gzip"],"data":base64.b64encode(packed).decode()}).encode()
        result,parts=bridge.extract_source(env,spec)
        self.assertEqual(result,self.original)
        self.assertEqual(len(parts),1)
        with self.assertRaisesRegex(ValueError,"hash mismatch"):
            bridge.extract_source(packed+b"x",spec)

    def test_candidate_preserves_source(self):
        d,b=self.candidate()
        receipt=bridge.verify_surface_only(self.original,glb(d,b))
        self.assertEqual(receipt["aux_primitives"],1)
        self.assertEqual(receipt["visual_qa"],"UNVERIFIED")

    def test_reject_changed_geometry_binary_and_node(self):
        d,b=self.candidate()
        with self.assertRaisesRegex(ValueError,"binary"):
            bridge.verify_surface_only(self.original,glb(d,b"x"+b[1:]))
        d["nodes"][0]["translation"]=[0,1,0]
        with self.assertRaisesRegex(ValueError,"JSON changed"):
            bridge.verify_surface_only(self.original,glb(d,b))

    def test_reject_missing_aux_and_wrong_source(self):
        with self.assertRaisesRegex(ValueError,"lacks Tempa"):
            bridge.verify_surface_only(self.original,self.original)
        d,b=self.candidate()
        d["extras"]["tempa"]["sumber"]["sha256"]="wrong"
        with self.assertRaisesRegex(ValueError,"does not bind"):
            bridge.verify_surface_only(self.original,glb(d,b))


if __name__=="__main__":
    unittest.main()
