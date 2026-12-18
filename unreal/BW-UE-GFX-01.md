# BW-UE-GFX-01 — Unreal graphics systems (Grok Build)

Owner Liam assigned advanced Unreal graphics engineering (18 Dec 2026). Base foundation tip `131640c2b7487e7af9e80f4f246fa3049015fb5d`. Branch `cursor/bw-ue-gfx-01-8987` (board alias `ai/grok/bw-ue-gfx-01`). PR targets `ai/chatgpt/bw-ue-01-foundation`, not browser main.

## Claim / non-overlap

| Lane | Owner | This task |
|------|-------|-----------|
| Gameplay / save / construction | ChatGPT | Untouched |
| World-port meshes, AshwickPreview, ElasticBandVisual, UI | Dot (UE-DOT-01+) | Untouched |
| PBR recipes, chemical shaders/Niagara, atmosphere/PP, scalability | **Grok Build** | **Owned** |

Issue #25 comment write returned **403** for this agent; claim mirrored in the private Shared AI Developer Log, this file, `MIGRATION-BOARD.md`, `TASKS.md`, `HANDOVER.md`, and the PR body.

## Delivered (text-diffable)

- Plugin `unreal/Plugins/BlackwaterGraphics/` — subsystem, material library, chemical pool component, atmosphere/scalability library, automation tests, HLSL (`BWChemicalPool.usf`, `BWAtmospherePost.usf`)
- Catalogs `unreal/Data/Graphics/*.json` — PBR, atmosphere/scalability, Niagara mist recipe
- Config `DefaultScalability.ini`, `DefaultDeviceProfiles.ini`
- Editor automation `unreal/Scripts/Editor/bw_ue_gfx_01_create_assets.py`
- Offline validator `unreal/Scripts/validate_bw_ue_gfx_01.py`
- `Blackwater.uproject` enables Niagara + BlackwaterGraphics only

## Not claimed as cooked / verified

Binary `.uasset` materials/Niagara systems are **not** committed. Run the editor Python script on Windows UE 5.9 to create `/Game/Blackwater/Graphics/**` shells, then wire Custom nodes to the mapped shader path `/Plugin/BlackwaterGraphics/...`.

## Local Unreal Editor tests required

1. Open `unreal/Blackwater.uproject`, compile BlackwaterEditor.
2. Confirm plugin loads; Automation: `Blackwater.Graphics.PBRCatalog` and `Blackwater.Graphics.AtmosphereScalability`.
3. Execute `bw_ue_gfx_01_create_assets.py`; open created materials; attach Custom HLSL includes.
4. Place a plane + `UBlackwaterChemicalPoolComponent`; call subsystem `SetQualityTier` / `ApplyAtmosphereProfile` (`chemical_cave`, `surface_night`).
5. PIE desktop; package Android Mid profile; check mist spawn scales down on Mobile Low.
6. Confirm ChatGPT gameplay and Dot world-port files unchanged.

## Offline tests run here

```bash
python3 unreal/Scripts/validate_bw_ue_gfx_01.py
```

No GPU cook, PIE, or device package in this environment.
