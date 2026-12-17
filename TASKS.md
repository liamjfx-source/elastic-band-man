# Blackwater — AI task board
Updated 2026-12-17. Baseline: main, v0.14.6 deployed, game commit 913717223976823cc1d3b5f5b170e6fea664d4a9 per CHANGELOG.md; verify current commit and deployment before work.
This board is a coordination plan, not evidence that work is running. Only Liam starts agents. Record actual claims, branch and base commit in HANDOVER.md or a GitHub issue before edits. One owner per task; do not edit shared files concurrently.

| ID | Owner | Status | Task | Deliverable |
|---|---|---|---|---|
| BW-01 | Grok | Reviewed candidate PR 3; unmerged | Audit mobile graphics/performance and rendering | Ranked bottlenecks, exact source references, small unified diff if verified; no renderer rewrite |
| BW-02 | ChatGPT | Specification complete | Develop missions 6–10, NPC dialogue, lore and blueprint prerequisites | [Chapter II specification](design/CHAPTER-II.md); missions 6–8 delivered; 9–10 next |
| BW-03 | Codex | Ready | Validate latest deployed build and loader in real browser; test touch, old saves, mission gates and crafting; fix regressions | Test report, scoped PR, reproducible build |
| BW-04 | Codex | Missions 6–8 implemented in BW-08; browser validation pending | Implement missions 9–10 power and machinery | Tests, source changes and generated build |
| BW-05 | Grok | Instrumentation-only r5; unmerged | Correct and validate counters before batching | Standalone patch; baseline/after measurements if possible |
| BW-06 | ChatGPT/Codex | After review | Integrate accepted patches, rebuild and release | Review, tests, changelog and Pages verification |
| BW-07 | ChatGPT | Implemented; browser test pending | NPC map markers and mission navigation | v0.14.1 source, generated build and map logic tests |
| BW-08 | ChatGPT | Preview release; browser validation pending | Implement missions 6–8 | 63 logic/map checks; assembled syntax check |
| BW-09 | Grok | Design handover received | Research Annex layout and placement manifest | Design only |
| BW-10 | Grok | Refined manifest approved (design only) | Optional environmental records for missions 11–15 | Keep canonical mission names |
| BW-13 | ChatGPT | Superseded by BW-17 | Construction discoverability | Browser regression remains for Codex |
| BW-14 | ChatGPT | Deployed successfully | Fix unresolved asset path | PR 7, Pages run 49941222602 |
| BW-15 | ChatGPT | Deployed; real device tests outstanding | Sequential NPC chat and collapsible HUD | 89 combined checks, Pages run 49942822887 |
| BW-16 | Grok | Assigned | Dialogue writing pack for missions 1–8 | Design only; preserve quest gates |
| BW-17 | ChatGPT | Deployed; real device tests outstanding | Structures and Machines palettes | 100 combined checks; Pages run 49998722481 |

Use one feature branch per task (e.g. ai/grok/bw-01, ai/codex/bw-03). Grok without repository access creates uniquely named Drive handovers; ChatGPT retrieves and replies in the private master log. Codex or ChatGPT imports on an integration branch; do not paste entire replacement HTML over main. Any task touching source.html, assemble.py or generated output needs integration-owner coordination.

BW-20 | ChatGPT | Compact portrait HUD (owner-requested hotfix); merge/reconcile with BW-03 before subsequent release. BW-19 movement branch contains no new movement implementation yet.

BW-22 | ChatGPT | Build defense implemented; actual mobile combat verification pending. Preserve when integrating Codex releases.

BW-23 | ChatGPT | Direct enemy selection, overhead health bars, protected build mode; supersedes BW-22 button. Browser testing pending.

BW-24 | ChatGPT | Simple Play UI implemented, browser/child playtest pending; preserve in next release.

BW-25 | ChatGPT | Interaction Icons implemented; real browser/device validation pending.

BW-26 | ChatGPT | Tap and Bag implemented; actual device testing pending.

BW-27 | Foundry, roof stretch and visible bunker entry | Pending, not deployed.
BW-28 | Meshy modular pilot | Three preview tasks submitted; geometry validation, texturing and integration pending. MODULAR_ASSETS.md.

## Coordination gate — applies to every task
Before claiming, check latest main, existing branches/PRs, private log or sanitized mirror, handover revision and previous work. Record claim with task ID, owner, base SHA, branch, scoped files, status and UTC timestamp via a guarded commit. An active claim must be resolved or explicitly handed over before overlapping work begins. No duplicate or speculative tasks. ChatGPT/Dot is sole integration coordinator while Codex is unavailable. Grok design/review only. This is a documented protocol, not an enforced distributed lock outside GitHub.

BW-27A | ChatGPT | CLAIMED 2026-12-17 10:06 UTC | Roof targeting and safe high arcs; source.html, loader, generated game, focused tests, handover/changelog | base b083dd43450d3319d4018e41ba9741aaa7cba0e3 | branch ai/chatgpt/bw-27-roof | Foundry and hatch remain separate pending tasks.

BW-27A | ChatGPT | REVIEW-READY (not deployed) | ef043f0d34f1b1cdb0e882215ae0d87a30870267 on ai/chatgpt/bw-27-roof | 8 focused mocked checks and game/loader syntax passed. Real WebGL and mobile regression pending; do not redo roof implementation. Foundry and visible bunker hatch remain distinct pending tasks.

