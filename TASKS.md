# Blackwater — AI task board
Updated 2026-12-16. Baseline: main, v0.14.1 per CHANGELOG.md; verify current commit and deployment before work.
This board is a coordination plan, not evidence that work is running. Only Liam starts agents. Record actual claims, branch and base commit in HANDOVER.md or a GitHub issue before edits. One owner per task; do not edit shared files concurrently.

| ID | Owner | Status | Task | Deliverable |
|---|---|---|---|---|
| BW-01 | Grok | Audit delivered; patch review pending | Audit mobile graphics/performance and rendering | Ranked bottlenecks, exact source references, small unified diff if verified; no renderer rewrite |
| BW-02 | ChatGPT | Specification complete | Develop missions 6–10, NPC dialogue, lore and blueprint prerequisites | [Chapter II specification](design/CHAPTER-II.md); runtime not implemented |
| BW-03 | Codex | Ready | Validate v0.14.0 in browser; test touch, old saves, mission gates and crafting; fix regressions | Test report, scoped PR, reproducible build |
| BW-04 | Codex | Blocked by BW-03 validation | Implement evidence retrieval, research, excavation and machinery progression incrementally | Tests, source changes and generated build |
| BW-05 | Grok | After BW-01 | Implement one agreed mobile rendering optimisation | Standalone patch; baseline/after measurements if possible |
| BW-06 | ChatGPT/Codex | After review | Integrate accepted patches, rebuild and release | Review, tests, changelog and Pages verification |
| BW-07 | ChatGPT | Implemented; browser test pending | NPC map markers and mission navigation | v0.14.1 source, generated build and map logic tests |

Use one feature branch per task (e.g. ai/grok/bw-01, ai/codex/bw-03). Grok without repository write access supplies patch and report via Liam. Codex or ChatGPT imports on an integration branch; do not paste entire replacement HTML over main. Any task touching source.html, assemble.py or generated output needs integration-owner coordination.
