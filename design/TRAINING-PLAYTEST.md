# Guided tutorial playtest

Pinned source: Grok's BW-TUT-03, 6df2fd517eeb971147647358a2afb6517686eed8 on PR #10. This is the playable Awakening lesson plus introductory orientation through the six-bay facility, not all twelve planned lessons. The canonical Game and Field Guide are unchanged.

To rebuild, assemble the pinned source in a separate checkout using its own assemble.py. Run `python3 scripts/build_training_preview.py <tutorial-checkout>/docs/Blackwater.html 6df2fd517eeb971147647358a2afb6517686eed8 docs/Blackwater-Training-Preview.html`. Serve the result beside the existing original donor model and assets. The preview namespace is completely separate, including camera/tracker preferences, not just the training save. Finishing or skipping returns to the preview menu; its explicit main-game link opens the standard game. This is a preview packaging transformation, not a change to Grok's lesson or an alternate release.

Run `PREVIEW_URL=http://127.0.0.1:3452/docs/Blackwater-Training-Preview.html CHROME=/path/to/chromium python3 tests/bw_training_preview_browser.py`. It uses a disposable browser, original-save sentinels, actual touchdown/swipe/joystick input, the launch button, completion sheet, map, refresh and discard. Verify deployed bytes and recheck the canonical page before reporting a new preview live.
