import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const bundled = await build({entryPoints: ['functions/alur/api/machines.ts'], bundle: true,
  format: 'esm', platform: 'browser', write: false, logLevel: 'silent'});
const {onRequest} = await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const owner = '11111111-1111-4111-8111-111111111111';
const sessionId = '22222222-2222-4222-8222-222222222222';
const requestId = '33333333-3333-4333-8333-333333333333';
const previousId = '44444444-4444-4444-8444-444444444444';
const base = (patch = {}) => ({id: sessionId, request_id: requestId, brand: 'YANMAR', model: '6AYM-WET',
  machine_key: '["yanmar", "6aym-wet"]', status: 'queued', created_at: '2026-11-23T12:00:00Z',
  updated_at: '2026-11-23T12:00:00Z', result_url: null, source_leads: null, worker: null, ...patch});
const checkpoint = (patch = {}) => ({session_id: sessionId, role: 'fuel', revision: 1, summary: 'Fixture: routing needs confirmation.',
  sources: [{id: 's1', title: 'Synthetic fixture', url: 'https://www.yanmar.com/example', locator: 'fixture page', evidence_status: 'OBSERVED'}],
  decisions: [{text: 'Retain uncertainty.', evidence_status: 'UNKNOWN', source_ids: ['s1']}],
  open_questions: ['Which exact variant?'], status: 'UNVERIFIED', written_at: '2026-11-23T12:01:00Z', ...patch});
const detail = (patch = {}) => ({account_id: owner, session: base(), memory: [checkpoint()],
  previous_sessions: [base({id: previousId, status: 'review'})], canonical_memory: [],
  previous_memory: [checkpoint({session_id: previousId})], ...patch});
const req = (method = 'GET', options = {}) => new Request('https://example.com/alur/api/machines'+(options.query || ''), {
  method, headers: {cookie: 'alur_access=user-a', origin: 'https://example.com', 'content-type': 'application/json', ...options.headers},
  ...(method === 'GET' ? {} : {body: options.raw ?? JSON.stringify(options.body ?? {brand: 'YANMAR', model: '6AYM-WET', request_id: requestId})}),
});
const call = (request, context = {}) => onRequest({request, ...context});
const bomb = () => {throw new Error('Unexpected fetch');};

const workflowBrief=()=>{
 const node=(id,kind)=>({id,kind,name:id,x:0,y:0,field:'catatan',operator:'filled',value:'',message:'Edited instruction'});
 const graph={id:'workflow-1',name:'Production',revision:2,nodes:[node('start','trigger'),node('agent','custom-agent')],edges:[{from:'start',port:'out',to:'agent'}]};
 const document=JSON.stringify({graph,inputs:{nama:'Yanmar',email:'',catatan:'6AYM-WET'}});
 return {version:2,flow_id:graph.id,flow_name:graph.name,prompt:'Build',tasks:[{task:'Edited instruction',agents:['agent']}],rules:[],unmatched:[],workflow:{version:1,run_id:requestId,document,sha256:createHash('sha256').update(document).digest('hex')}};
};

test('workflow enqueue verifies full snapshot digest and preserves the exact document',async t=>{
 const brief=workflowBrief();let sent;
 t.mock.method(globalThis,'fetch',async(_url,options)=>{sent=JSON.parse(options.body);return Response.json(base())});
 const response=await call(req('POST',{body:{brand:'YANMAR',model:'6AYM-WET',request_id:requestId,flow_brief:brief}}));
 assert.equal(response.status,202);assert.equal(sent.p_brief.workflow.document,brief.workflow.document);
 t.mock.method(globalThis,'fetch',bomb);
 brief.workflow.document=brief.workflow.document.replace('Edited instruction','tampered');
 assert.equal((await call(req('POST',{body:{brand:'YANMAR',model:'6AYM-WET',request_id:requestId,flow_brief:brief}}))).status,400);
});

