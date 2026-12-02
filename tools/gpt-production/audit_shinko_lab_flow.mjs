#!/usr/bin/env node
// Standalone diagnostic: node tools/gpt-production/audit_shinko_lab_flow.mjs
// Exit 1 means the lab-marker continuity gate failed. Never substitute this for
// the existing production route SDF checker or independent visual QA.
import {readFileSync} from 'node:fs';

function auditLabFlow(source) {
  // Trusted local source only. This diagnostic never executes in the viewer.
  const hs = source.match(/const HS = ([\d.]+), Y_DF =/);
  const start = source.indexOf("  const PHI_T =");
  const end = source.indexOf("  // ---------------------------------------------------------------- definisi", start);
  if (!hs || start < 0 || end <= start) throw new Error("Shinko lab layout changed; re-audit extractor");
  const waterPos = new Function("HS", "PI", source.slice(start, end) + "\nreturn waterPos;")(Number(hs[1]), Math.PI);
  const sample = (phase, rad, al) => waterPos({set: (...v) => v}, {sp: 1, ph: phase, rad, al}, 0);
  const epsilon = 1e-8, toleranceM = .002;
  const transitions = [.3, .48, .8, .89].map((phase) => {
    const gaps = [];
    // Actual lab particle rad is sqrt(random)*.85. Deterministic samples stay inside that range.
    for (const rad of [.05, .2, .4, .6, .84]) {
      for (let i = 0; i < 16; i++) {
        const al = i * Math.PI * 2 / 16;
        const before = sample(phase - epsilon, rad, al);
        const after = sample(phase + epsilon, rad, al);
        const gap = Math.hypot(...before.map((v, k) => v - after[k]));
        if (!Number.isFinite(gap)) throw new Error("Non-finite lab position");
        gaps.push(gap);
      }
    }
    return {phase, samples: gaps.length, min_mm: +(1000*Math.min(...gaps)).toFixed(4),
      max_mm: +(1000*Math.max(...gaps)).toFixed(4), over_2mm: gaps.filter(v => v > toleranceM).length};
  });
  return {status: transitions.some(t => t.over_2mm) ? "FAIL" : "PASS",
    scope: "lab-only phase-boundary position continuity; not SDF clearance, CFD, OEM, or visual QA",
    tolerance_mm: toleranceM * 1000, transitions};
}

const source = readFileSync(new URL('../../.agents/skills/tempa/scripts/mesin/shinko_gj_80_25.js', import.meta.url), 'utf8');
const report = auditLabFlow(source);
console.log(JSON.stringify(report, null, 2));
process.exitCode = report.status === 'PASS' ? 0 : 1;
