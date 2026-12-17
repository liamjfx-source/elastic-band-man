# BW-TUT-QA-04 — Bay 2 Traversal Acceptance Matrix & QA Specification

- **Task**: `BW-TUT-QA-04` (Independent QA & Design — Scoped under `BW-TEAM-r3` / `BW-DISPATCH-01`)
- **Author**: Grok Bot (Independent QA / Design)
- **Date**: 17 December 2026 (UTC)
- **Baseline `main` SHA**: `446907ccdb4d1d707884bd6f860afa48aa847b52` (public GitHub Pages `0.15.19` Ledge Continuity + Training Awakening)
- **QA Branch**: `ai/grok/bw-tut-qa-04` (source/docs-only; no generated release HTML, no gameplay edits)
- **Frozen Historical PR #10 Head**: `a8f76934945a5f1c967419a69eb4e7c7e336263d` (`ai/grok/bw-tut-guided-training`, preserved as history; local clone `/workspace/blackwater/tut-work-03` has only untracked `dist/`)
- **Applies To**: Incoming `BW-TUT-04` implementation PR (whether delivered on Dot's `cursor/bw-tut-04-2509` or Grok Build's `ai/grok-build/bw-tut-04`)

---

## 1. Current Traversal Mechanics Audit (`source.html` on `main`)

All Stage 04 Bay 2 objectives MUST use real Blackwater traversal mechanics with **no new physics**, preserving existing player rig/materials, BW-53 ledge-release visual continuity (`bwReleaseVisual`), and BW-47/49 animation hooks (`bwLocomotionStep`, `bwLandingShape`, `bwElasticShape`).

### 1.1 Real Controls (Touch & Keyboard)
| Mechanic | Touch (Simple mode) | Touch (Full / Classic mode) | Keyboard / Mouse | Source Function |
|---|---|---|---|---|
| **Bounce / Jump** | Tap `#bounce` (`Jump / Hold to stretch`) or double-tap canvas | Tap `#bounce` (`BOUNCE`) | `Space` | `bounce()` (`p.vy = 7.3`, sets `bwBounceAir = true`) |
| **Stretch Charge & Aim** | Hold `#bounce` (`>= 260 ms`, label changes to `Release`), or press-hold canvas (`>= 550 ms`) and drag to aim | Press-hold `#stretch` button, or press-hold canvas (`>= 550 ms`) | Hold `KeyE` + move mouse (`aimAt(x, y)`) | `begin(x, y)`, `aimAt(x, y)`, `previewStretch()` |
| **Stretch Launch (Release)** | Release `#bounce` or canvas drag | Release `#stretch` or canvas drag | Release `KeyE` | `release()` -> `route()` -> `advanceFlight(dt)` |
| **Grapple / Ledge Grab** | Contextual `Grab` button / tap prompt / `#grapple` | Tap `#grapple` (`GRAB`) | `KeyF` | `grapple()` -> `findGrip()` / `bwRoofGrip()` |
| **Climb / Mantle** | Tap `#bounce` (label `Climb` while `grip` active) | Tap `#bounce` while `grip` active | `Space` while `grip` active | `bounce()` -> `mantle()` (`plan.visualMantle = true`) |
| **Safe Ledge Release / Drop** | Contextual `Let go` / `#grapple` (`DROP`) | Tap `#grapple` (`DROP`) | `KeyF` while `grip` active | `grapple()` -> sets `bwReleaseVisual` (BW-53), clears `grip` |

### 1.2 Reach, Arc & Validation Rules
- **Reach formula**: `maxReach() = form().reach * (0.48 + 0.52 * p.hp / 100)`
  - Stage 0 (`Loose`, `0` bands): `10 m` at 100% HP (`4.8 m` at 0% HP)
  - Stage 1 (`Woven`, `>= 3` bands — granted by Bay 1 `b1-bands`): `17 m` at 100% HP
  - Stage 2 (`Coiled`, `>= 8` bands): `27 m` at 100% HP
  - Stage 3 (`Overbound`, `>= 15` bands or sandbox): `42 m` at 100% HP
