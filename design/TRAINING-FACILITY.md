# BW-TUT-02 — Training facility shell, objective engine and guidance UI

Part of BW-TUT-PLAN-r1 (design/GUIDED-TRAINING.md), built on the BW-TUT-01 isolation layer (design/TRAINING-ISOLATION.md).
BW-TUT-02 delivers the facility, the single data-driven objective engine and the guidance HUD. The bays hold an
orientation course (look, walk, map, bounce, route-finding through every bay). Each bay's full mechanic lessons
(movement/bands, traversal, survival, gathering, building, stations, underground, power, industry, finale) are
BW-TUT-03..12 and plug into the same engine as more steps.

## Modules (inlined by assemble.py at the single `@@TRAINING_FACILITY_JS@@` hook, right after `@@TRAINING_JS@@`)
| File | Role |
|---|---|
| `tutorial/objectives.js` | Pure engine (no DOM, no storage): `BW_TUT_COURSE` schema, `bwTutValidateCourse`, `bwTutCreateEngine` |
| `tutorial/facility.js` | Six-bay layout, colliders, anchors, routing, scenery, map plot, lifecycle hooks, player actions |
| `tutorial/guidance.js` | HUD (objective card, checklist, arrow, pulse/edge cue, real-button glow, hint), title/game-menu Training buttons, options sheet |

## Facility (physically and logically separate)
- Coordinate block x −9..9, z 380..464: more than 240 m beyond the surface (z ≤ 138) and more than 155 m beyond the dungeon (z ≤ 224). Both gaps are larger than the 125 m camera far plane, so no main-world geometry can render.
- Six 14 m bays in order: 1 Containment, 2 Traversal, 3 Hazard & Combat, 4 Workshop, 5 Construction & Underground, 6 Industrial Lab. Each divider has one 3.4 m striped door, alternating sides so routes go around walls. Each bay has a deterministic spawn/checkpoint and frozen data (`BW_FAC*`).
- Small, typeof-guarded source.html hooks are active only while `bwTraining.active`: `limits()`, `blocked()`, `region()` ('Training Facility'), `renderSurvival()` (facility scenery instead of the world), scenery cache key, `update()` (`bwTrainingTick`), and `plotMap()` (bounds and drawing). Outside training every hook is a no-op.
- Real renderer (`box`/`ring`/`oriented`), real player physics and movement, and `blocked()` collision. Any escape to a non-facility coordinate (for example the R safe-area reset, or Play Again before a training save exists) respawns the player at the current bay checkpoint. Indoor daylight is fixed, but only in the training world.
- Bay 3 uses a real deep OZ-13 pool with stepping stones and Grab/Climb escape (BW-TUT-05). Liquid damages; stones and banks are dry footing.

## Objective engine
- Step schema: `id`, bay (from phase), `title`, short `text` (touch) / `keys` (keyboard) for ages 7–11, `requires` (implicitly the previous step), `target` (`spot` anchor or `ui` real button ids), `success` (`look` camera-turn result, `reach` radius, `event` such as `map-open` / `jump`), and a `hints` ladder with increasing training-clock delays (the last hint offers Skip). Phase = bay checkpoint.
- Only the active step can complete. Wrong, repeated or out-of-order events are ignored and counted (idempotent). Each tick is bounded (dt ≤ 0.5 s).
- Lifecycle: start, advance, complete step/phase/course, Skip step (skipping into a new bay moves the player to that bay's checkpoint), Skip training (to Blackwater, resumes the game), Replay bay, Replay training, Restart (explicit erase via `bwResetTraining`), and Leave. Leave keeps progress by default and has a separate discard option. It returns to the title if training was entered from the title, and resumes the running game if entered from the game menu. No inventory transfer.
- Persistence: `bwTrainingTag()` adds `tutorial:{v,course,status,step,done,skipped,checkpoint}` to training payloads only. Main payloads stay byte-identical. Step and phase completion call `saveWorld()`, which writes to the training key.
- Restore never throws. A corrupt tutorial field gives a fresh course (`corrupt`). An unknown course id gives a fresh course (`course`). Unknown or non-string step ids are dropped (`ids`/`step`) and the engine resumes at the first unfinished step. Completed status with missing steps is flagged (`status`). A corrupt whole payload is still caught by the BW-TUT-01 validator, which gives a clean session.

## Guidance UI
- Objective card (bay badge, bay name, step x of y, total, dot progress ●◉○, large instruction), expandable checklist (✓ ▶ ↷ ○ icons plus text), direction arrow (rotates toward the next route waypoint), on-target pulse with a ★ label, or an edge arrow when the target is off screen, real-button glow for UI objectives (MAP, or the minimap in Simple mode), and hint text (automatic escalation plus a 💡 HINT button).
- In-world: a gold floor ring plus a beacon on the exact target, and yellow floor chevrons routed through the doors. These are scenery and are rebuilt when the step changes, so stale markers are removed. Minimap and full map show the facility, bays, doors, a gold goal and a dashed route. Pins work in the 'Training Facility' region.
- Controls: TRAINING on the title screen, "Training facility / Training options" in the game menu, and HINT / SKIP / ☰ MENU on the card. The menu sheet (pauses play) offers Leave (keep), Replay bay, Replay training, Skip training, Restart (confirm), Leave and erase (confirm), and Back.
- Accessibility: every target is ≥ 44 px; information is shown as icon plus text plus colour; there is one slow pulse, which is disabled under `prefers-reduced-motion`; no strobing. The card ignores pointer events except its buttons and stays clear of the stick, action buttons, health, menu and minimap at 390×844 and 844×390 (browser-checked). In training the mission tracker, zone text and keyboard hint strip are hidden.
- DOM updates are bounded: text re-renders only when the engine version changes, and positions refresh at most every 50 ms.

## Evidence
- `node tests/bw_tut_02_engine.js` covers static wiring, the six bays, bounds, door gaps, 72 walkable spawn→anchor routes, zero main-map leakage (parsed far plane and bounds), schema validation (positive and negative), state machine (wrong, double and out-of-order events, hints, skip, replay, restart, completion), restore and corrupt recovery, and integrated verbatim save/load flows proving survival and sandbox are byte-identical.
- `tests/bw_tut_02_browser.cjs` runs on the real assembled build at 390×844 and 844×390. It enters through the real TRAINING button, checks the HUD layout, advances real objectives (keyboard walk, MAP/minimap tap, Space bounce), then covers hint, skip, replay, the menu sheet, checkpoint resume, corrupt step recovery, restart, leave+erase, and game-menu entry/exit. It finishes with byte-identical saves, 0 page errors and 0 console errors, and saves screenshots.

## Known limits / next
- Headless Chrome did not deliver the canvas drag for the look step, so the browser test falls back to a yaw sweep and says so. Keyboard, MAP and bounce use real input.
- No physical-handset claim. A 360×640 layout check and performance median/p95 versus baseline are planned with the BW-TUT-03+ browser runs.
- BW-TUT-03 (Awakening) adds movement/camera/run/pickup/heal lessons to Bay 1 as engine steps.