test('execution inspector fetch is bound to requested session and requires authentication',async t=>{
 const workflow=workflowBrief().workflow;
 t.mock.method(globalThis,'fetch',async url=>{assert.match(String(url),/alur_get_machine_execution/);return Response.json({session_id:sessionId,workflow,attempts:[]})});
 const response=await call(req('GET',{query:'?id='+sessionId+'&execution=1'}));assert.equal(response.status,200);assert.equal((await response.json()).workflow.sha256,workflow.sha256);
 t.mock.method(globalThis,'fetch',async()=>Response.json({session_id:previousId,workflow,attempts:[]}));
 assert.equal((await call(req('GET',{query:'?id='+sessionId+'&execution=1'}))).status,503);
});

test('catalog revision transports verified workflow with source product and revision instruction',async t=>{
 const flow=workflowBrief();let sent;
 t.mock.method(globalThis,'fetch',async(url,options)=>{assert.match(String(url),/alur_enqueue_machine_revision_flow$/);sent=JSON.parse(options.body);return Response.json(base({source_product:'shinko-gj-sim',revision_brief:'Improve shaft'}))});
 const body={source_product:'shinko-gj-sim',revision_brief:'Improve shaft',request_id:requestId,flow_brief:flow};
 assert.equal((await call(req('POST',{body}))).status,202);assert.equal(sent.p_product,body.source_product);assert.equal(sent.p_revision,body.revision_brief);assert.deepEqual(sent.p_flow,flow);
 t.mock.method(globalThis,'fetch',bomb);
 assert.equal((await call(req('POST',{body:{...body,source_product:'unknown'}}))).status,400);
 assert.equal((await call(req('POST',{body:{...body,brand:'override'}}))).status,400);
 flow.workflow.document+=' ';assert.equal((await call(req('POST',{body}))).status,400);
});

test('machines authentication, methods and CSRF fail before network', async t => {
  t.mock.method(globalThis, 'fetch', bomb);
  for (const method of ['GET', 'POST']) assert.equal((await call(req(method, {headers: {cookie: 'alur_refresh=only'}}))).status, 401);
  assert.equal((await call(req('DELETE'))).status, 405);
  for (const origin of ['', 'https://evil.example']) assert.equal((await call(req('POST', {headers: {origin}}))).status, 403);
});

test('machines input rejects owner/command injection, invalid identifiers and oversized requests', async t => {
  t.mock.method(globalThis, 'fetch', bomb);
  for (const body of [null, [], {}, {brand: '', model: 'M', request_id: requestId},
    {brand: 'A'.repeat(81), model: 'M', request_id: requestId}, {brand: 'A', model: 'M'.repeat(121), request_id: requestId},
    {brand: 'A', model: 'M', request_id: 'bad'}, {brand: 'A', model: 'M', request_id: requestId, owner_id: owner},
    {brand: 'A', model: 'M', request_id: requestId, command: 'arbitrary'}]) {
    assert.equal((await call(req('POST', {raw: JSON.stringify(body)}))).status, 400);
  }
  assert.equal((await call(req('POST', {raw: '{broken'}))).status, 400);
  assert.equal((await call(req('POST', {raw: 'x'.repeat(8193)}))).status, 413);
  assert.equal((await call(req('POST', {headers: {'content-type': 'text/plain'}}))).status, 415);
  for (const id of ['', 'other-account', 'id&owner_id=other']) assert.equal((await call(req('GET', {query: '?id='+encodeURIComponent(id)}))).status, 400);
});

test('machines POST normalizes names and preserves idempotency ID and safe session projection', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({url, options}); return Response.json(base({owner_id: owner, private_log: 'hidden'}));
  });
  for (let i = 0; i < 2; i++) {
    const response = await call(req('POST', {body: {brand: '  YANMAR ', model: ' 6AYM-WET ', request_id: requestId}}));
    assert.equal(response.status, 202); assert.deepEqual(await response.json(), {session: base()});
  }
  for (const {url, options} of calls) {
    assert.equal(new URL(url).pathname, '/rest/v1/rpc/alur_enqueue_machine_session');
    assert.equal(options.method, 'POST'); assert.equal(options.headers.Authorization, 'Bearer user-a');
    assert.match(options.headers.apikey, /^sb_publishable_/);
    assert.deepEqual(JSON.parse(options.body), {p_brand: 'YANMAR', p_model: '6AYM-WET', p_request_id: requestId});
  }
});

