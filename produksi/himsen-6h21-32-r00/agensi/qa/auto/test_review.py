import unittest, tempfile, json, struct, os
from pathlib import Path
from review import Model,report,compare,digest,Unsupported
root=Path(__file__).parent
refs=json.loads((root/'references.json').read_text())
class Masks(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.d=Path(self.tmp.name)
  self.s='a'*64
 def tearDown(self):self.tmp.cleanup()
 def pbm(self,x,y):
  w=64; buf=bytearray(w*w//8)
  for yy in range(y,y+17):
   for xx in range(x,x+15):buf[yy*w//8+xx//8]|=128>>(xx%8)
  return b'P4\n64 64\n'+buf
 def pair(self,dx):
  a=self.pbm(8,12);b=self.pbm(dx,12)
  (self.d/'reference.pbm').write_bytes(a);(self.d/'model.pbm').write_bytes(b)
  return dict(source_id='p',view_reference='fixture',reference_type='real_photo',same_variant=True,reviewed_alignment=True,camera_id='same',candidate_camera_id='same',scale_id='ref',candidate_model_sha256=self.s,reference_pbm='reference.pbm',reference_sha256=digest(a),candidate_pbm='model.pbm',candidate_sha256=digest(b),section_plane_id='section1',candidate_section_plane_id='section1',assessment_threshold=.8)
 def test_detects_aligned_and_wrong_geometry(self):
  for shift,passing in [(9,True),(26,False)]:
   score,limit=compare(self.d,self.pair(shift),self.s,'exterior')
   self.assertEqual(score>=limit,passing)
 def test_block_unsupported_comparisons(self):
  for change in [{'same_variant':False},{'candidate_camera_id':'different'},{'reference_type':'synthetic'}, {'candidate_section_plane_id':'different'}, {'candidate_model_sha256':'b'*64}, {'reference_pbm':'../reference.pbm'}]:
   p=self.pair(9);p.update(change)
   with self.assertRaises(Unsupported):compare(self.d,p,self.s,'interior')
 @unittest.skipUnless(os.environ.get('HIMSEN_QA_GLB'),'private model not checked in')
 def test_current_real_glb_and_wrong_bore(self):
  raw=Path(os.environ['HIMSEN_QA_GLB']).read_bytes()
  q=report(raw,refs,root);self.assertEqual(q['gate'],'BLOCKED')
  self.assertEqual(q['totals'],{'PASS':14,'UNVERIFIED':11,'FAIL':3})
  m=Model(raw);m_idx=m.live['C03-liner-210-mm'];ni=m.j['nodes'][m_idx]['mesh']
  old=bytearray(raw)
  for ai in {q["attributes"]["POSITION"] for q in m.j['meshes'][ni]['primitives']}:
   a=m.j['accessors'][ai];bv=m.j['bufferViews'][a['bufferView']]
   start=int.from_bytes(raw[12:16],'little')+28+bv.get('byteOffset',0)+a.get('byteOffset',0)
   for i in range(a['count']):
    off=start+i*bv.get('byteStride',12)
    xx,yy,zz=struct.unpack_from('<fff',old,off);struct.pack_into('<fff',old,off,xx*.96,yy,zz*.96)
  row=next(r for r in report(bytes(old),refs,root)['checks'] if r['check']=='C03 Bore')
  self.assertEqual(row['status'],'FAIL')
if __name__=='__main__':unittest.main()
