---
name: orangmesin-blender-production
description: Source-locked manufacturing geometry, realistic PBR, mechanical animation, verified export and independent QA for Orang Mesin machinery. Use for new or revised marine machinery, including R05 review, with cloud-only execution.
---

# Orang Mesin — Blender Production Skill Pack v1

Asal: PR #57, commit `12775b8892f9b92405fcd4e57399e51f082a934d`. Metode diadopsi ke repo, bukan instalasi upstream. Lihat [Tempa](../tempa/SKILL.md) dan [tur otomatis](../../../docs/workspace/TUR-OTOMATIS.md).

Adapted methods from five pinned upstream projects; see [adoption.json](references/adoption.json). This is an original marine-engineering adaptation, not a full upstream skill install. Read the selected source SKILL.md and referenced companion docs at the locked commit before applying their specific code/API recipe. Do not run upstream scripts or installers without review and authorization. Local AGENTS.md, variant evidence, current motion/flow, GEMINI.md, Tempa and tour/QA contracts take precedence. adoption.json preserves candidate routing; it does not activate missing profiles. Ultra checklist is a reference, not an active schema-5 gate.

## Mandatory use and assignment

Read the module IDs provided in your role context or use profile_modules in adoption.json for specialized profiles. The production director gives each real subagent the selected module rules plus applicable upstream locators and project evidence; record the actual invocation and artifact hash. A packet prepared for a worker does not prove that a worker accepted it. Never fake receipts.

## director — Planning and specialist delegation

Freeze accepted baseline and variant; separate task, source, owning profile and independent reviewer. Define datum, component inventory, budgets, QA gates and path ownership before production; parallelize only nonconflicting tasks. Stop iteration when evidence passes or report unresolved conflict, not when count increases.

Method provenance: arjun:blender-director, roble:quality-refinement-autoloop.

## reference-fit — Source-locked multiview reconstruction

Record OEM revision/part locator and distinguish actual viewed photo/video from metadata. Register orthographic views or calibrate perspective per photo using common datum. Separate structural contours, openings and overlays; never treat image segmentation as a verified physical BOM. Compare silhouettes, extent, landmarks and (only on registered comparable masks) IoU; inspect overlays from all available views, correct one region and re-render. Unknown rear/inside geometry remains unknown or explicitly estimated; never scale independent axes just to match inconsistent photos.

Method provenance: roble:reference-to-3d, roble:source-part-segmentation, roble:multiview-fit-loop, arjun:blender-director.

## geometry — Manufacturing hard-surface and fit

Use non-destructive modifier stacks on copies: correct scale, primary volumes, construction seams, exact cut and port, then bevel/radius and normal cleanup. Preserve individual physical part identities, mating datums, cavities and fasteners. Verify shell thickness, port connectivity, clearance, wall integrity and reassembly from the exported asset. No generic greebles or artistic panel lines unless supported. Test Blender version and operator enums before executing a reviewed script; use headless Blender on cloud when approved MCP is unavailable.

Method provenance: arjun:hard-surface, el4cteo:blender-hardsurface-modeling, el4cteo:blender-core.

## material-lookdev — PBR, exposure and reference look calibration

Lock camera and geometry first, render a neutral clay pass then material and light pass. Separate dielectric paint, bare metal, rubber, glass and copper by evidence; physically plausible roughness is an artistic parameter, not certified material identification. Compare object-mask brightness mean/p95, clipped pixels, hue/saturation and depth cues for comparable exposures, inspect contact shadows and readable edges. Vary one major factor at a time; do not hide wrong geometry with glow, darkness or textures. Compare actual WebGL and CPU fallback separately.

Method provenance: arjun:materials, arjun:lookdev, el4cteo:blender-pbr-materials, roble:reference-look-calibration.

## motion — Mechanical animation, phases and scene verification

Derive axes, pivots, ratios, follower relationships and timing from existing MOTION-QA and machine evidence. One authoritative clock drives all relevant operation state. Capture actual frame strips at start, operating cycle and stop; inspect silhouette/flicker, contact, stationary parts, collisions and loop/reset. Do not replace mechanical constraints with arbitrary cinematic easing. Preserve existing shared flow library ownership and source-backed routes.

Method provenance: el4cteo:blender-animation, roble:animation-quality-gate, mromi:blender-film.

## cinematic — Cinematic educational capture and audio