test('machines POST from Bagan sends a validated flow brief and returns only its summary', async t => {
  const brief = {version: 1, flow_id: 'bagan-1', flow_name: 'Caterpillar DRCE', prompt: 'MASTER PROMPT '.repeat(3000),
    tasks: Array.from({length: 1500}, (_, i) => ({task: 'Buat model 3D komponen nomor ' + i, agents: ['3D Modeling']})),
    rules: ['Jangan menebak part number'], unmatched: []};
  const info = {flow_name: 'Caterpillar DRCE', tasks: 1500, rules: 1};
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({url, options}); return Response.json(base({owner_id: owner, flow_brief_info: info, flow_brief: brief}));
  });
  const body = {brand: ' Caterpillar ', model: '3512C', request_id: requestId, flow_brief: brief};
  assert.ok(JSON.stringify(body).length > 8192);
  const response = await call(req('POST', {body}));
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), {session: base({flow_brief_info: info})});
  assert.equal(new URL(calls[0].url).pathname, '/rest/v1/rpc/alur_enqueue_machine_flow');
  assert.deepEqual(JSON.parse(calls[0].options.body), {p_brand: 'Caterpillar', p_model: '3512C', p_request_id: requestId, p_brief: brief});
  t.mock.method(globalThis, 'fetch', bomb);
  for (const bad of [{...brief, tasks: []}, {...brief, extra: 1}, {...brief, prompt: 'x'.repeat(50001)}, null, 'brief']) {
    assert.equal((await call(req('POST', {body: {...body, flow_brief: bad}}))).status, 400);
  }
  assert.equal((await call(req('POST', {body: {...body, owner_id: owner}}))).status, 400);
  assert.equal((await call(req('POST', {raw: JSON.stringify({brand: 'A', model: 'M', request_id: requestId, pad: 'x'.repeat(9000)})}))).status, 413);
  assert.equal((await call(req('POST', {raw: 'x'.repeat(700000)}))).status, 413);
});

test('machines GET lists bounded own sessions and GET detail preserves separate memory classes', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (address, options) => {
    calls.push({address: new URL(address), options});
    return Response.json(address.includes('alur_get_machine_session') ? detail() : {account_id: owner, sessions: [base()], private: 'hidden'});
  });
  const list = await call(req('GET', {query: '?owner_id=other&select=*'}));
  assert.deepEqual(await list.json(), {account_id: owner, sessions: [base()]});
  assert.equal(list.headers.get('cache-control'), 'private, no-store'); assert.equal(list.headers.get('vary'), 'Cookie');
  const result = await call(req('GET', {query: '?id='+sessionId}));
  assert.deepEqual(await result.json(), detail());
  assert.equal(calls[0].address.pathname, '/rest/v1/rpc/alur_list_machine_sessions');
  assert.equal(calls[0].address.search, '');
  assert.equal(calls[1].address.searchParams.get('p_session_id'), sessionId);
  assert.equal(calls[1].options.method, 'GET');
});

