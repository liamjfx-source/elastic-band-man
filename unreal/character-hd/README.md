# Tanglewraith HD review import (UE-DOT-02)

Use Liam's private Meshy **animated ZIP** for the skeletal import. This code
does not contain the binary and deliberately doesn't link to a private Drive
file. It expects the exact 461,210,449-byte archive with SHA-256
`1a78206dc0bffaabf21e608b779e9dea497483764a3c2f050d10d5900b36439f`.
The browser visual and existing low-poly Unreal candidate remain unchanged.

The separate master GLB was retrieved and checked byte-for-byte against its
Drive checksum: 97,167,596 bytes, 536,105 vertices, 1,011,256 triangles, one
static mesh, zero skins and zero animations. Its default material has metallic
factor 1. That master is reference art, not a player mesh or suitable mobile LOD.

## One isolated import

1. Optional preflight: `python unreal/character-hd/import_tanglewraith.py <ZIP> <NEW_DIR>`.
   This validates the SHA, fixed expected member types/profile, ZIP path safety,
   binary FBX signatures, texture dimensions, CRCs and writes a report.
2. After the existing combined QA checkpoint, use a separate Windows Unreal
   checkout with Python Editor Script Plugin and legacy FBX importer. In the
   Unreal Output Log editor console run:
   `py "D:/repo/unreal/character-hd/import_tanglewraith.py" "D:/source.zip" "D:/new-review-stage" --editor-import`.
   Use a **new** staging directory, even if preflight was run. Imported assets
   are confined to `/Game/BlackwaterCharacterPort/Tanglewraith_HD_Review`.
   Existing content folders and active PIE are rejected, not overwritten.
3. Verify the mesh, two 60fps animation imports on the mesh skeleton, and the
   rubber material. The script uses original base/normal/roughness maps and
   intentionally ignores the metallic map for shading. The original map is
   preserved in staging. Check bone orientation, bind pose, actual height,
   capsule/foot offsets, root displacement and foot sliding; do not switch the
   game character until these pass. Idle, jump, stretch/grab and salvage
   animations are **not in the HD archive**; no automatic retarget is assumed.
4. Generate and inspect skeletal LODs in the editor before enabling the asset on
   mobile. Use the HD source on desktop only until lower LODs preserve band
   silhouette, finger/arm deformation, skin weights and frame timing. Cap
   mobile texture sizes and validate actual Android/iOS cook and memory use.
   Keep the original character as fallback; no device settings have changed.

## Evidence limits

The connector could stream the 97 MB master GLB but not the 461 MB ZIP in this
environment. The archive checksum was confirmed from Drive metadata. The
preflight was exercised with synthetic fixtures, not the full private ZIP here.
The script does not replace or package any character and has not been run
against Unreal's editor API yet. Editor import must report actual mesh bounds,
skeleton and animation durations before it is considered ready to test.
