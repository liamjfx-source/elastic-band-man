# BW-TUT-01 — Training isolation architecture

Part of BW-TUT-PLAN-r1 (design/GUIDED-TRAINING.md). Foundation only: no facility, bays, objectives or title/field-guide buttons yet (BW-TUT-02..12 build on this).

## One key resolver, one guarded storage API
`tutorial/training.js` (inlined by `assemble.py` at the single `@@TRAINING_JS@@` hook before `saveWorld`) owns every Blackwater save key:

| Key | Written by |
|---|---|
| `ebm-blackwater-03-survival` / `-sandbox` | normal play only (unchanged payload bytes, no schema migration) |
| `ebm-blackwater-03-training` | training only; payload = normal payload + `"training":true` |

- `bwSaveKey(sandbox)` returns the training key whenever `bwTraining.active`, so every existing `saveWorld()` caller (source.html x20, construction/controls.js x4, progression/story.js x5, power.js x5, grid.js x1, interface.js x1 — autosave timer, pagehide/visibility, finish, R-reset, gather/claim/deposit/dig/build/craft/missions/power/grid) is redirected without being edited.
- `saveWorld` writes only via `bwSaveWrite`; `loadWorld` reads only via `bwSaveRead` and refuses any payload whose `training` tag does not match the current context (`bwSaveMatches`), so a training payload can never load as a main save and vice versa.
- Title "Erase Save" deletes only through `bwSaveRemove`, which refuses main keys while training is active.
- Defence in depth: on first training entry `bwGuardStorage()` wraps `Storage.prototype.setItem/removeItem/clear`; while training is active any write/delete of an `ebm-blackwater-03-*` key other than the training key, and any `clear()`, is refused and recorded in `bwTraining.rejected`. Normal play never installs the guard. UI preferences (`ebm-camera`, `ebm-mission-tracker-simple`) stay shared.

## Lifecycle
- `bwEnterTraining()` — saves any running Blackwater session through the normal path, snapshots every protected key, activates training, then `reset()` + `resetWorld()` + `loadWorld()` (training key) so inventory, store, XP, tools, story flags, base, structures, furniture, nodes, pickups, grid, HP, timers and map pins are training-only. Sandbox is forced off inside training (survival rules); the title selection is untouched.
- Death in training saves to the training key; Play Again restarts from the training checkpoint only.
- `bwResetTraining()` deletes only the training key and resets the training world.
- `bwExitTraining({discard, resume})` — keeps (default) or discards training progress, deactivates, audits every protected key against the entry snapshot (`bwTraining.audit`), restores the previous sandbox flag and wipes training globals. `resume:true` runs the normal Start flow: new game if no save, otherwise the existing save loaded unchanged. Nothing transfers to normal progression.
- Test hook (`?test` only): `__ebm.training.{state, enter, exit, reset}`.

## Evidence
- `node tests/bw_tut_01_isolation.js` — runs the verbatim source.html save/load/reset/finish/start/Erase/saveActiveSession/autosave code with training.js against disposable in-memory fixtures (full, empty, legacy, sandbox-only) and proves byte-identical main keys, guard rejections, schema identity with the pre-BW-TUT-01 saveWorld, resume/new-game exits and determinism.
- `tests/bw_tut_01_browser.cjs` — bounded assembled-game browser smoke (390x844, 844x390) with real game-written fixtures.

## Not in BW-TUT-01
Title "Training" / "Skip to Blackwater" / field-guide "Replay training" buttons, the facility, objective engine and bays (BW-TUT-02+). Root `index.html` (legacy v0.3, not assembled or published) is unchanged.
