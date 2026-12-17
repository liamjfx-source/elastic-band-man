# BW-28 Modular architecture pilot
17 December 2026 — Owner-approved direction. Original Blackwater industrial survival identity for ages 7–11; intuitive controls without copying another game's aesthetic or interface.

- GLB, metres, Y-up, bottom-centre origin. Engine-owned exact dimensions, snap grid, durability, resource costs, collision, apertures and interaction points; imported meshes visual only after validation.
- Wall pitch 2 m, height 3 m, thickness masonry .25 m, timber .18 m. Floors 2 x 2 m. Door aperture nominal 1.1 x 2.15 m; validate against actual collision envelope and widen as needed. No threshold mesh blocking the opening. Roof walk surfaces and stair collision explicitly defined.
- Aim for ~500 triangles per wall; shared materials/atlases, reuse and batching. Preserve character, trees, furniture, machinery, props and all original assets until replacement tested. Build one prototype house, verify collision, door entry, roof landing, salvage, performance, mission access and save compatibility. If AI-generated geometry is imprecise, use deterministic procedural mesh and Meshy textures instead.
- Meshy geometry previews created (30 credits total, 10 each; no texture/import yet):
  - brick-wall: 01a28368-466c-728a-be08-3b73b3d17c15
  - brick-doorway: 01a28368-57da-73a0-a81c-2fe892dc13ab
  - timber-wall: 01a28368-662a-714a-9eae-5747d426653e
- Next after validation: windows, corners, floors, beams, stairs, ladders, pitched and flat roof sections, ridge, bunker hatch, tunnel walls.
- Current gameplay baseline v0.14.6-hud6 at 04f51ddef95aa2067da8a40ed70f7bbf7ce2d1e7; Pages run 50016875750 succeeded. BW-27 foundry and rooftop stretch not committed; visible bunker entrance not implemented. Do not report as live. Preserve BW-20 through BW-26 and reconcile Codex BW-03/BW-04 without overwriting main.

## BW-28 — Texturing jobs (owner authorized)
17 December 2026: all three geometry previews succeeded. Submitted three 2K PBR Meshy-7 refine jobs at 10 credits each. Brick wall: 01a28394-fc58-765e-af1c-7ff1e5daedba; brick doorway: 01a28395-0e89-7331-ba2c-292bd2275c60; timber wall: 01a28395-2780-77df-a356-02f58d87f4cc. Status at check: SUCCEEDED 100%, SUCCEEDED 100%, SUCCEEDED 100%. Do not generate or texture duplicates. Next: get_task on these exact IDs; download finished GLBs; validate dimensions/open doorway and normalize using engine-owned geometry, import on scoped prototype branch. No new credits authorized beyond this batch. Textures/import not yet verified; no live game changes.

## BW-28 — API transfer bridge
Meshy web agent confirmed GitHub login is OAuth only. Prepared a manual GitHub Actions workflow `.github/workflows/meshy-import.yml` and GET-only `scripts/import_meshy_bw28.py`, with allowlisted IDs in `scripts/meshy-bw28-tasks.json`. Owner must configure a dedicated `MESHY_API_KEY` Actions secret (restrict credit spending as far as Meshy allows; never paste into chat/docs/repository) and manually run from main. Workflow validates all three self-contained textured GLBs and pushes only raw assets and SHA-256 manifest to `ai/meshy/bw-28-modular`; no main gameplay or generation requests. Revoke dedicated key after transfer if no longer needed. Real API authentication and actual asset retrieval remain untested; task IDs may be unavailable to a separate REST credential. H-001 remains fallback until verified. Do not regenerate.

BW-28 | API TRANSFER BLOCKED | GitHub runs 50037314754, 50037624039, 50037789276. GitHub picked up MESHY_API_KEY, both current and legacy REST endpoints returned completed task but neither returned a GLB URL or available formats. Meshy connector still exposes separate downloadable GLBs. No files imported and no new credits spent. Restored manual-only workflow trigger. H-002 setup completed; H-001 direct download/upload fallback remains open. Do not regenerate models or retry identical API calls. Revoke dedicated API key if not needed.
