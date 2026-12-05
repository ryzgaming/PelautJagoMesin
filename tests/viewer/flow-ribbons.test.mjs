import test from 'node:test';
import assert from 'node:assert/strict';

// Kedua berkas berupa skrip UMD; di paket "type":"module" keduanya memasang global.
await import('../../dist/assets/three.min.js');
await import('../../.agents/skills/animasi-aliran-mesin/scripts/flow-ribbons.js');
const {THREE, OrangMesinFlow: Flow} = globalThis;

const routes = {links: {
  jw: {geometry_basis: 'DOCUMENTED', spans: [
    {kind: 'exposed', carrier: 'a', passage: 'p1', points: [[0, 0, 0], [1, 0, 0]]},
    {kind: 'hidden', carrier: 'b', passage: 'p2', points: [[1, 0, 0], [2, 0, 0]]}]},
  sw: {geometry_basis: 'INFERRED', status: 'partial', spans: [{kind: 'exposed', carrier: 'c', passage: 'p3', points: [[0, 1, 0], [1, 1, 0]]}]},
}};
const scope = {links: {jw: {circuit: 'c1'}, sw: {circuit: 'c2'}}, circuits: {c1: {medium: 'jacket water'}, c2: {medium: 'sea water'}}};

test('nama media bebas dipetakan ke palet', () => {
  const k = Flow.mediumKey;
  assert.equal(k('heavy fuel oil'), 'fuel');
  assert.equal(k('lube oil'), 'lube_oil');
  assert.equal(k('oli pelumas'), 'lube_oil');
  assert.equal(k('cooling sea water'), 'sea_water');
  assert.equal(k('jacket water HT'), 'fresh_water');
  assert.equal(k('exhaust gas'), 'exhaust');
  assert.equal(k('starting air'), 'start_air');
  assert.equal(k('charge air'), 'charge_air');
  assert.equal(k('plasma'), 'unknown');
});

test('pita dibuat per span, estimasi ditandai, hidden hanya saat X-ray', () => {
  const f = Flow.create(THREE, {routes, scope});
  const links = f.links();
  assert.deepEqual(links.map(l => [l.id, l.medium, l.estimated]), [['jw', 'fresh_water', false], ['sw', 'sea_water', true]]);
  assert.ok(Math.abs(links[0].length_m - 2) < 1e-6);
  assert.equal(f.group.children.length, 3);
  // jarak kumulatif menyambung antar span
  const s2 = f.group.children[1].geometry.attributes.aS.array;
  assert.ok(Math.min(...s2) >= 1 - 1e-6 && Math.max(...s2) <= 2 + 1e-6);
  f.start({fillSeconds: 0});
  for (let i = 0; i < 10; i++) f.update(0.05);
  assert.equal(f.probe('jw').visible !== undefined, true);
  assert.equal(f.warnings.length, 0);
});

test('probe mengikuti satu gelombang: naik saat jalan, diam saat jeda, lanjut dari fase sama', () => {
  const f = Flow.create(THREE, {routes, scope, ratedRpm: 1000});
  f.start({fillSeconds: 0});
  const a = f.probe('jw').fraction; f.update(0.05); const b = f.probe('jw').fraction;
  assert.ok(b > a);
  f.pause(); f.update(0.05); assert.equal(f.probe('jw').fraction, b);
  f.resume(); f.update(0.05); assert.ok(f.probe('jw').fraction > b);
  f.setRpm(0); const c = f.probe('jw').fraction; f.update(0.05); assert.equal(f.probe('jw').fraction, c);
});

test('rute wajib dan opsi sembunyikan estimasi', () => {
  assert.throws(() => Flow.create(THREE, {}), /routes.links/);
  assert.deepEqual(Flow.create(THREE, {routes, scope, showEstimated: false}).links().map(l => l.id), ['jw']);
});