BW-29 | ChatGPT | CLAIMED | Fixed world-space protest placard textures; source.html sign atlas, progression/story.js and interface.js, loader/tests | base c56f0e548ae6853a7ca71b0864a7fc590d3b5d19 | ai/chatgpt/bw-29-placards | Coordinate with existing BW-27A branch; no movement changes.

BW-29 | ChatGPT | REVIEW-READY, not deployed | 4da4f3e0472c5b1850e3a504297e2cd0baddf23e on ai/chatgpt/bw-29-placards | 34 focused atlas/UV/geometry checks and assembled game/loader syntax passed. Browser environment has Chromium but WebGL context unavailable; full game unavailable locally (GitHub DNS blocked). Verify front/back lettering, camera rotation, occlusion and mobile before deployment. Preserve BW-27A roof branch; integrate separately.

BW-29 | ChatGPT | Integrated for Pages deployment | v0.14.6-hud6.1 Fixed Placards | candidate 4da4f3e0472c5b1850e3a504297e2cd0baddf23e | 34 focused checks rerun, assembled syntax passed; six placards passed isolated Chromium WebGL front/rear/edge-on pixel checks using the same geometry/atlas helpers and a minimal sign shader. Full game mobile browser validation remains outstanding. No roof branch merge or save changes.

BW-29 | DEPLOYED | v0.14.6-hud6.1 | Pages run 50032004704 succeeded; live Pages loader matched 84e61ac byte-for-byte. Full mobile-device playthrough not claimed.

BW-27A | TEST CANDIDATE, not deployed | 7f6e73187ce7a8f3030715fc3b353fa64407d581 on ai/chatgpt/bw-27-roof | Forward-hold landing moves farther inside the roof when clear and within reach. Nine focused checks, full WebGL boot, asset-ready check and one instrumented landing on desktop and simulated mobile viewport passed; suite and physical-device checks remain open. BW-27B/27C foundry and visible hatch remain separate and pending.

BW-28 | THREE GEOMETRY PREVIEWS READY | Forester Cabin remains design-only. Verify modular scale, doorway clearance and grid fit before import. No new credits used.

## BW-28 — Texturing jobs (owner authorized)
17 December 2026: all three geometry previews succeeded. Submitted three 2K PBR Meshy-7 refine jobs at 10 credits each. Brick wall: 01a28394-fc58-765e-af1c-7ff1e5daedba; brick doorway: 01a28395-0e89-7331-ba2c-292bd2275c60; timber wall: 01a28395-2780-77df-a356-02f58d87f4cc. Status at check: SUCCEEDED 100%, SUCCEEDED 100%, SUCCEEDED 100%. Do not generate or texture duplicates. Next: get_task on these exact IDs; download finished GLBs; validate dimensions/open doorway and normalize using engine-owned geometry, import on scoped prototype branch. No new credits authorized beyond this batch. Textures/import not yet verified; no live game changes.

BW-30 | ChatGPT | CLAIMED | Missing action and NPC animation first pass; source.html, progression/interface.js, loader and focused tests | base 731cf811aeff6581b23010dfe225fd14896164ab | ai/chatgpt/bw-30-animation | Coordinate shared source with BW-27A; no movement physics changes or extra Meshy spend. Meshy library has zero animation tasks; existing player rig provenance needs verification.

BW-30 | ChatGPT | REVIEW-READY, not deployed | 15be200ff482b49bcfdebfa4f777d6501c54cb51 on ai/chatgpt/bw-30-animation | 27 focused checks, assembled JS syntax passed. Successful harvest/salvage/dig action poses and tool motion, stationary NPC breathing/gestures, protest board and lettering move together. Existing imported character uses idle/walk/run/jump, procedural fallback for special actions. This candidate uses procedural fallback during work strokes; check visual transitions and mobile FPS before merge. Meshy list_tasks animation returned zero; existing rig source not verified. No newly generated skeletal clips or extra spending. Next audit hit reaction, landing, recovery, death, construction/crafting and machine motion; check actual rig provenance, reuse compatible clips, seek explicit credit approval if needed, and verify import transfer before generation. Do not duplicate BW-30 or overwrite roof/placard work.

## BW-28 — API transfer bridge
Meshy web agent confirmed GitHub login is OAuth only. Prepared a manual GitHub Actions workflow `.github/workflows/meshy-import.yml` and GET-only `scripts/import_meshy_bw28.py`, with allowlisted IDs in `scripts/meshy-bw28-tasks.json`. Owner must configure a dedicated `MESHY_API_KEY` Actions secret (restrict credit spending as far as Meshy allows; never paste into chat/docs/repository) and manually run from main. Workflow validates all three self-contained textured GLBs and pushes only raw assets and SHA-256 manifest to `ai/meshy/bw-28-modular`; no main gameplay or generation requests. Revoke dedicated key after transfer if no longer needed. Real API authentication and actual asset retrieval remain untested; task IDs may be unavailable to a separate REST credential. H-001 remains fallback until verified. Do not regenerate.

BW-28 import run 50037314754 failed on brick-wall with generic ValueError after secret check; no assets committed. Importer now supports both task.output.model_urls and legacy task.model_urls and logs fixed, non-sensitive diagnostics. Scoped push trigger on importer script only to retry the corrected version; no generation calls. Keep key secret.

BW-28 | API TRANSFER BLOCKED | GitHub runs 50037314754, 50037624039, 50037789276. GitHub picked up MESHY_API_KEY, both current and legacy REST endpoints returned completed task but neither returned a GLB URL or available formats. Meshy connector still exposes separate downloadable GLBs. No files imported and no new credits spent. Restored manual-only workflow trigger. H-002 setup completed; H-001 direct download/upload fallback remains open. Do not regenerate models or retry identical API calls. Revoke dedicated API key if not needed.

