# UE-DOT-01: pinned browser world source assets

This slice exports authored Blackwater v0.16.4 world geometry; it is not yet a cooked native port. Browser source is pinned to `40a5704f87b0580be3f73e978b5c2a1d4aa1cf13`. This branch does not modify the browser, main, gameplay-lane files, project settings, or any existing Unreal level.

## What's here

- 20 source GLBs covering Blackwater, Ashwick, the lab/caves and their transition geometry, four annexes, all 6 training bays, existing static structures, vegetation, and the actual browser dungeon generator captured at 1, 4 and 12 bays. Six of those files are local-space, two-sided protest placards ready to be attached to NPC rigs; they are not spawned loose. One additional tiny GLB is an import-axis probe, not game content.
- 186,423 exported triangles and 1,687 source records. The source registry has 33 plots, 23 roads, 6 entrances with exact destinations, 185 resource nodes, 153 pickups, 23 chemical pools, 276 static colliders, 693 editable structure records, 216 vegetation placements, and 23 original decor coordinates. The archive also preserves all 19 original bundled static GLBs under `props/`. Seven decor rule references had no bundled file in the pinned browser; they are recorded as unavailable, not silently substituted. The normal Editor import covers the exported regional geometry; the original props can be imported separately for the placement/material pass. Original IDs are preserved alongside pinned array-index IDs so reused numeric IDs cannot collide.
- Original baked fixed-sign and protest-sign atlases and original pine texture are embedded in the relevant GLBs, with per-vertex UVs, alpha-cutout foliage, and separate unlit sign material. The browser sky is excluded and counted. Unreal material appearance still requires Editor verification; browser shader lighting, ground textures, imported objects and rig assets are separate work.
- A read-only exporter, glTF/registry validator, and opt-in Unreal Editor importer. The three dungeon snapshots are alternatives, not nested levels or working expansion.

## Reproduce the assets

Use a clean browser checkout at the pinned revision. Install Python 3.10+ and Playwright with Chromium in a development environment (no Epic installation is needed for export). Run from the Unreal lane, not from the user's live game.

```text
python unreal/tools/export_browser_world.py /path/to/browser-checkout /empty/export-dir --chromium /path/to/chromium
python unreal/tools/validate_browser_world.py /empty/export-dir
```

The exporter instruments a temporary local build, not the source checkout or production URLs. It stores glTF metres with X/elevation/-Z. The native preview probes the actual Interchange axis permutation and signs; do not assume a preview's transform matches the gameplay origin. Preserve raw placement coordinates when integrating with the native gameplay lane. The manifest checksums identify the binary geometry bundle. The 20 GLBs are in the supplied review bundle and can be reproduced, not embedded as base64 in Git.

## Unreal Editor import (pending native verification)

With the Unreal project open and its Python Editor Script and Interchange features available, unzip the bundle. In the Editor Python console:

```text
py "D:/repo/unreal/tools/import_browser_world.py" "D:/AshwickWorldAssets"
py "D:/repo/unreal/tools/import_browser_world.py" "D:/AshwickWorldAssets" --preview world
```

The first command imports assets only. The optional second command uses a separate content subfolder and creates a new disposable `/Game/BlackwaterWorldPort/Source_40a5704f/Maps/Preview_world`. Use `--preview training` or one dungeon variant to inspect those independently. It refuses existing destinations or unsaved map changes, never changes default maps, and does not run on project startup. It calibrates coordinates with the axis probe before placing meshes, source static blocker boxes and marker actors. This is **not** the playable world: floor/steps, structure-specific collision, region streaming/teleports and exact shader/object visuals are still integration tasks. No native compile, PIE, device or mobile performance claim is made by this export check.

## Integration checks

First verify glTF import in UE 5.9, compare landmark scale/directions to the browser and the established Ashwick preview origin, and validate individual collider types (especially rooms, roof steps, pools and tunnels). Then transfer native lighting/material parity, original owned assets and marker-to-gameplay binding on separate claims. The visual geometry can be reviewed before gameplay is connected; do not enable it together with the fallback Ashwick preview or use it as a shipping map yet.

## First walk-through gate

Run the importer with `--preview world --walk` to create the separate `Maps/Walk_world`
level. It opens after import. Compile the Unreal project first, then use **Play** at
**Default Player Start** (not Current Camera Location). This reuses the existing
native Blackwater game mode and pawn. The default browser spawn is restored as
the test start. Try WASD/mouse, Space, Shift and the foundation's stretch control.
Keep this as layout and movement QA: **do not press P or L**, which use the
foundation's shared native preview save slot. No browser saves are read.

The same command supports `--preview lab`, `annex0` through `annex3`, `training`
and the three `dungeon_*_bays` modes. Add `--walk` each time. These are isolated
levels selected directly in the Content Browser, not in-game travel. This pass
adds authored floor limits, cut-out chemical shafts and pool bottoms, available
wall/overhead proxies, source decks, and player starts. Verify floor contact,
walls, open passages, jumping onto decks and wet pit entry in Editor. Some
roofs/interior partitions and interactive systems still require native wiring;
falling into a pit does not imply damage or a working grab exit.

```text
py "D:/repo/unreal/tools/import_browser_world.py" "D:/BlackwaterWorldAssets" --preview world --walk
python unreal/tools/test_walk_layout.py /path/to/verified-R2-export
```

The second command covers all nine preview layouts, known spawn points, positive
collider dimensions, and pit/floor partitioning offline. Neither it nor a
successful GLB import replaces actual Unreal Play in Editor or a packaged build.