test('machines reject unsafe result links but retain source links to external HTTPS evidence', async t => {
  const unsafe = ['javascript:alert(1)', 'data:text/html,abc', '//a.violetblackbird16.chatgpt.site',
    'https://a.violetblackbird16.chatgpt.site.evil.test/', 'https://violetblackbird16.chatgpt.site/',
    'https://a.b.violetblackbird16.chatgpt.site/', 'https://user@a.violetblackbird16.chatgpt.site/',
    'https://a.violetblackbird16.chatgpt.site:443/', 'https://a.violetblackbird16.chatgpt.site/?secret=x',
    'https://a.violetblackbird16.chatgpt.site/#fragment', 'http://a.violetblackbird16.chatgpt.site/', 'https://evil.test/'];
  for (const result_url of unsafe) {
    const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({account_id: owner, sessions: [base({result_url})]}));
    const response = await call(req()); assert.equal(response.status, 200);
    assert.equal((await response.json()).sessions[0].result_url, null); mock.mock.restore();
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json(detail({session: base({result_url: 'https://machine-1.violetblackbird16.chatgpt.site/review'})})));
  const data = await (await call(req('GET', {query: '?id='+sessionId}))).json();
  assert.equal(data.session.result_url, 'https://machine-1.violetblackbird16.chatgpt.site/review');
  assert.equal(data.memory[0].sources[0].url, 'https://www.yanmar.com/example');
});

test('machines preserve source discovery status and remove private source fields', async t => {
  const source_leads = {provider: 'Internet Archive', status: 'found', items: [{title: 'Candidate only', url: 'https://archive.org/details/test'}]};
  t.mock.method(globalThis, 'fetch', async () => Response.json({account_id: owner,
    sessions: [base({source_leads: {...source_leads, secret: 'hidden'}})]}));
  assert.deepEqual((await (await call(req())).json()).sessions[0].source_leads, source_leads);
});

test('machines contract rejects mixed-machine history and promoted unknown canonical memory', async t => {
  for (const data of [detail({previous_sessions: [base({id: previousId, machine_key: 'other'})]}),
    detail({memory: [checkpoint({session_id: previousId})]}), detail({canonical_memory: [checkpoint({session_id: previousId})]}),
    {account_id: owner, sessions: Array.from({length: 51}, () => base())}]) {
    const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(data));
    assert.equal((await call(req('GET', {query: 'session' in data ? '?id='+sessionId : ''}))).status, 503); mock.mock.restore();
  }
});

test('machines owner errors, missing details and expired tokens reveal no upstream payload', async t => {
  for (const [upstream, method, query, expected] of [[401,'GET','',401], [403,'GET','?id='+sessionId,404],
    [403,'POST','',403], [409,'POST','',409], [400,'POST','',400], [500,'GET','',503]]) {
    const mock = t.mock.method(globalThis, 'fetch', async () => new Response('private SQL and token', {status: upstream}));
    const response = await call(req(method, {query})); assert.equal(response.status, expected);
    assert(!JSON.stringify(await response.json()).includes('private')); mock.mock.restore();
  }
});

test('machines schedules source discovery only after successful queued enqueue without leads', async t => {
  const calls = [], background = [];
  t.mock.method(globalThis, 'fetch', async (address, options) => {
    const target = String(address); calls.push(target);
    if (target.includes('alur_enqueue_machine_session')) return Response.json(base());
    if (target.startsWith('https://archive.org/')) { assert.equal(options.headers, undefined); return Response.json({response: {docs: []}}); }
    if (target.includes('alur_save_source_leads')) return Response.json(null);
    throw new Error('Unexpected URL');
  });
  const response = await call(req('POST'), {waitUntil(promise) {background.push(promise);}});
  assert.equal(response.status, 202); assert.equal(background.length, 1);
  await Promise.all(background);
  assert(calls[0].includes('alur_enqueue_machine_session'));
  assert(calls[1].startsWith('https://archive.org/')); assert(calls[2].includes('alur_save_source_leads'));
});

test('machines does not discover on failed enqueue, existing leads, running sessions or GET', async t => {
  const scenarios = [[new Response('', {status: 403}), 'POST'], [Response.json(base({status: 'running'})), 'POST'],
    [Response.json(base({source_leads: {provider: 'Internet Archive', status: 'empty', items: []}})), 'POST'],
    [Response.json({account_id: owner, sessions: [base()]}), 'GET']];
  for (const [upstream, method] of scenarios) {
    let scheduled = 0;
    const mock = t.mock.method(globalThis, 'fetch', async () => upstream);
    await call(req(method), {waitUntil() {scheduled++;}}); assert.equal(scheduled, 0); mock.mock.restore();
  }
});

