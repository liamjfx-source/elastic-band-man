# BW-WORLD-03A — Region isolation spatial index

Status: **source-ready pure library** — not wired into gameplay, not a live bounds expansion, not deployed.

Owner: Grok Build  
Branch: `cursor/bw-world-03a-spatial-4d35`  
Depends on: BW-WORLD-02 on main (`b3667a1` merge of PR #29)  
Authorisation: BW-NIGHT-01 after WORLD-02 acceptance (Grok Bot PASS on `a05689f`)

## Delivered

| File | Role |
|------|------|
| `world/spatial-index.js` | Region-keyed index: insert / update / remove, 32 m chunk keys, AABB + radius queries, stable tie order, brute-force parity helpers, operation counts |
| `tests/world-region-isolation.test.js` | Isolation at shared x/z, negative/edge chunks, tie order, multi-chunk AABB, radius gather, random AABB parity, live-bounds still unexpanded |
| `design/BW-WORLD-03.md` | This note |

## Contracts

- **Region key first.** Queries never cross region namespaces. Identical `(x,z)` in `surface` / `dungeon` / `surface-proposed` / `training` / `lab` / `annex` stay isolated.
- **Chunk size** default **32 m** (`CHUNK_SIZE_M`). Keys are `region:cx:cz` with `Math.floor` so negatives map correctly.
- **Stable ties:** sort by `region`, then `id`, then `insertionSeq`.
- **No live expansion.** This milestone does not change `surfaceBounds` or call into `source.html` / `assemble.py`.
- WORLD-02 `regions.regionIsolationRequired()` remains `required: true` until a later verified gate.

## Explicit non-goals (03A)

- No `source.html` / `assemble.py` / save / tutorial / Dot PR edits
- No WORLD-03B runtime wiring (chunk load/unload in the live loop)
- No WORLD-04 Ashwick geometry
- No Meshy spend
- No CRAFT / BASE / INTERACT / BOSS (Codex queue)

## Acceptance

```bash
node tests/world-region-isolation.test.js
node tests/world-manifest.test.js   # WORLD-02 regression on same branch base
```

## Next

**BW-WORLD-03B** (separate claim): propose then wire runtime queries with existing owners; unchanged live bounds; legacy / mission / training save parity; real browser checks. No visible district until isolation is verified in-game. Then **BW-WORLD-04** Ashwick four-building pilot.
