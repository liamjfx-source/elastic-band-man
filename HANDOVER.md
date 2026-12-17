# Blackwater — shared AI handover
## Current known baseline
2026-12-17: v0.14.6 deployed successfully, game commit 913717223976823cc1d3b5f5b170e6fea664d4a9 (Pages run 49998722481). Eight playable missions. Latest main is authoritative; documentation updates do not alter game code.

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

## Codex resume brief — 17 December 2026
**Deployed game baseline:** v0.14.6 Construction Catalogue, commit 913717223976823cc1d3b5f5b170e6fea664d4a9, PR #9, Pages run 49998722481 completed successfully. Canonical URL: https://liamjfx-source.github.io/elastic-band-man/Blackwater.html?v=0.14.6 . Documentation commits after this baseline do not change gameplay. Fetch latest main before coding; inspect local unpublished changes and reconcile, do not reset or merge the historical codex/blackwater-v0.4 branch wholesale.

### Implemented since the earlier Codex build
- v0.13.1–2: planner with elevated camera, cutaway, previews, placement/cost validation, drag existing objects, matching-edge snap, rotate, undo, inventory and base storage. Snapping is adjacency, not permanent fusion.
- v0.14.0–2: eight playable Resistance missions, five NPCs, six protesters, map pins, journal, individual crafted tools and machine blueprints. Missions 6–8 add evidence, research station, steel shovel and excavation.
- v0.14.3–4: first-mission guidance, gold objective marker, persistent objective checklist and distance. Fresh surface spawn near Mara; older saves may spawn elsewhere.
- v0.14.4 loader hotfix (PR 7): unresolved @@BASE@@ caused the actual fetch to fail despite a successful deployment. Both launchers corrected; no old version fallback. Use Python assemble.py and verify actual served startup; never overwrite the v0.12.7 model donor. Version-specific v0.14.4 URL remains historical; use the canonical latest URL above.
- v0.14.5 (PR 8): OSRS-inspired bottom dialogue, sequential player/NPC turns, numbered responses, quest feedback, separate crafting/journal. Tracker +/- retains title and route, stores collapse preference locally.
- v0.14.6 (PR 9): Structures tab (wall, floor, crate, lamp, barricade, dig), Machines tab (workbench, furnace, research station). Locked items selectable to see requirements, not placeable. Field Kit Build includes Machines & workstations; Tab switches palette, digits select tools. Existing drag/snap/undo and save format retained.

### Source and gameplay contract
- Canonical source.html + construction/{pieces,placement,stock,controls,render}.js + progression/{story,interface,map}.js; construction/interface.html and build.css; construction/loader.html; assemble.py generates docs/Blackwater.html. Root index.html is historical, not current Pages build.
- Mission 3 Somewhere Safe: claim a building, wood 4 and stone 3. Mission 4 Tools of Survival: accept from Arthur, craft axe/pickaxe/hammer/shovel, place workbench. Stone hammer costs wood 1 + stone 1, requires claimed base and accepted mission 4, no workbench. Kit > Crafting > Stone Hammer. Workbench needs hammer and wood 4 + stone 2. Sandbox bypasses recipe/material gates. Existing legacy save allowances remain.
- Preserve localStorage survival/sandbox keys, quest/gear/evidence flags, materials, existing base and placed objects, Frankie Little and his Dad credit. UI collapse preference is separate. Do not clear saves to fix a bug.
- All 100 focused checks passed: 23 progression, 32 Chapter II, 8 map, 13 HUD, 13 dialogue, 11 palette. Assembled JS and loader parse, correct asset path and four donor markers verified. Tests used mocks; actual physical phone, full gameplay and live WebGL validation remain outstanding. No measured performance improvement.