test('machines API consumes real SQL, isolates owners and recalls only matching machine checkpoints', async t => {
  const {PGlite} = await import('@electric-sql/pglite');
  const db = new PGlite(); t.after(() => db.close());
  const other = '55555555-5555-4555-8555-555555555555';
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated;
    create table public.admins(user_id uuid primary key references auth.users(id));`);
  await db.query('insert into auth.users values($1),($2)', [owner, other]);
  await db.query('insert into public.admins values($1)', [owner]);
  await db.exec('create table public.profiles(id uuid primary key, blocked boolean default false); insert into public.profiles(id) select id from auth.users');
  await db.exec(await readFile('apps/alur-workflow/supabase/admin-access.sql','utf8'));
  await db.exec(await readFile('apps/alur-workflow/supabase/machine-sessions.sql', 'utf8'));
  t.mock.method(globalThis, 'fetch', async (address, options) => {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [options.headers.Authorization === 'Bearer user-b' ? other : owner]);
    await db.exec('set role authenticated');
    const target = new URL(address);
    try {
      let result;
      if (target.pathname.endsWith('alur_enqueue_machine_session')) {
        const body = JSON.parse(options.body);
        result = await db.query('select public.alur_enqueue_machine_session($1,$2,$3) as value', [body.p_brand, body.p_model, body.p_request_id]);
      } else if (target.pathname.endsWith('alur_list_machine_sessions')) {
        result = await db.query('select public.alur_list_machine_sessions() as value');
      } else if (target.pathname.endsWith('alur_get_machine_session')) {
        result = await db.query('select public.alur_get_machine_session($1) as value', [target.searchParams.get('p_session_id')]);
      } else throw new Error('Unexpected RPC');
      return Response.json(result.rows[0].value);
    } catch (error) {
      return Response.json({private: error.message}, {status: error.code === '42501' ? 403 : error.code === '23505' ? 409 : 400});
    }
  });
  const created = await call(req('POST')); assert.equal(created.status, 202);
  const first = (await created.json()).session;
  assert.equal((await (await call(req('POST'))).json()).session.id, first.id);
  const otherRequest = req('GET', {headers: {cookie: 'alur_access=user-b'}});
  assert.equal((await call(otherRequest)).status, 403);
  assert.equal((await call(req('GET', {query: '?id='+first.id, headers: {cookie: 'alur_access=user-b'}}))).status, 404);
  assert.equal((await call(req('POST', {headers: {cookie: 'alur_access=user-b'}}))).status, 403);

  await db.exec('reset role');
  const claim = '66666666-6666-4666-8666-666666666666';
  await db.query('select alur_machine_private.claim_session($1,$2)', [owner, claim]);
  const checkpointData = checkpoint();
  await db.query('select alur_machine_private.write_checkpoint($1,$2,$3,$4,$5,$6,$7,$8)',
    [first.id, claim, 'fuel', checkpointData.summary, JSON.stringify(checkpointData.sources),
      JSON.stringify(checkpointData.decisions), JSON.stringify(checkpointData.open_questions), 'UNVERIFIED']);
  await db.query('select alur_machine_private.write_checkpoint($1,$2,$3,$4,$5,$6,$7,$8)',
    [first.id, claim, 'fuel', 'Updated fixture gap', JSON.stringify(checkpointData.sources),
      JSON.stringify(checkpointData.decisions), JSON.stringify(['Updated question']), 'UNVERIFIED']);
  await db.query('select alur_machine_private.finish_session($1,$2,$3)', [first.id, claim, 'needs_evidence']);
  const newId = '77777777-7777-4777-8777-777777777777';
  const next = await call(req('POST', {body: {brand: 'YANMAR', model: '6AYM-WET', request_id: newId}}));
  assert.equal(next.status, 202); const current = (await next.json()).session;
  await call(req('POST', {body: {brand: 'MAN', model: 'L23/30H', request_id: '88888888-8888-4888-8888-888888888888'}}));
  const response = await call(req('GET', {query: '?id='+current.id})); assert.equal(response.status, 200);
  const data = await response.json(); assert.equal(data.account_id, owner);
  assert.equal(data.previous_sessions.length, 1); assert.equal(data.previous_sessions[0].id, first.id);
  assert.equal(data.previous_memory.length, 1); assert.equal(data.previous_memory[0].revision, 2);
  assert.equal(data.previous_memory[0].summary, 'Updated fixture gap');
  assert.deepEqual(data.canonical_memory, []); assert.deepEqual(data.memory, []);
  assert(!JSON.stringify(data).includes('claim_token')); assert(!JSON.stringify(data).includes('owner_id'));
});

test('revision uses the catalog RPC, preserves the brief and rejects arbitrary sources', async t => {
 const body = {source_product: 'man-l2330h', revision_brief: 'Cek panel Sistem', request_id: requestId};
 const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
   assert.equal(new URL(url).pathname, '/rest/v1/rpc/alur_enqueue_machine_revision');
   assert.deepEqual(JSON.parse(options.body), {p_product: body.source_product, p_brief: body.revision_brief, p_request_id: requestId});
   return Response.json(base({...body, brand: 'MAN', model: 'L23/30H Mk3'}));
 });
 const response = await call(req('POST', {body}));
 assert.equal(response.status, 202);
 assert.equal((await response.json()).session.revision_brief, body.revision_brief);
 for (const bad of [{source_product: 'other'}, {revision_brief: ' '}, {owner_id: owner}, {model: 'different'}]) {
   assert.equal((await call(req('POST', {body: {...body, ...bad}}))).status, 400);
 }
 assert.equal(mock.mock.callCount(), 1);
});

test('machines delete validates ids, calls the owner RPC and keeps the reply within the request', async t => {
  t.mock.method(globalThis, 'fetch', bomb);
  for (const body of [{delete_ids: []}, {delete_ids: 'x'}, {delete_ids: ['bad']}, {delete_ids: [sessionId, sessionId.toUpperCase()]},
    {delete_ids: Array.from({length: 51}, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`)},
    {delete_ids: [sessionId], owner_id: owner}]) {
    assert.equal((await call(req('POST', {body}))).status, 400);
  }
  assert.equal((await call(req('POST', {body: {delete_ids: [sessionId]}, headers: {origin: 'https://evil.example'}}))).status, 403);
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({url, options}); return Response.json({deleted: [sessionId], busy: [previousId]});
  });
  const ok = await call(req('POST', {body: {delete_ids: [sessionId.toUpperCase(), previousId]}}));
  assert.equal(ok.status, 200); assert.deepEqual(await ok.json(), {deleted: [sessionId], busy: [previousId]});
  assert.match(calls[0].url, /\/rest\/v1\/rpc\/alur_delete_machine_sessions$/);
  assert.deepEqual(JSON.parse(calls[0].options.body), {p_ids: [sessionId, previousId]});
  // An upstream reply that names a session the caller did not ask for is rejected.
  t.mock.method(globalThis, 'fetch', async () => Response.json({deleted: [requestId], busy: []}));
  assert.equal((await call(req('POST', {body: {delete_ids: [sessionId]}}))).status, 503);
  t.mock.method(globalThis, 'fetch', async () => Response.json({message: 'denied'}, {status: 403}));
  const denied = await call(req('POST', {body: {delete_ids: [sessionId]}}));
  assert.equal(denied.status, 403); assert.match((await denied.json()).error, /menghapus/);
});

