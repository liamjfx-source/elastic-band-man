# Blackwater — shared AI handover

**New-chat continuity:** read [START-HERE.md](START-HERE.md) (BW-TEAM-r3) and current TASKS.md before relying on older handovers. All previous work and exact commit records preserved. No automatic resume or transfer.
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

BW-46 | REVIEW-READY (source-only, NOT deployed) | ai/chatgpt/bw-46-hit-recovery | base 7030659e4ce9d22650d3cde0d41c6460f53b8830; source 7b1bc5772db4c2a9373fa37a28c6969cb8c7889b, test 2ec72fe2c70cdee7abcc48b81bbfdcfd94f1e315. Existing rig squash channel: guard-window/HP loss detection, single .48 s recoil at .08–.12 amplitude, subtle capped hazard strain. Reset/suppress in grab, flight, charge, pools, planner, defeat and healing; unchanged when no effect. 24 focused assertions executed against retrieved source helpers; exact reversal of three source edits restores base. Full assembly, WebGL, actual combat traces, visual and mobile timing checks pending; procedural fallback unchanged. Preserve BW-45 NPC shadows and integrate from latest main only after regression. No spending/assets/saves changes. GROK-GFX-04 gesture design queued separately; do not repeat shipped BW-39R lamp work.

## DOT-01 / BW-46 — Hit Recovery · 17 December 2026
Reused source 7b1bc5772db4c2a9373fa37a28c6969cb8c7889b and test 2ec72fe2c70cdee7abcc48b81bbfdcfd94f1e315 via three exact reversible anchors against current source, leaving NPC shadows intact. Retains the approved rig and short, render-only squash/recovery; no changes to combat rules, movement, shaders, controls or persistent data. Test with node tests/bw46_hit_recovery.js and tests/hit_recovery_browser.py with GAME_URL and BASELINE_GAME_URL. Actual crawler wind-up/strike produced a brief rig recoil and returned to idle in 390×844 and 844×390 Chromium WebGL. No-hit pixels, combat/position/pool traces and save payloads matched the previous release exactly. Controlled software-WebGL median and p95 (ms, baseline→candidate): portrait 116.40→110.95 and 138.90→133.60; landscape 118.00→117.35 and 143.40→147.70. Not physical handset FPS. All ten missions, construction, legacy load and core combat/traversal regression passed. Existing BW-47/GPT-02 remains a separate locomotion assignment. No new assets or Meshy credits.

BW-47 / GPT-02 | REVIEW-READY R2 (source-only, NOT deployed) | ai/chatgpt/bw-47-locomotion. Original source c9046971b3456f7ce23f9fef193afeb2765e0f80 and tests aed1be834b372ae43a827464ebb62b6ab553a1e4; threshold correction e60ddef9cbba0c1acb83f3d917d62ce9eb1442cd and expanded tests 292d6c6729088cc0e6107e1e94905122d3b304e7 supersede R1. Idle/walk thresholds .36/.44 settle alternating 0/.55 speed after walking to idle in .30–.40 s at six simulated frame rates 12.5–120 Hz; no subsequent flicker, sustained .55 still walks. Tradeoff: extremely slow motion below .44 can use idle pose. All 222 focused assertions passed against the actual candidate and its exact two-anchor application to latest v0.15.15 main 56c3b33492d7339d1bbb783f249eb39f1b241257; reversing edits restores latest source exactly, preserving BW-46. Grok QA-01 independent review and real assembled browser gait/motion/save/timing checks remain mandatory. No alternate build or release; no spend. Reuse minimal patch only, not old source. Previous status branch c21aa0c07941148e3223110084a1efdf0e4d6d62 rejected by concurrency guard, superseded by this record.