- **Charge scaling**: `reach = maxReach() * (0.32 + 0.68 * charge)` where `charge` ramps `0 -> 1` while holding stretch.
- **Arc clearance & failure labels (`route()` / `previewStretch()`)**:
  - `dist < 1` -> `CANCEL` (red arc `[1.6, 0.12, 0.08]`)
  - `outside(X, Z)` -> `OUT OF BOUNDS`
  - Target beyond current `reach` -> `HOLD FOR REACH` (if `charge < 1`) or `MOVE CLOSER` (if `charge >= 1`)
  - Band requirement unmet -> `NEED <N> BANDS • <M> FOUND`
  - Roof landing blocked across heights `[1.45, 2.3, 3.4]` -> `BLOCKED — TRY ANOTHER ROOF EDGE`
  - Standard arc blocked by `bwArcClear(plan)` -> `BLOCKED`
  - Valid landing -> green/lime arc `[1.35, 1.55, 0.85]` + double landing ring + notice `RELEASE · X.X m` / `LATCH · X.X m` / `ROOF LANDING · X.X m`
- **Grapple & Mantle (`findGrip()` / `mantle()`)**:
  - Ledge must satisfy `deck.h > p.y + 0.4`, `distance <= maxReach()`, facing lip (`dx*sx + dz*sz <= 0.15`), clear line to hang point `(X, Y, Z)`.
  - `holdGrip(dt)` pulls player to hang point; once `a.ready === true`, `mantle()` checks 32-step `arcPoint` clearance (if blocked: `CLIMB BLOCKED`), then launches with `plan.visualMantle = true`.
  - Deliberate release (`grapple()` while `grip`) records `bwReleaseVisual = { player: p, at: worldTime, offset }` (BW-53, 0.20s smoothstep decay, zero same-frame pop).

### 1.3 Baseline Integration Hazards Discovered on `main` (`446907c`)
These gaps exist on `main` today (expected, since Stage 04 is not yet implemented) and MUST be addressed cleanly by the `BW-TUT-04` implementer:
1. **`KeyR` Training Escape Hazard (`source.html:4245`)**: Pressing `R` while `bwTraining.active` currently teleports the player to `x = base ? base.x : 0, z = base ? base.z + 2 : 30` (main-world surface, >350 m outside the Training Facility `z: 380..464`)! In training, `KeyR` MUST reset to the active bay checkpoint (`bwFacilitySpawn`) instead of escaping the facility.
2. **Facility Surface Hook Missing in `ground(x, z)` / `walkHeight(x, z, y)`**: `limits()` and `blocked()` route to `bwFacilityOn()`, but `ground(x, z)` only reads main-world `safe[]` and `topAt(x, z)` only reads main-world `platforms`/`structures`. Bay 2 elevated ledges/roofs need a training-scoped surface hook that is a no-op outside training.
3. **Facility Ledge Hook Missing in `findGrip()`**: `findGrip()` currently iterates main-world `platforms` and `plots`. Bay 2 grapple ledges need a training-scoped ledge provider while `bwFacilityOn()` is true, without mutating main-world arrays.
4. **Facility Aim/Target Hook in `aimAt()` / `route()`**: `aimAt()` snaps to `caches` and `bwRoofAim()` scans `structures`. Bay 2 valid landing spots / roof targets need training-scoped aim snapping and visual highlight rings without altering main-world `caches`/`structures`.
5. **Missing `bwTutEvent` Emissions in Traversal Functions**: `objectives.js` already declares `b2-jump` expecting `{ type: 'event', event: 'jump' }`, yet `bounce()`, `release()`, `grapple()`, and `mantle()` in `source.html` do not call `bwTutEvent(...)` yet.
6. **Bay 1 -> Bay 2 Band/Reach Continuity**: Completing `b1-bands` sets `p.bands += 3` (Stage 1 `Woven`, 17 m reach). If a player skips `b1-bands` or jumps directly to Bay 2 via replay/skip, `p.bands` can be `0` (Stage 0 `Loose`, 10 m reach). Bay 2 gaps must either fit safely inside 10 m reach or guarantee practice reach on Bay 2 entry without touching main saves.

---

## 2. Detailed Acceptance Matrix (T01–T26)

Every case below defines **Setup**, **Action**, **Expected Result**, and **Observable Verification**.

### Category A — Bay 1 -> Bay 2 Continuity & Checkpoints