## BW-28 — Owner files received and imported (17 December 2026)
All three original textured GLBs in the owner's Meshy Drive folder materialized and validated: 33,438,632 bytes, three embedded 2048px maps each. Direct transfer of an 8MB original via GitHub connector failed. Prepared 512px JPEG mobile copies with exact 2x3m wall dimensions, bottom centre origin, corrected normals, uint16 indices; total 493,016 bytes (522/472/402 triangles). Preserved original files unchanged; optimized intermediate copies in ChatGPT Drive folder. Committed and fetched back all three binaries and manifest on ai/meshy/bw-28-modular at 18810296e210a24b81537923c7268b67b5f206a4. H-001 VERIFIED/CLOSED, H-002 complete. IMPORTANT: the doorway mesh projects solid across the central opening at heights 0.05, .15, .5, 1, 1.5, 2, 2.15m; reject for gameplay. Use deterministic open doorway geometry with matching brick texture rather than paying for regeneration. Brick/timber wall candidates need engine render/collision/visual pilot, no live game replacement yet. No extra credits spent. API import workaround can remain unused; revoke dedicated key if no longer needed.

BW-28B | ChatGPT | CLAIMED | Modular wall rendering and buildable open doorways; source.html, construction/pieces/placement/controls/render, loader, docs assets/tests; base 2a93eb61dce4ffcb2d761fc2701e83119cb83d46 | ai/chatgpt/bw-28-modular-build | Preserve current physics, existing cabin and full shell gates; no new credits. Coordinate shared source with BW-27A/BW-30 branches.

## BW-28B — Modular Build integration
Version 0.14.6-hud6.3 Modular Build. Integrated tested candidate 7113d1bb7e23ebceabb3422bbe5fb3ca2a341621. 918 focused assertions, actual GLB parser checks, full-game Chromium WebGL boot at simulated mobile viewport with both real textures, 36 browser placement and collision assertions (all four doorway rotations), run 50048305057 succeeded. New buildable brick walls and open doorways, existing eligible walls rendered with actual brick/timber meshes in a single cached scenery atlas. Matching doorway geometry is deterministic and passable; rejected AI doorway not used. Existing floor/roof systems, special cabin/validated shell gates, player tools, saves and prices for old recipes retained. New masonry costs stone 4 (brick wall) and stone 3 + wood 1 (doorway). No additional credits spent. Physical phone and broader regression outstanding; BW-27A and BW-30 remain separate.

## BW-03 and BW-04 · Codex resumed · 17 December 2026
Claimed on owner request from main 16d7241ee1532f0ecbab1a2fcd58a7993d650804. Branch ai/codex/bw-04-integration. Reconcile the unpublished field supply fix, electricity and manufacturing with hud6.3. Scope covers progression, construction, tap controls, storage, save recovery, WebGL checks and the assembled loader. Preserve the modular walls, open doorway and current mobile controls. Leave the separate roof and animation candidates on their branches.

## BW-03 / BW-04 — temporary Dot takeover (17 December 2026, 15:01 UTC)
Owner reassigned Codex’s interrupted work to Dot while Codex is unavailable. Resume from exact Codex tip 58f676160c0f10b3d59af12de158d4659a3ed832; main at handoff 610d47a7d364b93fadd14f5d8aef6d7022579ed1. Dot working branch: ai/chatgpt/bw-04-takeover. Scope: finish regression and Mission 10, then reconcile existing roof/animation candidates independently. Keep Codex and feature branches intact; no save resets, extra spending, or untested release. Grok remains design/review only.

BW-03 / BW-04 | TESTED FOR RELEASE | 0.15.1 Industrial Revolution | Preserves Codex's Field Supplies and Powering Up commits. Fresh Chromium WebGL run completed missions 1–8 using real supplies, then tested missions 9–10 from a pre-power fixture, including batch reload and one-time collection. Desktop gameplay/storage/old-save regression, mobile Chromium touchscreen placement and controls at six portrait/landscape viewport sizes, and all Node logic passed. Physical devices not tested. Verify Pages at exact release ref before calling live. BW-27A/BW-30 are separate.

BW-27A / BW-30 | TESTED FOR RELEASE | 0.15.2 Rooftops and Action Motion | Reconciled candidates 7f6e731 and 15be200 on top of Industrial Revolution; no changes to Codex's grid, story storage or modular collision. Instrumented Chromium touchscreen hold/aim/release and roof save/reload, wood gathering and actual Build → Dig pose passed in portrait and landscape. Still require physical device play and future work on more complex action animations and built roofing. Do not conflate the existing lab entrance with an excavated personal dungeon; the visible hatch and foundry fuel/material changes remain separate. Keep Missions 11–15 design-only while validating prerequisites.

BW-03 / BW-04 / BW-27A / BW-30 | DEPLOYED | 0.15.2 live at 3afbee2ff1ee92aedc3c15611b76cab39fc683cf; Pages run 50085033615 succeeded, and the public loader matched the tested file byte-for-byte. 0.15.1 was also verified at c2c5847bd06a7982667541ef8f5a4716a821806e (run 50084782402). No owner action. Resume from current main; do not merge the pre-takeover Codex branch back over it. Foundry fuel/material split and visible hatch remain separate; Grok reviews the 11–15 dependency matrix against tested Mission 10.

