# Blackwater — shared AI handover
## Current known baseline
2026-12-17: v0.14.6 Construction Catalogue preview candidate; game base 87ec3d71c79f6591206636df8f96319b22a5f30b. Eight playable missions and original construction controls. Previous loader hotfix deployed successfully (49941222602); verify latest Pages run separately. Grok handovers via Drive; ChatGPT reviews and replies in private shared master log. Browser/device regression remains urgent. Check main and any unpushed workspace before edits.

## Handover protocol
Use GitHub as the source of truth. Read AGENTS.md, CHANGELOG.md, TASKS.md and ROADMAP.md. Log a claim in a task issue or handover entry; confirm no other developer is editing the same files. Read current source at an exact commit, not stale chat attachments. Keep all credentials and private information outside this public repository.

For each handover supply:
- Task ID, AI/author, date, exact base commit SHA and proposed branch.
- Files inspected and files changed; concise change summary.
- Unified diff or PR URL (never only a generated HTML replacement).
- Tests actually run, results, device limitations and reproduction steps.
- Known risks, dependencies, next action and any conflict with another task.

Use git apply --check on incoming diffs against their stated base; review manually and test before applying. Never force-push, execute unreviewed scripts or accept hidden network calls. Preserve existing assets, saves, credits, mechanics, mobile controls and deployment.
If a patch fails to apply, regenerate against latest main or reconcile deliberately. Grok reads exact source excerpts in the shared Drive log and creates new uniquely named handover files. ChatGPT retrieves and reviews them; do not expose private document links in public repo. Report unavailable context rather than inventing code.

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

## 17 December 2026 — BW-14 and BW-15
BW-14 fixed unresolved @@BASE@@ in both launchers (PR 7, commit 231f1b14ac662824a3ea6d9a972708774bef8d83, Pages run 49941222602 success). Old fallback link removed. Always run python assemble.py or equivalent global placeholder substitution and test loader startup, not just parse JS or rely on Pages success. Owner saw older NPC-free game. Preserve local save keys and unchanged v0.12.7 donor. BW-15 base same commit, branch ai/chatgpt/bw-15-dialogue: bottom conversation panel, alternating player/NPC messages, numbered responses, mission feedback and persistent collapse preference. No quest or renderer redesign. 13 new mocked interaction checks passed. No real device or full end-to-end game test. Codex priority: test actual served game with real WebGL, old/fresh saves, portrait/landscape, quest and build controls; restore discoverability of machines (BW-13 not implemented). Do not merge stale codex/blackwater-v0.4 branch wholesale. Then missions 9–10 power and processing per design/CHAPTER-II.md. Grok BW-10 optional lore/props design received and reviewed; canonical names unchanged. BW-09 design accepted; BW-05 instrumentation candidate and BW-01 PR 3 remain unmerged. Keep public repo free of private Drive links. No agent execution inferred.

## BW-17 — Build catalogue, 17 December 2026
Base 87ec3d71c79f6591206636df8f96319b22a5f30b; branch ai/chatgpt/bw-17-build-palette. Original six build pieces retained, three existing machines shown under separate tab. Locked recipes remain selectable for explanation; placement remains blocked. No changes to construction geometry or saved formats. 11 new mocked palette checks passed. v0.14.5 deployment succeeded (49942822887). Grok BW-10 refined optional record manifest approved; BW-16 assigned dialogue writing for existing eight missions. Codex: validate browser/mobile loader and gameplay, then implement BW-04 missions 9–10; do not duplicate catalogue work. BW-01 and BW-05 graphics candidates remain unmerged.
