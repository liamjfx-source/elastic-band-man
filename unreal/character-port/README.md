# UE-DOT-02 — original Elastic Band Man import candidate

This is the same packed Meshy player used by the pinned browser renderer.
`ElasticBandMan.glb` contains the original mesh, topology, UVs, 26 sets of
skin weights, base colour, normal and roughness JPEGs, and original sampled
idle, walk, run and jump clips. It does not bake a new colour palette or use
paid generation. The browser pack has final skinning matrices, not the
authoring skeleton. The exporter supplies a synthetic root and named
palette joints so the original deformation is reproducible at every key.

```text
python -m pip install numpy scipy
python unreal/tools/export_browser_character.py <checkout-with-pinned-commit> <new-output-directory>
```

Two exports matched byte for byte. Every vertex at every sampled key agrees
with browser matrix skinning within 0.21 micrometres. Khronos glTF Validator
reported zero errors and one expected warning: the original browser shader
generated tangent space rather than storing tangents. Generate tangents in
Unreal and compare normal map direction visually. glTF quaternion
interpolation between keys is not the browser's linear matrix blending.

## Unreal verification, before replacing the preview

1. In UE 5.9 Interchange, import skeletal mesh, textures and animations into
   an isolated folder such as `/Game/BlackwaterCharacterPort/Review`. Do not
   overwrite the existing preview, set an automatic runtime default, or edit saves.
2. Inspect the four animation assets and the source pose and style under the
   same lighting. Verify the orientation, capsule/foot offset, normal handedness,
   roughness, travel direction, in-place foot contact, and animation bounds.
3. Connect the verified assets through the existing character visual interface
   and package a test build. Don't turn off the fallback until the target
   platforms can load the cooked mesh, material and animations.
4. Port and test the browser's runtime arm stretch, charge blends, grab/mantle,
   tool stroke, pose transitions and landing squash separately. They were never
   separate clips in the source pack. Do not claim those states or feature parity
   based on the four clips alone.

No Unreal Editor import, playtest, packaging or on-device performance claim.