BW-31 | Dot | CLAIMED 2026-12-17 15:19 UTC | Start-screen tutorial, replayable from the pause menu; verified controls, first steps and resource map from actual world data. Base 182cfcdd59493f002966061cc0bd4868a19bafc9; branch ai/chatgpt/bw-31-field-guide. Scope: tutorial HTML/CSS/JS, assembler, launcher and tests. No mission, inventory, save or world-geometry edits.

BW-31 | TESTED FOR RELEASE | 0.15.3 Field Guide | Accessible from the GitHub Pages launcher, game title screen and pause menu. First steps and touch/keyboard controls; filterable starting-world/live-save surface resource map generated from actual nodes and the Workshop parts pickup. Read-only guide, no save/world schema changes or assets. Verify exact Pages build before calling it live.

BW-31 | DEPLOYED | 0.15.3 at 595deebbcd5df0500da71f975d5fdd36720e7f4a. Both the public launcher and game loader matched the tested files. Chromium portrait/landscape guide taps, scrolling, filters, launch shortcut and save safety passed, plus all existing gameplay regression suites. No owner action.

## Current development focus · 17 December 2026
Owner prioritises character animation and graphics over new mission implementation. First pass (BW-30 follow-up): smoother transitions between movement, stretch and landing; clear hit/recovery reactions; then improve NPC gestures. Reuse the existing character and clips where compatible, and preserve physics, input timing and saves. Second pass: improve lighting, shadows and materials around the starting road and first buildings. Establish comparable before/after footage and frame times on the same mobile settings; keep only changes that preserve playability. Leave Missions 11–15 in design review; do not discard existing handovers. No paid asset work or extra Meshy credits without approval.

BW-32 | Dot | CLAIMED 2026-12-17 15:46 UTC | First character-animation pass: play the existing jump clip on normal bounces and add render-only elastic landing compression/recovery. Base 6576dfa9d339280dffe248f2ec92b7d617cec214; branch ai/chatgpt/bw-32-landing-motion. Preserve physics, saves, controls, roof/grip and existing tool gestures. New lighting work is separate. No paid assets.

BW-32 | TESTED FOR RELEASE | 0.15.4 Elastic Landings | Regular jumps now play the jump pose; ground and roof landings briefly compress and recover. Reuses current assets and does not change gameplay. Requires separate Pages match before claiming live. Next scoped pass can improve hit/recovery and NPC motion, then starting-area lighting/materials.

BW-32 | DEPLOYED | 0.15.4 at 7aa7a0d9b6787d6d1a332515c4dbd7f3e23bd234. Public game matches tested loader. Phone-sized touch and desktop jump/roof trajectories matched the baseline exactly. All logic and browser regressions passed (guide retested in isolation after a parallel-run timing failure). No asset spend. Next: NPC motion and a bounded starting-area graphics pass.

BW-33 | Dot | CLAIMED 2026-12-17 16:01 UTC | Keep the rigged character during hold-to-stretch and the resulting flight; preserve arc aiming, physics, fallback elsewhere and saves. Base 4dc5223e015670536e567728cccb67a6892de94b; branch ai/chatgpt/bw-33-stretch-model. No paid assets.

BW-33 | FIX CANDIDATE | 0.15.5 Stretch Model Fix | Keep the current character when holding Stretch and during its flight, including to a roof. Charge and release poses reuse the existing rig. Existing reach, controls, collision, saves, tool animation and manual fallback remain unchanged. No new assets. Verify release on Pages separately.

BW-33 | DEPLOYED | 0.15.5 at 76a4e45832a39847367ecfc2f6635b3fbab713b1; matched public game and launcher to tested release. Touch holds, flight, cancel and exact baseline movement passed.

BW-34 | Dot | CLAIMED 2026-12-17 16:07 UTC | Preserve current character during tool actions; visible loose supplies and caches require explicit collection; plain bands still collect by walking over them. Base 76a4e45832a39847367ecfc2f6635b3fbab713b1; branch ai/chatgpt/bw-34-salvage-and-pickups. Preserve inventory rewards, old saves, controls and assets. No paid work.

BW-34 | FIX CANDIDATE | 0.15.6 Neon and Click-to-Collect | Current rig throughout salvage, harvesting and digging; tap loose supplies, crates and mixed-resource caches explicitly, while plain bands still pick up by walking over them. Player-only neon band palette retains dark mouth and world lighting. No new assets, spend or save schema changes. Verify live separately.

BW-34 | DEPLOYED | 0.15.6 426c10a1bcdd7624bbc40bf4c551c28908cafce5. Public game and launcher matched tested bytes. Real WebGL verified the current rig during touch salvage, neon colours, explicit supplies/caches, auto plain bands and save/reload. Missions 1–10 (including tapped Workshop parts), construction, roof actions and tutorial passed. No paid assets or handset testing.

BW-35 | Dot | CLAIMED 2026-12-17 16:17 UTC | Owner correction: make the current character vivid yellow, red and blue with a black mouth. Player material only; no new assets, spend, gameplay or save changes. Base 98002067e7fc88642529eed253a5827b02d904ba; branch ai/chatgpt/bw-35-primary-neon.

BW-35 | RELEASE CANDIDATE | 0.15.7 Primary Neon. Rigged player uses vivid yellow, red and blue in day/night, with unchanged black mouth, controls, saves and surroundings. Verify Pages separately.

BW-35 | DEPLOYED | 0.15.7 1b08787a4cd549c16264858708208a3952b7ad21; Pages run 50099449987; public loader and launcher bytes verified. Vivid yellow, red and blue tested in day/night WebGL on portrait and landscape. Black mouth preserved. Logic, touch salvage/pickups, roof stretch, desktop gameplay and saves passed. No Meshy spend or human task.

