"""R12 system-tour contract (does not certify OEM routes or ISO compliance)."""
import json
from pathlib import Path
import unittest

RUNTIME=Path(__file__).resolve().parent.parent/'runtime'/'r12'
class SystemTourTest(unittest.TestCase):
    def test_scope(self):
        tours=json.loads((RUNTIME/'tours.json').read_text())
        expected={'shinko-gj-sim':(6,73),'tanabe-h74':(9,120),'alfa-laval-mab206s':(9,124)}
        self.assertEqual(set(tours),set(expected))
        for key,tour in tours.items():
            steps=tour['steps']; n,seconds=expected[key]
            self.assertEqual(len(steps),n)
            self.assertEqual(sum(s['duration_sec'] for s in steps),seconds)
            self.assertEqual(tour['target_duration_sec'],seconds)
            self.assertEqual(len(tour['chapters']),1)
            self.assertEqual(tour['chapters'][0]['first'],0)
            self.assertEqual(tour['chapters'][0]['count'],n)
            self.assertEqual(len({s['step_id'] for s in steps}),n)
            for step in steps:
                self.assertIsNone(step['visual_state']['fault_mode'])
                self.assertNotIn('quiz',step['lesson'])
                self.assertEqual(step['lesson']['chapter'],0)
                self.assertTrue(step['headline'] and step['subtitle'])
                self.assertIn('ILUSTRASI',step['badges'])
            self.assertEqual(tour['media_palette']['fresh_water'],'#1E88E5')
        self.assertEqual(tours['tanabe-h74']['media_palette']['compressed_air'],'#9C3657')
        self.assertEqual(tours['alfa-laval-mab206s']['media_palette']['lube_oil'],'#FB8C00')
if __name__=='__main__': unittest.main()