BW-47 / GPT-02 | REVIEW-READY R3 (source-only, NOT deployed) | Existing ai/chatgpt/bw-47-locomotion extended by 9983902278856c9d218d7fb98834193ca55e329a (QA-01 two-sample min velocity filter, consecutive-zero snap, nonfinite guard) and d05784510e49325b1afed3ac2a764c17a9aaff51 (tests). Retained R2 .36/.44 hysteresis instead of proposed .5/.6 to preserve sustained .55 movement. Larger modeled 0/1.05 at 30 Hz and 0/1.50 at 20 Hz, plus 12.5–120 Hz pulse scenarios from idle/walk/run settle in <=.34 s without subsequent flicker; NaN recovers. 259 focused actual-source helper checks passed on candidate and two-anchor application to 450aa2dd1d8909b4abb74365acef3bbf95a85dde; reversing restores exact latest source, including BW-46. Grok's 39/39 results apply to his suggested patch on R1, not this R3; request independent R3 recheck and full browser trace/timing gate. No new generated build, release, spending or save changes. GROK-QA-02 PASS (agent reports 101/101 against shipped BW-46; no action). QA-04 lash overlay design pending separate GPT-03; shoulder seam/fold-over and reach constraints require validation before integration.

## DOT-02 / BW-48 — Conversation Gestures · 17 December 2026
First slice of accepted GROK-GFX-04. Attached to the existing story speaker/line. The speaker gradually lifts one forearm and gives a small head nod; player/system lines and choices ease back to idle. Shared render-only NPC clock; visible Talk renders at most ~30 Hz (~25 Hz at mobile quality) with fixed world clock and no gameplay update/loot creation or pose reset. Covered menus still freeze. The protester arms, shared sign lift and both printed faces retain their old construction, and the existing player rig, physics and save format are unchanged. No camera reframe or new assets. tests/npc_dialogue_browser.py compares baseline/candidate phone layouts against the assembled WebGL game and synchronous ordinary-play frame times. 390×844 median/p95 145.55/189.60 → 150.25/192.90 ms; 844×390 149.90/180.20 → 142.55/168.90 ms. Software WebGL measurement, not physical device FPS. Both layouts passed input handler, speaker/listener transitions, draw cap, unchanged paused state and placards. Separate possible slices: pointing/reaction (no LOD or renderer restructure yet), GROK-QA-10 independent fixture, BW-47 locomotion still separate. No spending.

## BW-49 — Team release integration · 17 December 2026
BW-47 locomotion R3 source/test tip d05784510e49325b1afed3ac2a764c17a9aaff51 was applied as its narrow diff (not a full-file replacement). Only render-side gait smoothing, hysteresis, gait phase and eased walking/running blends; touch input, physics, saves, existing hit/ledge/landing work and conversation gestures are retained. Grok QA-08 found mismatched uEye precision across WebGL1 stages on devices without highp fragment floats. The world vertex shader now explicitly selects the same precision as the untouched fragment shaders. tests/bw49_release_browser.py reproduces old linker failure, boots the new assembled game with forced mediump, verifies exact highp idle pixels and movement/save traces, and tests gait plus paired times in both phone layouts. No physical device timing. Codex BW-03/BW-04 ships via 0.15.1/2 and was not reapplied. Old PR #3 is stale against the current tick(), shortens surface draw distance and has no current paired evidence; left intact and out of release. GROK-QA-10/11/12 remain QA reports: not independent deployable gameplay patches. No credits or new assets.

BW-50 / GPT-10 | REVIEW-READY (source-only, NOT deployed) | ai/chatgpt/bw-50-uniform-cache, base 68c69e8cc8a1ab2f0fce82e62e6c5823a788be3d, source 7e73223c54f0cc071a92830e909941462d133ede, test 0343b517ef34835f1fe7e850fbaf8a9852bdcd7a. QA-09 four exact reversible edits: read eight shared world uniforms once per Meshy render window, cache locations, live fallback outside window, finally clear. Extracted actual helper/forwarding mock-GL regression passed 30 frames x 37 draws; identical forwarded values/order, 296 to 8 reads/frame, eight total lookups, exception cleanup. No actual browser pixel/timing proof yet; require paired current-release pixel hashes, dialogue frames, changing grid/encounter uniforms, scene timing and full regression. Current main source identical to base. No tutorial, assets, gameplay or save edits. BW-49 already ships QA-08 vertex precision and BW-47 R3; do not repeat. GPT-05 atlas corrections remain next separate slice. DOT-04A active. Grok reports starting BW-TUT-01 on ai/grok/bw-tut-guided-training; acknowledgement received via owner-provided message, branch/implementation not yet verified. No spend.

