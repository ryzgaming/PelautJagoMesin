"""Safety and reproducibility checks, not machine QA."""
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parents[1] / 'studio.py'
spec = importlib.util.spec_from_file_location('engine_studio', SCRIPT)
studio = importlib.util.module_from_spec(spec)
spec.loader.exec_module(studio)


class StudioTests(unittest.TestCase):
    def test_lfs_identity_matches_hydrated_bytes_but_reports_pointer(self):
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder) / 'model.glb'
            payload = b'actual fixture payload'
            file.write_bytes(payload)
            actual, pointer = studio.fingerprint(file)
            self.assertFalse(pointer)
            file.write_text('version https://git-lfs.github.com/spec/v1\noid sha256:' + hashlib.sha256(payload).hexdigest() + '\nsize ' + str(len(payload)) + '\n')
            expected, pointer = studio.fingerprint(file)
            self.assertTrue(pointer)
            self.assertEqual(actual, expected)
            file.write_text('version https://git-lfs.github.com/spec/v1\noid sha256:invalid\nsize 8\n')
            with self.assertRaises(ValueError):
                studio.fingerprint(file)

    def test_paths_cannot_escape_through_traversal_or_symlink(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder) / 'root'
            root.mkdir()
            (root / 'outside').symlink_to(Path(folder))
            for name in ('../leak', '/tmp/leak', 'outside/leak', 'a\\b'):
                with self.assertRaises(ValueError):
                    studio.safe_path(root, name)

    def test_changed_source_blocks_verification_without_relocking(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            here = root / 'studio'
            here.mkdir()
            source = root / 'profile.md'
            source.write_text('original instruction')
            studio.write_json(here / 'manifest.json', {'version': 'test', 'resources': [{'id': 'profile', 'path': 'profile.md', 'kind': 'file'}]})
            with patch.object(studio, 'ROOT', root), patch.object(studio, 'HERE', here):
                studio.write_json(here / 'resources.lock.json', studio.snapshot())
                source.write_text('changed instruction')
                with self.assertRaisesRegex(ValueError, 'resources changed'):
                    studio.verify()

    def test_prepare_creates_real_draft_without_approval_and_refuses_overwrite(self):
        with tempfile.TemporaryDirectory() as folder:
            workspace = Path(folder) / 'order'
            result = studio.prepare('man-l2330h', workspace, 'explicit-test-model')
            job = studio.read_json(workspace / 'job.json')
            order = studio.read_json(workspace / 'studio-order.json')
            qa = studio.read_json(workspace / 'qa/review.json')
            self.assertEqual(job['brand'], 'MAN')
            self.assertEqual(job['model'], 'L23/30H Mk3')
            self.assertEqual(job['ai_model'], 'explicit-test-model')
            self.assertEqual(qa['verdict'], 'UNVERIFIED')
            self.assertIsNone(order['ownerApproval'])
            self.assertEqual(order['roles'], [])
            self.assertEqual(order['canonicalAgency']['registry'], 'agensi/registri.json')
            self.assertEqual(order['canonicalAgency']['registrySha256'], studio.fingerprint(studio.ROOT / 'agensi/registri.json')[0]['sha256'])
            self.assertFalse(order['deploymentContract']['newSitePerRevision'])
            self.assertTrue(order['deploymentContract']['privateAssetsDeduplicatedBySha256'])
            review = next(t for t in order['lifecycle']['transitions'] if t['to'] == 'owner_review')
            self.assertIn('original_website_authenticated_inline_preview_bound_to_candidate_hash', review['requires'])
            self.assertIn('all_tour_steps_desktop_phone_landscape_camera_and_anchor_evidence', review['requires'])
            self.assertFalse(order['catalogReplacementExecuted'])
            self.assertFalse(result['agentsStarted'])
            first = (workspace / 'job.json').read_bytes()
            with self.assertRaisesRegex(ValueError, 'not be overwritten'):
                studio.prepare('man-l2330h', workspace, 'other-test-model')
            self.assertEqual((workspace / 'job.json').read_bytes(), first)

    def test_non_diesel_does_not_fabricate_engine_systems(self):
        with tempfile.TemporaryDirectory() as folder:
            workspace = Path(folder) / 'pump'
            result = studio.prepare('shinko-gj-sim', workspace, 'explicit-test-model')
            self.assertFalse(result['toolkitScaffoldCreated'])
            self.assertFalse((workspace / 'model/internal').exists())
            self.assertIn('Kontrak toolkit berorientasi diesel', (workspace / 'ENGINE-STUDIO-PROMPT.md').read_text())

    def test_registry_resolves_active_entries_not_unregistered_or_candidate_profiles(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            registry = {'path_base': 'repository_root', 'knowledge_index': 'knowledge.md',
                        'agents': [{'id': 'active', 'path': 'agents/active.toml'}],
                        'skills': [{'id': 'skill', 'path': 'skills/active', 'entrypoint': 'skills/active/SKILL.md', 'packet_refs': ['methods.md']}],
                        'packet_docs': ['rules.md'], 'reference_sources': [{'path': 'reference.md'}],
                        'candidate_sources': [{'path': 'agents/candidate.toml'}],
                        'toolkit': {'docs': ['tour.md'], 'prompt': 'prompt.md', 'guide': 'guide.md', 'cli': 'tool.py', 'worker': 'worker.py'}}
            studio.write_json(root / 'registry.json', registry)
            with patch.object(studio, 'ROOT', root), patch.object(studio, 'tracked_tree', return_value=['skills/active/SKILL.md', 'skills/active/script.py']) as scan:
                paths = studio.agency_files('registry.json')
                self.assertIn('agents/active.toml', paths)
                self.assertIn('skills/active/script.py', paths)
                self.assertIn('methods.md', paths)
                self.assertIn('tour.md', paths)
                self.assertNotIn('agents/candidate.toml', paths)
                scan.assert_called_once_with('skills/active')
                registry['agents'].append(registry['agents'][0])
                studio.write_json(root / 'registry.json', registry)
                with self.assertRaisesRegex(ValueError, 'Duplicate active agency ID'):
                    studio.agency_files('registry.json')
                registry['agents'] = [{'id': 'escape', 'path': '../outside.toml'}]
                studio.write_json(root / 'registry.json', registry)
                with self.assertRaisesRegex(ValueError, 'Unsafe resource path'):
                    studio.agency_files('registry.json')

    def test_reference_machine_and_repository_workspace_are_protected(self):
        with tempfile.TemporaryDirectory() as folder:
            with self.assertRaisesRegex(ValueError, 'Unknown machine preset'):
                studio.prepare('yanmar-6aym-wet-r06', Path(folder) / 'order', 'test-model')
            with self.assertRaisesRegex(ValueError, 'outside the repository'):
                studio.prepare('man-l2330h', studio.ROOT / 'do-not-create-test-order', 'test-model')


if __name__ == '__main__':
    unittest.main()