test('machines report the worker and accept a Claude artifact review link', async t => {
  const url = 'https://claude.ai/artifact/Q1xgxx4NT7hooorJt3G1BB';
  t.mock.method(globalThis, 'fetch', async () => Response.json({account_id: owner, sessions: [
    base({status: 'review', worker: 'claude', result_url: url}), base({id: previousId, worker: 'codex', result_url: url + '#x'})]}));
  const list = await (await call(req('GET'))).json();
  assert.equal(list.sessions[0].worker, 'claude'); assert.equal(list.sessions[0].result_url, url);
  assert.equal(list.sessions[1].worker, 'codex'); assert.equal(list.sessions[1].result_url, null);
  for (const bad of ['https://claude.ai/artifact/a/../../x', 'https://evil.claude.ai/artifact/abcdefgh', 'http://claude.ai/artifact/abcdefgh']) {
    t.mock.method(globalThis, 'fetch', async () => Response.json({account_id: owner, sessions: [base({result_url: bad})]}));
    assert.equal((await (await call(req('GET'))).json()).sessions[0].result_url, null);
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json({account_id: owner, sessions: [base({worker: 'gemini'})]}));
  assert.equal((await call(req('GET'))).status, 503);
});

for (const model of ['claude-sonnet-5-5', 'gpt-6.2-sol', 'gpt-6.2-astra', 'gpt-6.1-terra', 'gpt-6-luna']) test(`Agent produksi: ${model} diteruskan ke RPC dan respons`, async t => {
  const calls = [], production = {ai_model: model, budget_usd: 25};
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({url, options});
    return Response.json(new URL(url).pathname.endsWith('alur_set_machine_options') ? base({ai_model: model, budget_usd: 25}) : base());
  });
  const response = await call(req('POST', {body: {brand: 'YANMAR', model: '6AYM-WET', request_id: requestId, production}}));
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), {session: base({ai_model: model, budget_usd: 25})});
  assert.deepEqual(calls.map(c => new URL(c.url).pathname), ['/rest/v1/rpc/alur_enqueue_machine_session', '/rest/v1/rpc/alur_set_machine_options']);
  assert.deepEqual(JSON.parse(calls[0].options.body), {p_brand: 'YANMAR', p_model: '6AYM-WET', p_request_id: requestId});
  assert.deepEqual(JSON.parse(calls[1].options.body), {p_session_id: sessionId, p_ai_model: model, p_budget_usd: 25});
});