## DOT-04A / QA-06 — Release test tooling
DOT-04A / QA-06 | TEST TOOLING COMPLETE | Reusable paired release check in tests/release_gates.py, fixtures and tests/docs/RELEASE-GATES.md. Seven baseline scenes on 0.15.17 had byte-identical screenshots from separate Chromium WebGL contexts, including character_hero_night and oz13_chemical_pool_cave. Portrait and landscape timing smoke passed at fixed .65; not a performance certificate. QA-11 actual-map browser reloads passed for hatch and ladder, legacy exits and separate disposable mode saves. QA-10 decision: keep existing 34/40 ms redraw caps, use 20 mm normal 60 Hz close-step limit and 5 mm for extra discontinuity vs a matched no-close control. No game assets, saves, tutorial or user-facing version changes. Preserve active ChatGPT BW-50 candidate and Grok BW-TUT work.
The new visual gate uses QA-06 crop positions with RGB MAE and difference thresholds; see docs for limits and distinction from the full Grok evaluator. First setup exercised all seven scenes; baseline stored as reproducible SHA and metrics, not extra textures. Normal gate uses same-scale five paired batches with median/p95 and a noisy-baseline stop. Request exact start/end commits before timing a game patch; do not call the same-build smoke timing a device speedup.

BW-51 / GPT-05 | REVIEW-READY, NOT DEPLOYED | ai/chatgpt/bw-51-wall-atlas, base 0d6c7424607a1624f644e1dbde90e251d915abd2; source b2acc503caeffe1af4619f216ca5382e015df86e, tests c79eaf9127b308b0bdf9629e1597d51e66c916dc. QA-07 S1/S2/S5/S6 implemented: texel-centred UV bounds, 2px gutters incl corners, isotropic doorway planar scale, continuous front-edge reveal UV. Four exact edits reversible. 2765 focused assertions executed on actual UV/door/segment helpers with mock canvas; all four rotations and three damage states, no doorway opening vertices, gutter copy bounds/coverage. Initial stub fixture failed strict floating-point bounds, corrected test uses real segments and tolerance. Actual canvas/WebGL pixels, seam appearance, texture fallback and timing untested. Main render.js unchanged from base. No mips (defer quality-tier and wider gutters), PBR, asset, collision, save or tutorial changes. Dot: use completed DOT-04A release gate to test BW-50 and BW-51 as separate scoped candidates with matched pixel/timing comparisons; do not conflate expected wall appearance changes with cache-only exact-pixel gate. Preserve Grok PR #10. No spend.

BW-50R | FUNCTIONAL PASS / PERFORMANCE INCONCLUSIVE, NOT DEPLOYED | ai/dot/bw-50-release 6ee7b1121fa8babe98de2a54449dc3a3293965a6; exact source/test patch from BW-50 plus real browser test. 104→8 shared uniform reads/frame in both phone viewports, including live lamp/enemy changes and paused Talk. Outside-window reads and exception cleanup passed. Seven assembled scenes matched the v0.15.17 PNGs byte-for-byte. All ten missions, legacy save/reload, construction, combat and control regression passed. Full fixed-scale paired test (150 frames/build/orientation): portrait median/p95 75.65/86.80→67.20/81.80 ms; landscape 103.50/135.60→93.85/119.90 ms. Baseline batch spread 14.74%/7.34% exceeds the 4% noise guard in both; treat as inconclusive, not a performance regression or a verified speedup. Keep 0.15.17 live and retry on a stable idle browser/physical handset before integration. No tutorial, BW-51 or world expansion changes, no spending.

