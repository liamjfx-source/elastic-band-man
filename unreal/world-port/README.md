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

## R3 native-frame visual/collision review

After the combined Windows build is working, create a **new isolated** R3 level
from the existing R2 archive. This does not modify any earlier map:

```text
py "D:/repo/unreal/tools/import_browser_world.py" "D:/BlackwaterWorldAssets" --preview world --walk --native-review
python unreal/tools/test_native_world_review.py /path/to/verified-R2-export
```

Open `Maps/NativeWalk_world` and use Default Player Start. R3 applies the same
relative coordinate frame as the native preview builder, in centimetres:
`(100 * (browserZ - 97), 100 * (browserX + 134), 100 * height)`. It computes
the mesh yaw from the measured Interchange basis and rejects an unsupported
mirror/tilt. It does not apply a live pawn or streamed-level offset. R3 moves
the imported meshes, placement, collision and start into the same frame.

R3 creates a two-sided vertex-colour material for known untextured source
slots. It preserves the sign and foliage atlases and refuses to guess unknown
slots on mixed meshes. On the surface, it adds exact box footprint proxies
for intact legacy walls, partitions, and roofs. It leaves Ashwick's
specialised interiors untouched rather than guessing their entry collision.
Existing pool cuts, deck collision and PlayerStart are retained. Compare
Blackwater exterior colour, the Forester doorway and rooftop collision, and
Ashwick sign/foliage art in the actual UE viewport. The second command above
covers geometry/material-selection rules only; GPU appearance and capsule
sweeps have not been verified. Do not use this map to test saves or claim
streaming, physics, gameplay or material parity.

### Explicit original foliage and sign materials

For a side-by-side visual review, append `--repair-atlases` to the
`--preview world --walk --native-review` command. This creates a separate
`NativeLooks_world` map and imports the exact original sign and pine PNGs
from the R2 GLBs, verified against the two manifest SHA-256 values. It wires
two-sided unlit signs plus two-sided masked pine cards (original 0.27 alpha
cutoff and vertex tint). It only overrides known source slots and reports
each binding in the Editor Output Log. No new textures, downloads, colour
grading, or changes to the regular PIE preview. Unknown mixed slots remain
unchanged and need manual inspection; validate the actual viewport before
using this look in gameplay. This doesn't diagnose the separate PIE
smearing or road striping in the native prototype.

### Ashwick's original storefront names and trim

The original Ashwick names are three-dimensional stencil strokes, not part
of the sign atlas. The R2 export omitted them because the browser draws this
dressing dynamically around the player. Add `--include-ashwick-frontage` to
the export command to capture all 22 frontages from the pinned browser's own
dressing function. The existing authored geometry, textures, colliders and
registry are unchanged; a separate `ashwick_frontage.glb` adds the original
signboards, lettering and exterior trim. The manifest lists every captured
plot and its validator rejects missing frontage records. The resulting
bundle can be used with `--preview world --walk --native-review --repair-atlases`
to review the same placement and the original coloured letters. The R2
bundle remains supported without frontages. This addition doesn't change
Ashwick collision, game interiors, the frozen QA branch or the browser.
