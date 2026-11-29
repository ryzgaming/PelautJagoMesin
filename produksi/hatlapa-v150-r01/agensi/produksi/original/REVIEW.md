# HATLAPA V150 revision

**Current model 7f344cb:** requested precision skill is installed and read; crankcase and oil-system fit revised. See [current audit](docs/audit/evidence/presisi-body/REPORT.md) and tracker. The rest of this document records prior revisions and is not the current acceptance verdict.

**Status update, 2026-11-21:** The user rejected the body shape in model revision `4962af2`. The checks below are historical, limited technical checks; they do not establish visual acceptance or engineering accuracy. The active open findings are in [docs/audit/REVISI.md](docs/audit/REVISI.md), and source/decision history is in [docs/PROJECT_MEMORY.md](docs/PROJECT_MEMORY.md). The requested `orang-mesin-3d-presisi` skill is unavailable and has not been used.

The dashboard and simulator shell reuse the user's existing orangmesin design. The HATLAPA workspace has 24 selectable assemblies and 473 component meshes, including piston rings, bearings, concentric valves, cooler U-tubes, tube plates, motor internals, separator drains, and splash lubrication.

Reference provenance and measurement limitations are published in `dist/referensi.html`. Bore ratio follows the nominal LP 180 mm / HP 75 mm table; undocumented component geometry remains estimated. Pressure, temperature, flow particles, workshop sequence, and automatic controls are educational simulations.

Validation completed on 2026-11-21:

- JavaScript syntax and Git whitespace checks.
- DOM integration checks for catalogue, language toggle, dialogs, filters, workspace, hero messages, local assets, all seven simulator modes, component selection, controls, disassembly/reassembly, maintenance storage, fault scenarios, pressure rise, and emergency-stop interlocks.
- Actual Three.js geometry bounds and 720 linkage/clearance samples covering both banks over full revolutions.
- Revised cast sidewalls connect the front and rear plates, with rounded shoulders, cylinder passage reliefs, and reinforcing ribs into the feet. Their contours remain visual estimates from the V150 reference photographs. A further 172,800 piston-envelope samples clear the revised walls, including a conservative bevel allowance.
- Neutral-material exploded and clipped cutaway renders checked for the sidewall revision, in addition to assembled front, side, and perspective views.
- Flow visibility and restoration of opaque pipe surfaces when stopped.
- Missing-library and unavailable-WebGL fallbacks.
- Blender perspective/front/side inspection from exported simulator geometry; final perspective thumbnail is generated from that geometry.

The DOM checks mock WebGL rendering and orbit controls. They do not establish GPU rendering or browser layout correctness. Managed browser preview was unavailable due to relay readiness failure; real desktop and mobile browser verification remains incomplete.

Installed project-local skills: `vercel-labs/skills` find-skills and `cloudai-x/threejs-skills` threejs-geometry. Their sources are pinned in `skills-lock.json`; they are development guidance and excluded from the static deployment archive.