### Codex next work (ordered)
1. BW-03: run real browser on local HTTP and deployed page; verify start version, donor network/console errors, fresh/legacy saves, both orientations, Mara and protesters, objectives/collapse, dialogue/quest turn-ins, original six tools + machines, crafting hammer without bench, base, drag/snap/rotate/undo, research/excavation. Test actual WebGL where available; record screenshots and limits. Fix regressions in scoped branch, not a rewrite. Do not redo BW-13/BW-17 catalogue.
2. BW-04: implement mission 9 Powering Up (Rowan, schematic, generator, battery, cables, actual lamp powered 10s) then mission 10 Industrial Revolution (Tess, powered sawmill/crusher, actual collected planks/aggregate) per design/CHAPTER-II.md. Add stable machine/link IDs, save migration, real fuel/energy and processing, no offline drain or free survival unlocks. Existing lamp kind is already present: reconcile legacy lamp vs powered lamp deliberately rather than silently changing costs or saves. Verify resource supply, locations and collision. Add tests for no duplicates, cross-zone connections, fuel exhaustion and sandbox. Coordinate shared files before changing.
3. Rebuild with assemble.py, run all existing/new tests and actual startup smoke test. Open PR against latest main, include changes, tests, risks and exact base SHA. Publish only reviewed changes; confirm Pages deployment separately from gameplay verification.

Grok BW-09/BW-10 accepted as design references only. BW-16 natural dialogue pack assigned. BW-01 PR 3 and BW-05 instrumentation not merged; do not introduce unverified graphics patches into progression work.

## BW-20 — Compact HUD (17 December 2026)
Owner requested less crowded portrait gameplay. ChatGPT branch ai/chatgpt/bw-20-compact-hud from 9587a4f668f321b50285458cfd1d9c2fc2e4e421. Scoped to final portrait touch CSS in construction/build.css, version strings, generated launcher and docs. Preserve the block when rebasing BW-03/BW-04; do not overwrite field supplies or power changes. No progression or control logic modified. No real device test yet. BW-19 movement work remains separate and unimplemented.

## BW-22 — Build Defense
Owner reported inability to attack in construction. Branch ai/chatgpt/bw-22-build-defense from 930c761199aaf6e69777725531d02368f6af54f8. Added Attack button in construction header; existing tap/hold lash and X work while planning. Cancel active drag safely, preserve undo/placed pieces, clear held attack on planner close. Ten focused mock checks passed; real handset/WebGL untested. Reconcile with pending Codex work; no progression changes.

## BW-23 — Direct combat and protected construction
Owner requests RuneScape-like direct enemy clicks and overhead health bars, then explicitly removes build attack button. Branch ai/chatgpt/bw-23-direct-combat from 02fa1b0665f1e79002b3e3b3a25ca27503c9215a. No hostile strikes or attacks by player while planner active; normal menus pause. Existing melee cooldown, rewards, target range and collision retained. Direct short approach, no obstacle routing; manual input cancels. No save change. 13 mock checks; no real device test. Integrate with pending Codex branches without reverting current HUD.

## BW-24 — Simple Play
Audience 7–11, owner requested massive simplification. Branch ai/chatgpt/bw-24-simple-play from a80a533fdde237f75777ae32f9321ae43e945ccb. Three menu tabs, six primary actions, contextual mobile Grab/Let go, one nearby prompt, direct object taps, next objective by default, unlocked crafting recipes with locked details, preserve advanced controls and progression. Ten static checks and syntax passed; actual mobile/browser not tested. Reconcile Codex branches; do not revert direct combat or protected build.

## BW-25 — Interaction Icons
Owner requested colour-coded interactions and direct door entry with small door icon. Scoped branch ai/chatgpt/bw-25-interaction-icons from e7f1ec2b7a63705d302b3ce08c2dd08d4a1ee53e. One nearby doorway plus one nonoverlapping action across desktop/mobile. Shared collision-checked door action. 12 mock checks passed; device testing pending. Reconcile with pending Codex branches.