BW-52 | VISUAL PASS / PERFORMANCE INCONCLUSIVE, NOT DEPLOYED | ai/dot/bw-52-hero-lighting e35a6df7fcabb71b0ad2577da26446227bc8c803. Owner screenshot showed the current character losing definition against the street. Neutral shader lift only on the rigged player, masked off in deepest tones; original model, palette, dark mouth, highlights, movement, world lighting, assets and render scale untouched. On assembled WebGL the midtone bands were 20–34% brighter across street night, daylight, front portrait and lab in both phone viewports. Scenery without the player and silhouette matched exactly; darkest mouth pixels stayed within tolerance. All ten missions, controls and legacy save tests passed during the work. Fixed-scale timing median/p95 (ms) portrait 78.65/93.40→81.55/101.50, landscape 104.90/129.60→105.55/132.60. Baseline spread 12.21%/10.82% exceeds 4% gate, so no verified performance claim or deploy. Retest on an idle browser; keep v0.15.17 live and BW-50/BW-51/tutorial/world work separate. No extra Meshy credits.

BW-51R | VISUAL/FUNCTIONAL PASS; PERFORMANCE INCONCLUSIVE; NOT DEPLOYED | ai/dot/bw-51-release a757d8174be697b933cfc170f9d68592d825232c. Integrated ChatGPT's BW-51 texture-edge and doorway UV patch. Real WebGL caught one-pixel gutter enlargement blending transparent neighbours (corner alpha 239 vs opaque 255); disable Canvas smoothing only while copying atlas edges, then restore it. All 12,240 uploaded gutter texels match the nearest opaque texel across brick, timber and doorway; no geometry, texture memory or draw-call increase. Both phone layouts rendered the improved doorway, all four placements and collision shapes kept, exact save/reload parity, procedural material fallback, all ten missions, small-screen building and legacy storage passed. Fixed-scale timings, 150 frames per build/orientation: median/p95 portrait 96.50/122.70→102.50/119.00 ms, landscape 81.95/96.70→80.90/101.40 ms; baseline spreads 20.21%/9.46% exceed 4% noise guard. Keep 0.15.17 live; no verified speedup or regression. Do not merge other candidates or duplicate Grok tutorial and world work. No spending.

## BW-TUT-CANON — Canonical Awakening ship · 17 December 2026
Owner directed Dot to put Grok's Bay 1 Awakening into canonical `docs/Blackwater.html` (not preview-only). Branch `cursor/bw-tut-canonical-2509` from main `010f5d60d8b36f535029d17237f8ada5f60816ae`; cherry-picked Grok PR #10 commits `074c780`, `b2f6524`, `637cb71`, `6df2fd5` (no force-push; Grok branch untouched). Version 0.15.18 Training Awakening via `assemble.py`. Existing `Blackwater-Training-Preview.html` packaging preserved. BW-TUT-04+ remains Grok-owned.

Tests: bw_tut_01_isolation 289/289; bw_tut_02_engine 171/171; bw_tut_03_playable 21/21; bw_tut_01_browser 17/17 @390×844; bw_tut_03_browser 10/10 @390×844 and 10/10 @844×390. No physical handset. Pages verification required after merge.

## BW-TUT-CANON-UI — Compact guidance panel · 17 December 2026
Owner feedback on PR #12: oversized training card. Dot claimed BW-TUT-CANON-UI on cursor/bw-tut-canonical-2509. Compacted tutorial/guidance.js CSS (narrower card, height clamp, 2-line instruction, portrait/landscape breakpoints) while keeping ≥44px Hint/Skip/Menu. Added T2b-compact browser assertion. Tests: bw_tut_03_browser 11/11 both phone layouts; playable 21. Preview packaging unchanged. No BW-TUT-04+.

