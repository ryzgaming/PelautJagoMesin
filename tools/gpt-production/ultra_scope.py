"""Ultra checklist contract. Structural validation does not attest actual agent execution or visual realism."""
import hashlib
import json
from pathlib import Path

CATALOG = Path(__file__).with_name('ultra-checklist-v1.json')
PLAN = 'qa/ultra-plan.json'
REVIEW = 'qa/ultra-review.json'


def read(path):
    return json.loads(path.read_text())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('x', encoding='utf-8') as out:
        out.write(json.dumps(obj, ensure_ascii=False, indent=2) + '\n')


def catalog():
    data = read(CATALOG)
    ids = {p['id']: p for p in data['profiles']}
    if len(ids) != len(data['profiles']) or len({c['id'] for c in data['checks']}) != len(data['checks']):
        raise ValueError('Duplicate ultra profile/check')
    for c in data['checks']:
        if c['owner'] not in ids or c['reviewer'] not in ids or c['owner'] == c['reviewer'] or not ids[c['reviewer']]['kind'].startswith('qa'):
            raise ValueError('Invalid ultra owner/reviewer: ' + c['id'])
    return data


def prepare(root, revision):
    if (root / PLAN).exists() or (root / REVIEW).exists():
        raise ValueError('Ultra plan/review already exists; never overwrite a prior audit.')
    data = catalog()
    write(root / PLAN, {'schema_version': 1, 'revision': revision, 'checklist_sha256': digest(CATALOG),
                        'decisions': {c['id']: {'applicability': 'active' if c['applicability'] == 'always' else 'unknown',
                                               'reason': '', 'source_evidence': []} for c in data['checks']}})
    write(root / REVIEW, {'schema_version': 1, 'revision': revision, 'plan_sha256': None, 'qa_agent_id': None,
                          'agents': {}, 'checks': {}, 'verdict': 'UNVERIFIED'})
    return {'status': 'UNVERIFIED', 'profiles': len(data['profiles']), 'checks': len(data['checks']),
            'note': 'Assign actual agents and independently review every decision.'}


def briefs(root):
    plan = read(root / PLAN)
    data = catalog()
    if plan['checklist_sha256'] != digest(CATALOG) or set(plan['decisions']) != {c['id'] for c in data['checks']}:
        raise ValueError('Ultra checklist mismatch')
    tasks = {}
    profiles = {p['id']: p for p in data['profiles']}
    def add_task(profile, check, action):
        tasks.setdefault(profile, {'profile': profiles[profile], 'tasks': []})['tasks'].append(
            {'check_id': check['id'], 'action': action, 'criterion': check['criterion'],
             'decision': plan['decisions'][check['id']]})
    for c in data['checks']:
        decision = plan['decisions'][c['id']]['applicability']
        if decision != 'not_applicable' or c['applicability'] == 'always':
            add_task(c['owner'], c, 'resolve_scope_or_produce' if decision == 'unknown' else 'produce')
        add_task(c['reviewer'], c, 'independent_review')
    tasks['om_master_qa'] = {'profile': profiles['om_master_qa'], 'tasks': [
        {'action': 'final_independent_gate', 'criterion': 'Review actual independent receipts, all check decisions, hashes and blockers.'}]}
    return list(tasks.values())