## BW-26 — Tap and Bag
Owner approved next priorities: walk-to-interact and visual inventory. Branch ai/chatgpt/bw-26-tap-and-bag from e2cbab186918541a1d968a6bf2ad07f55eed4997. Bounded transient task state, repeated gathering, direct safe approach, cancellation; original inventory and storage counters exposed as visual cards, no save changes. 12 mocked walk checks and syntax passed, actual browser/device testing outstanding. No full obstacle pathfinding. Preserve pending Codex changes and reconcile shared files.

## BW-28 — Modular architecture
Owner approved reusable components. Read MODULAR_ASSETS.md for Meshy task IDs and exact grid/collision rules. No import yet. BW-27 foundry/roof and bunker hatch remain pending. Keep existing assets, saves and recent HUD/gameplay updates. Codex: validate one modular prototype and reconcile pending branches; Grok: plan story around original industrial setting and reusable components.

## Shared coordination rule
All agents must read current AGENTS.md, AI-HUB.md, TASKS.md, HANDOVER.md, CHANGELOG.md and MODULAR_ASSETS.md plus the authorized private developer log if accessible. GitHub provides a sanitized fallback for agents lacking Drive. Claim one scoped task before edits, check existing work and processed handovers, use expected-head updates, then report exact results. No redundant work or additional spending. Codex is currently unavailable; ChatGPT/Dot integrates, Grok designs/reviews. See AGENTS.md for the controlling protocol.

## BW-27A — Roof Traversal review branch

BW-27A | ChatGPT | REVIEW-READY (not deployed) | ef043f0d34f1b1cdb0e882215ae0d87a30870267 on ai/chatgpt/bw-27-roof | 8 focused mocked checks and game/loader syntax passed. Real WebGL and mobile regression pending; do not redo roof implementation. Foundry and visible bunker hatch remain distinct pending tasks.

## BW-29 — Fixed placards review candidate

BW-29 | ChatGPT | REVIEW-READY, not deployed | 4da4f3e0472c5b1850e3a504297e2cd0baddf23e on ai/chatgpt/bw-29-placards | 34 focused atlas/UV/geometry checks and assembled game/loader syntax passed. Browser environment has Chromium but WebGL context unavailable; full game unavailable locally (GitHub DNS blocked). Verify front/back lettering, camera rotation, occlusion and mobile before deployment. Preserve BW-27A roof branch; integrate separately.

## BW-29 integration

BW-29 | ChatGPT | Integrated for Pages deployment | v0.14.6-hud6.1 Fixed Placards | candidate 4da4f3e0472c5b1850e3a504297e2cd0baddf23e | 34 focused checks rerun, assembled syntax passed; six placards passed isolated Chromium WebGL front/rear/edge-on pixel checks using the same geometry/atlas helpers and a minimal sign shader. Full game mobile browser validation remains outstanding. No roof branch merge or save changes.

## BW-27A / BW-28 / BW-29 manual check (17 December 2026)
- BW-29: Pages run 50032004704 succeeded at 84e61ac; live loader matched the release commit. No change to saves.
- BW-27A: Review identified a rim landing; real browser simulation reproduced it at x=-16/z=32.25 and the branch-only follow-up landed at z=33.15 on the same roof. Candidate 7f6e73187ce7a8f3030715fc3b353fa64407d581, nine focused checks, reproducible assembly and one instrumented landing at desktop and mobile Chrome viewport sizes. Legacy walk/survival assertions fail on both base and candidate; do not claim a passing full regression or device test. Keep candidate unmerged pending input, collision and save regression.
- BW-28: Existing Meshy brick wall, brick doorway and timber wall previews all succeeded. Forester Cabin design reviewed, not implemented. Fit to the engine grid and check aperture before import; no new spending.

## BW-28 — Texturing jobs (owner authorized)
17 December 2026: all three geometry previews succeeded. Submitted three 2K PBR Meshy-7 refine jobs at 10 credits each. Brick wall: 01a28394-fc58-765e-af1c-7ff1e5daedba; brick doorway: 01a28395-0e89-7331-ba2c-292bd2275c60; timber wall: 01a28395-2780-77df-a356-02f58d87f4cc. Status at check: SUCCEEDED 100%, SUCCEEDED 100%, SUCCEEDED 100%. Do not generate or texture duplicates. Next: get_task on these exact IDs; download finished GLBs; validate dimensions/open doorway and normalize using engine-owned geometry, import on scoped prototype branch. No new credits authorized beyond this batch. Textures/import not yet verified; no live game changes.