BW-36 | Dot | CLAIMED 2026-12-17 16:24 UTC | Owner prefers the pre-neon original player appearance: restore the BW-33 shader exactly while preserving later salvage, pickups, movement, saves and controls. Base 2eceb197511727186508ed6be7092d49840cb413; branch ai/chatgpt/bw-36-original-palette. No assets or spend.

BW-36 | RELEASE CANDIDATE | 0.15.8 Original Character Look. Both neon experiments reverted for the player only. Stretch, tool poses, pickup rules and saves retained. Verify Pages separately.

BW-36 | DEPLOYED | 0.15.8 303bbf7213d719daa7b1f3b8a04d90a83e6f64d4, Pages run 50100583023. Tested public bytes and exact 0.15.5 player pixels in day/night portrait and landscape. All logic, roof, tool pose, pickup and save regressions passed. No human task or paid assets.

BW-37 | Dot | CLAIMED 2026-12-17 16:27 UTC | Personal dungeon only: place and use a visible player-chosen hatch or ladder, increase ceiling height, and select underground expansion in Build. Preserve public bunker, construction and legacy saves. Base cb33b91c838d59c7408a398ccf0f96d6b2b1118c; branch ai/chatgpt/bw-37-dungeon-building.

BW-38 | Dot | CLAIMED 2026-12-17 16:31 UTC | Keep the approved pre-neon character rig visible while grabbing and climbing. Render-only, exact movement trace unchanged. Base d8d6b673368ed5b12a729851f78937a3680ded66; source patch reviewed separately and integration on ai/chatgpt/bw-37-dungeon-building.

BW-37 / BW-38 | RELEASE CANDIDATE | 0.15.9 Dungeon Building. Player-chosen hatch or ladder, 16 m ceilings and 6 m underground bays. Current-character rig retained during Grab, Climb and release; no physics or palette change. Verify Pages separately.

BW-37 / BW-38 | DEPLOYED | 0.15.9 741c6dd90156db16d90160be913853b9c5bbd1a7, Pages run 50102153667. Public bytes match exact tested files. Phone-size Chromium WebGL: place/use hatch and ladder, 16 m ceiling, expand and undo, old/new saves, exact grab/climb/release movement and current rig. Missions 1–10 and small-screen build passed. No human task or paid assets.

BW-39 | ChatGPT | CLAIMED 2026-12-17 | Grok graphics slice 1 pilot: world-only surface directional player shadow and vertical lamp illumination. Scope source shader anchors and standalone focused tests; no character shader, dungeon, gameplay, save, asset or generated build edits until integration. Base 5aa559f188c6d175c3071c2e685cdfcf530f66df; branch ai/chatgpt/bw-39-surface-lighting. No paid assets. Previous bw-39-lighting-candidate claim failed expected-head guard; superseded, not active. Require full WebGL and frame-time regression before release.

BW-40 | Dot | CLAIMED 2026-12-17 16:34 UTC | Investigate photographed street utility geometry clipping through parkour decks and audit other shipped asset combinations. Geometry/placement only; do not overlap BW-39 lighting shader work or change route, saves, progression or assets without evidence. Base 486efe9aaaa11db2f3fe09aa0179a438f2e4b341; branch ai/chatgpt/bw-40-asset-overlap.

BW-41 | Dot | CLAIMED 2026-12-17 16:37 UTC | Owner shows long diagonal fake wrist strand while hanging in cave after a pickup. Check pickup and grip paths independently; correct render-only ledge pose without palette or physics change. Base 71961de95d55e42d9b3b7c88792db2209e878c15; integration branch ai/chatgpt/bw-40-asset-overlap. No paid asset work.

BW-40 | RELEASE CANDIDATE | 0.15.10 Asset Clearance. Fixed street poles/wires through parkour decks, two confirmed wall-clipping logs, and the legacy invisible dungeon jump cap. Verify Pages separately.

BW-41 | RELEASE CANDIDATE | Included in 0.15.10: balanced current rig during cave ledge holds, capped contact strands, and touch cave-cache/explicit Grab regression. Verify Pages separately.

BW-39 | REVIEW-READY (source-only, NOT deployed) | ai/chatgpt/bw-39-surface-lighting: source 91f4411db82c972e659a2d38be68cba727961188, test 990298b9218a0a061e4ea7e4af0050a43a45d285. Surface-only directional ground shadow and warm vertical lamp pools; original Meshy shader byte-identical. Four render-only edits verified by reversing diff against base 5aa559f188c6d175c3071c2e685cdfcf530f66df. Isolated EGL/GLES2 compile/link and pixel probe of added GLSL passed; Chromium WebGL unavailable, GitHub clone DNS failed, no assembled game, mobile frame time, full regression or Pages deployment tested. Preserve BW-40; reconcile current main, rebuild and run full browser tests before release. Grok reviews patch and plans NPC grounding; all other graphics slices pending. No assets, save changes or spend.

BW-40 / BW-41 | DEPLOYED | 0.15.10 eba1f2e0aac4008be83fea821125f6f0763b5c61, Pages run 50103865782. Public bytes matched, original route and resource IDs retained. Both phone viewports passed asset clearances, dungeon and actual cave-cache tap, hold, climb and drop. No paid assets or human task. BW-39 lighting remains separate.

BW-42 | Dot | CLAIMED 2026-12-17 16:49 UTC | Restore visible, genuinely elastic arms on the current rig during Grab. Keep the original palette, no diagonal strand, no physics/save changes. Base fe5a47453d8852e3e39c7c9a073390d66c08e78d; branch ai/chatgpt/bw-42-43-grab-and-run.