Plan an educational shot list with camera position, duration, state and intended visible mechanism; use locked comparison cameras for QA and separate presentation cameras. Render in approved background Blender from a saved checkpoint, benchmark a few representative frames first and verify all frame files before encoding. Label synthetic audio, synchronize it to state, allow mute, keep motion readable without excessive shake, grade or effects. No third-party paid asset/API or sound service without approval.

Method provenance: mromi:blender-film, mromi:blender-car-film, roble:animation-quality-gate.

## export-runtime — Verified export, runtime and mobile

Maintain .blend master and GLB or documented procedural geometry with stable IDs, units, pivots, materials and animations. Reimport and compare bounds, node mapping, transform, normals, texture and motion. Test section clipping, isolate, nested tree and shared clock in Alur with asset hashes. LOD must not remove selectable physical parts or functional features; profile actual device/renderer and state limitations. Keep model/runtime/UI/agency separate; private cloud only.

Method provenance: arjun:export-pipeline, el4cteo:blender-export-pipelines, el4cteo:blender-asset-qa.

## independent-qa — Evidence-backed QA and correction loop

A different actual auditor obtains OEM evidence and inspects exported mesh, neutral and colored renders, registered views, cutaways and operation frames. Log concrete defects with severity, affected stable IDs, source locator, measured comparison, hash and producer. Return failures for correction and independently recheck new revision. Missing source, GPU or launcher is UNVERIFIED/BLOCKED, never PASS. Current independent QA and owner approval remain mandatory; the unmerged Ultra checklist is supplementary coverage guidance. A checklist packet is not proof that any agent ran.

Method provenance: arjun:qa-review, el4cteo:blender-asset-qa, roble:quality-refinement-autoloop, roble:animation-quality-gate.

## execution-safety — Cloud Blender execution boundary

Use only an approved cloud worker with verified Blender/API version. Check permissions and capabilities; retain a single approved backend per job. Do not run remote curl|sh/PowerShell installers, external bridge, scripts or autoexec from downloaded .blend files. Review code/dependencies/licence; disable telemetry, paid asset integrations and external relay unless separately approved. Prefer isolated headless Blender --disable-autoexec or existing authorized local-to-worker MCP. Do not install on owner laptop, expose a Blender socket, transmit private OEM assets, or assume upstream safe-mode flags are effective without testing.

Method provenance: el4cteo:blender-core, mcp:README.

## Historical R05 examples (not current model status)

- Shinko GJ 80-25: register pump, motor, coupling, gauges and connections against the selected 132M/gland-packing variant. Inspect motor/volute sections and terminal housing; treat unknown internal motor geometry as estimates. Calibrate the washed-out render with matched masks and neutral/PBR frames.
- Tanabe H-74: compare housing/cylinder/cooler/LP and HP valves and motor against the correct G2-8673/S4-8422 evidence. Audit moving/stationary classifications and heat/flow phases. Do not invent exact motor internals or valve timing.
- Alfa Laval MAB 206S-24: compare bowl/spindle/drive and optional feed-pump configuration with the correct manual. Check oil/water separation sequence and internal surfaces; do not invent automatic sludge discharge or OEM disc count.

These are historical briefs; consult current registry before revising. No public catalogue change, no mandatory laptop downloads, no new paid services. This pack improves the process; it does not itself modify mesh bytes, install Blender, launch agents or certify QA.

## Upstream attribution

- [arjun988/blender-skills](https://github.com/arjun988/blender-skills/tree/904f095d8f36a6e72adaebb08d07f884a074743d) — MIT.
- [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills/tree/ab601e27a247c18773924188eb580f81c561b249) — MIT.
- [mromidev/claude-blender-skills](https://github.com/mromidev/claude-blender-skills/tree/567116bf3514ce0e469c2cb5cb04fa974fca217a) — MIT.
- [RobLe3/cc-blender-skill](https://github.com/RobLe3/cc-blender-skill/tree/a2634b588e80265e796aa53f8ab178d75105c2af) — MIT.
- [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender/tree/76da658ff1de1aa11549df8dcd4975b192b15a30) — GPL-3.0-or-later (current upstream README; earlier versions had MIT terms).

No upstream source code/addon, sample asset or license-restricted content is vendored here. Copyright and attribution notices must be preserved if any upstream code or skill text is later copied under its license. Review the exact source license and asset license separately before redistribution.
