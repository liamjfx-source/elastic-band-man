# Elastic Band Man: Blackwater

Codex handoff of the existing v0.3 browser prototype. The main entry point `index.html` is an unchanged copy of the last delivered build. `assets/character-reference.png` is the original visual reference, and `archive/` holds the earlier versions. `AGENTS.md` contains the authoritative project direction and next task.

## Run locally
From this directory, run `python3 -m http.server 8080` and open `http://localhost:8080/`. The current HTML is standalone, with inline JavaScript/CSS and WebGL rendering. On a phone, use a reachable development server URL instead of localhost. A private test deployment may be preferable. No server or public hosting is included or configured.

## Current status
The earlier build reported local gameplay checks for gathering, ownership/storage, demolition, construction, underground travel and persistence. WebGL rendering and mobile performance were not verified in the previous environment. Multiplayer is not implemented. This handoff is not a graphics update: the next task is v0.4 visual development.

## Codex first task
Read AGENTS.md and inspect the existing v0.3 game. Develop and test the v0.4 graphical upgrade in the same codebase. Preserve gameplay and mobile browser compatibility. Provide real in-game screenshots, test results, and a playable version. Work incrementally and commit changes.
