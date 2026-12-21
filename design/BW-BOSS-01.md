# BW-BOSS-01 — District boss encounter architecture

**Owner:** Codex (gameplay systems) · Grok Build/Cursor Codex-role continuation  
**Status:** source-only library + tests · **Date:** 18 December 2026  
**Base:** main `7c2d17df86ac1d8d068989ec1972b5b5c9b1b829` · **Branch:** `ai/codex/bw-boss-01`  
**Runtime wiring:** not in this PR. ChatGPT retains design; Dot owns Pages.

## Scope boundary

| Area | This PR | Out of scope |
|---|---|---|
| Multi-stage telegraphed encounter catalogue | `gameplay/boss.js` | `source.html` hostiles / species / lash damage |
| Checkpoint + escape route state | isolated state bag | Live HUD `#encounter` rewrites |
| Recoverable stage supplies + optional rewards | blueprint / record / cosmetic, `storyGate: false` | Missions 11–15 implementation |
| Exact secret locations | **none** (chamber types only) | WORLD-03* spatial claims |
| Live combat damage numbers | unchanged | Separate combat-balance claim |

## Live-system audit (read-only)

Today combat in `source.html` uses:

- `species` table (crawler / wraith / doctor / director / watcher) with `wind` / `delay` / `harm`.
- `hostiles` roster + `resetEncounters` / `nearbyFoes` / `lashTarget`.
- HUD `#encounter` / `#foeTell` for a single active foe tell.
- Legacy Watcher HP via `enemyHP` / `enemySurface` save fields.

Gaps vs WORLD-01 §5 boss policy: no multi-stage district catalogue, no explicit checkpoint/escape contract, no recoverable stage caches, no optional non-story rewards, and no isolated unit surface for telegraphed encounters without editing the monolith or changing live `harm` values.

## Deliverable

- `gameplay/boss.js` — five district encounter blueprints (Bellkeeper, Furnace Sentinel, Rootbound, Archive Wraith, Containment Warden), telegraph stages, checkpoint/escape, supply recovery, reward claim, serialize/restore, opt-in `install()` that only attaches `BWBoss` helpers.
- `tests/boss.test.js`, `tests/boss_audit.py`.
- This design note.

## Acceptance

- Catalogue validates unique ids, ≥2 stages, readable telegraphs, patterns, checkpoint, escape-after-checkpoint, and `storyGate: false` rewards.
- No stage coordinates in the public catalogue.
- Isolated begin → telegraph → advance → checkpoint/escape → clear → supply → reward paths succeed/fail with clear issues.
- Training mode blocks begin; save/restore preserves cleared/rewards/inventory flags.
- `auditSnapshot().changesLiveDamage === false` and `wiredToRuntime === false`.
- No shared runtime, tutorial, world, assemble, BASE, or Pages edits.

## Next

ChatGPT design sign-off on telegraph copy and reward ids; coordinated adapter claim for hostiles HUD / species (must not change live damage without separate tests). Leave CRAFT #36 and INTERACT #37 for Grok Bot — do not merge from this lane. Skip BASE-01 (claimed elsewhere) and WORLD-*.