## BW-30 — Action motion candidate

BW-30 | ChatGPT | REVIEW-READY, not deployed | 15be200ff482b49bcfdebfa4f777d6501c54cb51 on ai/chatgpt/bw-30-animation | 27 focused checks, assembled JS syntax passed. Successful harvest/salvage/dig action poses and tool motion, stationary NPC breathing/gestures, protest board and lettering move together. Existing imported character uses idle/walk/run/jump, procedural fallback for special actions. This candidate uses procedural fallback during work strokes; check visual transitions and mobile FPS before merge. Meshy list_tasks animation returned zero; existing rig source not verified. No newly generated skeletal clips or extra spending. Next audit hit reaction, landing, recovery, death, construction/crafting and machine motion; check actual rig provenance, reuse compatible clips, seek explicit credit approval if needed, and verify import transfer before generation. Do not duplicate BW-30 or overwrite roof/placard work.

## BW-28 — API transfer bridge
Meshy web agent confirmed GitHub login is OAuth only. Prepared a manual GitHub Actions workflow `.github/workflows/meshy-import.yml` and GET-only `scripts/import_meshy_bw28.py`, with allowlisted IDs in `scripts/meshy-bw28-tasks.json`. Owner must configure a dedicated `MESHY_API_KEY` Actions secret (restrict credit spending as far as Meshy allows; never paste into chat/docs/repository) and manually run from main. Workflow validates all three self-contained textured GLBs and pushes only raw assets and SHA-256 manifest to `ai/meshy/bw-28-modular`; no main gameplay or generation requests. Revoke dedicated key after transfer if no longer needed. Real API authentication and actual asset retrieval remain untested; task IDs may be unavailable to a separate REST credential. H-001 remains fallback until verified. Do not regenerate.

## BW-28 — Owner files received and imported (17 December 2026)
All three original textured GLBs in the owner's Meshy Drive folder materialized and validated: 33,438,632 bytes, three embedded 2048px maps each. Direct transfer of an 8MB original via GitHub connector failed. Prepared 512px JPEG mobile copies with exact 2x3m wall dimensions, bottom centre origin, corrected normals, uint16 indices; total 493,016 bytes (522/472/402 triangles). Preserved original files unchanged; optimized intermediate copies in ChatGPT Drive folder. Committed and fetched back all three binaries and manifest on ai/meshy/bw-28-modular at 18810296e210a24b81537923c7268b67b5f206a4. H-001 VERIFIED/CLOSED, H-002 complete. IMPORTANT: the doorway mesh projects solid across the central opening at heights 0.05, .15, .5, 1, 1.5, 2, 2.15m; reject for gameplay. Use deterministic open doorway geometry with matching brick texture rather than paying for regeneration. Brick/timber wall candidates need engine render/collision/visual pilot, no live game replacement yet. No extra credits spent. API import workaround can remain unused; revoke dedicated key if no longer needed.

## BW-28B — Modular Build integration
Version 0.14.6-hud6.3 Modular Build. Integrated tested candidate 7113d1bb7e23ebceabb3422bbe5fb3ca2a341621. 918 focused assertions, actual GLB parser checks, full-game Chromium WebGL boot at simulated mobile viewport with both real textures, 36 browser placement and collision assertions (all four doorway rotations), run 50048305057 succeeded. New buildable brick walls and open doorways, existing eligible walls rendered with actual brick/timber meshes in a single cached scenery atlas. Matching doorway geometry is deterministic and passable; rejected AI doorway not used. Existing floor/roof systems, special cabin/validated shell gates, player tools, saves and prices for old recipes retained. New masonry costs stone 4 (brick wall) and stone 3 + wood 1 (doorway). No additional credits spent. Physical phone and broader regression outstanding; BW-27A and BW-30 remain separate.

