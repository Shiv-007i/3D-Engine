# For AI agents working on this repo

- **Using** the engine in another project: read [SKILL.md](SKILL.md). **Changing** the engine: read this, then [docs/story.md](docs/story.md), which tells what was tried and failed.
- Few tokens for the user is the aim: measure how many letters a job file needs.
- This repo is a tool of its own. Nothing about any particular game belongs in it.
- One way in: `node cli.mjs`. Each pipeline is `pipelines/<kind>/run.mjs` with a GUIDE.md beside it; what they share is in `shared/`; what a game loads is in `runtime/`.
- `3d/out/<id>/report.json` tells how the last build went: `running`, `ok`, `needs_work` (made, but a check failed) or `failed` (with the error). Look at the picture too; numbers do not see ugly.
- After a change: `npm test` (about a minute). After a change to a building block in `runtime/` (parts, life, cup, ocean, cut, shatter, merge): `node test/fuzz.mjs`, hundreds of absurd settings in 20 seconds. After a change to clothes: `node pipelines/characters/clipping.mjs crimson_ronin`. After a change to movement: play `node cli.mjs demo`.
- Two licences: `runtime/` and the example sites `sites/bowl/`, `sites/watch/`, `sites/keys/`, `sites/cabin/`, `sites/house/`, `sites/soda/`, `sites/courier/`, `sites/balloon/`, `sites/warm/`, `sites/flowers/`, `sites/dust/`, `sites/lift/`, `sites/play/`, `sites/shoal/`, `sites/wanderer/` are MIT, because they go into other people's games and sites; all the rest is GPL-3.0-or-later. **Nothing GPL may enter those folders,** and they may import nothing from outside them but `three` and the packages named in docs/licences.md. Elsewhere add only code whose licence fits (MIT, BSD, Apache-2.0, CC0). Write everything into docs/licences.md.
- Every question has one page: [docs/handbook.md](docs/handbook.md). A new page gets a line there. Mark what we tried ourselves with **(ours)**, link the source of everything else, and never write down a number you cannot trace.
- Outside repos, install or not, and weights: [docs/repos.md](docs/repos.md). Programs: [docs/downloads.md](docs/downloads.md). Keep both true when something changes.
- Building a site or a game with the engine? Read `docs/hints.md` first (two minutes), and look at your work with `node cli.mjs judge <address>`.
- `sites/` holds example websites. After a change there or in `stage.js`: `node cli.mjs site`, photographs of every `?still=`, laptop and phone, then `node cli.mjs visit` on the finished build. New poster: `node cli.mjs poster sites/bowl`.
- Never fetch outside tools, accept licences or start big downloads by yourself: `node cli.mjs tools` shows the warnings, the owner decides.
- Optional, a map of the code that saves reading: `graphify extract . --code-only --max-workers 2`, then `graphify callers createCloth`. Without the limit it starts a worker for every processor core and Windows may stop them for lack of memory.