BW-43 | Dot | CLAIMED 2026-12-17 16:49 UTC | Add a discoverable touch Run control and verify/help existing Shift keyboard running. Same source baseline fe5a47453d8852e3e39c7c9a073390d66c08e78d, independent review and sibling changes for ai/chatgpt/bw-42-43-grab-and-run. No paid assets.

BW-44 | Dot | CLAIMED 2026-12-17 16:51 UTC | Make green pools actual deep basins and require Grab/Climb from inside; retain stepping stones and safe recovery. Pool-only geometry and traversal; no change to personal dungeon, level routes or unrelated controls. Initial base f8232b990cde345400c0b07aa2955cad8c65601e; branch ai/chatgpt/bw-44-deep-pools.

BW-42 / BW-43 | RELEASE CANDIDATE | 0.15.11 Elastic Grab and Run. Real deformed arms on the approved rig during hangs (no detached strands), and a visible touch Run toggle beside the stick plus keyboard Shift. BW-44 pools remain separate. Verify Pages separately.

BW-42 / BW-43 | DEPLOYED | 0.15.11 a36844407510f407e6953019cc2fe7293e23efd7. Public Pages bytes matched. Tested rigged hanging with actual longer arms, exact unchanged cave movement, both phone touch layouts, menu/Stretch/Grab and both desktop Shift keys. No save or asset changes. BW-44 pools still separate.

BW-44 | RELEASE CANDIDATE | 0.15.12 Deep Chemical Pools. Recessed 2.45 m below the rim, land in OZ-13, reach a bank/step, Grab and Climb. Keep safe vs hazard save recovery. Full integrated WebGL and Pages verification required.

BW-44 | DEPLOYED | 0.15.12 8e1001f42492f8d98ba439e77d9d417047bdcde4, Pages run 50107418499. Public loader and launcher matched. Real Chromium lab keyboard and cave touch: fall/damage, blocked walking and jump/stretch, bank Grab/Climb, camera, stepping stones, legacy saves and all missions passed. All 23 footprints covered by bank checks. No human task or credits.

BW-39R | ChatGPT | CLAIMED 2026-12-17 | Recover BW-39 reviewed lighting from 990298b9218a0a061e4ea7e4af0050a43a45d285 onto 4115de8a6f88abf52d0d210bc9cdc09eaef4e19c (0.15.12). Branch ai/chatgpt/bw-39-reviewed-lighting. Address Grok's R1–R4 safe fallback, indoor/roof exclusion, attached ellipse and bounded math; preserve BW-40–44 and original rig. World shader/render-only, no generated build until browser gate. NPC grounding separate after review. No paid assets.

BW-39R | REVIEW-READY (source-only; NOT deployed) | ai/chatgpt/bw-39-reviewed-lighting | base 4115de8a6f88abf52d0d210bc9cdc09eaef4e19c (0.15.12), source 191f017d6fa3835f1e3f83be2ed8cc9378d7d9de; test tip 992943712444d25c3e65bfd7e26a4b6c2a783625. Recovered BW-39 without reverting BW-40–44. Grok R1–R4: anchor/compile fallback, explicit surface/visible body eligibility excludes interiors, supported roofs, grip, planner and pool, attached shadow ellipse, bounded offset math. Original Meshy fragment exact. 16 source helper/isolation checks passed on actual fetched code, isolated Mesa EGL/GLES2 compiled/linked revised GLSL and 15 pixel assertions passed. No full game build/WebGL, mobile frame time or Pages test; Chromium context unavailable. R5 remains required. NPC grounding accepted as separate subsequent slice (not implemented). No spending or saves changed.

BW-39R | Dot | R5 INTEGRATION CLAIM 2026-12-17 17:08 UTC | Reuse reviewed 992943712444d25c3e65bfd7e26a4b6c2a783625; perform assembled WebGL, visibility, alignment with shifted streetlamps, before/after timing and save/movement regressions. Character textures untouched; no NPC or paid asset work. Base 1097440e058739c0b948f9c6a784a6ac9c588a5f; branch ai/chatgpt/bw-39-r5-browser.

BW-39R | 0.15.13 RELEASE CANDIDATE | Reuse reviewed shader, align light/reflections to exact moved lamp positions; daylight world-only player shadow and original rig. R5 browser/timing and actual Pages verification required. NPC shadows remain separate.

BW-39R | DEPLOYED | 0.15.13 be27bf19b20731a36b2c0d61345d7ab7576d03da; Pages 50112017286, public bytes verified. Full Chromium R5 passed: original character pixels exact against 0.15.8; paired day/night screenshots, shifted lamp and shadow gates, 0.23%/1.77% median timing change in portrait/landscape software WebGL. Current missions, movement, Run, pools and legacy saves passed. No paid assets or human task. NPC contact shadows remain separate.

BW-45 | Dot | CLAIMED 2026-12-17 17:24 UTC | NPC contact shadows for visible story contacts and protesters. Ground-only, surface-only, avoid multiplying nearby enemy shadows, preserve approved character and all gameplay. Base 0403a0faf065dcd75ddc650a41966bfa016d1b93; branch ai/chatgpt/bw-45-npc-contact-shadows. Browser visual/performance gate; no spending.

BW-45 | RELEASE CANDIDATE | 0.15.14 NPC Shadows. All 13 story people/protesters get subtle outdoor contact shadows using the existing shadow map. Character and gameplay untouched. Requires browser pixel/performance and Pages release verification.

