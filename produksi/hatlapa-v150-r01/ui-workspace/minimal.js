import {createEngineSession} from '../runtime/engine-session.js';

const $ = (id) => document.getElementById(id);
const session = createEngineSession({ host: $('viewport'), muted: true });

function renderStatus(snap) {
  $('status-badge').textContent = ` · Fase: ${snap.phase} · ${snap.rpm} RPM · LP ${snap.lpPressureBar ?? 0} bar · HP ${snap.hpPressureBar ?? 0} bar`;
  $('btn-xray').setAttribute('aria-pressed', String(snap.xray));
  if (snap.selection) {
    $('selected-info').textContent = `Terpilih: ${snap.selection}`;
  }
}

session.subscribe(({ type, state }) => {
  renderStatus(state);
  if (type === 'inventory') {
    const items = session.inventory();
    $('part-count').textContent = String(items.length);
    const list = $('part-list');
    list.replaceChildren();
    for (const item of items) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.innerHTML = `<span>${item.name}</span><small>${item.id}</small>`;
      btn.addEventListener('click', () => session.select(item.id));
      li.append(btn);
      list.append(li);
    }
  }
});

$('btn-start').addEventListener('click', () => session.start());
$('btn-pause').addEventListener('click', () => {
  const s = session.snapshot();
  if (s.running) session.pause();
  else session.resume();
});
$('btn-stop').addEventListener('click', () => session.stop());
$('btn-reset').addEventListener('click', () => session.reset());
$('btn-xray').addEventListener('click', () => session.setXray(!session.snapshot().xray));
$('rng-spread').addEventListener('input', (e) => {
  const val = Number(e.target.value) / 100;
  session.setMode('overview');
  session.setOverviewSpread(val, false);
});
$('sel-flow').addEventListener('change', (e) => {
  session.setMode('operation');
  session.setFlow(e.target.value);
});

session.load().catch((err) => {
  $('status-badge').textContent = ' · ' + (err?.message || 'Gagal memuat WebGL');
});