| ID | Case | Setup | Action | Expected Result | Observable Verification |
|---|---|---|---|---|---|
| **T01** | Natural Bay 1 -> Bay 2 transition | Fresh training session; complete Bay 1 steps `b1-look` through `b1-gate` (including `b1-bands`). | Walk through `gate-1` (`x: 4.5, z: 448.4`) into Bay 2 (`z: 436..450`). | Objective advances cleanly to Bay 2 first step; `bwFac.lastBay === 2`; HUD badge updates to `BAY 2`; Bay 1 completion banner (if shown) offers Continue to Bay 2 or Exit without losing progress. | `bwFac.engine.current().phase === 'bay2'`; `#bwTutBay.textContent === 'BAY 2'`; `bwFacilityBayAt(p.x, p.z) === 2`. |
| **T02** | Direct Bay 2 replay / skipped Bay 1 reach safety | Start training; skip Bay 1 (including `b1-bands`) or call `bwTutReplayPhase('bay2')`. | Inspect player spawn, HP, bands, and `maxReach()` at Bay 2 start. | Player spawns inside Bay 2 (`x` in `[-9,9]`, `z` in `[436,450]`), facing Bay 2 course, `p.hp === 100`, unobstructed, with sufficient `maxReach()` to clear every Bay 2 stretch and grapple gap. | `bwFacilityBayAt(p.x, p.z) === 2`; `!bwFacilityBlocked(p.x, p.z, p.y)`; `maxReach() >= bay2MaxGap + 1.5`. |
| **T03** | Bay 1 exit/replay continuity after entering Bay 2 | Reach Bay 2 step 2; open Training Menu -> Leave Training -> re-enter PLAY TUTORIAL; then test Replay Bay 2. | Leave & re-enter, then trigger `bwTutReplayPhase('bay2')`. | Leave/re-enter resumes exact Bay 2 step from `ebm-blackwater-03-training`; Replay Bay 2 resets only Bay 2 steps and teleports to Bay 2 spawn while keeping Bay 1 completed. | `engine.state.completed` retains all `b1-*` IDs; Bay 2 steps reset to incomplete; `p` at Bay 2 spawn. |

### Category B — Real Jump / Bounce (Touch & Keyboard)

| ID | Case | Setup | Action | Expected Result | Observable Verification |
|---|---|---|---|---|---|
| **T04** | Keyboard jump completes jump objective | Active step is Bay 2 jump (`b2-jump`); player grounded on Bay 2 floor (`p.y === 0`). | Press `Space` once. | `bounce()` fires with `p.vy === 7.3`, `bwBounceAir === true`, player rises off floor and lands cleanly; `b2-jump` completes ONLY from real jump, advancing to next step. | `p.vy > 0` immediately after `Space`; `bwTutEvent('jump')` fired; `engine.state.completed` includes `b2-jump`. |
| **T05** | Touch bounce completes jump objective (Simple & Full) | Mobile viewport (`390x844`); active step `b2-jump`; grounded. | Tap `#bounce` briefly (`< 260 ms`) in Simple mode; repeat in Full mode. | Quick tap triggers `bounce()` (NOT stretch charge); player jumps and `b2-jump` completes. | `charging === false`; `p.vy === 7.3` on tap; `b2-jump` marked done. |
| **T06** | Mid-air / blocked jump does not double-complete | Player airborne (`p.y > walkHeight + 0.05`) during `b2-jump` or after completing `b2-jump`. | Press `Space` repeatedly while airborne. | `bounce()` ignores mid-air press; no double-jump; no spurious completion of subsequent steps. | `p.vy` unchanged mid-air; `engine.state.ignoredEvents` increments if duplicate event sent; active step unchanged. |

### Category C — Hold/Release Stretch, Aiming, Landing Highlights & Failure Feedback