## BW-03 · Field Supplies · Codex · 17 December 2026
Reconciled the older draft onto 16d7241ee1532f0ecbab1a2fcd58a7993d650804 on ai/codex/bw-04-integration. Preserved the hud6.3 interaction system, buildings, bag and story UI. Updated source.html, progression/story.js, construction styles and the loader. Regenerated docs/Blackwater.html with assemble.py. The eleven Node suites pass after correcting the three stale test assumptions. Integrated WebGL and save testing follow with the electrical update.

## BW-04 · Powering Up · Codex · 17 December 2026
Branch ai/codex/bw-04-integration, base tree beddea8c89c3b8f315b018f50bea7a10f50b8ce7. Added progression/power.js, progression/grid.js and construction/plant.js, including the underlying processor support. Hooked into the current journal, construction palette, visual bag, world lighting, existing tap-to-approach, and save/load. Rowan (28, 123) and schematic (32, 123) clear the walls. The donor hash is unchanged. All logic suites passed. Chromium WebGL completed missions 1–8 with actual harvested supplies on Field Supplies, then Mission 9 from a seeded eight-mission save. WebKit on iPhone-sized viewports passed layout checks on both orientations including the new Power controls. No physical phone test.

## BW-04 — Mission 10 completed by Dot · 17 December 2026
Resumed Codex commit 58f676160c0f10b3d59af12de158d4659a3ed832. Tess is reachable outside the sawmill at (-46,63). Mission acceptance unlocks workbench construction of powered sawmill and crusher; Tess requires four actually collected planks and four aggregate, without consuming the outputs. Both machines use the existing grid, recipe stock, deferred batch simulation and save fields. The power panel has explicit start/collect actions. Old saves waiting at step 9 can accept Tess's mission without migration.
Validation: 12 Node suites; reproducible Python assembly; desktop WebGL regression; touch story through missions 1–10 (seeded stock for the power/industry fixture only), old save and in-flight batch reload, one-time payout; touch Build and Bag tests across 320x568, 568x320, 360x740, 740x360, 390x844 and 844x390. No physical-device test. Main release version 0.15.1. Leave roof and action-motion candidates on their own integration path until independently verified. Codex original branch intentionally unchanged.

## BW-27A / BW-30 — Reconciled on Industrial Revolution · 17 December 2026
Ported the traversal block from 7f6e73187ce7a8f3030715fc3b353fa64407d581 and the semantic animation changes from 15be200ff482b49bcfdebfa4f777d6501c54cb51. Kept the Codex machine interaction branches in gather(), existing modular collision, power visuals and save/load code. Successful harvest, salvage and dig drive a short transient work pose; shovel pose may play during an actual Dig confirmation in the planner. Existing imported idle/walk/run/jump assets remain in place; no new Meshy clips. Existing viable world roof geometry only, not new buildable roofs. Added tests/roof_motion_browser.py for actual held touch aimed at a roof, release trajectory, same-position reload and work/placement gestures in landscape and portrait. No physical device or mobile GPU/transition FPS benchmark performed. Published only after browser regression; verify Pages build independently. Codex can resume from current main; its original takeover baseline 58f6761 and candidate branches remain intact. No more Meshy credits spent, no new human action required.

### Verified Pages handoff
0.15.2 3afbee2ff1ee92aedc3c15611b76cab39fc683cf, Pages run 50085033615 successful; the live game loader matched the exact tested build. The original Codex branch remains at 58f6761. Start next work on current main after reading task claims. Foundry and visible hatch are separate from roof traversal; missions 11–15 remain in design review. No changes to save keys or old modular building prices, no new owner actions.

