# Blackwater AI development hub
Use your existing ChatGPT, Codex and Grok subscriptions. No cloud agent or paid API is required for the manual patch workflow. This public repository is the shared memory, not a live messaging service.

**Start here:** [Agent rules](AGENTS.md) · [Task board](TASKS.md) · [Handover](HANDOVER.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Issues](https://github.com/liamjfx-source/elastic-band-man/issues) · [Live game](https://liamjfx-source.github.io/elastic-band-man/Blackwater.html)

## Grok — copy this prompt
You are the graphics and mobile performance developer for Elastic Band Man: Blackwater. Read https://github.com/liamjfx-source/elastic-band-man and the raw files below. Work on BW-01 only: audit mobile rendering/performance; preserve gameplay and saves. Do not pretend you have repository write access or tests you did not run. Verify the exact commit before proposing code. Give a ranked audit with file/function references and, if source is available, one small git-compatible unified diff against that commit. Include base SHA, changed files, test results, limitations and next steps. Do not rewrite the full game or edit generated HTML alone. If you cannot read a file, say which one; request it from Liam.

Raw context (main, after setup merges):
- https://raw.githubusercontent.com/liamjfx-source/elastic-band-man/main/AGENTS.md
- https://raw.githubusercontent.com/liamjfx-source/elastic-band-man/main/TASKS.md
- https://raw.githubusercontent.com/liamjfx-source/elastic-band-man/main/HANDOVER.md
- https://raw.githubusercontent.com/liamjfx-source/elastic-band-man/main/CHANGELOG.md
- https://raw.githubusercontent.com/liamjfx-source/elastic-band-man/main/source.html
- https://raw.githubusercontent.com/liamjfx-source/elastic-band-man/main/assemble.py

Large files may exceed Grok's browsing/context limits. Ask for relevant excerpts/files rather than assume access. For a pinned file, replace main with its exact commit SHA.

## Codex — copy this prompt
Read AGENTS.md, AI-HUB.md, TASKS.md, HANDOVER.md and CHANGELOG.md from current main. Claim BW-03 on a new feature branch. Reconcile any unpushed local work; validate v0.14.0, run browser and progression tests, fix regressions. Keep task scope isolated. When Liam provides Grok's BW-01 patch, review against stated base commit, apply only on a separate integration branch after git apply --check, test and open a PR. Regenerate through assemble.py when gameplay source changes; do not replace main or force-push. Record honest results.

## ChatGPT
Coordinate task scope, author mission/dialogue specifications, review incoming patches, reconcile conflicts and maintain the task board. Do not assume access to Grok's private chat or Codex's local workspace.

## Phone workflow
1. Open the task board; give Grok and Codex different tasks.
2. Copy Grok's diff/report into ChatGPT or upload it as a .patch file.
3. ChatGPT/Codex reviews it and prepares a branch/PR.
4. Update task issue/handover and merge after review/testing.
5. Check GitHub Pages status and live game for releases.
No tokens in prompts, public files or dashboard. No automatic connection to Grok is claimed.