test('illustrated exchanger gradient remains opt-in and does not leak across routes', () => {
  const f = Flow.create(THREE, {routes, scope, illustratedRoutes: {jw: {inlet: '#ff491c', outlet: '#ffcc44'}}});
  const [exposed, hidden, normal] = f.group.children;
  assert.equal(exposed.material.uniforms.uIllustratedLength.value, 2);
  assert.equal(hidden.material.uniforms.uIllustratedLength.value, 2);
  assert.equal(exposed.material.uniforms.uColor.value.getHexString(), 'ff491c');
  assert.equal(exposed.material.uniforms.uOutlet.value.getHexString(), 'ffcc44');
  assert.equal(exposed.material.depthTest, false);
  assert.equal(normal.material.uniforms.uIllustratedLength.value, 0);
  assert.equal(normal.material.depthTest, true);
  assert.equal(normal.material.uniforms.uEstimated.value, 1);
  f.dispose();
});

test('flow clock restores partial fill, phase, X-ray and tracked probe across a demonstration', () => {
  const f = Flow.create(THREE, {routes, scope, illustratedRoutes: {jw: {inlet: '#ff491c', outlet: '#ffcc44'}}});
  f.start({fillSeconds: 2}); f.setXray(true);
  f.update(.1); f.update(.1); f.pause();
  const snapshot = () => f.group.children.map(({material: m}) => [m.uniforms.uPhase.value, m.uniforms.uFill.value, m.uniforms.uVisible.value]);
  const before = snapshot(), probe = f.probe('jw'), token = f.saveClock();
  f.setXray(false); f.setRpm(500, 1000); f.resume(); f.seekDemoSeconds(4); f.update(.1);
  f.restoreClock(token);
  assert.deepEqual(snapshot(), before);
  assert.deepEqual(f.probe('jw'), probe);
  assert.equal(f.running, false);
  assert.throws(() => f.restoreClock(token), /Invalid or consumed/);
  assert.throws(() => f.seekDemoSeconds(-1), /Invalid demonstration time/);
  f.resume(); f.update(.1);
  assert.ok(f.probe('jw').phase_m > probe.phase_m);
  f.dispose();
});

test('direction marks require opt-in, an estimated route and unknown medium', () => {
  for (const options of [{}, {estimatedArrows:true}, {estimatedArrows:true, scope}]) {
    const flow = Flow.create(THREE, {routes, ...options});
    const marked = flow.group.children.map(mesh => Boolean(mesh.material.defines.OM_ESTIMATED_ARROWS));
    assert.deepEqual(marked, [false, false, Boolean(options.estimatedArrows && !options.scope)]);
    assert.ok(flow.group.children.every(mesh => mesh.material.depthTest || mesh.material.userData.hidden));
    flow.dispose();
  }
});

test('paused absolute tour reveals hidden spans without advancing or borrowing a second clock', () => {
  const hidden={links:{inside:{medium:'fresh_water',status:'PARTIAL',geometry_basis:'ESTIMATED',spans:[{kind:'hidden',points:[[0,0,0],[1,0,0]]}]}}};
  const f=Flow.create(THREE,{routes:hidden});f.stop();const saved=f.saveClock();
  f.seekDemoSeconds(3);const phase=f.probe('inside').phase_m;
  assert.equal(f.probe('inside').visible,false);assert.equal(f.running,false);
  f.setXray(true,{immediate:true});
  assert.equal(f.probe('inside').visible,true);assert.equal(f.probe('inside').phase_m,phase);assert.equal(f.running,false);
  f.seekDemoSeconds(1);const sought=f.probe('inside').phase_m;f.setXray(true,{immediate:true});assert.equal(f.probe('inside').phase_m,sought);
  f.setXray(false,{immediate:true});assert.equal(f.probe('inside').visible,false);
  f.restoreClock(saved);assert.equal(f.probe('inside').phase_m,0);assert.equal(f.group.children[0].material.uniforms.uFill.value,0);assert.equal(f.probe('inside').visible,false);
  f.setXray(true);assert.equal(f.probe('inside').visible,false);f.update(.1);assert.equal(f.probe('inside').visible,true);assert.equal(f.probe('inside').phase_m,0);
  f.dispose();
});
