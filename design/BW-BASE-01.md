# BW-BASE-01 | Customise base

At a claimed base, open **Game menu → My base → Customise base**. Choose a nearby player-built wall, brick wall or crate by distance and direction. You can add a sign, change paint, fit cladding or make a storage bench or low cupboard. Enter a blank label to remove the lettering. Changes are committed with Apply. Closing or backing out discards the form.

Cladding costs one wood or stone. The first sign on a wall costs one wood, and each change to a furniture fitting costs one wood. Changing text, paint, removing a fitting or stripping cladding is free. No materials are recovered from a finish. The base has a single common stock. Labels do not create additional inventory. This balance and the appearance need design review.

## Boundaries

This is an opt-in adapter after the progression scripts. It reuses the existing menu, dialog, construction draw call, payment, movable piece list, storage and save. New data lives in the optional decor field on each placed piece. A change invalidates the scenery cache. Collision, original materials, salvage, HP, movement, undo and recipes remain the host's responsibility. The original shells and doors are excluded. Labels are plain text, with glyphs rendered as cached horizontal runs on both faces. They use depth-tested geometry and no new textures. Long labels on many pieces increase vertex counts. Check dense bases on hardware before release.

## Checking the candidate

Run `node tests/base_custom_logic.js`. The browser test reuses the temporary assembly helper from crafting PR #36. Only this module is added to the game. With the PR commit fetched locally, Playwright and Chromium installed, run from the repo root.

```sh
fixture=$(mktemp -d)
git show 2ff0315892cd405d87946f6ceb37b336b4f7a993:tests/crafting_browser.py > "$fixture/crafting_browser.py"
PYTHONPATH="$fixture" python -B tests/base_custom_browser.py
```

The local test seeds a claim and supplies, places real pieces, exercises the editor, drags a wall and reloads the page. It does not edit the production build or establish phone performance.
