# Blackwater visual and performance checks

This harness compares two locally served Blackwater builds using the same Chromium software-WebGL renderer, camera fixtures, drawing-buffer dimensions, and disposable browser state. It does not modify saves or gameplay. The scenes and crop masks reuse Grok's QA-06 manifest; matched timing follows GFX-05. The software result is not handset FPS or a replacement for touch, save, or mission tests.

Prerequisites: Python with Playwright, Pillow and NumPy and a Chromium executable. Export CHROME if Chromium is not on PATH. Serve separate tested baseline and candidate checkouts after assembling each with `python3 assemble.py --standalone /tmp/<unique-name>.html`.

```sh
python3 tests/release_gates.py \
  --baseline http://127.0.0.1:3275/docs/Blackwater.html \
  --candidate http://127.0.0.1:3276/docs/Blackwater.html \
  --out /tmp/blackwater-release
```

- Two missing QA-06 references only: add `--scene character_hero_night --scene oz13_chemical_pool_cave`. Both scenes use the original reference framing; check that the figure remains readable and green pool geometry is visible. Existing masks include character, hazard, and background.
- Use `--skip-timing` for a visual-only review. Use `--smoke` to exercise the full pipeline quickly; **a smoke run does not certify performance**. For capture isolation first compare a build against itself.
- For a normal run the timing leg takes five alternating pairs of 30 post-warmup timed frames per build in each phone orientation. Auto-tuning is disabled by explicit stepping. Drawing-buffer size, fixed scale, camera, player position, WebGL errors and capture metadata are checked. The synchronized timing includes GPU completion via readback. Submission timing may include driver work and is not pure CPU time. Compare median and p95 plus the raw batch medians in `report.json`; use the 8% median, 20% p95 limits. Baseline batch spread over 4% is inconclusive, not a pass. Close competing workloads and repeat; never lower resolution to get a pass.
- Screenshots are saved beside `report.json`, with luminance, nonblack, green-hazard and pixel-difference stats per crop. Mean RGB difference and fraction of pixels with any channel delta above 24 are compared against QA-06 limits. These are a subset of QA-06 metrics, not its separate full SSIM/hue evaluator. Review a deliberate art change and its real captures before accepting a new reference. The script never updates a reference build.
- Exit status: 0 for passed requested checks (or successful smoke); 1 for failing visual or timing gates; 2 for noisy full timing; browser or fixture errors abort. For changes neither result justifies using the user's live saves.

## Related checks

Continue running `tests/regression.py`, `tests/story_browser.py`, and the feature-specific checks on the candidate. `tests/dungeon_browser.py` verifies hatch and ladder placement, entry, expansion, legacy emergency exit, and reload with disposable saves on the real map. Run the tutorial's own end-to-end isolation tests when its integration candidate is available.

For QA-10, retain the shipped 34 ms desktop and 40 ms mobile minimum redraw intervals for the next gesture slice. At 60 Hz these allow roughly 20 rendered Talk frames per second; they aren't a 30 FPS guarantee. Compare the first resumed pose with a no-close control at the same animation time: use 5 mm for **additional** close-induced discontinuity, not for total movement between frames. Keep a separate 20 mm bound on total joint travel across a normal 60 Hz close transition. Check low-rate Talk sampling separately and don't confuse normal eased motion with a snap. Keep simulation, camera during Talk, saves and placards frozen or locked as tested. Higher Talk cadence needs a separate visual/performance candidate.