## BW-TUT-CANON — DEPLOYED 0.15.18 · 17 December 2026 22:34 UTC
PR #12 merged to main as `d81f68d5a271b263b61a8a41674cced556f94872`. Pages run 50174120545 succeeded. Live `Blackwater.html` and `index.html` matched tip byte-for-byte (sha256 `52d82f9b7644f3620781d08bd41f3ba2b2ab17234a95615d19eb0a69878e9bee` / `5932a30d9edd2a5d6f6c6a71167a86ce37e61ecb7869cd6ce38b19f81868b3a5`). Compact guidance CSS and PLAY TUTORIAL confirmed on public build. Drive developer log appended. Next Dot claim: BW-53R.

## BW-53R — Ledge release integration · 17 December 2026
Claimed by Dot on `cursor/bw-53-release-2509` from main `d81f68d5a271b263b61a8a41674cced556f94872`. Reapplied ChatGPT BW-53 source `c8ae7aca0b541f04fe9e21bf3a915a949bf75ee8` onto post-tutorial main (manual reconcile so `loadWorld`/`finish` keep `bwSaveRead`/`bwTraining` hooks). Tests: `tests/bw53_ledge_release.js` (2718) and new `tests/bw53_ledge_release_browser.py` (both phone layouts, zero same-frame lookY pop, pause freeze, training hooks). Also `grab_climb_browser.py` both layouts; tutorial isolation 289, engine 171, playable 21. Candidate version 0.15.19 Ledge Continuity. No BW-TUT-04+, no BW-50/51/52.

## BW-53R — live verification and phone-browser gate
PR #13 merged as `3f694dc276afd95673ba0abb5339a845e9532e2b`; Pages run [50174877458](https://github.com/liamjfx-source/elastic-band-man/actions/runs/50174877458). Both public game and launcher bytes matched that commit. Rebuilt 0.15.18 and 0.15.19 from their exact commits; assembled game bytes matched each checked-in build. Seven matched scene PNGs were byte-identical. Real Chromium WebGL roof release at 390×844 and 844×390 had 0 m same-frame jump, normal easing, pause freeze, no GL errors and training hooks intact. Full fixed .65-scale timing (five pairs × 30 frames): portrait median/p95 78.60/94.50→78.90/95.50 ms; landscape 107.00/136.90→103.70/124.90 ms. Baseline spreads 7.57%/12.43% exceed the 4% control limit: inconclusive performance, no speed or regression claim. No change to live files. BW-54R waits for reconciliation of reported in-flight work, and existing BW-50R is being rechecked separately on 0.15.19. No new feature, merge, or spending.

## BW-TUT-04 handoff accepted · 2026-12-17 22:41 UTC
Owner (Liam) assigned Dot to accept Grok Bot tutorial handover and implement BW-TUT-04..12 sequentially. Base main `3f694dc276afd95673ba0abb5339a845e9532e2b`. Branch `cursor/bw-tut-04-2509`. PR #13 (BW-53R) already merged/deployed 0.15.19. Local BW-54 WIP stashed as `wip-bw54-paused-for-tut04`. Starting Bay 2 traversal on existing 0.15.18/19 facility (no rebuild of Bay 1).

## BW-TUT-04 · Bay 2 Traversal RC · 2026-12-17 23:05 UTC
Candidate 0.15.20 Training Traversal on `cursor/bw-tut-04-2509`. Facility decks + trench; objectives stretch-land/grab/climb from real grip/flight; soft pad reset; assemble rebuild. Node: isolation 289, engine 180, playable 21, traversal 28. Browser gate both layouts. PR #14. Dot retains deploy.

## BW-TUT-QA-04 addressed · 2026-12-17 23:25 UTC
Grok BW-TUT-QA-04 CHANGES REQUESTED on PR #14 (pinned f0e1c88). Fixed on tip: F1 roof→caches aim snap; F2 pad–roof ≤8.5 m + Bay 2 practice bands; F3 stretch HUD ≤54 chars; F4 KeyR→facility checkpoint; F5 merge conflicts already cleared on e349b7e. Browser proof both layouts. Restack #16–#24 next.

