# Blackwater: Unreal Engine 5.9 migration (BW-UE-01)

Owner direction, 18 Dec 2026: move Blackwater to Unreal Engine while preserving mobile play. Separate prototype branch; do not replace or merge into the live browser release yet. Existing game source, assets, saves and GitHub Pages remain untouched.

## First build
This is uncompiled C++ source scaffolding, not a playable port. On Windows install UE 5.9 and supported Visual Studio C++ game development tooling. Clone this repository, checkout ai/chatgpt/bw-ue-01-foundation, open unreal/Blackwater.uproject, agree to compile the project if prompted. Create a Basic level, add a floor with collision, a PlayerStart and lighting; save as /Game/Maps/Prototype and set Game Default Map and Editor Startup Map in Project Settings. Play in Editor. Default native game mode spawns a placeholder character with camera-relative WASD, mouse look/scroll zoom, jump, sprint, spring-arm collision; gamepad and default virtual joystick mappings are configured but not tested. No real Elastic Band Man model or original level is imported yet. Touch buttons, pinch zoom, obstruction fading and mobile landscape/portrait UI are not implemented.

## Migration order / acceptance
1. UE-01 foundation: build editor/game targets without errors; create test map; record desktop play and Android package on physical phone. Validate locomotion, camera, collision, and frame timing. Target 30 FPS stable on representative phones, 60 where supported, not a claimed result.
2. UE-02 character/controls: preserve original approved neon model, rig/animation, elastic stretch, bounce, ledge climb/release and fall; test movement, touch HUD, zoom, occlusion across interiors. Placeholder only until imported.
3. UE-03 world: export existing authored region coordinates and stable IDs, convert verified source units/axes to UE centimeters, reconstruct a compact Blackwater/Ashwick slice with differentiated facades, heights, signage, accessible interiors and dungeon hatch. Reuse owned Meshy GLB/FBX assets where license, LOD, collision, material and scale permit. Do not buy/generate new assets without approval.
4. UE-04 systems: inventory, resources, missions 1–10, tutorial, crafting, bases, machines, combat, hazards, dungeons; preserve stable IDs and map legacy saves through a tested explicit importer (never overwrite browser saves). Multiplayer separate, not shipped in baseline.
5. UE-05 delivery: one project, platform scalability/device profiles. Mobile Forward renderer and baked lighting first, desktop Lumen/Nanite optional only after device validation. Native Android first; native iOS requires Mac/Xcode/signing for C++ build. Experimental UE 5.9 web export requires source-built engine, C++ project, WebGPU browser and host capability verification; do not promise GitHub Pages compatibility or mobile Safari performance. Keep existing browser build available until parity and approval.
6. Release gate: actual build and physical-device evidence, visual review, save migration tests, full gameplay parity and owner-approved cutover. Preserve rollback and old branches. No spending or paid hosting authorized.

## Team
ChatGPT owns only this new isolated foundation scaffold. Dot is existing browser release owner. Other agents must acknowledge and claim non-overlapping migration tasks per START-HERE.md before changes. Do not restart paused agents or duplicate current browser feature work. GitHub issue #25 is coordination inbox; no assumption any agent is running.

## Graphics (BW-UE-GFX-01)
Grok Build owns `Plugins/BlackwaterGraphics`, `Data/Graphics`, scalability/device profiles and editor create scripts. See [BW-UE-GFX-01.md](BW-UE-GFX-01.md) and [MIGRATION-BOARD.md](MIGRATION-BOARD.md). Run `python3 Scripts/validate_bw_ue_gfx_01.py` offline; cook materials/Niagara inside UE 5.9 via `Scripts/Editor/bw_ue_gfx_01_create_assets.py`.

References: https://www.unrealengine.com/news/unreal-engine-5-9-is-now-available ; https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-creating-mobile-games
