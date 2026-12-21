# BLACKWATER — Changelog & Codex continuation brief
**Updated:** 21 December 2026 (UK)
**Owner:** Liam; game created by Frankie Little and his Dad  
**Repository:** liamjfx-source/elastic-band-man  
**Canonical branch:** main  
**Live game:** https://liamjfx-source.github.io/elastic-band-man/Blackwater.html  
**Current source release:** 0.16.8 Standard Graphics

## 0.16.8 · Standard Graphics
- One standard setup with no graphics selector. The stable mobile render target is 85% of the CSS viewport, sharper than the old mobile default. Lighting, materials, character and HUD stay unchanged.
- Skip off-camera sections of both the static world and the cached scenery buffer, then combine adjacent draw ranges without changing draw order. Gameplay, controls and save data are unchanged.

## 0.16.7 · Smoother Mobile
- Mobile adaptive starts at 54% render scale and reacts sooner to slow frames; Performance uses a fixed 50% canvas. Distant road sheen is cheaper in both modes, with lighting and nearby reflections retained. The HUD stays full resolution.
- Scan door fronts once per frame instead of searching all structures per building; skip outdoor shadow-map work indoors. No game-rule, control or save change.

## 0.16.6 · Clearer Nights
- Brighter night streets and more readable lab and cave shadows. Broad ambient fill and a shadow curve reveal road, wall and ground materials without changing daytime balance, HUD, gameplay or saves. Keeps the earlier graphics profiles as fallbacks.

## 0.16.5 · Ashwick Afterglow
- Graphics-only pass: road aggregate, broad damp patches, stretched streetlight reflections, warm/cool light spill from existing Ashwick lamps and cooler skyline haze. Original character shader, geometry, collision, controls, and save data are unchanged.
- Stock graphics remain available as a runtime shader fallback.

## 0.16.4 · Rooftop traversal and interior variation (beta)
- All 22 main roofs and eight wings now participate in roof aiming, stretch landing and grapple/mantle with actual heights and collision-checked routes; covered legacy ground roofs no longer act as exterior landing targets.
- Distinct upper-floor furniture for residential, civic, school, library, healthcare, commercial and pub interiors.
- 2,855 prior vertical checks and 258 new roof checks passed in extracted-source harness (94 clear stretch routes, 101 valid grab approaches). Complete assembled JS syntax passed; actual browser, GPU and physical-device smoke tests not run. Rollback 01cf64829faaaec8348885c64520a790ef642dd6.

## 0.16.3 · Ashwick Vertical (beta)
- 22 architectural height profiles, 67 storeys, 10 accessible basements, 8 additional ground-floor wings and 55 upper-floor/basement loot records. Floor-selection interaction, roof access, destination collision checks and preserved plot/save records. Upper architectural shell is fixed rather than independently salvageable.
- World, static asset and foliage cutaway shaders, final player-priority pass and pinch/wheel zoom range 0.28–1.85; prior heading-up minimap retained. Shader fallback keeps the game playable if cutaway compilation is unsupported.
- 2,855 focused architectural/camera assertions, 41,457 urban layout, 2,547 pilot, 1,360 dynamic collision, 2,016 resource and 1,169 lifecycle assertions passed in extracted-source harnesses. Both lighting-string transformations and complete assembled JavaScript syntax passed. No real game browser/GPU or phone performance verification; local Chromium could not initialise WebGL. Rollback b346c70748e0f9c76917fddf9f845bd2fa04264f.
- Owner's existing instruction to prioritise playable publication over repeated QA; beta release.

## 0.16.2 · Heading-up minimap
- Minimap follows character movement heading; player arrow stays up, world geometry and route markers rotate together, north indicator moves with heading. Full atlas stays north-up and touch waypoint inverse unchanged.
- Focused source tests and complete assembled JavaScript syntax passed. Actual browser/device smoke test pending. Rollback e0aac14596bb0380206eec638802b013055fd4cd.

## 0.16.1 · Ashwick Urban (owner-directed beta)
- Full western footprint, 22 plots, urban pavement, varied facades, cars, bus shelters and school courtyard. Pilot saves migrate by appending new records.
- Owner explicitly requested immediate publication. Source regression harness and complete assembled JavaScript parse passed; real browser/device verification of this expanded version has not been completed. Rollback reference: 8734700f7dd650ba8ce6d72df0eccf65c7db0459.

## 0.16.0 · Ashwick Pilot
- The west road now leads to Ashwick: enter Market Hall, Ashwick Shop, Fire Station and Ashwick Garage. The pilot includes material pickups, resource nodes, claimable buildings and map waypoints.
- Legacy saves migrate without reordering existing records. Ashwick stays separate from training and the underground dungeon.
- Browser checks covered both phone layouts, all ten existing missions, training, dungeon, and all seven visual fixtures. The cloud frame-time comparison was inconclusive. The owner requested release and testing; physical-phone FPS is not certified.


## Architecture · BW-WORLD-03A (merged 18 December 2026)
- Region-keyed spatial index library on main via PR #34 (`4702045c9144f6f5825b7c0240285a62fb6dcabc`): `world/spatial-index.js`, `tests/world-region-isolation.test.js`, `design/BW-WORLD-03.md`.
- 32 m chunk keys, AABB + radius queries, stable tie order, insert/update/remove, region isolation at overlapping x/z. Live `surfaceBounds` not expanded; not wired into `source.html`/`assemble.py`.
- Tests: 41 Node isolation assertions (+ WORLD-02 43 regression). Grok Bot independent PASS on `97196a3`. Pages tip run **50260870629** success; public `Blackwater.html` byte-identical (sha256 `fe6a2796…889d4`). WORLD-03B wiring remains a separate unclaimed gate; non-blocking query-guard follow-ups deferred.

## Architecture · BW-WORLD-02 (merged 18 December 2026)
- Modular world architecture library on main via PR #29 (`b3667a1bde4bf8a2333c332aa2e7a576fce1cf2f`): `world/manifest.js`, `world/modules.js`, `world/regions.js`, `world/map-projection.js`, `tests/world-manifest.test.js`, `design/BW-WORLD-02.md`.
- Stable placement IDs (W1 uniqueness), frozen legacy plot/site order, region namespace contracts, plotMap projection/inverse (39 m minimap). Live `surfaceBounds` not expanded; not wired into `source.html`/`assemble.py`.
- Tests: 43 Node contract assertions. Grok Bot independent PASS. Pages tip run 50255994068 success; public `Blackwater.html` byte-identical to prior tip (no gameplay change). WORLD-03A delivered; WORLD-03B still queued.