| ID | Case | Setup | Action | Expected Result | Observable Verification |
|---|---|---|---|---|---|
| **T07** | Keyboard stretch hold/release across Bay 2 gap | Active step is stretch-across-gap; player at Bay 2 launch pad facing valid highlighted target platform/roof. | Hold `KeyE`, aim cursor at highlighted valid landing spot until arc turns green, release `KeyE`. | `charging === true` during hold; `previewStretch()` renders green dashed arc + pulsing target ring; release triggers `release()` -> `flight !== null` -> player arcs cleanly onto elevated landing platform; objective completes on actual landing/launch predicate. | `flight` created with `!plan.bad`; post-flight `p.y === targetPlatform.h`; step completes after landing, not on hold start. |
| **T08** | Touch stretch hold/release (Simple & Full modes) | Mobile viewport (`390x844` and `844x390`); active step is stretch-across-gap. | Simple mode: press-hold `#bounce` `>= 260 ms` until label reads `Release`, then release. Full mode: press-hold `#stretch`, then release. Also verify canvas press-hold (`>= 550 ms`) + drag aim + release. | All touch paths enter `charging = true`, display stretch arc preview, and launch cleanly on release; cancelling pointer (`pointercancel` / `blur`) resets `charging = false` cleanly without launching. | `bounceButton.textContent === 'Release'` during hold; `flight` executes on pointerup; `charging === false` after pointercancel. |
| **T09** | Valid landing spots are visibly highlighted in-world | Player in Bay 2 during stretch/aim step. | Look toward Bay 2 gap/roof targets before and during stretch aim. | Valid landing zone has clear glowing/gold world highlight + floor chevrons/ring + map marker; when aimed at valid target, preview arc is green (`[1.35, 1.55, 0.85]`) and notice shows `RELEASE` / `LATCH` / `ROOF LANDING` + distance in metres. | Scenery/guidance renders target highlight at Bay 2 landing anchor; `#notice` displays valid label + `m`; no stale highlight remains after step completes. |
| **T10** | Too-far aim shows clear failure reason (`HOLD FOR REACH` / `MOVE CLOSER`) | Player in Bay 2 at back of room or releasing too early before charge reaches target distance. | Hold stretch briefly (`charge < 0.2`) aimed at far roof/platform, then test at `charge === 1` from beyond `maxReach()`. | Preview arc turns red (`[1.6, 0.12, 0.08]`); notice explicitly shows `HOLD FOR REACH · X.X m` (when `charge < 1`) or `MOVE CLOSER · X.X m` (when `charge >= 1`); releasing refuses launch and does NOT complete objective. | `route().bad` equals `'HOLD FOR REACH'` or `'MOVE CLOSER'`; `flight === null` after `release()`; step remains active. |
| **T11** | Blocked aim shows clear failure reason (`BLOCKED` / `BLOCKED — TRY ANOTHER ROOF EDGE`) | Player positioned behind Bay 2 pillar/wall/overhead obstacle so `bwArcClear(plan) === false`. | Hold stretch aimed through obstacle toward target; release. | Preview arc turns red; notice shows `BLOCKED` (or `BLOCKED — TRY ANOTHER ROOF EDGE`); `release()` aborts launch with notice and does NOT clip through wall or complete objective. | `bwArcClear(plan) === false`; `route().bad` starts with `'BLOCKED'`; `flight === null`; `p` stays behind obstacle. |
| **T12** | Short / out-of-bounds aim cancels safely | Player aims `< 1 m` away or outside facility walls (`x < -9 || x > 9`). | Hold stretch and release. | `route().bad` is `'CANCEL'` or `'OUT OF BOUNDS'`; no launch, no wall clip, player remains inside `BW_FAC` bounds. | `flight === null`; `bwFacilityContains(p.x, p.z) === true`. |

### Category D — Grapple, Ledge Grab, Mantle/Climb & Safe Release (BW-53 Continuity)

| ID | Case | Setup | Action | Expected Result | Observable Verification |
|---|---|---|---|---|---|
| **T13** | Ledge grapple attaches to valid Bay 2 lip | Active step is grapple/ledge grab; player within `maxReach()` facing Bay 2 raised ledge (`h > p.y + 0.4`). | Press `KeyF` (keyboard) or tap `#grapple` / contextual `Grab` (touch). | `findGrip()` returns valid Bay 2 ledge; `grip !== null`; `holdGrip(dt)` smoothly pulls player to hang point `(X, Y, Z)`; notice shows `HOLDING • BOUNCE TO CLIMB`; `#grapple` updates to `DROP` (`data-holding="true"`); `#bounce` in Simple mode updates to `Climb`. | `grip !== null`; `grip.ready === true` after pull; `#grapple.dataset.holding === 'true'`; grapple step completes on actual latch. |
| **T14** | Out-of-range grapple gives helpful feedback | Player in Bay 2 far from ledge (`distance > maxReach()`) or facing away. | Press `KeyF` or tap `#grapple`. | `grip === null`; notice instructs `GRAB: MOVE NEAR A LEDGE OR ROOF WITHIN <N> M`; grapple step does NOT complete. | `grip === null`; `#notice` contains `GRAB: MOVE NEAR`; active step unchanged. |
| **T15** | Climb / Mantle onto ledge top | Player actively holding Bay 2 ledge (`grip !== null`). | Press `Space` (keyboard) or tap `#bounce` / `Climb` (touch). | `mantle()` verifies 32-step arc clearance, sets `plan.visualMantle = true`, clears `grip`, launches player onto ledge top `p.y === grip.h`; climb objective completes on actual mantle/top landing. | `flight.visualMantle === true` during climb; post-climb `Math.abs(p.y - ledge.h) < 0.05`; climb step marked complete. |
| **T16** | Safe ledge release / drop with BW-53 continuity | Player holding Bay 2 ledge (`grip !== null`, `grip.ready === true`, `p.y > ground + 0.5`). | Press `KeyF` or tap `#grapple` (`DROP`) / `Let go`. | `grip` becomes `null`; `bwReleaseVisual` is populated with `offset > 0`; `bwPlayerLookY()` has **0.000 m same-frame pop** and decays smoothly over `0.20 s`; player lands safely on Bay 2 floor with `p.hp === 100` (no fall damage/death trap); release objective (if stepped) completes. | `bwReleaseVisual !== null` at release frame; `Math.abs(lookYAfter - lookYBefore) < 0.001`; `p.hp === 100` on landing; zero NaN/GL errors. |
| **T17** | Animation hooks preserved (BW-47/49 compatibility) | Player runs, jumps, stretches, holds ledge, mantles, releases, and lands in Bay 2. | Sample animation state helpers during each phase. | `bwLocomotionStep`, `bwElasticShape`, `bwLandingShape`, and `bwPlayerLookY` return finite values; no physics constants (`p.vy = 7.3`, gravity, `arcPoint`) altered. | All animation values `Number.isFinite`; `tests/bw47_locomotion.js` and `tests/bw53_ledge_release.js` continue to pass 100%. |