def inspect(root, revision, verified, qa_id, base_roles):
    errors, statuses = [], []
    def need(ok, message):
        if not ok:
            errors.append(message)
        return ok
    def nonempty(value):
        return isinstance(value, str) and bool(value.strip())
    def evidence(paths):
        return isinstance(paths, list) and bool(paths) and all(
            isinstance(p, str) and p in verified and p not in (PLAN, REVIEW, 'qa/review.json')
            for p in paths)
    data = catalog()
    plan, report = read(root / PLAN), read(root / REVIEW)
    need({PLAN, REVIEW} <= verified, 'Ultra plan/review must be hash-bound')
    need(plan.get('schema_version') == report.get('schema_version') == 1, 'Ultra schema mismatch')
    need(plan.get('revision') == report.get('revision') == revision, 'Ultra revision mismatch')
    need(plan.get('checklist_sha256') == digest(CATALOG), 'Ultra checklist hash mismatch')
    need(report.get('plan_sha256') == digest(root / PLAN), 'Ultra stale plan hash')
    need(nonempty(qa_id) and report.get('qa_agent_id') == qa_id, 'Ultra QA identity mismatch')
    need(report.get('verdict') == 'PASS', 'Ultra final independent verdict not PASS')
    expected = {c['id']: c for c in data['checks']}
    profile_defs = {p['id']: p for p in data['profiles']}
    decisions, results, agents = plan.get('decisions', {}), report.get('checks', {}), report.get('agents', {})
    need(set(decisions) == set(expected), 'Ultra missing/extra plan check')
    need(set(results) == set(expected), 'Ultra missing/extra review check')
    required = {'om_master_qa'}
    for cid, c in expected.items():
        d, r = decisions.get(cid, {}), results.get(cid, {})
        state, status = d.get('applicability'), r.get('status', 'UNVERIFIED')
        statuses.append(status)
        need(status in ('PASS', 'FAIL', 'UNVERIFIED', 'N/A'), 'Ultra bad status: ' + cid)
        need(state in ('active', 'not_applicable'), 'Ultra unresolved scope: ' + cid)
        required.add(c['reviewer'])
        rev_agent = agents.get(c['reviewer'], {})
        need(nonempty(r.get('reviewer_agent_id')) and r.get('reviewer_agent_id') == rev_agent.get('agent_id'), 'Ultra reviewer mismatch: ' + cid)
        need(nonempty(r.get('reason')) and evidence(r.get('review_evidence')), 'Ultra missing independent assessment: ' + cid)
        if state == 'not_applicable':
            need(c['applicability'] == 'conditional', 'Ultra universal check cannot be N/A: ' + cid)
            need(status == 'N/A' and nonempty(d.get('reason')) and evidence(d.get('source_evidence')), 'Ultra unsupported N/A: ' + cid)
            continue
        required.add(c['owner'])
        work = agents.get(c['owner'], {})
        need(nonempty(r.get('producer_agent_id')) and r.get('producer_agent_id') == work.get('agent_id'), 'Ultra producer mismatch: ' + cid)
        need(r.get('producer_agent_id') != r.get('reviewer_agent_id'), 'Ultra self-review: ' + cid)
        need(status != 'N/A', 'Ultra active check cannot be N/A: ' + cid)
        if status == 'PASS':
            need(evidence(r.get('work_evidence')), 'Ultra missing production evidence: ' + cid)
            need(bool(set(r.get('review_evidence', [])) - set(r.get('work_evidence', []))), 'Ultra no separate QA evidence: ' + cid)
    need(set(agents) <= set(profile_defs), 'Ultra unknown agent profile')
    active_ids, attempts, producer_ids, auditor_ids = [], [], set(), set()
    for profile in sorted(required):
        a = agents.get(profile, {})
        aid, invocation = a.get('agent_id'), a.get('invocation_id')
        need(nonempty(aid) and nonempty(invocation) and a.get('state') == 'completed' and a.get('revision') == revision,
             'Ultra actual invocation incomplete: ' + profile)
        need(evidence(a.get('evidence')), 'Ultra invocation evidence missing: ' + profile)
        if nonempty(aid):
            active_ids.append(aid)
            (auditor_ids if profile_defs[profile]['kind'].startswith('qa') else producer_ids).add(aid)
        if nonempty(invocation):
            attempts.append(invocation)
    need(len(set(active_ids)) == len(active_ids), 'Ultra one identity used for multiple active profiles')
    need(len(set(attempts)) == len(attempts), 'Ultra one invocation used for multiple active profiles')
    need(agents.get('om_master_qa', {}).get('agent_id') == qa_id, 'Ultra master QA must sign final report')
    base_producers = {r.get('agent_id') for r in base_roles if isinstance(r, dict) and r.get('role') != 'qa'}
    need(not (producer_ids & auditor_ids) and qa_id not in producer_ids and not (auditor_ids & base_producers),
         'Ultra QA participated in production')
    return errors, statuses