test('Agent produksi: opsi yang tidak dikenal ditolak sebelum jaringan', async t => {
  t.mock.method(globalThis, 'fetch', bomb);
  for (const production of [null, {}, {ai_model: 'gpt-5', budget_usd: 25}, {ai_model: 'claude-opus-5-5', budget_usd: 0},
    {ai_model: 'claude-opus-5-5', budget_usd: 501}, {ai_model: 'claude-opus-5-5', budget_usd: 2.5}, {ai_model: 'claude-opus-5-5', budget_usd: 25, extra: 1}]) {
    assert.equal((await call(req('POST', {body: {brand: 'YANMAR', model: '6AYM-WET', request_id: requestId, production}}))).status, 400);
  }
  assert.equal((await call(req('POST', {body: {source_product: 'x', revision_brief: 'y', request_id: requestId, production: {ai_model: 'claude-opus-5-5', budget_usd: 25}}}))).status, 400);
});

test('Agent produksi: sesi lama tanpa opsi dan opsi rusak tidak merusak daftar', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({account_id: owner, sessions: [base(), base({id: previousId, ai_model: 'gpt-x', budget_usd: 3}), base({id: requestId, ai_model: 'claude-opus-5-5', budget_usd: 40})]}));
  const rows = (await (await call(req('GET'))).json()).sessions;
  assert.equal(rows[0].ai_model, undefined);
  assert.equal(rows[1].ai_model, undefined, 'model tak dikenal diabaikan');
  assert.equal(rows[2].ai_model, 'claude-opus-5-5'); assert.equal(rows[2].budget_usd, 40);
});
