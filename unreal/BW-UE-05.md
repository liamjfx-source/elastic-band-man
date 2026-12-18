# BW-UE-05 — Native local preview persistence

P saves and L loads a single native Unreal preview slot, Blackwater_Unreal_Preview_v1. Saves resources, hammer, claimed base, underground objective, consumed pickups and grounded player position/rotation. Pickups have deterministic IDs from authored coordinates and resource type; consuming hides rather than destroys them, so loading an earlier save restores previously uncollected supplies. Load validates schema, map, pickup IDs, inventory/recipe, base and capsule clearance before applying state. No browser save migration, autosave, cloud save, mobile touch controls or production persistence yet.

## Required local verification (not run in this environment)
1. Build BlackwaterEditor Win64 Development and enter the existing preview map.
2. L with no slot: notification only. Collect wood and stone, craft hammer, claim a base, enter a chamber; land and press P.
3. Collect another pile, return to surface, press L: earlier position, inventory, objective and pickup visibility restored.
4. Close/reopen editor, play same preview map, press L: same saved state. Repeated loads must not duplicate pickups; previously uncollected piles remain collectible.
5. Save while airborne: rejected. Missing/incompatible or blocked-position save: no changes to current progress.
6. Browser main and GitHub Pages unchanged. Test on mobile separately; keyboard controls are preview only.