## BW-31 — Field Guide · 17 December 2026
Start-screen and pause-menu tutorial, plus a direct launcher shortcut. Use tutorial/guide.html, guide.css and guide.js; assemble.py injects these into the same Pages and standalone game. Sections: First steps, Controls and Resources. The map uses actual surface nodes, landmarks and the Workshop parts source; the title screen shows starting-world locations, the in-game map of the guide omits depleted spots and marks the player on the surface. Distinguish stone, scrap metal, found parts and refined steel; no unsupported ore items. Native dialog traps focus, allows touch scrolling, returns to the opener and leaves the game/save state alone. No new dependencies or Meshy spend. Browser follow-up remains optional on physical devices.

BW-31 verified live at 595deebbcd5df0500da71f975d5fdd36720e7f4a: public launcher and game loader matched the release. Game-browser tests covered 320×568 and 568×320, actual touch scrolling, exact node coordinates, save preservation, menu resume and the landing-page shortcut. All 14 existing logic suites and the five existing browser suites passed as well. No physical phone test.

## BW-32 — Elastic Landings · 17 December 2026
Regular Bounce now selects the existing Meshy jump clip using vertical motion. Real touchdown produces a short, impact-weighted visual squash and recovery on the rigged or procedural model, including roof stretches. Rigged equipment and normals use the same deformation. No new assets, frame draw calls, physics changes, inputs or save schema changes. A small fixed 390×844 Chromium software WebGL comparison (14 timed frames per build in a fixed starting-road scene) measured 15.35 ms median baseline and 15.75 ms during squash; this is not a handset performance guarantee. Added tests/landing_motion_browser.py to check actual phone-sized touch and keyboard jumps, the submitted pose, roof save/reload, and exact simulation trace equality against the old build. Physical phone and a wider mobile GPU comparison remain untested. Hit/recovery, NPC movement and starting-area graphics are separate work.

BW-32 | DEPLOYED | 0.15.4 at 7aa7a0d9b6787d6d1a332515c4dbd7f3e23bd234. Public game matches tested loader. Phone-sized touch and desktop jump/roof trajectories matched the baseline exactly. All logic and browser regressions passed (guide retested in isolation after a parallel-run timing failure). No asset spend. Next: NPC motion and a bounded starting-area graphics pass.

## BW-33 — Stretch character continuity · 17 December 2026
Bug: useMeshyPose() rejected all charge states and high flights, substituting the legacy procedural character. The current model now stays on during both hold inputs and their actual flights; blend from a winding pose into the existing jump clip, apply a visual-only elastic shape, and keep the normal landing squash. The old fallback remains when the rig is unavailable/toggled off and for unrelated specialised poses. A transient charge marker distinguishes Stretch flights from unrelated climbing. No controls, route, reach, inventory, save keys or physics changed. tests/roof_motion_browser.py checks actual rig and legacy draw counts on touch while holding scene/Jump, mid-flight, on cancel, and after roof save/reload. tests/landing_motion_browser.py checks unchanged motion traces against the previous loader. No paid credits or physical handset tests.

## BW-34 — Neon, tool poses and explicit loot · 17 December 2026
Use the current rig for successful crowbar/axe/pickaxe/shovel strokes, with attached tools and a short pose blend; the intentionally selected legacy fallback keeps its existing work poses. Loose materials, parts, supply crates and bonus-band material caches require a tap/click or explicit interaction prompt; only plain bands auto-collect. Existing cache rewards/cost checks, XP and saved taken flags are unchanged. Updated the Field Guide. Player-only neon shader uses the existing texture and preserves the dark mouth; no world material changes or new Meshy assets. Tests cover actual touch collection and salvage, one-time rewards, old and new saves, mission 7 parts and real WebGL colour comparisons. No physical handset test.

BW-34 | DEPLOYED | 0.15.6 426c10a1bcdd7624bbc40bf4c551c28908cafce5. Public game and launcher matched tested bytes. Real WebGL verified the current rig during touch salvage, neon colours, explicit supplies/caches, auto plain bands and save/reload. Missions 1–10 (including tapped Workshop parts), construction, roof actions and tutorial passed. No paid assets or handset testing.

