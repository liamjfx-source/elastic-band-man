# BW-INTERACT-01 — Reusable world-object interactions

**Owner:** Codex (gameplay systems) · Grok Build/Cursor Codex-role continuation  
**Status:** source-only library + tests · **Date:** 18 December 2026  
**Base:** main `7c2d17df86ac1d8d068989ec1972b5b5c9b1b829` · **Branch:** `ai/codex/bw-interact-01`  
**Runtime wiring:** not in this PR. ChatGPT retains design; Dot owns Pages.

## Scope boundary

| Area | This PR | Out of scope |
|---|---|---|
| Affordance registry / decorative vs usable | `gameplay/interact.js` | `source.html` prompt/gather rewrites |
| Isolated loot/inspect/read/switch/claim/deposit | state-bag `run()` | Live door physics, combat, walk-to |
| Prop extension slots | empty | BW-BASE-01 finishes (claimed elsewhere) |
| World regions / spatial | none | WORLD-03* |
| Boss / craft recipes | none | BW-BOSS-01 / PR #36 CRAFT |

## Live-system audit (read-only)

Today interactions are scattered in `source.html`:

- `bwTaskAction` / `bwStartWalk` — approach within 14 m, act within per-target range.
- Ranges in use: harvest 4, salvage structure 3, furniture 2–3, pickup 1.7, talk 3.3, evidence 2.2, machines 2 / grid 3, site enter 3.6, doors ~3.4 (cabin 1.4), dungeon 2.65, claim 8, base deposit via `atBase` (~12 m).
- `worldPrompts` + tap pickers expose one doorway and one other nearby action (BW-25).
- Decorative scenery (barrels, signs, poles, crates without loot) has no affordance — default non-interactive.

Gaps vs WORLD-01 policy: no shared registry, no explicit decorative/usable tag, no isolated unit surface for new prop verbs (inspect/read/switch/move/place) without editing the monolith.

## Deliverable

- `gameplay/interact.js` — canonical affordance catalogue, classify/resolve/run helpers, empty extension slots, opt-in `install()` that only attaches `BWInteract` lookup (does not replace host gather/doors).
- `tests/interact.test.js`, `tests/interact_audit.py`.
- This design note.

## Acceptance

- Registry validates unique ids, known kinds, positive ranges.
- Unknown props default **decorative**; tagged usable props resolve by range priority.
- Isolated loot/inspect/switch/claim/deposit succeed/fail with clear issues; host-owned kinds return an explicit host-owned error (not a fake success).
- No shared runtime, tutorial, world, assemble, or Pages edits.

## Next

ChatGPT design sign-off on new prop verbs; coordinated adapter claim for `worldPrompts` / tap pickers. Queue after: BW-BOSS-01 (verify board). CRAFT #36 remains with Grok Bot — do not merge from this lane.
