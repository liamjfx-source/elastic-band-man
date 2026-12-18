# BW-WORLD-02 — Modular world architecture (manifest / modules / regions / map projection)

Status: **source-ready architecture library** — not a live world expansion, not deployed.

Review note (W1): `stablePlacementId` allows `:` only in the `slot` segment; other segments reject `:` and unsupported characters so durable IDs stay unique.

Owner: Grok Build  
Branch: `ai/grok-build/bw-world-02-manifest`  
Base design: `design/BW-WORLD-01.md` + `design/BW-WORLD-01.json`

## Delivered

| Module | Role |
|--------|------|
| `world/manifest.js` | Load WORLD-01 JSON; stable placement IDs; frozen legacy plot/site order; design contract validation; build frozen manifest object |
| `world/modules.js` | Eight construction families, piece IDs, engine reuse-first list, door pitch/storey contracts; **0** authorized Meshy jobs |
| `world/regions.js` | Region namespace contracts (surface / lab / annex / dungeon / training); live vs proposed surface bounds; isolation required flag deferred to WORLD-03 |
| `world/map-projection.js` | plotMap-compatible world↔screen projection and click inverse; **39 m** local minimap; full-map pan/zoom discovery contract reserved (not UI) |
| `tests/world-manifest.test.js` | Programmatic contract tests + source.html legacy parity checks |

## Explicit non-goals (this claim)

- No `surfaceBounds` / `limits()` expansion
- No save schema changes
- No tutorial / animation / Dot #27/#28 edits
- No `assemble.py` / `source.html` wiring (agree separately before integration)
- No Meshy generation or paid spend
- No BW-WORLD-03 spatial index / chunk loader
- No BW-WORLD-04 Ashwick pilot geometry

## Hard gate preserved

Proposed surface `[-201,201]×[15,261]` overlaps dungeon x/z and approaches training within the far clip. **Region isolation (WORLD-03) is required before any live bound enlargement.**

## Acceptance evidence

Run: `node tests/world-manifest.test.js`

Expect all assertions passed. Assembled game bytes remain unchanged by this milestone because gameplay source is not modified.

## Next

After independent review: separate claim **BW-WORLD-03** (region isolation + spatial index). Then **BW-WORLD-04** Ashwick four-shell pilot.