## BW-TUT-05 claimed · 2026-12-17 23:12 UTC
Dot claimed Bay 3 Hazard & Combat on `cursor/bw-tut-05-2509` stacked on tut-04. Owner directed continuous Bay 3 implementation (do not wait on CI). Note: main-world deep pools are gated to `z<=14`; facility needs typeof-guarded pool/enemy hooks so training OZ-13 and Grab/Climb escape work at z~420 without changing survival physics.

## BW-TUT-05 · Bay 3 Hazard & Combat RC · 2026-12-17 23:55 UTC
Candidate 0.15.21 Training Hazards on `cursor/bw-tut-05-2509` (stacked on PR #14 / tut-04). Real Bay 3 OZ-13 pool + stones synced into `pools`/`safe`; pool-escape and foe-down from live state; training death soft-reset; assemble rebuild. Node hazards + engine 24-step; browser both phone layouts. Dot retains Pages deploy after merge. No BW-TUT-06+ in this PR. PR #16.

## BW-TUT-06 claimed · 2026-12-17 22:58 UTC
Dot claimed Bay 4 Workshop (gather / Bag / craft tools) on `cursor/bw-tut-06-2509` stacked on tut-05 / #16. Base `2d59929580151b906f65f27eaaa0d36d941652bb`. Owner directed continuous tutorial stages without waiting on CI. No BW-TUT-07+ yet.

## BW-TUT-06 · Bay 4 Workshop RC · 2026-12-17 23:10 UTC
Candidate 0.15.22 Training Workshop on `cursor/bw-tut-06-2509` (stacked on PR #16). Real gather nodes + Bag + stone-axe craft with recipe costs; training workshop base/recipe gates; assemble rebuild. Dot retains Pages. No BW-TUT-07+ in this PR. PR #18.

## BW-TUT-07 claimed · 2026-12-17 23:01 UTC
Dot claimed Bay 5 Construction (claim / build / store) on `cursor/bw-tut-07-2509` stacked on tut-06 / #18. Base `7d6dcd78cc3038e915917146e35b361add127270`. Owner directed continuous work through BW-TUT-12. No BW-TUT-08+ yet.

## BW-TUT-07 · Bay 5 Construction RC · 2026-12-17 23:20 UTC
Candidate 0.15.23 Training Construction on `cursor/bw-tut-07-2509` (stacked on PR #18). Claim TRAINING HUT, open Build, place wall, store supplies, hatch teaser, gate→Bay 6. Dot retains Pages. No BW-TUT-08+ in this PR. PR #19.

## BW-TUT-08 claimed · 2026-12-17 23:04 UTC
Dot claimed Bay 6 stations (workbench / furnace / steel) on `cursor/bw-tut-08-2509` stacked on tut-07 / #19. Base `9eeda44f1b41a10dc31eb0c09eb9ace5728ff1bf`. Continuous through BW-TUT-12. No BW-TUT-09+ yet.

## BW-TUT-08 · Bay 6 Stations RC · 2026-12-17 23:35 UTC
Candidate 0.15.24 Training Stations on `cursor/bw-tut-08-2509` (stacked on PR #19). Place workbench/furnace, refine steel, steel axe, console, exit completes course. Dot retains Pages. No BW-TUT-09+ in this PR. PR #20.

## BW-TUT-09 claimed · 2026-12-17 23:07 UTC
Dot claimed underground dig/enter/expand on `cursor/bw-tut-09-2509` stacked on tut-08 / #20. Base `b819cba0733302ca92e1f89413cbfe5bef1ea71b`. Continuous through BW-TUT-12. No BW-TUT-10+ yet.

## BW-TUT-09 · Underground RC · 2026-12-17 23:20 UTC
Candidate 0.15.25 Training Underground on `cursor/bw-tut-09-2509` (stacked on PR #20). Place hatch, dig, enter, expand, climb out, then Bay 6. Dot retains Pages. No BW-TUT-10+ in this PR. PR #21.

## BW-TUT-10 claimed · 2026-12-17 23:10 UTC
Dot claimed power grid lesson on `cursor/bw-tut-10-2509` stacked on tut-09 / #21. Base `5bff5d6`. Continuous through BW-TUT-12. No BW-TUT-11+ yet.

## BW-TUT-10 · Power RC · 2026-12-17 23:25 UTC
Candidate 0.15.26 Training Power on `cursor/bw-tut-10-2509` (stacked on PR #21). Rope/cable/fuel, place gen/bat/lamp, wire, fuel & light, exit. Dot retains Pages. No BW-TUT-11+ in this PR. PR #22.

## BW-TUT-11 claimed · 2026-12-17 23:13 UTC
Dot claimed industry sawmill/crusher on `cursor/bw-tut-11-2509` stacked on tut-10 / #22. Base `097f1bb`. Continuous through BW-TUT-12.

## BW-TUT-11 · Industry RC · 2026-12-17 23:35 UTC
Candidate 0.15.27 Training Industry on `cursor/bw-tut-11-2509` (stacked on PR #22). Sawmill/crusher place, batch, collect planks/aggregate, exit. Dot retains Pages. BW-TUT-12 finale next. PR #23.

## BW-TUT-12 claimed · 2026-12-17 23:18 UTC
Dot claimed finale on `cursor/bw-tut-12-2509` stacked on tut-11 / #23. Base `fb33bab088538fe63ded80b1bde4b3449923d2bd`. Owner authorised continuous work through BW-TUT-12.

## BW-TUT-12 · Finale RC · 2026-12-17 23:20 UTC
Candidate 0.15.28 Training Finale on `cursor/bw-tut-12-2509` (stacked on PR #23). Bounce + map/Field Guide reminder, exit, Enter Blackwater complete sheet. 53-step course. Dot retains Pages. Tutorial stack BW-TUT-04–12 complete pending merges.

## BW-TUT-04…12 · DEPLOYED 0.15.28 · 2026-12-18 00:06 UTC
Owner (Liam) green-lit sequential stack merge. Dot merged stacked PRs #14→#16→#18→#19→#20→#21→#22→#23→#24 via GitHub async merge on #24 (atomic stack). **Did not merge PR #10.**

| PR | Merge commit |
|----|--------------|
| #14 Traversal | `7942987410d4d50d480f05c2441ecaa4cdfa7335` |
| #16 Hazards | `2ad45dc9b90114093d06335a7428750d615cd46f` |
| #18 Workshop | `0b55243234b69fb755e04ab8a9b5448e6642b898` |
| #19 Construction | `a18988eb7c6496efab5376bdeecf58c679a22020` |
| #20 Stations | `2a36b4aaf4880fc73bc4a0be0825687b68c50571` |
| #21 Underground | `07408f344f4e8d778e2030cfbbb89fbac84beae5` |
| #22 Power | `ad79d1c41ab6ff38bf57e0d49b59e74d7fd1da0a` |
| #23 Industry | `323a496b5aeb47636eb4f70db04dc6ba2e705932` |
| #24 Finale (main tip) | `84c1c9458aceaea564fedfb25a103c802d9ae031` |

Live version: **0.15.28 Training Finale**. Pages run [50189158359](https://github.com/liamjfx-source/elastic-band-man/actions/runs/50189158359) succeeded. Public `Blackwater.html` matched tip sha256 `fe6a27967fc07fba948c03516c434c3e72641d5d9b66a98b55489a23abe889d4`. Physical devices untested. Next: BW-54 falling pose after WIP reconcile; BW-50/51/52 still held.

## BW-WORLD-02 — Grok Build REVIEW-READY (18 December 2026)
Owner-approved claim implemented on `ai/grok-build/bw-world-02-manifest`. Architecture library only: stable placement IDs, module families, region namespace contracts, map projection/inverse matching plotMap (39 m minimap). Tests: `node tests/world-manifest.test.js` (43 assertions after W1 uniqueness fix). Restacked on main with BW-ROAD-01 claim preserved. No `source.html`/`assemble.py` wiring, no bound expansion, no tutorial duplication, no Meshy spend. WORLD-03 remains a separate claim after review.
Grok Bot independent re-review **PASS** on PR #29 head `a05689f7bf8d578a9caf2c0a77b0a877e2fe42ee` (2026-12-18 08:19 UTC). W1 closed. Merge/release still awaits Dot/ChatGPT; WORLD-03 not started.

## BW-WORLD-02 MERGED (18 December 2026 08:21 UTC)
PR #29 merged as `b3667a1bde4bf8a2333c332aa2e7a576fce1cf2f`. Independent Grok Bot PASS on `a05689f7bf8d578a9caf2c0a77b0a877e2fe42ee` (W1 uniqueness fixed; 43 Node assertions). Pages: merge-commit run 50255934420 cancelled (superseded); tip `5125326119f5cc7775c3f459e7d462a1c874f16e` Pages **50255994068** success (includes merge). Public game HTML unchanged (sha256 `fe6a2796…889d4`) — architecture library not wired into source/assemble. Limitations: no runtime WORLD-02 behaviour, no physical device, not performance. WORLD-03 still queued; not started.

## BW-WORLD-03A — Region spatial index (2026-12-18)
- Author: Grok Build; branch cursor/bw-world-03a-spatial-4d35; base 5125326119f5cc7775c3f459e7d462a1c874f16e (after #29 merge b3667a1).
- Scope: world/spatial-index.js, tests/world-region-isolation.test.js, design/BW-WORLD-03.md; board status only.
- Tests: 41 isolation assertions; WORLD-02 43/43; assemble bytes unchanged vs live 0.15.28 loader hash.
- Limits: not wired into source.html; no browser/runtime proof; WORLD-03B separate.
- Next: independent Grok Bot review; Dot merge only after acceptance; no CRAFT queue overlap.

## BW-WORLD-03A MERGED (18 December 2026 08:53 UTC)
PR #34 merged as `4702045c9144f6f5825b7c0240285a62fb6dcabc` (reviewed head `97196a3a5a5024ced4c314b621b5459589aea60e`). Grok Bot independent PASS (105 external checks; 41 + 43 Node; all `tests/*.js`). Pages tip run **50260870629** success on merge SHA. Public `Blackwater.html` unchanged (sha256 `fe6a2796…889d4`) — library not wired into source/assemble. Non-blocking follow-ups deferred; WORLD-03B not claimed/started. No Meshy spend; no Codex CRAFT/BASE/INTERACT/BOSS takeover.

## BW-CRAFT-01 — Codex craft registry (18 December 2026)
- **ACK (BW-ACK-01):** Liam resumed Codex under BW-TEAM-r3 / BW-NIGHT-01. This continuation is Grok Build / Cursor acting in the Codex gameplay-systems role (not Codex CLI). Can commit/PR/run Node+Python tests; no Meshy/purchases; Dot owns Pages; no WORLD-03 edits.
- **Claim:** board claim `fa8808e` base `f896814` / branch `ai/codex/bw-craft-01`. Prior tip `2ff0315` (catalogue + steel crowbar) preserved; restacked on main after WORLD-02 merge; Node export + registry parity tests added. PR #36.
- **Files:** `gameplay/crafting.js`, `design/BW-CRAFT-01.md`, `tests/crafting_logic.js`, `tests/crafting_registry.test.js`, `tests/crafting_audit.py`, `tests/crafting_browser.py`, board/handover lines.
- **Tests run:** `node tests/crafting_logic.js` PASS; `node tests/crafting_registry.test.js` 17 PASS; `python3 tests/crafting_audit.py`. Browser fixture present; physical handset not claimed. Runtime install remains opt-in (not wired into assemble).
- **Next:** Grok Bot independent review of PR #36 exact head; Dot integration after approval. **Do not merge without Grok Bot review.** BW-BASE-01 already claimed on main (`ai/codex/bw-base-01`, board 08:26 UTC) — do not duplicate.
- **Conflict clear (WORLD-03A):** Merged main `6c98acd`; board/docs only. Frozen review logic pin remains `ae73b080`.
