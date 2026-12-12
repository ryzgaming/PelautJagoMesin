# MAN static turbo and local control detail delta

This bounded authoring layer replaces five static TCR casing meshes and the compressor-to-cooler duct. It adds a removable closed silencer cap with eight fasteners, a correctly seated discharge seal, and seventeen separately selectable local control-panel parts. It does not regenerate the baseline or any moving rotor, shaft, head, valve, frame, cooler core, or port marker.

## Source and uncertainty

- D01 Project Guide p301 documents the TCR arrangement and single compressor outlet. D01 p383–385 documents SaCoSone control/display and hardwired operation for the engine family including Mk3. The illustrated front arrangement is a family example, not an exact serial-number panel drawing.
- Manufacturer TCR brochure p1–2: https://www.man-es.com/docs/default-source/document-sync-archive/tcr---turbochargers-eng.pdf . The real product photograph and cutaway support the closed front cap, radial silencer inlet, rounded casing and separate interfaces. They do not establish an exact TCR14-41x manufacturing envelope.
- P20 is an actual STX MAN L23/30H family engine photograph, not verified exact Mk3. It establishes installed material/surface context only. Its old seven-gauge panel is deliberately not transferred as a Mk3 gauge count.
- P01 exact Mk3 CGI is supplementary mounting context, not a real photograph.
- Every new dimension, bolt/louver count and panel mounting offset is an interface/appearance estimate. No fabricated pressure, RPM, OEM label, or screen value is painted onto the model.

The three corrected visible discrepancies are the exposed axial turbo rotor (now a removable closed radial-intake silencer), primitive cylindrical/static casing and unflanged duct (now hollow curved cast profiles with actual mating lands), and the blank local instrument box (now an enclosed control fascia with display, two physical switches and emergency stop).

The retained legacy discharge O-ring crossed the throat and new casing. Baseline node `SM_tc_P51202-110_11` is excluded and mapped to `EXT_MAN_TURBO_DISCHARGE_SEAL`, seated at the unchanged Y=2.060 m outlet interface. The displayed seal radius 65 mm, section radius 1.2 mm, and rectangular groove 2.5 mm wide/deep are fitted estimates, not OEM tolerances. The 61 mm port lumen remains open. No upstream silencer flow route existed in the current 62-link registry; no flow has been invented through the closed front cap.

## Reproduction

Run Blender with `--disable-autoexec --python build_details.py -- --baseline <baseline.glb> --internal <cooling-approved-full-internal.glb> --exterior <approved-full-exterior.glb> --output <delta-dir>`.

Then run `python compose_delta.py --internal <same-full-internal.glb> --exterior <same-full-exterior.glb> --delta <delta-dir> --output <composed-dir>`. Adjacent `inventory.json`, `replacements.json` and `ports.json` are required for each input. The composer preserves all original node transforms/parents, unmodified mesh JSON, and the original binary buffer prefix. Only the six declared existing mesh payloads are replaced. The immutable baseline is handled through exact exclusions; it is never rewritten.

For editable source, run Blender with `--disable-autoexec --python compose_masters.py -- --internal-master <cooling-approved.blend> --exterior-master <approved-exterior.blend> --delta <delta-dir> --output <composed-dir>`. It appends the bounded authored objects, restores child port parenting, proves unchanged geometry/matrix/parent for all other objects, and hides excluded source references. These are composed authoring masters with source context, not a claim that either individual master alone contains the complete final scene. The exact displayed GLBs come from the byte-preserving composer, not a broad Blender re-export.

## Integration

Merge the M19 subassembly and explicitly extend existing `assembly-turbo` by the ten new cap/bolt/seal nodes as recorded in `subassemblies.json`. Keep existing engine motion and tour mappings. The dark display is intentionally unbound; optional live values may come only from the existing operation state. The control switch functions are not guessed. Shell/cap metadata supports deliberate removal for inspection.

QA evidence includes reimported surface intersection candidates, Boolean contact adjudication, rotor/casing distances, sampled open lumen checks, exact preservation proofs, editable-master composition proof, and matched neutral studio before/after diagnostic images. They do not substitute for the coordinator's independent combined runtime QA or owner review.