## BW-35 — Primary Neon · 17 December 2026
Owner corrected the player palette to vivid yellow, red and blue. The rigged player remaps existing rubber texture hues and lifts bright bands above ambient shading while leaving the dark mouth intact. No new texture, geometry, lighting pass, draw call, credits, controls or save changes. The existing pickup and work-animation browser test now checks real day/night WebGL output at phone portrait and landscape sizes.

## BW-36 — Original character look · 17 December 2026
Owner preferred the pre-neon appearance over both palette attempts. Restore the exact 0.15.5 fragment shader; preserve the current rig/poses and all gameplay. Treat this appearance as the approved default and do not reintroduce either neon palette. Touch salvage/pickup tests remain; the appearance test compares isolated rendered pixels against the 0.15.5 reference in daylight and darkness at phone sizes. No new assets or spend.

## BW-37 — Player-built dungeon entrances and tall expansion · 17 December 2026
Personal dungeon only. In Build → Dungeon, place one visible hatch or ladder at your claimed base. The selected coordinates and active claim are persisted through the normal furniture save. Existing excavations remain compatible; old saves already below ground can exit by the lit ladder or legacy kit recovery before placing a surface entrance. The same placement tool supports moving an entrance. Excavating the first room still supports mission progress, then expand the far end in 6 m bays using the same shovel and supplies. Ceiling/collision/camera now use a 16 m clear height. No change to the research bunker, character materials, mission coordinates, save keys or paid assets.

## BW-38 — Grab and Climb character continuity · 17 December 2026
Use the currently approved rig while hanging and through the existing mantle arc. Reuse existing animation data with a hang pose and a separate climb blend; draw a few muted wrist-to-contact strands while holding a ledge. Keep deliberate legacy fallback and preserve original palette, controls, grip physics, collision, landing and save data. Browser regression compares exact grab, mantle, landing and release states to the previous release.

## BW-40 — Asset overlap audit · 17 December 2026
The screenshot shows utility poles and cables intersecting roadside parkour decks (original overlapping pole positions: east z=33 and 57, west z=73). Generate poles and both sagging lines from one protected layout, keep all deck anchors unchanged, and leave invalid spans absent. The decor planner and new-build placement now respect fixture footprints. Spatial audit covered all 19 bundled GLBs, modular assets and deterministic prop placements; the shipped map uses its special cabin shell and procedural shells elsewhere. Exact transformed geometry confirmed two wall-clipping log piles at Blackwater Farm and Ranger Outpost. Their anchors moved, but indices, cut-log classification and inventory stock did not. Some bunched quarry vegetation and optional imported-shell cutaway are follow-up candidates, not confirmed default intersections. Avoid speculative movement of resource, building and mission anchors. No new assets or Meshy credits.

BW-37 follow-up: remove the redundant old 1.02 m dungeon motion/arc cap. Both checks now use the shared 16 m ceiling collider. Confirmed normal bounce above the previous cap in the dungeon browser regression.

## BW-41 — Balanced ledge hold after cave pickups · 17 December 2026
The screenshot showed the current rig in an asymmetrical jump pose with a temporary wrist strand stretched across the body, not the old procedural model. Keep the original approved textures, aim both weighted arm chains from the rest pose towards existing lip contacts, and draw short contact strands only when both hands are within reach. No grab, mantle, pickup, reward or save logic changes. Test a real cave cache tap (including a repeat tap) and an explicit ledge grab separately. Compare the cave hold, mantle, landing and release against the previous release.

