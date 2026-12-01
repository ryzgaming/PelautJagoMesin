import json
from pathlib import Path
import sys
import tempfile
import unittest
import tomllib

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import ultra_scope as ultra
import toolkit


class UltraTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.data = ultra.catalog()
        ultra.prepare(self.root, 'r01')
        self.plan = ultra.read(self.root / ultra.PLAN)
        self.report = ultra.read(self.root / ultra.REVIEW)
        self.verified = {ultra.PLAN, ultra.REVIEW, 'source', 'work', 'audit', 'receipt'}
        self.qa = 'master-qa-fixture'

    def complete(self):
        # Synthetic contract fixture only, not real agent/geometry/QA evidence.
        ids = {p['id']: p for p in self.data['profiles']}
        required = {'om_master_qa'}
        for c in self.data['checks']:
            cid = c['id']
            active = c['applicability'] == 'always'
            self.plan['decisions'][cid].update(applicability='active' if active else 'not_applicable',
                                                reason='Fixture scope', source_evidence=['source'])
            required.add(c['reviewer'])
            if active:
                required.add(c['owner'])
            self.report['checks'][cid] = {
                'status': 'PASS' if active else 'N/A', 'reason': 'Fixture result',
                'producer_agent_id': 'agent-' + c['owner'] if active else None,
                'reviewer_agent_id': 'agent-' + c['reviewer'],
                'work_evidence': ['work'] if active else [], 'review_evidence': ['audit']}
        self.report['agents'] = {p: {'agent_id': 'agent-' + p, 'invocation_id': 'attempt-' + p,
                                   'revision': 'r01', 'state': 'completed', 'evidence': ['receipt']}
                                 for p in required}
        self.report['agents']['om_master_qa']['agent_id'] = self.qa
        self.report.update(qa_agent_id=self.qa, verdict='PASS')

    def inspect(self, sync=True, base_roles=()):
        toolkit.write_json(self.root / ultra.PLAN, self.plan)
        if sync:
            self.report['plan_sha256'] = ultra.digest(self.root / ultra.PLAN)
        toolkit.write_json(self.root / ultra.REVIEW, self.report)
        return ultra.inspect(self.root, 'r01', self.verified, self.qa, base_roles)

    def test_catalog_profile_discovery_and_complete_coverage(self):
        repo = ultra.CATALOG.parents[2]
        profiles = self.data['profiles']
        self.assertEqual(len(profiles), 70)
        self.assertEqual(sum(p['kind'] in ('master', 'qa_master') for p in profiles), 10)
        by_id = {p['id']: p for p in profiles}
        self.assertIsNone(by_id['om_master_qa']['supervisor'])
        self.assertIsNone(by_id['om_master_production']['supervisor'])
        for p in profiles:
            seen = {p['id']}
            parent = p['supervisor']
            while parent is not None:
                self.assertNotIn(parent, seen)
                seen.add(parent)
                parent = by_id[parent]['supervisor']
        registry = json.loads((repo / 'agensi/registri.json').read_text())
        self.assertEqual({p['id'] for p in profiles}, {r['id'] for r in registry['agents']})
        for p in profiles:
            data = tomllib.loads((repo / p['profile']).read_text())
            self.assertEqual(data['name'], p['id'])
            self.assertTrue(data['developer_instructions'])
        owners = {c['owner'] for c in self.data['checks']}
        self.assertEqual(owners, {p['id'] for p in profiles if not p['kind'].startswith('qa')})

    def test_new_plan_is_not_ready_and_never_overwritten(self):
        self.assertTrue(self.inspect()[0])
        with self.assertRaises(ValueError):
            ultra.prepare(self.root, 'r01')
        self.assertIn('om_master_qa', {r['profile']['id'] for r in ultra.briefs(self.root)})

    def test_complete_synthetic_contract(self):
        self.complete()
        errors, statuses = self.inspect()
        self.assertFalse(errors, errors)
        self.assertTrue(all(s in ('PASS','N/A') for s in statuses))
        tasks = ultra.briefs(self.root)
        self.assertIn('om_master_qa', {r['profile']['id'] for r in tasks})

    def test_scope_and_missing_checks_block(self):
        self.complete()
        cid = next(c['id'] for c in self.data['checks'] if c['applicability'] == 'always')
        self.plan['decisions'][cid]['applicability'] = 'not_applicable'
        self.report['checks'][cid]['status'] = 'N/A'
        self.report['checks'].pop(self.data['checks'][-1]['id'])
        errors, _ = self.inspect()
        self.assertTrue(any('universal' in e for e in errors), errors)
        self.assertTrue(any('missing/extra review' in e for e in errors), errors)

    def test_independence_stale_and_evidence(self):
        self.complete()
        c = next(c for c in self.data['checks'] if c['applicability'] == 'always')
        self.report['checks'][c['id']]['reviewer_agent_id'] = self.report['checks'][c['id']]['producer_agent_id']
        self.report['checks'][c['id']]['review_evidence'] = ['work']
        self.report['plan_sha256'] = 'old'
        errors, _ = self.inspect(sync=False, base_roles=[{'role':'exterior','agent_id':'agent-' + c['reviewer']}])
        for needle in ('self-review', 'separate QA evidence', 'stale plan hash', 'participated in production'):
            self.assertTrue(any(needle in e for e in errors), errors)

    def test_unknown_scope_and_unbound_plan_block(self):
        self.complete()
        cid = next(c['id'] for c in self.data['checks'] if c['applicability'] == 'conditional')
        self.plan['decisions'][cid]['applicability'] = 'unknown'
        self.verified.remove(ultra.PLAN)
        errors, _ = self.inspect()
        self.assertTrue(any('unresolved scope' in e for e in errors), errors)
        self.assertTrue(any('hash-bound' in e for e in errors), errors)


if __name__ == '__main__':
    unittest.main()