## 0.15.28 · Training Finale
- Short finale after industry: bounce check, MAP / Field Guide reminder, then walk to the exit. Completion opens the Enter Blackwater sheet (saves stay isolated; resume into Blackwater).
- Course is now 53 playable steps through all six bays. Bay 1–6 lessons and save isolation are unchanged.
- Deployed: stack merge tip `84c1c9458aceaea564fedfb25a103c802d9ae031` (PRs #14→#16→#18→#19→#20→#21→#22→#23→#24; PR #10 not merged). Pages run 50189158359; public `Blackwater.html` matched tip byte-for-byte (sha256 `fe6a27967fc07fba948c03516c434c3e72641d5d9b66a98b55489a23abe889d4`).

## 0.15.27 · Training Industry
- Bay 6 industry lesson: place Sawmill and Crusher, wire them, run batches, collect planks and aggregate, then finish at the exit.
- Training unlocks industry recipes (≤ mission 9) and opens processors on the real grid. Bay 1–5 / power lesson and save isolation are unchanged.

## 0.15.26 · Training Power
- Bay 6 power lesson: braid rope, make cable and fuel, place generator/battery/grid lamp, wire both to the battery, fuel the generator and light the lamp, then finish at the exit.
- Training unlocks power recipes (≤ mission 8) and opens the real grid without the schematic gate. Bay 1–5 and save isolation are unchanged.

## 0.15.25 · Training Underground
- Bay 5 underground lesson: place a real Hatch, dig the first room, enter, expand the tunnel, then climb out via the exit ladder before Bay 6.
- Training mode yields facility collision/render/limits while underground so the real dungeon works; claimed hut still counts as base below. Bay 1–4 / Bay 6 and save isolation are unchanged.

## 0.15.24 · Training Stations
- Bay 6 teaches stations: place a Workbench and Furnace, refine steel, craft a Steel axe, check the lab console, then finish training at the exit.
- Training hut counts as base anywhere in the facility; starter + steel recipes unlock for the lesson only. Bay 1–5 lessons and save isolation are unchanged.

## 0.15.23 · Training Construction
- Bay 5 teaches base building: claim the TRAINING HUT, open Build, place a real wooden wall, store leftover supplies, check the hatch teaser, then exit to Bay 6.
- Practice plot syncs into live `plots`; placed walls collide inside the facility. Stock is seeded for the lesson. Bay 1–4 lessons and save isolation are unchanged.

## 0.15.22 · Training Workshop
- Bay 4 teaches gathering and crafting: chop wood, mine stone, salvage scrap, open Bag, craft a Stone axe with real recipe costs, then exit to Bay 5.
- Practice nodes sync into live `nodes`. Training unlocks starter blueprints and treats Bay 4 as the craft “base” without sandbox cheats. Bay 1–3 lessons and save isolation are unchanged.

## 0.15.21 · Training Hazards
- Bay 3 of the Training Facility teaches real OZ-13: warning sign, stepping stones across a deep green pool, deliberate Grab/Climb escape, a practice crawler fight, band heal, then the door to Bay 4.
- Facility pools and stones sync into the live `pools`/`safe` arrays so climb-out matches main-world rules. Training death soft-resets at the bay checkpoint instead of ending the run. Bay 1–2 lessons and save isolation are unchanged.

## 0.15.20 · Training Traversal
- Bay 2 of the Training Facility is a full traversal lesson: bounce, stand on the launch pad, stretch across the trench onto the gold roof, grab the orange ledge, climb up, then exit to Bay 3.
- Uses the same stretch / grab / climb physics as the main world (facility decks sync into `platforms`). Missed stretches soft-reset to the blue pad. Bay 1 Awakening, save isolation and Field Guide are unchanged.
- QA follow-up: gold roof snaps via `caches` for mouse/touch aim; pad–roof gap ≤8.5 m with Bay 2 practice bands; shorter stretch HUD copy; KeyR returns to the training checkpoint.

## 0.15.19 · Ledge Continuity
- Letting go of a ledge or roof no longer pops the character upward in the render for a frame. The hang pose eases back to the collision height over a fifth of a second. Physics, Grab/Climb controls, saves and the Training Facility are unchanged.

- Deployed: PR #13, `3f694dc276afd95673ba0abb5339a845e9532e2b`, Pages run 50174877458. Public HTML verified. The post-release timings were inconclusive, not a performance claim.

## 0.15.18 · Training Awakening
- Title-screen **PLAY TUTORIAL** launches the real 3D Training Facility (Bay 1 Awakening): look, walk, run, heal with bands, open the map, reach the bay exit. Separate training save key; survival and sandbox saves stay byte-identical.
- Six-bay facility shell and guidance UI are present; only Bay 1 is a full playable lesson. Bays 2–6 remain orientation stubs. Field Guide stays as the text reference. Grok continues BW-TUT-04+.
- Deployed: merge `d81f68d5a271b263b61a8a41674cced556f94872`, Pages run 50174120545; public bytes matched.

## 0.15.17 · Smoother Movement
- Elastic Band Man transitions more smoothly between standing, walking and running, and settles to idle against a wall. Movement speed and controls are unchanged.
- Fixes a graphics startup error on devices that lack high-precision fragment shaders. No change to the original model, saves or missions.

## 0.15.16 · Conversation Gestures
- Story contacts gesture and nod while speaking, then ease back to idle while listening. Gameplay stays paused during conversations. Protest signs remain attached and readable from both sides.

## 0.15.15 · Hit Recovery
- Elastic Band Man briefly recoils and springs back after an enemy hit, using his original character model. Damage, movement, controls and saves are unchanged.

## 0.15.14 · NPC Shadows
- Mara, the other six story contacts and all six protesters have soft shadows under their feet in daylight and at night. Shadows remain on outdoor ground and don't stack darker over enemy shadows.
- Reuses the existing world shadow map without extra draw calls. Elastic Band Man, signs, movement, missions and saves are unchanged.

## 0.15.13 · Street Lighting
- Street lamps give nearby walls a warmer glow at night. Both lighting and wet-road reflections now follow the moved fixtures rather than their old positions.
- In daylight, the visible player casts a soft directional shadow on open ground. It stays out of interiors, construction mode and roofs. The original character appearance, controls, saves and game rules are unchanged.

## 0.15.12 · Deep Chemical Pools
- Lab, cave and annex OZ-13 pools are recessed. Fall about 2.45 m below the edge; move towards a bank, Grab it and Climb back onto dry ground. Walking, bouncing and stretching do not take you out of the pool.
- Existing stepping stones, bridges, safe landing areas and the emergency stuck recovery remain. The original character and the Run control are unchanged.

## 0.15.11 · Elastic Grab and Run
- Both arms visibly stretch to the ledge while the current character hangs. No separate ropes, changes to colours, or changes to Grab and Climb physics.
- Tap Run next to the left stick, then move the stick to run. Tap again to walk. Both Shift keys work on desktop; the tutorial now shows both controls.

## 0.15.10 · Asset Clearance
- Roadside poles and overhead wires no longer run through parkour decks. Exact platform heights, landing surfaces and routes are unchanged.
- Moved two fallen-log piles clear of walls at Blackwater Farm and Ranger Outpost. Their saved quantities and collection behaviour are unchanged. Decorative placements and new construction leave clearance around street fixtures.
- Removed the old invisible jump cap in the taller personal dungeon; movement now uses its actual ceiling.
- Both arms now reach for the ledge when hanging, without the long diagonal strap. Picking up a cave cache still collects it once without triggering Grab.

## 0.15.9 · Dungeon Building
- Build and position a visible hatch or ladder at your claimed base. Tap it to enter and use the gold exit ladder below to return to the same place.
- The dungeon ceiling is 16 m. Use Build → Dungeon → Expand underground to open another 6 m bay. Existing rooms, inventory and saves are retained. The public research bunker is unchanged.
- The current character model now stays visible while hanging from a ledge, climbing and letting go. This does not change movement or the original colours.

## 0.15.8 · Original Character Look
- Restored the exact pre-neon rubber shading and original colours from 0.15.5, undoing both palette experiments without rolling back gameplay.
- Stretch and tool poses, tap-to-collect supplies, walk-over plain bands and saves are unchanged.

## 0.15.7 · Primary Neon
- Elastic Band Man now wears high-contrast neon yellow, red and blue bands. The original black mouth, rubber texture, model and animations stay intact. Colour changes only affect the rigged player; the world lighting, controls and saves are unchanged.

## 0.15.6 · Neon and Click-to-Collect
- Electric neon colours for Elastic Band Man, with a dark mouth. The current character stays visible during salvage, chopping, mining and digging.
- Tap loose supplies or use their Collect prompt. Plain bands still auto-collect on contact, and mixed material caches keep their original bonus rewards on click.

## 0.15.5 · Stretch Model Fix
- Holding Stretch and launching, including to a roof, now keep the current Elastic Band Man model instead of briefly swapping to the old one. Arc preview, reach, controls and saves are unchanged.

## 0.15.4 · Elastic Landings
- Normal jumps play the character’s airborne pose. Harder landings briefly compress the elastic body and ease it back to normal, including after stretching onto a roof. Jump physics, controls and saves are unchanged.

## 0.15.3 · Field Guide
- Tutorial opens from the launcher, start screen or pause menu. Learn the opening missions, keyboard and touch controls, gathering, crafting and claiming a base.
- Map filters show actual locations for wood, stone, scrap metal and workshop parts. The pause-menu version reflects remaining supplies. Opening or closing the guide does not start a game, change inventory, or touch saved progress.

## 0.15.2 · Rooftops and Action Motion
- Aim a held stretch at a reachable roof, or hold toward it. Eligible forward landings prefer a point farther from the rim. Reach, band requirements and collision still apply.
- Added short player tool poses for successful harvesting, salvaging and excavation, plus ambient NPC gestures. Placard lettering stays attached as boards move. No save format or new skeletal asset.

## 0.15.1 · Industrial Revolution
- Tess waits on the open approach outside the sawmill. Mission 10 unlocks a buildable sawmill and crusher; collect four planks and four aggregate before returning to Tess.
- The existing power grid runs each batch for five powered seconds, consuming two wood or stone once and paying output only after collection. Pending batches survive reloads. Missions 11–15 remain design-only.

## 0.15.0 · Powering Up
- Rowan waits outside the substation. Recover a schematic, make cable and fuel at a workbench and build a generator, battery and grid lamp. Tap the battery and connect both pieces of equipment. Add fuel, then close menus for 10 seconds of live lighting.
- Each generator supplies 4 power. Each fuel lasts 60 running seconds. Lamps draw 1 each. Batteries store up to 120 units. Links cost a cable and reach up to 10 m on one level. The nearest three live grid lamps cast light onto scenery and characters. The original decorative lamp is unchanged.
- Open Power in the mission journal or tap a machine to approach and use it. Fuel, links, charge, machine IDs and mission progress survive reloads. Menus pause production. Sandbox construction and wiring are free.

## 0.14.7 · Field Supplies
- Restored all six field supplies when optional pickup meshes are unavailable. A workbench can turn 1 metal into 3 parts from Mission 5, so the research station can be made more than once.
- Restored progress before moving an unsafe lab save to dry ground. Unset stock keys count as zero. Kept the modular building controls, visual bag and one-step tracker.
- Corrected three outdated tests for tap-to-walk cancellation, eight structural items and the current tracker preference.

## v0.14.6-hud6.1 — Fixed Placards
- All six protest slogans use the existing world-space sign atlas, correct front/back orientation, no floating labels. 34 focused checks plus isolated Chromium WebGL checks passed; full-game mobile verification outstanding. No gameplay/save changes. BW-27A remains separate.

## Read this first
Continue the existing real-time 3D WebGL game. Do not restart, replace the renderer, revert to a flat demo, or overwrite the current Pages build with archived versions. The user has approved development and publishing of this browser game to its existing GitHub Pages address. Read AGENTS.md for enduring requirements; this brief supersedes its old v0.4 immediate-task priority. The next development priority is browser regression, followed by missions 9–10 power and industrial progression. Read the Codex resume brief in HANDOVER.md; do not redo the implemented construction catalogue. Inspect the latest main and any unsaved Codex workspace changes before editing; reconcile conflicts instead of force-pushing.

## BW-28 — Modular architecture pilot (development only)
- Three Meshy geometry previews submitted. Standard and task IDs in MODULAR_ASSETS.md. No gameplay or asset replacement in this documentation update.
- BW-27 foundry/roof and visible bunker hatch remain outstanding. Latest live gameplay is hud6.

## v0.14.6-hud6 — Tap and Bag
- Tap visible NPCs, nodes, salvage, loot, evidence, machines or doors within 14m to approach and perform exact interaction. Gather repeats every .75s while node has resources; stops at depletion, failed action, manual movement, new tap, combat selection, menu, jump, zone change or obstruction. Short direct approach samples collisions and hazards; no full pathfinding. Existing range, costs, XP, combat and save rules retained.
- Visual bag and base storage tabs with vector item symbols, quantities, band count and actual tool tiers. Existing transfers and building access retained. Twelve focused mocked walk checks, static inventory hooks and game/loader parse passed. Real WebGL/touch testing pending.

## v0.14.6-hud5 — Interaction Icons
- Colour-coded symbols and short labels. Gold Enter/Exit icon on nearby door; direct tap uses shared proximity/collision-checked action with no double-tap delay. Maximum one doorway and one other nearby action on desktop/mobile. Removed distant roof prompts. Preserved progression, combat, building and save schema.
- Twelve mocked logic checks and assembled game/loader syntax passed; rendered placement and touchscreen testing pending.

## v0.14.6-hud4 — Simple Play
- Owner identified audience ages 7–11. Mobile: joystick, Jump (hold to stretch), contextual action, Build, Menu, minimap. Bag moved into menu; separate Grab hidden in simple controls, contextual Grab/Let go retained; at most one nearby prompt. Direct NPC, evidence, pickup and machine tap hooks preserve range checks.
- Menu has Play, My base, Settings; six main actions, no duplicate crafting or second build catalogue. Mission HUD defaults to next unfinished step with full checklist expandable. Journal hides planned content; completed missions collapsible. Crafting shows unlocked recipes, locked list expandable. Simple names and larger menu buttons. All mission/recipe gates, direct combat, protected building, save format retained.
- Ten static integration assertions and game/loader parse passed. No actual browser or child playtest; check contextual Grab, small-phone layout, crafting, direct taps and mission journal. Pending Codex BW-03/BW-04 need rebase/reconciliation.

## v0.14.6-hud3 — Direct Combat
- Owner superseded build attack button: removed it, deter enemy aggression and cancel windups during construction; attacks disabled while planning, modal menus still pause. Ordinary combat resumes after closing. Chemical/environmental hazards unchanged.
- Tap visible enemy body to select, repeat existing lashes against that exact target, short collision-checked direct approach when out of range, manual movement cancels. No pathfinding around obstacles. Removed floating Attack prompt and contextual Attack button, replaced fixed enemy panel with overhead green/red health bars on selected or engaged enemies. X and full-controls fallback retained outside build. No save schema changes.
- 13 focused mocked checks and generated game/loader syntax checks passed. Actual browser and physical touchscreen testing pending. Preserve this patch alongside BW-03/BW-04 pending integration.

## v0.14.6-hud2 — Build Defense (superseded by hud3)
- Owner reported enemies can attack during building while combat controls are hidden. Added dedicated Attack in planner header, using existing tap/hold attack and normal cooldown/range. X works in planner; Space still places. Starting an attack cancels an in-progress drag safely; placed pieces, current planner and undo history remain. Closing planner clears held attack. No enemy immunity or damage rebalance.
- Ten focused mocked interaction checks passed; game/loader syntax and resolved donor path checked. Actual touch and combat in WebGL not tested. Reconcile with Codex's pending BW-03 and BW-04 branches.

## v0.14.6-hud1 — Compact HUD
- Owner reported portrait view too crowded. Slim health/form strip, compact Build/Bag/Kit toolbar, 82px map, reduced mission panel, 94px joystick and smaller action controls. Duplicate location panel hidden only while mission tracker is visible. Full objectives remain expandable; map, inventory, construction and all controls retained. Landscape, desktop, and planner unaffected. CSS-only gameplay UI change; save format unchanged.
- Generated launcher parse and original donor path verified. Real phone test outstanding. Codex BW-03 field supplies branch is independent: reconcile this final CSS block before assembling its next release.

## v0.14.6 — Construction Catalogue
- Build now has Structures and Machines palettes: all six original pieces plus workbench, furnace and research station. Locked blueprints stay visible and display requirements; survival costs, mission gates, and sandbox behavior preserved. Keyboard Tab switches category, digits select visible pieces. Moving, snapping, rotation, undo, and existing save format retained. Added direct Machines entry in Field Kit.
- 11 catalogue checks plus 89 prior checks passed (100 total); assembled game/loader parse and resolved donor path verified. Merged PR 9 at 913717223976823cc1d3b5f5b170e6fea664d4a9; Pages run 49998722481 succeeded. Physical mobile playtesting remains outstanding. v0.14.5 Pages deployment 49942822887 succeeded.

## v0.14.5 — Resistance Dialogue
- Original OSRS-inspired bottom-screen conversation panel, speaker turns, numbered responses, explicit mission acceptance and completion, progress reminders and separate journal/crafting view. Quest gates unchanged. Mission objectives can be minimised; title and route remain, preference persists locally without modifying saved progression.
- 13 dialogue/tracker mock checks plus 76 prior checks passed; assembled loader verification passed before merge. PR 8, Pages run 49942822887 succeeded. Physical device/real WebGL and end-to-end gameplay still require testing. Earlier loader hotfix deployed successfully (run 49941222602).

## v0.14.4 — Loader hotfix (17 December 2026)
- Fixed unresolved asset filename in generated Pages launchers. Previously the loader requested ./@@BASE@@ and offered a misleading old-version fallback; this prevented the current game loading despite successful Pages deployment. Both current and version-specific URLs fixed; retry replaces fallback, and assembly asserts resolved donor path. Local Chromium test with actual donor bytes, mocked fetch and WebGL confirmed loader requested correct donor, started mission 1, displayed Mara 4 m away, and drew NPC map legend. No physical device or live network verification. Existing saves unchanged.

## v0.14.4 — Mission Tracker
- Persistent objective checklist, live material/tool progress, current mission, turn-in contact and route distance during active play, independent of location and combat hints. Same objective rows used by journal. Optional sandbox mission tracking. Tap title to open journal when safe. No save format changes. Logic and assembled syntax tests run; mobile layout and browser playthrough remain unverified.

## v0.14.3 — Find Mara
- First mission route now shows Mara on the surface and the correct exit in lab/cave/dungeon areas, including optional guidance in sandbox. New players face Mara at spawn; existing save position preserved. Explicit HUD distance and band count, versioned Pages launcher link. Five focused navigation checks and assembled JS parse passed; physical device testing not run. v0.14.2 Pages deployment 49938122551 succeeded. No changes to NPC locations or rendering.

## v0.14.2 — The Truth Beneath (preview)
- Missions 6–8: Buried Evidence, The Missing Scientist and Beneath the Streets. New dialogue, physical quest records, mission checklists, evidence and exit tracking, research station, steel shovel and excavation progression. Existing save format retained; completed Chapter I saves can continue.
- 32 new Chapter II checks, 23 previous progression checks and eight map checks passed in a JS harness. Final assembled JavaScript syntax checked; all four donor placeholders preserved. Python assembler and real browser/device smoke tests not run. Entrance-adjacent evidence positions require playtesting. Missions 9–10 and experimental graphics remain separate. Owner requested preview publication.

## v0.14.1 — Mission Navigation
- Blue person markers and names for all NPCs; gold diamond and ! for current mission contact; automatic dashed guidance and a clamped off-screen minimap arrow. Shows destination name and distance; tap any NPC marker to track them. Completing a mission clears its contact waypoint so the next objective is highlighted automatically.
- Added progression/map.js, tests/npc_map_logic.js, regenerated Pages launcher, bumped version. Generated JS syntax and eight focused geometry/hit checks passed; no physical device/browser test. No mission or crafting changes other than clearing completed NPC waypoint.

## v0.14.0 — Resistance & Progression
- Five scripted contacts, six protest placards, temporary human meshes, dialogue, map markers, journal and first five missions. Nia and Vale provide lore only.
- Four starter tools, placeable workbench/furnace, manual steel refining and steel axe/pickaxe. Blueprint, materials and station gates; individual gathering rates, legacy tool migration, sandbox bypass and shovel gate for new saves. Original basic construction remains available.
- Added progression/story.js, interface.js and tests/progression_logic.js. Generated JS syntax and focused logic checks passed. Actual browser/device regression not performed. Verify all contact locations, touch interactions and machine placement. Future city, faction reactions, industrial automation and ten further missions remain planned.

## Verified changes and deployment
### v0.13.1 — Build & Inventory
Commit: 6ec5a33992b43e996d0d4bef9e67fb12f55d0389 (22:48 GMT).
- Construction planner with roof cutaway, elevated view, footprint validation, green/red live preview, 90-degree rotation, place, undo, adjacent placement and resource costs.
- One-tap inventory; carried and stored supplies; storage transfers; legacy save compatibility.
- Modular construction sources in construction/ and generated GitHub Pages launcher.
- Pages run 49924790926 succeeded. Codex's interrupted local workspace is not visible to ChatGPT; do not assume any unpushed edits were recovered.

### v0.13.2 — Drag & Snap (implemented by ChatGPT)
Commit: 7ae60d92943c12155bee68e25c8290076ac09dd2.
- Drag previews or previously placed player-built objects in Build mode using mouse or touch; empty ground drags rotate the camera; pinch zoom remains.
- Snap matching pieces edge-to-edge, including 1.2m crates; walls/barricades join end-to-end with matching orientation. Joining is adjacency, not a permanent fused object; items remain independently movable.
- Existing items move without material charge, invalid moves revert, Undo restores original positions, saves persist, scenery cache invalidated.
- Updated source.html, construction/{controls.js,placement.js,pieces.js,loader.html,README.md}, docs/Blackwater.html. Existing original assets preserved.
- Full generated JS parsed after replacing asset placeholders for syntax checking; four focused mocked geometry/collision checks passed (wall, crate, floor and self-collision exclusion). No full Playwright or physical phone regression was run by ChatGPT.
- GitHub Pages run 49928769708 confirmed completed successfully. https://github.com/liamjfx-source/elastic-band-man/actions/runs/49928769708
- IMPORTANT: the start overlay's displayed version may still say 0.13.1 (document title/launcher updated). Fix on next build. Verify drag hit selection, exact-edge preservation, undo and old save behaviour in a real browser before claiming complete validation.

## Current state of progression work
**First playable slice implemented in 0.14.0.** Remaining roadmap is planned.

Source audit:
- source.html is canonical game template with @@BUILD@@, @@CSS@@, @@UI@@ and four @@ASSET_n@@ placeholders. assemble.py injects modular construction code and writes docs/Blackwater.html plus dist/Blackwater.html (standalone). Keep the original docs/Blackwater-v0.12.7.html asset donor intact; the loader validates its SHA-256. Do not edit only generated HTML.
- Existing world: research bunker (0,18), quarry shaft (30,69), Forester Cabin (-13,36), Pump Station (15,47), Workshop (-17,65), Ranger Outpost (24,30), Farm (10,76), Sawmill (-50,58), Depot (52,32), River Post (-33,90), Radio (21,90), Lodge (-18,117), Substation (32,117), annex labs/caves. A dense city is not yet built.
- Existing forms: Loose, Woven, Coiled, Overbound, unlocked at 0/3/8/15 recovered bands. Existing combat, chemical damage, gathering, claim, dungeon, inventory, tools T1–8, save/load and sandbox.
- Relevant integration points: saveWorld/loadWorld/resetWorld, update/updateExtra, drawEncounters/renderSurvival/render, bwPrompts/bwInteract/action/gather, plotMap/pins, menu/kitButton, pay/atBase/upgrade/dig, buildingSpot/buildIssue/placeBuild. Source already uses localStorage keys ebm-blackwater-03-survival and ebm-blackwater-03-sandbox. Preserve these.
- Existing assets and materials: wood, stone, metal, rope, cloth, fuel, chemical, parts, seeds. Extend inv/store initialization and inventory names/UI for refined materials if added. Existing generic upgrade() increments tool tier directly; replace this bypass with gated blueprint crafting.

## User-approved direction
Elastic Band Man is a hunted escaped experiment, not automatically a villain. Blackwater Security conceals the truth; civilians are divided; peaceful protesters defend him. NPC conversations reveal lore and give main/side missions. Machinery and tools must be individually unlocked and manufactured through progression, not handed out freely or unlocked solely by levels. Allow choice of base and optional exploration/construction. Sandbox remains unrestricted. Realistic atmospheric horror, no Minecraft/Roblox visual style. Mobile first, no expensive always-on AI or paid dependencies. Keep Frankie Little and his Dad credit.

## Narrative and mission sequence (proposed names; tune pacing, not direction)
| # | Mission | NPC / location | Objective and progression reward |
|---|---|---|---|
| 1 | Escape Containment | Bunker / resistance contact | Recover bands; escape or reach surface; basic movement and survival tutorial |
| 2 | A Friendly Face | Mara, resistance organiser | Speak to Mara near protest; learn why hunted; map and contacts |
| 3 | Somewhere Safe | Arthur, mechanic | Claim ANY suitable base; collect wood/stone; basic construction blueprints |
| 4 | Tools of Survival | Arthur / workshop | Craft primitive tools and workbench; unlock gathering/repair recipes |
| 5 | Strength in Steel | Ellis, former engineer | Gather ore/scrap; craft furnace and anvil; smelt iron/steel; metal tools |
| 6 | Buried Evidence | Nia, journalist | Find redacted records in depot; return evidence; resistance network |
| 7 | The Missing Scientist | Dr Vale | Find former researcher; recover lab notes; craft research station |
| 8 | Beneath the Streets | Engineer / quarry | Build excavation tools or machine; excavate a dungeon; discover deeper passage |
| 9 | Powering Up | Substation technician | Recover components; craft generator, battery, cable and lights |
| 10 | Industrial Revolution | Sawmill engineer | Craft powered sawmill/crusher and advanced processing; demonstrate outputs |
| 11 | Toxic Truth | Dr Vale | Research fictional OZ-13; craft protective treatment; reduce chemical damage |
| 12 | The Other Experiments | Escaped experiment / scientist | Discover annex subjects; optional rescue; craft experimental equipment |
| 13 | The Uprising | Mara / resistance | Help civilians; provide supplies/evidence; unlock resistance headquarters |
| 14 | Project Blackwater | Scientist / relay lab | Restore access; build advanced fabricator; unlock final confrontation |
| 15 | The Final Experiment | Director Voss | Confront existing boss after prerequisites; decide destroy, expose or control research; unlock endgame evolution |
Proposed timings: first useful upgrades within minutes; basic base ~30 min; intermediate tools 1–2 h; main story eventually 20–30 h, subject to playtesting. Do not make RuneScape-style levels a slow grind. Keep optional side quests, exploration, building and skill training viable. Early missions should be realistically completable using nearby existing resource nodes.

## NPCs, dialogue, protests and reputation
- Implement named NPC entities with world coordinates, dialogue trees, mission states, replay-safe choices and map markers. NPCs remember completed missions and vary greetings accordingly. Talk via in-world tap/click prompts or nearby interaction; mobile-friendly modal pauses play, prevents input bleed and closes with Escape/back.
- Mara example: “You're the one they're looking for, aren't you? Not everyone in this city wants you dead.” Choices: “Why are they hunting me?”, “What happened at Blackwater?”, “I need somewhere safe.” Offer Nia, Dr Vale and Arthur contacts; branching lore without breaking prerequisites.
- Peaceful protest groups at surface hubs initially, later urban streets/plazas. Signs: STOP HUNTING ELASTIC BAND MAN; HE IS NOT THE MONSTER; SHUT DOWN BLACKWATER; EXPERIMENTS HAVE RIGHTS; WHO IS THE REAL MONSTER?; FREE THE EXPERIMENTS. Visible placards and occasional proximity chants/subtitles; do not use externally generated concept pictures as gameplay. Begin with lightweight original NPC meshes and signs, upgrade later.
- Factions: Elastic Resistance, civilians, Blackwater Security, independent traders, escaped experiments. Helping and rescuing raises reputation; civilian harm decreases it; reveal safe houses/traders/dialogue according to reputation. Do not require harm to protesters or civilians. Keep mission-givers safe/recoverable to prevent softlocks.
- Persist journal, active/completed quests, one-time reward IDs, dialogue flags, blueprint unlocks, crafted equipment, reputation and collected evidence. Show active objective, requirements, destination, mission status, locked blueprint reasons and map tracking.

## Crafting / technology plan
Recipes are gated by mission/blueprint, skill level where useful, prerequisite machine, materials and base access. Learning a blueprint is NOT receiving a tool. Crafting deducts supplies atomically using carried first, then storage at base; no duplicate rewards, negative inventories or free upgrades in survival. Starter gathering by hand or an explicitly defined crude starting tool must avoid circular dependencies. Existing players retain legitimately acquired equipment and bases; define migration carefully rather than deleting saves.
| Tech tier | Items to unlock then craft |
|---|---|
| 1 Primitive | Stone axe, stone pickaxe, hammer, shovel |
| 2 Workshop | Workbench, vice, hand saw, storage racks |
| 3 Metalworking | Furnace, anvil, forge, metal tools |
| 4 Mechanical | Sawmill, crusher, manual drill |
| 5 Electrical | Generator, battery, cables, lighting |
| 6 Industrial | Powered drills, conveyors, automated furnaces |
| 7 Advanced | CNC machine, 3D printer, excavator |
| 8 Experimental | Chemical reactor, elastic synthesiser, research lab |
| 9 Blackwater | Advanced fabrication, mutation chamber, energy equipment |
Individual tool material tiers may span improvised, stone, scrap metal, iron, steel, titanium, composite, experimental, energy-infused, Blackwater technology. Do not confuse machine tech tier with existing generic tool integer. Prefer individual tool records and derived harvesting efficiency with a compatibility shim.
- Example provisional sawmill recipe: blueprint, construction 15, crafting 12, 30 timber, 15 steel, 6 components, 2 belts. Add ways to obtain every ingredient before enforcing this recipe. Powered upgrade must consume or connect power and increase throughput.
- Physical machinery should be placeable/movable using existing Build planner, snap where appropriate, with consistent collider/rendering and persistence. Unlocking recipe must not magically create a machine. Include working processing inputs/outputs, inventory transfers, fuel/power, and eventual automation/conveyors; start with functional manual processing.
- Skill roadmap: woodcutting, mining, construction, combat, crafting, excavation, demolition, science, elastic mastery, exploration. Preserve original XP, add new keys safely, award XP for real actions.
- Character evolution: Prototype/Recovered/Reinforced/Enhanced/Mutated/Energised/Neon/Apex are intended narrative stages; preserve original 4 functional band-count forms and abilities until a tested migration extends them. Chemical resistance and enhanced powers must genuinely change mechanics. Neon retains established eye-less black-mouth elastic-band character.
- Later: recruit workers, assign jobs, underground industrial factories, extend bases, optional co-op with a real backend. None of these are currently implemented.

## Recommended implementation order
1. Pull main. Audit any pending workspace changes; reproduce 0.13.2 and fix displayed version. Add modular progression/ data and logic (quests, NPCs, recipes, persistence, UI). Update assemble.py so reproducible generation includes modules; retain original asset donor.
2. Add first playable vertical slice: Mara and a small protest near a clear surface hub, Arthur by Workshop/accessible hub, journal, map markers, talk interactions, first 4 missions and actual craftable starter tools/workbench. Use existing world, protect quest NPCs. Provide sensible legacy migration and sandbox bypass. Avoid starting all players in an untested bunker spawn; use a new-game prologue only after testing exit route.
3. Add furnace/anvil and refined materials, blueprint prerequisites, crafting skill; replace direct upgrade() bypass (including bench and kit), gate build/dig consistently, and verify no circular dependencies.
4. Add Nia/Dr Vale and evidence retrieval, more NPCs/protests; expand mission chain using existing depot, quarry, lab and substation.
5. Add functional machinery, power, excavation, chemical treatment, advanced recipes, then remaining story and final choice. Grow the urban environment gradually, with performance budgets.
6. Add reputation, optional quests, dynamic dialogue, endgame stages and automation; finish city art and NPC visuals in parallel only when playable systems stable.

## Acceptance and release checklist
- Real Playwright Chromium WebGL with mobile portrait/landscape and desktop; check JS console, saves and no keyboard/touch leakage in dialogues; real iOS Safari/Android Chrome when available.
- Tests: new survival start, NPC distance/talk/choices, journal tracking, one-time mission rewards, mission prerequisites and out-of-order discovery; locked recipes; materials deducted once and storage rules; machine processing; free sandbox recipes; existing-save migration and reload; no inaccessible quest giver; death/respawn; valid/invalid drag and snap; undo, build, harvest, demolition, storage, combat, cave/dungeon transitions, chemical damage, map and inventory.
- Run python3 assemble.py; serve HTTP locally. Run tests/build_inventory.py, tests/build_edges.py and tests/regression.py (see construction/README.md). Add progression regression tests; update legacy test setup deliberately when new gates require pre-unlocked fixtures. Do not silently remove regression coverage.
- Bump version in title, loader AND start overlay, update this changelog, commit source plus rebuilt docs/Blackwater.html together, push main without force, verify Pages build and deployment, test actual live URL. Preserve previous build in history. Do not report publication until GitHub confirms; distinguish tested, implemented, and planned.
- Suggested next release label: 0.14.0 — Resistance & Progression (first vertical slice). Do not advertise the entire roadmap as finished.

## Resume instruction for Codex
Read AGENTS.md and CHANGELOG.md, compare current local worktree with origin/main, and continue from the latest published version. Implement the first playable progression slice above, add genuine automated tests, keep browser/mobile compatibility, and publish only a verified build to the existing Pages address. Update this changelog after each meaningful release so the next assistant can resume without guessing.

### Development-only update: BW-27A

BW-27A | ChatGPT | REVIEW-READY (not deployed) | ef043f0d34f1b1cdb0e882215ae0d87a30870267 on ai/chatgpt/bw-27-roof | 8 focused mocked checks and game/loader syntax passed. Real WebGL and mobile regression pending; do not redo roof implementation. Foundry and visible bunker hatch remain distinct pending tasks.

## BW-29 — Fixed placards review candidate

BW-29 | ChatGPT | REVIEW-READY, not deployed | 4da4f3e0472c5b1850e3a504297e2cd0baddf23e on ai/chatgpt/bw-29-placards | 34 focused atlas/UV/geometry checks and assembled game/loader syntax passed. Browser environment has Chromium but WebGL context unavailable; full game unavailable locally (GitHub DNS blocked). Verify front/back lettering, camera rotation, occlusion and mobile before deployment. Preserve BW-27A roof branch; integrate separately.

## 17 December verification (development only)
- v0.14.6-hud6.1 deployment verified against Pages run 50032004704 and the actual published loader.
- BW-27A roof-landing follow-up 7f6e73187ce7a8f3030715fc3b353fa64407d581 remains on its test branch. It moves eligible hold-to-stretch landings farther from the edge. Not a live change.

## BW-28 — Texturing jobs (owner authorized)
17 December 2026: all three geometry previews succeeded. Submitted three 2K PBR Meshy-7 refine jobs at 10 credits each. Brick wall: 01a28394-fc58-765e-af1c-7ff1e5daedba; brick doorway: 01a28395-0e89-7331-ba2c-292bd2275c60; timber wall: 01a28395-2780-77df-a356-02f58d87f4cc. Status at check: SUCCEEDED 100%, SUCCEEDED 100%, SUCCEEDED 100%. Do not generate or texture duplicates. Next: get_task on these exact IDs; download finished GLBs; validate dimensions/open doorway and normalize using engine-owned geometry, import on scoped prototype branch. No new credits authorized beyond this batch. Textures/import not yet verified; no live game changes.

## BW-30 — Action motion candidate

BW-30 | ChatGPT | REVIEW-READY, not deployed | 15be200ff482b49bcfdebfa4f777d6501c54cb51 on ai/chatgpt/bw-30-animation | 27 focused checks, assembled JS syntax passed. Successful harvest/salvage/dig action poses and tool motion, stationary NPC breathing/gestures, protest board and lettering move together. Existing imported character uses idle/walk/run/jump, procedural fallback for special actions. This candidate uses procedural fallback during work strokes; check visual transitions and mobile FPS before merge. Meshy list_tasks animation returned zero; existing rig source not verified. No newly generated skeletal clips or extra spending. Next audit hit reaction, landing, recovery, death, construction/crafting and machine motion; check actual rig provenance, reuse compatible clips, seek explicit credit approval if needed, and verify import transfer before generation. Do not duplicate BW-30 or overwrite roof/placard work.

## BW-28B — Modular Build integration
Version 0.14.6-hud6.3 Modular Build. Integrated tested candidate 7113d1bb7e23ebceabb3422bbe5fb3ca2a341621. 918 focused assertions, actual GLB parser checks, full-game Chromium WebGL boot at simulated mobile viewport with both real textures, 36 browser placement and collision assertions (all four doorway rotations), run 50048305057 succeeded. New buildable brick walls and open doorways, existing eligible walls rendered with actual brick/timber meshes in a single cached scenery atlas. Matching doorway geometry is deterministic and passable; rejected AI doorway not used. Existing floor/roof systems, special cabin/validated shell gates, player tools, saves and prices for old recipes retained. New masonry costs stone 4 (brick wall) and stone 3 + wood 1 (doorway). No additional credits spent. Physical phone and broader regression outstanding; BW-27A and BW-30 remain separate.

Deployment verified for 0.15.2 at 3afbee2ff1ee92aedc3c15611b76cab39fc683cf; Pages run 50085033615 succeeded, and the public game loader matched the tested build. No physical handsets tested.

BW-31 deployment verified for 0.15.3 at 595deebbcd5df0500da71f975d5fdd36720e7f4a: the public launcher and game loader match the tested build.

BW-32 | DEPLOYED | 0.15.4 at 7aa7a0d9b6787d6d1a332515c4dbd7f3e23bd234. Public game matches tested loader. Phone-sized touch and desktop jump/roof trajectories matched the baseline exactly. All logic and browser regressions passed (guide retested in isolation after a parallel-run timing failure). No asset spend. Next: NPC motion and a bounded starting-area graphics pass.

BW-34 | DEPLOYED | 0.15.6 426c10a1bcdd7624bbc40bf4c551c28908cafce5. Public game and launcher matched tested bytes. Real WebGL verified the current rig during touch salvage, neon colours, explicit supplies/caches, auto plain bands and save/reload. Missions 1–10 (including tapped Workshop parts), construction, roof actions and tutorial passed. No paid assets or handset testing.

BW-39 | REVIEW-READY (source-only, NOT deployed) | ai/chatgpt/bw-39-surface-lighting: source 91f4411db82c972e659a2d38be68cba727961188, test 990298b9218a0a061e4ea7e4af0050a43a45d285. Surface-only directional ground shadow and warm vertical lamp pools; original Meshy shader byte-identical. Four render-only edits verified by reversing diff against base 5aa559f188c6d175c3071c2e685cdfcf530f66df. Isolated EGL/GLES2 compile/link and pixel probe of added GLSL passed; Chromium WebGL unavailable, GitHub clone DNS failed, no assembled game, mobile frame time, full regression or Pages deployment tested. Preserve BW-40; reconcile current main, rebuild and run full browser tests before release. Grok reviews patch and plans NPC grounding; all other graphics slices pending. No assets, save changes or spend.

BW-39R | REVIEW-READY (source-only; NOT deployed) | ai/chatgpt/bw-39-reviewed-lighting | base 4115de8a6f88abf52d0d210bc9cdc09eaef4e19c (0.15.12), source 191f017d6fa3835f1e3f83be2ed8cc9378d7d9de; test tip 992943712444d25c3e65bfd7e26a4b6c2a783625. Recovered BW-39 without reverting BW-40–44. Grok R1–R4: anchor/compile fallback, explicit surface/visible body eligibility excludes interiors, supported roofs, grip, planner and pool, attached shadow ellipse, bounded offset math. Original Meshy fragment exact. 16 source helper/isolation checks passed on actual fetched code, isolated Mesa EGL/GLES2 compiled/linked revised GLSL and 15 pixel assertions passed. No full game build/WebGL, mobile frame time or Pages test; Chromium context unavailable. R5 remains required. NPC grounding accepted as separate subsequent slice (not implemented). No spending or saves changed.

BW-46 | REVIEW-READY (source-only, NOT deployed) | ai/chatgpt/bw-46-hit-recovery | base 7030659e4ce9d22650d3cde0d41c6460f53b8830; source 7b1bc5772db4c2a9373fa37a28c6969cb8c7889b, test 2ec72fe2c70cdee7abcc48b81bbfdcfd94f1e315. Existing rig squash channel: guard-window/HP loss detection, single .48 s recoil at .08–.12 amplitude, subtle capped hazard strain. Reset/suppress in grab, flight, charge, pools, planner, defeat and healing; unchanged when no effect. 24 focused assertions executed against retrieved source helpers; exact reversal of three source edits restores base. Full assembly, WebGL, actual combat traces, visual and mobile timing checks pending; procedural fallback unchanged. Preserve BW-45 NPC shadows and integrate from latest main only after regression. No spending/assets/saves changes. GROK-GFX-04 gesture design queued separately; do not repeat shipped BW-39R lamp work.

BW-47 / GPT-02 | REVIEW-READY R2 (source-only, NOT deployed) | ai/chatgpt/bw-47-locomotion. Original source c9046971b3456f7ce23f9fef193afeb2765e0f80 and tests aed1be834b372ae43a827464ebb62b6ab553a1e4; threshold correction e60ddef9cbba0c1acb83f3d917d62ce9eb1442cd and expanded tests 292d6c6729088cc0e6107e1e94905122d3b304e7 supersede R1. Idle/walk thresholds .36/.44 settle alternating 0/.55 speed after walking to idle in .30–.40 s at six simulated frame rates 12.5–120 Hz; no subsequent flicker, sustained .55 still walks. Tradeoff: extremely slow motion below .44 can use idle pose. All 222 focused assertions passed against the actual candidate and its exact two-anchor application to latest v0.15.15 main 56c3b33492d7339d1bbb783f249eb39f1b241257; reversing edits restores latest source exactly, preserving BW-46. Grok QA-01 independent review and real assembled browser gait/motion/save/timing checks remain mandatory. No alternate build or release; no spend. Reuse minimal patch only, not old source. Previous status branch c21aa0c07941148e3223110084a1efdf0e4d6d62 rejected by concurrency guard, superseded by this record.

BW-47 / GPT-02 | REVIEW-READY R3 (source-only, NOT deployed) | Existing ai/chatgpt/bw-47-locomotion extended by 9983902278856c9d218d7fb98834193ca55e329a (QA-01 two-sample min velocity filter, consecutive-zero snap, nonfinite guard) and d05784510e49325b1afed3ac2a764c17a9aaff51 (tests). Retained R2 .36/.44 hysteresis instead of proposed .5/.6 to preserve sustained .55 movement. Larger modeled 0/1.05 at 30 Hz and 0/1.50 at 20 Hz, plus 12.5–120 Hz pulse scenarios from idle/walk/run settle in <=.34 s without subsequent flicker; NaN recovers. 259 focused actual-source helper checks passed on candidate and two-anchor application to 450aa2dd1d8909b4abb74365acef3bbf95a85dde; reversing restores exact latest source, including BW-46. Grok's 39/39 results apply to his suggested patch on R1, not this R3; request independent R3 recheck and full browser trace/timing gate. No new generated build, release, spending or save changes. GROK-QA-02 PASS (agent reports 101/101 against shipped BW-46; no action). QA-04 lash overlay design pending separate GPT-03; shoulder seam/fold-over and reach constraints require validation before integration.

BW-50 / GPT-10 | REVIEW-READY (source-only, NOT deployed) | ai/chatgpt/bw-50-uniform-cache, base 68c69e8cc8a1ab2f0fce82e62e6c5823a788be3d, source 7e73223c54f0cc071a92830e909941462d133ede, test 0343b517ef34835f1fe7e850fbaf8a9852bdcd7a. QA-09 four exact reversible edits: read eight shared world uniforms once per Meshy render window, cache locations, live fallback outside window, finally clear. Extracted actual helper/forwarding mock-GL regression passed 30 frames x 37 draws; identical forwarded values/order, 296 to 8 reads/frame, eight total lookups, exception cleanup. No actual browser pixel/timing proof yet; require paired current-release pixel hashes, dialogue frames, changing grid/encounter uniforms, scene timing and full regression. Current main source identical to base. No tutorial, assets, gameplay or save edits. BW-49 already ships QA-08 vertex precision and BW-47 R3; do not repeat. GPT-05 atlas corrections remain next separate slice. DOT-04A active. Grok reports starting BW-TUT-01 on ai/grok/bw-tut-guided-training; acknowledgement received via owner-provided message, branch/implementation not yet verified. No spend.

BW-51 / GPT-05 | REVIEW-READY, NOT DEPLOYED | ai/chatgpt/bw-51-wall-atlas, base 0d6c7424607a1624f644e1dbde90e251d915abd2; source b2acc503caeffe1af4619f216ca5382e015df86e, tests c79eaf9127b308b0bdf9629e1597d51e66c916dc. QA-07 S1/S2/S5/S6 implemented: texel-centred UV bounds, 2px gutters incl corners, isotropic doorway planar scale, continuous front-edge reveal UV. Four exact edits reversible. 2765 focused assertions executed on actual UV/door/segment helpers with mock canvas; all four rotations and three damage states, no doorway opening vertices, gutter copy bounds/coverage. Initial stub fixture failed strict floating-point bounds, corrected test uses real segments and tolerance. Actual canvas/WebGL pixels, seam appearance, texture fallback and timing untested. Main render.js unchanged from base. No mips (defer quality-tier and wider gutters), PBR, asset, collision, save or tutorial changes. Dot: use completed DOT-04A release gate to test BW-50 and BW-51 as separate scoped candidates with matched pixel/timing comparisons; do not conflate expected wall appearance changes with cache-only exact-pixel gate. Preserve Grok PR #10. No spend.