BW-39 | REVIEW-READY (source-only, NOT deployed) | ai/chatgpt/bw-39-surface-lighting: source 91f4411db82c972e659a2d38be68cba727961188, test 990298b9218a0a061e4ea7e4af0050a43a45d285. Surface-only directional ground shadow and warm vertical lamp pools; original Meshy shader byte-identical. Four render-only edits verified by reversing diff against base 5aa559f188c6d175c3071c2e685cdfcf530f66df. Isolated EGL/GLES2 compile/link and pixel probe of added GLSL passed; Chromium WebGL unavailable, GitHub clone DNS failed, no assembled game, mobile frame time, full regression or Pages deployment tested. Preserve BW-40; reconcile current main, rebuild and run full browser tests before release. Grok reviews patch and plans NPC grounding; all other graphics slices pending. No assets, save changes or spend.

## BW-42 / BW-43 — Elastic Grab and Run · 17 December 2026
Restore long elastic reach on both arms of the approved character, not a separate tether or procedural model. Deform existing shoulder-to-hand bones towards the exact existing grip contacts and use a small visual-only hang offset below the unchanged collision anchor. Keep the original shader/rig and unchanged climb/let-go physics. Touch gets a thumb-sized Run toggle above the joystick; both Shift keys run on keyboard. Stretch and automatic approach retain priority; no run state is saved. The Field Guide explains the controls. The pool-depth request is on a separate branch.

## BW-44 — Deep chemical pools · 17 December 2026
Existing lab, cave and annex spill footprints now cut openings in the surface, with an opaque green liquid plane at y=-1.08 and footing at y=-2.45. Players can fall into the basin, take damage and use Grab/Climb on a candidate dry bank or raised step. The pool climb uses existing rendering/animation; the new reach is pool-only. Existing islands and bridges retain their original top heights. Emergency stuck recovery and legacy hazard reload safety are retained. No new save fields, asset jobs, lighting pass, credits, character replacement or personal dungeon changes.

BW-39R | REVIEW-READY (source-only; NOT deployed) | ai/chatgpt/bw-39-reviewed-lighting | base 4115de8a6f88abf52d0d210bc9cdc09eaef4e19c (0.15.12), source 191f017d6fa3835f1e3f83be2ed8cc9378d7d9de; test tip 992943712444d25c3e65bfd7e26a4b6c2a783625. Recovered BW-39 without reverting BW-40–44. Grok R1–R4: anchor/compile fallback, explicit surface/visible body eligibility excludes interiors, supported roofs, grip, planner and pool, attached shadow ellipse, bounded offset math. Original Meshy fragment exact. 16 source helper/isolation checks passed on actual fetched code, isolated Mesa EGL/GLES2 compiled/linked revised GLSL and 15 pixel assertions passed. No full game build/WebGL, mobile frame time or Pages test; Chromium context unavailable. R5 remains required. NPC grounding accepted as separate subsequent slice (not implemented). No spending or saves changed.

## BW-39R — Street lighting R5 integration · 17 December 2026
Reused existing reviewed candidate 992943712444d25c3e65bfd7e26a4b6c2a783625. The original fragment shader stays unchanged for the player and imported meshes. The optional world shader falls back on anchor, compile or link errors. It uses the exact two rows of static roadside poles for ordinary light, warm wall spill and road reflections, with no per-frame lamp upload. Directional player shadow is an outdoor daylight effect; suppress in build mode, first-person hiding, interiors, on supported rooftops and while grabbing. Assets, controls, NPC rendering and saves are unchanged. The assembled test compares exact 0.15.8 isolated character pixels, captures day/night surfaces in both phone orientations, checks real uniform positions and records matched software WebGL frame timing. NPC contact shadows remain a separate slice.

## BW-45 — NPC and protester contact shadows · 17 December 2026
Implemented Grok's bounded grounding slice without limiting it to the nearest two contacts. Stamp the 7 story contacts and 6 static protesters in the unused red/green channels of the existing shadow map; its baked sunlight alpha and the original character shader stay unchanged. Match the two character draw distances with a small margin before cutoff, exclude interiors/planner/underground/roofs, and take the darker of ordinary enemy/contact shading rather than multiplying them. No extra GPU texture read/draw call or paid asset. Stamps need regeneration if future NPCs actually move; current idle gestures leave feet planted. The same bake retains masks across harvesting/structural changes.