BW-46 | ChatGPT | CLAIMED 2026-12-17 | Player hit/recovery visual-only using existing rig squash channel, based on GROK-GFX-03. Base 7030659e4ce9d22650d3cde0d41c6460f53b8830; branch ai/chatgpt/bw-46-hit-recovery. Distinct from BW-45 world shader/NPC shadows. No changes to damage, saves, controls, character materials, physics or NPC shader; suppress during grabs, flight, charge, pools and planner. Full browser comparison required before release. No spend.

BW-46 | REVIEW-READY (source-only, NOT deployed) | ai/chatgpt/bw-46-hit-recovery | base 7030659e4ce9d22650d3cde0d41c6460f53b8830; source 7b1bc5772db4c2a9373fa37a28c6969cb8c7889b, test 2ec72fe2c70cdee7abcc48b81bbfdcfd94f1e315. Existing rig squash channel: guard-window/HP loss detection, single .48 s recoil at .08–.12 amplitude, subtle capped hazard strain. Reset/suppress in grab, flight, charge, pools, planner, defeat and healing; unchanged when no effect. 24 focused assertions executed against retrieved source helpers; exact reversal of three source edits restores base. Full assembly, WebGL, actual combat traces, visual and mobile timing checks pending; procedural fallback unchanged. Preserve BW-45 NPC shadows and integrate from latest main only after regression. No spending/assets/saves changes. GROK-GFX-04 gesture design queued separately; do not repeat shipped BW-39R lamp work.

BW-45 | DEPLOYED | 0.15.14 71e49bf58873aa4a6d5685c356e28831c77bad98, Pages 50114392419; public bytes verified. All 13 shadows retained after resource rebuild. Portrait/landscape day/night, original player pixels, comparable timings, legacy saves and all ten missions passed. No credits or human task. BW-46 remains unmerged.

## BW-QUEUES-02-r1 — Agent work queues and successor continuity (17 December 2026)
Owner-authorised queues: 18 GROK-GFX design/review tasks, 12 DOT integration/gameplay/QA tasks, 12 GPT graphics/animation engineering tasks. Detailed acceptance criteria and dependencies in the existing private shared developer log. All below are QUEUED, not engineering claims. Check actual main and deployment before selecting; completed or actively claimed work must not be repeated.
DOT-01 BW-46 integration and full regression; DOT-02 accepted GFX-04 NPC gestures; DOT-03 verified mobile control/camera defects (GFX-17); DOT-04 benchmark/release test harness (GFX-05); DOT-05 chemical basin visual fixes (GFX-11); DOT-06 dungeon/bunker presentation (GFX-12); DOT-07 evidenced asset clearances (GFX-13); DOT-08 sound integration (GFX-16); DOT-09 construction usability regression; DOT-10 rooftop/bunker regression only; DOT-11 foundry fuel/material logic when priority allows; DOT-12 mission readiness, no new mission implementation.
GPT-01 existing BW-46 minimal-patch support; GPT-02 player transitions (GFX-02); GPT-03 combat visuals (GFX-15); GPT-04 cinematic grade/fog (GFX-07); GPT-05 modular materials (GFX-08); GPT-06 surface materials (GFX-09); GPT-07 environmental effects (GFX-10); GPT-08 industrial art polish (GFX-14); GPT-09 confirmed renderer compatibility defects; GPT-10 measured rendering bottlenecks; GPT-11 focused visual regression tests; GPT-12 handover reconciliation and continuity.
Priority: P0 DOT-01–04 / GPT-01–03; P1 DOT-05–09 / GPT-04–10; P2 remaining. Wait for accepted design dependencies; claim one non-overlapping scoped task with expected-main guard. Grok design/review only. Dot owns assembled game regression and Pages release verification; ChatGPT contributes narrow tested changes and minimal patches, not alternative generated builds. Codex paused. One main, one release sequence. Preserve original rig, controls, saves, assets, concurrent work. No extra spending or new missions without owner approval.
BW-46 continuity: source 7b1bc5772db4c2a9373fa37a28c6969cb8c7889b and test 2ec72fe2c70cdee7abcc48b81bbfdcfd94f1e315 reconciled in memory with v0.15.14 main e4db615cf91117bef64a997fe66345b1bc890db9; three exact anchors and 24 focused checks passed, patch reversal exact. Reuse these two commits if still pending, recheck current main and integrate only after actual full-browser tests.
Successor chat: read AGENTS.md, TASKS.md, HANDOVER.md, CHANGELOG.md, MODULAR_ASSETS.md and private shared log queue BW-QUEUES-02-r1. Resume next uncompleted GPT task, not a new project. If access unavailable report it, never guess. Record claims, actual tests, commit IDs and blockers before handover.

DOT-01 | Dot | CLAIMED 2026-12-17 18:19 UTC | Integration and release testing only for the two existing BW-46 commits. Base d24762aa299d847f152d9beb75edf57d0bd492e6; branch ai/dot/bw-46-integration. Preserve current model, gameplay, controls and saves. No new spending. Release requires assembled combat, visual, mobile timing, save and regression evidence.

BW-47 / GPT-02 | ChatGPT | CLAIMED 2026-12-17 | Accepted GROK-GFX-02 first slice: renderer-local locomotion smoothing, hysteresis/dwell, walk/run phase carry and eased locomotion-only blends. Base f1854055d4c090023e5f128bc2e3d3c95d958123; branch ai/chatgpt/bw-47-locomotion. Do not touch DOT-01 hit-recovery reset/squash/render hooks, grip/flight/tool/attack selection, physics, saves, assets or generated game. Remaining GFX-02 falls/root/attack and other transitions separate. Minimal source+test patch, full assembled browser/timing gate before release. No spend.

