# Elastic Band Man • Blackwater 0.14.1

[Play on GitHub Pages](https://liamjfx-source.github.io/elastic-band-man/Blackwater.html)

## Build

Tap **Build**. In Survival, use **Mark base** to find a nearby building on your minimap. Approach it, open Build and tap **Claim**. You can build within 12 metres of your base or in your excavated rooms. Sandbox lets you build on open surface ground for free. Digging still needs a base.

1. Pick a wall, floor, crate, lamp or barricade. Tap or drag the preview. Drag a placed player-built piece to move it for free; release to save its new position. Matching pieces snap edge-to-edge when close. Invalid moves return to the original position. Drag empty ground to look or pinch to zoom.
2. Tap **Rotate 90°** to turn the piece. Green means ready. Red shows the reason a piece cannot go there. Nothing is spent until you tap **Place**.
3. Tap **Place** again to continue a row if the next space is clear. **Undo** refunds the last placement or restores the last move while Build stays open. **Done** closes the planner.

**Build → Dungeon** at a claimed base: pick a **Dungeon hatch** or **Dungeon ladder**, tap the exact ground location, then **Place**. Dig the first room once you have a shovel, and tap the entrance to descend. Rooms have 16 m ceilings. Below ground, choose **Build → Dungeon → Dig room → Expand** to open a 6 m bay at the far end. Tap the lit shaft ladder to return to the placed entrance. Existing dungeons keep their rooms; an old save already below ground can use the exit ladder before placing a hatch. Leave a new bay to undo it.

## Supplies

**Inventory** pauses play. It shows carried, stored and usable amounts. Stored materials are available at your base and underground. Construction spends carried materials first. Tap **Store all** or **Take all** at base to transfer supplies. The supply strip at the top of Build opens the same inventory without losing the position or rotation.

On keyboard, use **B** for Build, **1–6** to pick a piece, **R** to rotate, **Enter** or **Space** to confirm, **Z** to undo and **Esc** to finish. **I** opens Inventory. **K** opens the field kit.

## Changes since 0.12.8

- Added a live placement grid and raised camera. Nearby roofs and underground ceilings are cut away in Build. Physics remain active.
- Check the whole footprint, including doors, spawn areas, cabin roof height, nearby materials, other pieces and world edges. Rotation and placed pieces persist in the existing save slots.
- Added one-tap inventory, combined cost checks and reversible payments. Moved the Meshy library shortcut to Kit → Controls.
- Kept the live character, encounters and other world systems. No new art dependencies. The original embedded assets come from this project's v0.12.7 file. Check the original asset licences before redistribution.

## Run and rebuild

Open the standalone HTML in a WebGL browser or serve it over HTTP. Browser saves are local to the current origin. Keep using the same GitHub Pages address and browser to retain your live save.

From the repository root, run `python3 assemble.py`. The standard library script builds `dist/Blackwater.html` for offline use and `docs/Blackwater.html` for GitHub Pages. To preview both run `python3 -m http.server 3161 --bind 127.0.0.1` and visit http://127.0.0.1:3161/docs/Blackwater.html or http://127.0.0.1:3161/dist/Blackwater.html.

Edit `source.html` and the files under `construction/`. The Pages launcher loads the four large embedded asset sections from the unchanged `docs/Blackwater-v0.12.7.html`. It verifies the source hash when Web Crypto is available. Keep this file alongside the new launcher. The earlier v0.12.8 edits are already in the template. The older root page and archived ZIPs are separate builds.

The tests require Python Playwright and Chromium on PATH. With the server running, run these commands from the repository root.

```sh
python3 tests/build_inventory.py
python3 tests/build_edges.py
GAME_URL=http://127.0.0.1:3161/dist/Blackwater.html python3 tests/regression.py
```

Use `SCREENSHOT_DIR` for optional gameplay captures. Tests use Chromium WebGL with software rendering and deterministic game steps. Touch emulation does not verify physical iOS or Android behaviour.

## Resistance progression
Kit → Missions (J) and Kit → Crafting. Follow Mara, Arthur and Ellis. Craft starter equipment, place the workbench and furnace, refine steel and make steel tools. Legacy saves retain prior tool tiers. The first five missions are implemented; later chapters are planned. Run `node tests/progression_logic.js` for focused logic tests.

NPC navigation: blue person markers identify contacts; the gold diamond marks the current mission destination. Tap any NPC on the full map to track them. The minimap shows a direction arrow when the active contact is out of range. Clear a manual waypoint to follow the automatic mission destination. Run `node tests/npc_map_logic.js` for map logic checks.