### Category E — Objective Engine Integrity (Actual Actions Only)

| ID | Case | Setup | Action | Expected Result | Observable Verification |
|---|---|---|---|---|---|
| **T18** | Out-of-order & wrong actions ignored | Active step is `b2-jump`. | Trigger `grapple`, `mantle`, `stretch-launch`, or walk to `gate-2` before jumping. | None of the future Bay 2 steps complete; `engine.state.ignoredEvents` increments; active step stays `b2-jump`. | `engine.current().id === 'b2-jump'`; `ignoredEvents > 0`. |
| **T19** | Double-tap / repeated events are idempotent | Active step is `b2-jump` (or any Bay 2 event step). | Fire the same completion event 3 times rapidly (e.g., double-tap bounce). | Step completes exactly once and advances by exactly 1 step; subsequent identical events do not skip the next step. | `engine.state.completed` has no duplicate IDs; active index advances by `+1`. |
| **T20** | Hint ladder, Skip Step, and Replay Bay 2 | Stall on a Bay 2 step; then click Hint, then Skip, then Menu -> Replay Bay 2. | Advance training clock past hint delays; click `#bwTutHintBtn`, `#bwTutSkipBtn`, and Replay. | Hints escalate in kid-friendly language (ages 7–11); Skip marks step `skipped` and advances cleanly; Replay Bay 2 resets Bay 2 steps and respawns at Bay 2 checkpoint without wiping Bay 1. | `#bwTutHint` visible with non-empty text; `engine.state.skipped` records skipped step; Replay clears Bay 2 state only. |

### Category F — Failure, Missed-Jump Recovery & Accessible Retry

| ID | Case | Setup | Action | Expected Result | Observable Verification |
|---|---|---|---|---|---|
| **T21** | Missed jump / fall into Bay 2 gap pit recovers accessibly | Player falls short of Bay 2 elevated landing platform or drops off ledge to Bay 2 floor/pit. | Walk back to launch ramp/pad OR trigger Bay 2 retry/checkpoint reset. | Player is NEVER soft-locked or killed (`p.hp > 0`, no `CONTAINMENT FAILED` overlay); player can immediately walk back up/around or tap one-action retry to respawn cleanly at Bay 2 checkpoint with `grip = null`, `flight = null`, `charging = false`. | `playing === true`; `p.hp > 0`; `bwFacilityBayAt(p.x, p.z) === 2`; no soft-lock walls. |
| **T22** | `KeyR` safe-reset guard during training | Player in Bay 2 (mid-gap or on ledge). | Press `KeyR`. | Player resets to **Bay 2 training checkpoint** (NOT main-world `x: 0, z: 30`!); `bwTraining.active` remains `true`; `grip/flight/charging` cleared; main saves untouched. | `bwFacilityBayAt(p.x, p.z) === 2`; `p.z >= 380`; `bwTraining.rejected.length === 0`. |

### Category G — Save Isolation & Protection

