# External Blender skill adoption

The [adapted skill](../../.agents/skills/orangmesin-blender-production/SKILL.md) and [pinned source/routing registry](../../.agents/skills/orangmesin-blender-production/references/adoption.json) consolidate useful techniques from 155 source skills across four MIT repositories plus the external Blender MCP project. Inventory counts are not imported skill counts. Twenty selected SKILL.md files were inspected at the pinned commits; companion scripts and all other skills are not audited or installed.

The registry maps 76 profile IDs (union of R05 and Ultra Engineering draft branches; not simultaneously active) and all 10 legacy workflow roles to modules. All supported provider packets carry the pack. Specialized dispatchers must select profile_modules[profile_id] and pass the rules, actual input evidence and QA contract to the invoked agent. Codex reads the project skill; Claude Code/Gemini and other workers read the same packet. Keep compatibility with both draft branches when integrating.

## Delivery and safety

The pack is documentation and a deterministic routing contract; it is not a new executable dependency or autonomous dispatcher. It neither clones/install external repositories nor changes the existing MCP configuration. Blender 5.2+ capability checks, exact-script/license review, worker provisioning, backend trust and GPU verification are required before running new scripts. Cloud only. No external relay/telemetry/paid assets. No changes to website models or published catalogue. Independent QA must still run and verify actual outputs.

Source inventory and reviewed locators are in adoption.json. Do not silently refresh pins. Recheck licenses and scripts on any upstream update.
