"""R09 grouped lesson contracts, not independent engineering approval."""
import json,unittest,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from tour_validator import validate_tour
class AcademyCurriculumTests(unittest.TestCase):
    def test_curriculum_contract(self):
        counts={'shinko-gj-sim':28,'tanabe-h74':42,'alfa-laval-mab206s':49}
        recipes=json.loads((ROOT/'runtime/r09/focus-recipes.json').read_text())
        for name,count in counts.items():
            path=ROOT/'tours/r09'/f'{name}.json';t=json.loads(path.read_text());steps=t['steps']
            self.assertEqual(validate_tour(path)['status'],'pass')
            self.assertEqual(len(steps),count);self.assertEqual(len(recipes[name]),count)
            self.assertEqual(t['target_duration_sec'],sum(x['duration_sec'] for x in steps))
            self.assertEqual(len({x['step_id'] for x in steps}),count)
            pos=0;quizzes=0
            for c,ch in enumerate(t['chapters']):
                self.assertEqual(ch['first'],pos);self.assertGreater(ch['count'],0)
                for i in range(pos,pos+ch['count']):
                    s=steps[i];l=s['lesson'];b=s['viewer_binding'];self.assertEqual(l['chapter'],c)
                    self.assertEqual((recipes[name][i] or {}).get('focus',[]),b['focus_ids'])
                    self.assertGreater(len(s['subtitle'].split()),12)
                    self.assertTrue(l['observation']);self.assertIn('ILUSTRASI',s['badges'])
                    if b['phase_end'] is not None:self.assertGreater(b['phase_end'],b['phase_start'])
                    if s['visual_state']['fault_mode']:self.assertTrue(b['fault_annotation_only']);self.assertEqual(len(l['concept_stages']),3)
                    if 'quiz' in l:quizzes+=1;self.assertIn(l['quiz']['correct'],range(len(l['quiz']['choices'])))
                pos+=ch['count']
            self.assertEqual(pos,count);self.assertEqual(quizzes,3)
    def test_impeller_reveal_only_explicit_lessons(self):
        for path in (ROOT/'tours/r09').glob('*.json'):
            t=json.loads(path.read_text());reveal=[x for x in t['steps'] if x['lesson']['reveal_front_shroud']]
            self.assertEqual(len(reveal),2 if path.stem=='shinko-gj-sim' else 0)
            for s in reveal:self.assertEqual(s['viewer_binding']['focus_ids'],['GJ_IMPELLER_16']);self.assertFalse(s['lesson']['visible_routes'])
if __name__=='__main__':unittest.main()
