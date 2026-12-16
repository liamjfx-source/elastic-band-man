# Elastic Band Man: Blackwater

Atmospheric 3D browser survival game. Current source baseline is v0.14.0 Resistance & Progression per [CHANGELOG.md](CHANGELOG.md); verify current deployment and test status there.

**[Play Blackwater](https://liamjfx-source.github.io/elastic-band-man/Blackwater.html)** · **[AI development hub](AI-HUB.md)** · [Task board](TASKS.md) · [Agent instructions](AGENTS.md) · [Handover](HANDOVER.md) · [Roadmap](ROADMAP.md)

## Development
Canonical game source: source.html, construction/, progression/ and assemble.py. Preserve the original asset donor and character reference. Rebuild with `python3 assemble.py` after source changes and follow current changelog/build instructions. Serve locally with `python3 -m http.server 8080` and open http://localhost:8080/docs/Blackwater.html (verify generated output). The original index.html is a historical baseline, not the current game.

Work on scoped branches, test browser and mobile controls, preserve saves and existing gameplay, and review changes before publishing to existing GitHub Pages. Multiplayer remains planned, not implemented. See CHANGELOG.md for detailed verified and unverified features.

## Collaboration
ChatGPT, Codex and Grok share this repository as project memory. The hub provides prompts and a manual patch workflow for Grok without cloud agents. Keep credentials outside this public repo.
