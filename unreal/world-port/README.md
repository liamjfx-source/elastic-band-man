# UE-DOT-01: pinned browser world source assets

This slice exports authored Blackwater v0.16.4 world geometry; it is not yet a cooked native port. Browser source is pinned to `40a5704f87b0580be3f73e978b5c2a1d4aa1cf13`. This branch does not modify the browser, main, gameplay-lane files, project settings, or any existing Unreal level.

## What's here

- 14 source GLBs covering Blackwater, Ashwick, the lab/caves and their transition geometry, four annexes, all 6 training bays, existing static structures, vegetation, and the actual browser dungeon generator captured at 1, 4 and 12 bays. A fifteenth tiny GLB is an import-axis probe, not game content.
- 186,367 exported triangles and 1,664 source records. The source registry has 33 plots, 23 roads, 6 entrances with exact destinations, 185 resource nodes, 153 pickups, 23 chemical pools, 276 static colliders, 693 editable structure records, and 216 vegetation placements. Original IDs are preserved alongside pinned array-index IDs so reused numeric IDs cannot collide.
- Factory-colored mesh data, normals, material slots, and precise positions. The browser sky and UV-based sign/decal triangles are excluded and counted. Blender/Unreal preview may not show browser shader lighting, texture atlas, leaf alpha or sign text; those must be reconstructed in the visual slice. Some apparent foliage/built geometry is still the browser's procedural rendering, not the separate original rig/imported assets.
- A read-only exporter, glTF/registry validator, and opt-in Unreal Editor importer. The three dungeon snapshots are alternatives, not nested levels or working expansion.

## Reproduce the assets

Use a clean browser checkout at the pinned revision. Install Python 3.10+ and Playwright with Chromium in a development environment (no Epic installation is needed for export). Run from the Unreal lane, not from the user's live game.

```text
python unreal/tools/export_browser_world.py /path/to/browser-checkout /empty/export-dir --chromium /path/to/chromium
python unreal/tools/validate_browser_world.py /empty/export-dir
```

The exporter instruments a temporary local build, not the source checkout or production URLs. It stores glTF metres with X/elevation/-Z. The native preview probes the actual Interchange axis permutation and signs; do not assume a preview's transform matches the gameplay origin. Preserve raw placement coordinates when integrating with the native gameplay lane. The manifest checksums identify the binary geometry bundle. The 14 GLBs are in the supplied review bundle and can be reproduced, not embedded as base64 in Git.

## Unreal Editor import (pending native verification)

With the Unreal project open and its Python Editor Script and Interchange features available, unzip the bundle. In the Editor Python console:

```text
py "D:/repo/unreal/tools/import_browser_world.py" "D:/AshwickWorldAssets"
py "D:/repo/unreal/tools/import_browser_world.py" "D:/AshwickWorldAssets" --preview world
```

The first command imports assets only. The optional second command uses a separate content subfolder and creates a new disposable `/Game/BlackwaterWorldPort/Source_40a5704f/Maps/Preview_world`. Use `--preview training` or one dungeon variant to inspect those independently. It refuses existing destinations or unsaved map changes, never changes default maps, and does not run on project startup. It calibrates coordinates with the axis probe before placing meshes, source static blocker boxes and marker actors. This is **not** the playable world: floor/steps, structure-specific collision, region streaming/teleports and exact shader/object visuals are still integration tasks. No native compile, PIE, device or mobile performance claim is made by this export check.

## Integration checks

First verify glTF import in UE 5.9, compare landmark scale/directions to the browser and the established Ashwick preview origin, and validate individual collider types (especially rooms, roof steps, pools and tunnels). Then transfer native material/atlas substitutes, original owned assets and marker-to-gameplay binding on separate claims. The visual geometry can be reviewed before gameplay is connected; do not enable it together with the fallback Ashwick preview or use it as a shipping map yet.
