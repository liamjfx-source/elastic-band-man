# BW-BOSS-01 | Voss encounter adapter

This optional module covers the existing Director in the Relay Lab. The district catalogue on the other contributor's branch is separate. No new chambers, bosses, missions or equipment are required.

## How to play

Approach Voss. The panel shows his phase and remaining health. When **Dodge** appears, move outside the marked splash circle or time a bounce so you are in the air at impact. Use a close lash to interrupt phase I. At half health phase II can finish its strike through a lash. The recovery countdown shows the time before another attack can start. Defeating Voss awards the existing ten metal and drops one recoverable band. The cleared fight remains cleared on reload.

## Ownership and state

- The host's species, fighter identity, line of sight, wind fraction, splash radius, bounce, damage and loot are authoritative. The adapter interprets that state and paints the existing encounter panel. It does not run an independent combat timer or mint a second reward.
- The controller accepts a phase profile in descending health order. The two phases mirror the existing Director threshold and 1.22× strike speed. Recheck the profile if the combat owner changes the host rules. The second profile in the logic test is a fixture.
- The adapter cancels transient attacks on exit, death, training or a move beyond the host's 28 m simulation range. This prevents a frozen strike from landing immediately on return. Damage persists through the existing foeHealth map. Reload reconstructs phase from HP. No extra save keys or recovery of spent ammunition are introduced.
- The optional installation runs after host startup and wraps the combat step, threat display, encounter reset and end of play. Review those seams with ChatGPT and Dot before enabling. No shared runtime or tutorial file is edited. Existing per-enemy world bars remain in place.

## Reproduce

Run `node tests/boss_encounter_logic.js`. For the temporary WebGL build, fetch the original crafting pin for its test helper and use Chromium and Python Playwright.

```sh
fixture=$(mktemp -d)
git show 2ff0315892cd405d87946f6ceb37b336b4f7a993:tests/crafting_browser.py > "$fixture/crafting_browser.py"
PYTHONPATH="$fixture" python -B tests/boss_encounter_browser.py
```

The test steps frames and teleports between objectives. It does not measure play time, difficulty or performance on real handsets.
