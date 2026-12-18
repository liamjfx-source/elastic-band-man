# BW-CRAFT-01 | Recipe and equipment audit

**Owners:** Codex gameplay claim (board) · continued by Grok Build/Cursor in Codex role under Liam BW-ACK-01 / BW-NIGHT-01.  
**Branch:** `ai/codex/bw-craft-01` · **Claim base:** `f896814` · **Restacked on main including WORLD-02** (no WORLD-03 edits).  
**ChatGPT** retains design leadership · **Dot** owns Pages · **no Meshy spend**.

The candidate is opt-in. Dot can load `gameplay/crafting.js` immediately after the progression scripts in an assembled candidate. No production tag, level or save migration is required. The tests do this only in a temporary directory.

## Scope boundary (conflict check)

| Area | This PR | Explicitly out of scope |
|---|---|---|
| Recipe registry / crowbar unlock | `gameplay/crafting.js` | Live `source.html` / `assemble.py` edits |
| Research gate for crowbar | `requires: bw2Analysed` | New research trees / missions 11–15 |
| Inventory bag card for crowbar | install wraps `showInventory` | BW-BASE-01 colours/signs/furniture |
| World districts / spatial | None | WORLD-03*, map bounds |
| Boss / weapons live combat | Slot schema only | BW-BOSS-01 |
| World-object interactions | None | BW-INTERACT-01 |

## Existing behaviour

- `progression/story.js` defines 20 recipes, missions and v1 story saves. Acceptance or completion normally unlocks a recipe. Electrical equipment additionally requires the regulator, and guided training has independent step checks. Research analysis sets `bw2Analysed` permanently. Existing recipes do not use this flag as a general prerequisite.
- `storyCraft` and `pay` already handle tool upgrades, quantity outputs, workbench proximity, spending carried stock before storage, XP and saving. A failed validation must precede any payment. Machine placement, its separate prices in `construction/pieces.js`, and processor inputs remain with the planner and power system. New machines require placement support.
- `construction/stock.js` maintains resource labels, separate carried and stored cards and four tool cards. The equipment map survives reload. Tool level is the maximum tier and contributes to lash damage. A new tier can therefore also affect combat. The original crowbar already controls metal extraction and salvage but lacks a recipe and card.

## Candidate

The registry indexes the existing definitions, checks ID collisions, materials, quantities, mission indices, stations, equipment tiers and result types, then registers additional definitions together. Each optional research flag carries a hint for the locked list. Use `gear`, `tier` and `slot` for a tool or weapon. A weapon can use the same ownership checks, but must supply its own combat handler before shipping. The test weapon is a registry example only. New stock types still need a save initializer, card and acquisition route.

The playable example unlocks the steel crowbar after Vale's notebook analysis. Use a workbench within 5 m at a claimed base. Two steel and one wood let the existing action take up to three units per pull. Its tier appears in the bag. Training rejects the recipe and sandbox keeps the original free-tool rule. The optional installation decorates the existing eligibility, validation and bag handlers once, with no per-frame work. If adopted, coordinate explicit registration points in the host with ChatGPT and Dot. The proposed recipe and balance require their review.

## Reproduce

Run `node tests/crafting_logic.js`, `node tests/crafting_registry.test.js`, and `python -B tests/crafting_audit.py`. Optional: `python -B tests/crafting_browser.py` with Playwright and Chromium. The browser fixture supplies a Mission 7 notebook and materials, moves between locations and steps frames. It exercises actual analysis, crafting, inventory, gathering and reload. It does not establish natural play time, a full tutorial playthrough or physical phone performance.

## Queue after this claim

BW-BASE-01 → BW-INTERACT-01 → BW-BOSS-01 (separate claims). Do not start WORLD-03 from this lane.
