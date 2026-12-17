# BW-TUT-01 — Training isolation architecture

Part of BW-TUT-PLAN-r1 (design/GUIDED-TRAINING.md). Foundation only: no facility, bays, objectives or title/field-guide buttons yet (BW-TUT-02..12 build on this).

## One key resolver, one guarded storage API (primary guard)
`tutorial/training.js` (inlined by `assemble.py` at the single `@@TRAINING_JS@@` hook before `saveWorld`) owns every Blackwater save key:

| Key | Written by |
|---|---|
| `ebm-blackwater-03-survival` / `-sandbox` | normal play only (unchanged payload bytes, no schema migration) |
| `ebm-blackwater-03-training` | training only; payload = normal payload + `"training":true` |

- **Primary guard**: `bwSaveKey(sandbox)` returns the training key whenever `bwTraining.active`, so every existing `saveWorld()` caller (source.html x20, construction/controls.js x4, progression/story.js x5, power.js x5, grid.js x1, interface.js x1 — autosave timer, pagehide/visibility, finish, R-reset, gather/claim/deposit/dig/build/craft/missions/power/grid) is redirected without being edited.
- `saveWorld` writes only via `bwSaveWrite`; `loadWorld` reads only via `bwSaveRead` and refuses any payload whose `training` tag does not match the current context (`bwSaveMatches`), so a training payload can never load as a main save and vice versa.
- **Corrupt training payload safety**: when `bwTraining.active`, `bwSaveRead` validates `ebm-blackwater-03-training` (`bwValidateTrainingPayload`) before `loadWorld` touches any globals; corrupt/malformed training payloads return `null`, increment `bwTraining.corruptCount`, and start a clean training session without changing the main load path.
- Title "Erase Save" deletes only through `bwSaveRemove`, which refuses main keys while training is active.
- **Defence in depth (not a security boundary)**: on first training entry `bwGuardStorage()` wraps `Storage.prototype.setItem/removeItem/clear` scoped strictly to `localStorage` (never `sessionStorage`). It validates writability and extensibility up front, rolls back on any failure to prevent silent partial initialization, and records any failure in `bwTraining.guardError`. Normal play never installs the guard; after exit, all `localStorage` operations behave normally. UI preferences (`ebm-camera`, `ebm-mission-tracker-simple`) stay shared.

## Lifecycle & decisions
- Progress policy: **keep training progress by default**, explicit restart/discard (`bwResetTraining`, `bwExitTraining({discard:true})`), **resume the original selected game**, **no inventory transfer**.
- **Title vs active mode**: `bwEnterTraining()` captures `fromTitle`, `titleSandbox` (`$('sandbox').checked`), and `activeSandbox` (`sandbox`) separately so title Sandbox selection before first Start and active game mode are both preserved. `bwExitTraining()` explicitly restores both `sandbox` and `$('sandbox').checked` to `resumeSandbox` even if the checkbox changed during training.
- **Overlay and gesture teardown**: `bwClearTrainingUI()` runs on BOTH entry (after `saveActiveSession()` saves any running/paused Blackwater game) AND exit (before `bwTrainingDeactivate()`). It closes all save-triggering overlays/dialogs/panels (`#panel`, `#atlas`/`mapOn`, `#storyDialog`, `#inventory`, `#fieldGuide`, `blueprint` planner, opponent HUD, world prompts) and clears pending walk/attack/gesture/pointer state (`bwWalkTask`, `selectedFoe`, `attackPointer`, `runPointer`, `drag`, `pendingTap`, `pinch`, `sid`, `charging`, `keys`, `joy`, `touchRun`). As a result, a `pagehide` or `visibilitychange` firing immediately after exit-without-resume cannot serialize reset/training globals into a main key.
- Death in training saves to the training key; Play Again restarts from the training checkpoint only. Training-specific checkpoint/geometry stays out of main saves.
- Test hook (`?test` only): `__ebm.training.{state, enter, exit, reset}`.

## Evidence
- `node tests/bw_tut_01_isolation.js` — runs the verbatim source.html save/load/reset/finish/start/Erase/saveActiveSession/autosave code with training.js against disposable in-memory fixtures (full, empty, legacy, sandbox-only), plus title/active sandbox checkbox tests, real paused-menu and overlay closure + immediate pagehide proofs, localStorage-only / frozen / partially non-writable prototype tests, post-exit storage ops, and corrupt training payload recovery.
- `tests/bw_tut_01_browser.cjs` — bounded assembled-game browser smoke (390x844, 844x390) with real game-written fixtures, real paused-menu/map/inventory entry & exit + pagehide, title sandbox checkbox restoration, sessionStorage non-interference, and corrupt training payload recovery.

## Not in BW-TUT-01
Title "Training" / "Skip to Blackwater" / field-guide "Replay training" buttons, the facility, objective engine and bays (BW-TUT-02+). Root `index.html` (legacy v0.3, not assembled or published) is unchanged.
