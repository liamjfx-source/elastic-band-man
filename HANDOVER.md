# Blackwater — shared AI handover
## Current known baseline
2026-12-16: CHANGELOG.md identifies v0.14.0 Resistance & Progression as current source. Five scripted contacts and first five missions, blueprint tools/workbench/furnace, steel processing. Browser/device regression still outstanding. Check main and any unpushed workspace before edits. No direct Grok connection has been established.

## Handover protocol
Use GitHub as the source of truth. Read AGENTS.md, CHANGELOG.md, TASKS.md and ROADMAP.md. Log a claim in a task issue or handover entry; confirm no other developer is editing the same files. Read current source at an exact commit, not stale chat attachments. Keep all credentials and private information outside this public repository.

For each handover supply:
- Task ID, AI/author, date, exact base commit SHA and proposed branch.
- Files inspected and files changed; concise change summary.
- Unified diff or PR URL (never only a generated HTML replacement).
- Tests actually run, results, device limitations and reproduction steps.
- Known risks, dependencies, next action and any conflict with another task.

Use git apply --check on incoming diffs against their stated base; review manually and test before applying. Never force-push, execute unreviewed scripts or accept hidden network calls. Preserve existing assets, saves, credits, mechanics, mobile controls and deployment.
If a patch fails to apply, regenerate against latest main or reconcile deliberately. If Grok cannot access source, request exact files or a ZIP from Liam and report unavailable context rather than inventing code.

## Initial entry
- Author: ChatGPT
- Task: collaboration setup
- Change: shared task board, handover, roadmap and Grok bridge instructions.
- Tests: documentation only; game source unchanged.
- Next: Liam starts Grok BW-01 and Codex BW-03 separately. Actual task execution not yet confirmed.

## BW-07 — NPC map navigation
- Author: ChatGPT; 16 December 2026; owner requested improved NPC map markers.
- Base: 40975b26a6dc232474523f12fc1555f3f1a69bc3; branch ai/chatgpt/bw-07-npc-map.
- Scope: map rendering, marker selection and mission target guidance; no mission, crafting or renderer redesign. Other agent tasks remain untouched.

- BW-07 implementation: source.html, progression/map.js and story.js, assemble.py, loader, generated Pages HTML, tests and release docs. Gold mission marker and blue NPC icons, edge indicator, distance and touch selection. Eight map geometry checks and generated JS parse passed; browser/physical phone testing remains outstanding. User requested release; main update only if original base is unchanged.

## BW-02 — Chapter II specification
- ChatGPT, 16 December 2026; base dd4abc9ad0a2d346af0bd0bf21787b5b85f2631c; branch ai/chatgpt/bw-02-story.
- Added design/CHAPTER-II.md with missions 6–10, NPC dialogue, quest flags, recipes, power and processing contracts, migration and tests. Documentation only; no runtime tests or gameplay changes.
- BW-01 audit delivered by Grok against same base. Supplied diff is malformed and duplicates game-loop logic; do not apply unchanged. Separate corrected candidate required; claimed FPS uplift unmeasured.
- Next: Codex validates BW-03 and then implements BW-04 in slices from Chapter II spec. No evidence Codex is running yet.

## 17 December 2026 — BW-08 Chapter II preview
Missions 6–8 implemented on ai/chatgpt/bw-08-chapter-two from 35e3c457c44d6d5f04881a5f14a56843ccea9438. 63 focused checks passed (32 Chapter II, 23 existing progression, eight map); final JS parse passed, four donor placeholders preserved. Reproduced assembly in JS; Python assembler and browser/device tests not run. Test entrance reachability, save migration, touch, research station placement, evidence, journal and excavation end-to-end. Owner requested publish available work. BW-01 and BW-05 excluded. Missions 9–10 next; BW-09 is design only. Do not claim deployment until verified.