| ID | Case | Setup | Action | Expected Result | Observable Verification |
|---|---|---|---|---|---|
| **T23** | Survival, Sandbox & Legacy saves untouched byte-for-byte | Seed `localStorage` with real survival (`ebm-blackwater-03-survival`), sandbox (`ebm-blackwater-03-sandbox`), and legacy save payloads; record SHA-256 hashes. | Enter training, complete all of Bay 1 + Bay 2 (jump, stretch, grapple, mantle, retry, reload, exit). | Only `ebm-blackwater-03-training` is written; survival, sandbox, and legacy payloads remain **byte-identical**; `bwTraining.rejected` records any blocked main-key writes (expected 0 from clean code). | SHA-256 of survival, sandbox, and legacy keys unchanged before/after; `training` payload carries `training: true` and valid `tutorial` snapshot. |
| **T24** | Reload & corrupt training save recovery mid-Bay 2 | Complete half of Bay 2, reload page; then corrupt `ebm-blackwater-03-training` with invalid JSON and re-enter training. | Reload and re-enter training; repeat with corrupt training payload. | Valid reload restores exact Bay 2 step and checkpoint; corrupt training save is rejected by `bwValidateTrainingPayload` (`corruptCount++`) and starts cleanly without crashing or touching main saves. | `engine.current().id` restored on valid reload; `bwTraining.corruptCount >= 1` and clean fallback on corrupt payload. |

### Category H — Mobile Portrait/Landscape & Compact HUD

| ID | Case | Setup | Action | Expected Result | Observable Verification |
|---|---|---|---|---|---|
| **T25** | Compact HUD dimensions & touch targets on portrait (`390x844`, `360x640`) and landscape (`844x390`) | Open Bay 2 in headless WebGL browser at `390x844`, `360x640`, and `844x390` with checklist collapsed. | Measure `#bwTutCard`, `#bwTutText`, and `#bwTutHintBtn / #bwTutSkipBtn / #bwTutMenuBtn` bounding rects across EVERY Bay 2 step. | Card stays compact (`width <= 200 px` in portrait `<=430px`, `width <= 240 px` in landscape `<=500px` height); no `#bwTutText` clipping (`scrollHeight <= clientHeight + 1`) under `-webkit-line-clamp: 2`; all 3 buttons `>= 44x44 px`; card does NOT overlap joystick, `#bounce`, `#grapple`, or `#stretch`. | Automated `getBoundingClientRect()` assertions pass across all Bay 2 steps in all 3 viewports; zero `pageerror` and zero `gl.getError()`. |
| **T26** | Small-screen Bay 2 copy readability (ages 7–11) | Inspect every Bay 2 step `text`, `keys`, and `hints` in `tutorial/objectives.js`. | Check character lengths and plain-language clarity. | Every Bay 2 `text` and `keys` fits comfortably within 2 lines in a 186 px inner-width card (recommended `<= 58 chars`), uses plain kid-friendly wording, and names real controls (`BOUNCE`/`Jump`, `GRAB`/`DROP`, `Space`, `E`, `F`). | Static text-budget check in `tests/bw_tut_qa_04_traversal_fixture.js` + browser visual check with zero truncation. |

---

## 3. Baseline Executed Tests vs Proposed Stage 04 Checks

### 3.1 Tests Actually Executed on `main` (`446907c`)
1. `node tests/bw_tut_01_isolation.js` — **289/289 assertions passed**
2. `node tests/bw_tut_02_engine.js` — **171/171 assertions passed**
3. `node tests/bw_tut_03_playable.js` — **21/21 assertions passed**
4. `node tests/roof_traversal_logic.js` — **9/9 roof checks passed**
5. `node tests/bw53_ledge_release.js` — **2718/2718 focused assertions passed** (0 m same-frame pop)
6. `node tests/bw_tut_qa_04_traversal_fixture.js` — **38/38 baseline assertions passed, 0 failed** (0/5 Stage 04 readiness gates ready on `446907c`, as expected prior to `BW-TUT-04` implementation; strict `--stage04` mode ready to gate incoming PR).

### 3.2 Proposed Checks to Execute Once `BW-TUT-04` PR Is Delivered
- Run `node tests/bw_tut_qa_04_traversal_fixture.js --stage04` against the pinned `BW-TUT-04` candidate commit (enforces all 5 Stage 04 integration readiness gates as hard assertions).
- Run existing browser suites (`tests/bw_tut_03_browser.cjs`, `tests/grab_climb_browser.py`, `tests/bw53_ledge_release_browser.py`) plus a new Bay 2 browser traversal check at `390x844`, `360x640`, and `844x390` covering T04–T16, T21–T22, and T25.
- Verify assembled `docs/Blackwater.html` is NOT committed in the source-only PR (Dot handles release build/publish after independent review).