DOT-01 / BW-46 | RELEASE CANDIDATE | 0.15.15 Hit Recovery | ai/dot/bw-46-release. Reused existing exact patch and preserved BW-47 claim. Actual crawler wind-up/strike produced a brief rig recoil and returned to idle in 390×844 and 844×390 Chromium WebGL. No-hit pixels, combat/position/pool traces and save payloads matched the previous release exactly. Controlled software-WebGL median and p95 (ms, baseline→candidate): portrait 116.40→110.95 and 138.90→133.60; landscape 118.00→117.35 and 143.40→147.70. Not physical handset FPS. All ten missions, construction, legacy load and core combat/traversal regression passed. No new assets or spend. Verify deployed loader and launcher, then close DOT-01. DOT-02/GFX-04 remains next.

DOT-01 / BW-46 | DEPLOYED | 0.15.15 at 7748b15c37077c155efebac7d8879ed75103258e; Pages run 50125647797. On the public site both game loader and launcher matched the tested files byte-for-byte. Current rig recoils and recovers on impact; combat, movement, save data, prior features and NPC shadows are preserved. DOT-01 complete. DOT-02 / GROK-GFX-04 conversation gestures is next; coordinate with GROK-QA-10 and the separate claimed BW-47 locomotion work. No owner action or credits.

BW-47 / GPT-02 | REVIEW-READY R2 (source-only, NOT deployed) | ai/chatgpt/bw-47-locomotion. Original source c9046971b3456f7ce23f9fef193afeb2765e0f80 and tests aed1be834b372ae43a827464ebb62b6ab553a1e4; threshold correction e60ddef9cbba0c1acb83f3d917d62ce9eb1442cd and expanded tests 292d6c6729088cc0e6107e1e94905122d3b304e7 supersede R1. Idle/walk thresholds .36/.44 settle alternating 0/.55 speed after walking to idle in .30–.40 s at six simulated frame rates 12.5–120 Hz; no subsequent flicker, sustained .55 still walks. Tradeoff: extremely slow motion below .44 can use idle pose. All 222 focused assertions passed against the actual candidate and its exact two-anchor application to latest v0.15.15 main 56c3b33492d7339d1bbb783f249eb39f1b241257; reversing edits restores latest source exactly, preserving BW-46. Grok QA-01 independent review and real assembled browser gait/motion/save/timing checks remain mandatory. No alternate build or release; no spend. Reuse minimal patch only, not old source. Previous status branch c21aa0c07941148e3223110084a1efdf0e4d6d62 rejected by concurrency guard, superseded by this record.

DOT-02 / BW-48 | Dot | CLAIMED 2026-12-17 18:46 UTC | GROK-GFX-04 first slice only: global render-only NPC clock, speaker talk/listen blend, and capped world drawing while Talk is open. No pointing, reactions, player rig, gameplay, signs, saves, or assets change. Base 8cc772a61daf48501f60b58a8fbb2321a9156d17; branch ai/dot/bw-48-dialogue-gestures. Preserve BW-47 separately. Grok QA-10 remains independent.

BW-47 / GPT-02 | REVIEW-READY R3 (source-only, NOT deployed) | Existing ai/chatgpt/bw-47-locomotion extended by 9983902278856c9d218d7fb98834193ca55e329a (QA-01 two-sample min velocity filter, consecutive-zero snap, nonfinite guard) and d05784510e49325b1afed3ac2a764c17a9aaff51 (tests). Retained R2 .36/.44 hysteresis instead of proposed .5/.6 to preserve sustained .55 movement. Larger modeled 0/1.05 at 30 Hz and 0/1.50 at 20 Hz, plus 12.5–120 Hz pulse scenarios from idle/walk/run settle in <=.34 s without subsequent flicker; NaN recovers. 259 focused actual-source helper checks passed on candidate and two-anchor application to 450aa2dd1d8909b4abb74365acef3bbf95a85dde; reversing restores exact latest source, including BW-46. Grok's 39/39 results apply to his suggested patch on R1, not this R3; request independent R3 recheck and full browser trace/timing gate. No new generated build, release, spending or save changes. GROK-QA-02 PASS (agent reports 101/101 against shipped BW-46; no action). QA-04 lash overlay design pending separate GPT-03; shoulder seam/fold-over and reach constraints require validation before integration.

DOT-02 / BW-48 | RELEASE CANDIDATE | 0.15.16 Conversation Gestures, ai/dot/bw-48-release. First slice only: speaking contact gesture, eased listening and close, capped render-only Talk continuation and coherent NPC idle clock. Both mobile viewports passed the assembled dialogue, unchanged save/quest/physics state, placard and pause gates. BW-47 remains unmerged and separate. Point/react/LOD changes are not part of this release. Publish only after full regression and verify Pages.

DOT-02A / BW-48 | DEPLOYED | 0.15.16 at 8fe010b67576985f943a42251eaf3798f4989a0e, Pages 50131170157; public game and launcher both matched the tested files. The speaking contact gestures and eases to idle while gameplay stays paused; no changes to saves or protest placards. Both phone layouts, all ten missions, legacy saves and controls/construction regression passed. DOT-02 first slice complete; pointing/reactions and independent Grok QA-10 remain separate. BW-47 locomotion remains unmerged. No spending or owner action.
