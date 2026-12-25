# For AI agents working on this repo

**Using** the engine in another project? Read [SKILL.md](SKILL.md) instead. **Changing** the engine? Read this page, then [docs/history.md](docs/history.md): what was tried and why it was changed.

## Where things are

| Folder | What is in it | Licence |
|---|---|---|
| `runtime/` | what a website or game loads; one file for each building block, its manual in its first lines | MIT |
| `templates/` | what `new site` and `new game` copy | MIT |
| `cli.mjs` | the one way in; it only passes on | GPL |
| `pipelines/<kind>/` | from a short text file to a model, `run.mjs` with a `GUIDE.md` beside it | GPL |
| `shared/` | what pipelines and commands have in common | GPL |
| `examples/` | example jobs and finished models in `3d/`, the demo world, the page of the guide, a film, a model in code | GPL |
| `viewer/` | the pages that show and photograph models | GPL |
| `docs/` | guides; [docs/README.md](docs/README.md) is the index | GPL |

## Rules

1. **Nothing GPL may enter `runtime/` or `templates/`,** and they import nothing but each other, `three` and the packages named in [docs/licences.md](docs/licences.md). A test checks it.
2. Elsewhere add only code with a fitting licence (MIT, BSD, Apache-2.0, CC0) and write it into docs/licences.md.
3. Few tokens for the user is the aim: a job file stays short, a command prints one line, a guide is read alone.
4. Nothing about any particular game or customer belongs in here.
5. A new file in `runtime/` begins with comment lines: what it does in one sentence, an example, every setting. Then run `npm run docs`.
6. A new page in `docs/` gets a line in docs/README.md. Never write down a number you cannot trace.
7. Never fetch outside tools, accept licences or start big downloads by yourself: `node cli.mjs tools` shows the warnings, the owner decides.

## After a change

| Changed | Run |
|---|---|
| anything | `npm test` (half a minute), `npm run format` |
| a building block in `runtime/` | `npm run fuzz`: hundreds of absurd settings |
| a template, `stage.js`, `studio.js` | `node cli.mjs site <template>`, then `judge` and `monkey` with its address, and look at the sheet |
| movement, light, camera | `node cli.mjs demo`, and play it |
| clothes | `node pipelines/characters/clipping.mjs crimson_ronin` |

`examples/3d/out/<id>/report.json` tells how the last build went: `running`, `ok`, `needs_work` (made, but a check failed) or `failed` (with the error). Look at the picture too; numbers do not see ugly.
