# Contributing

Thank you for helping. Small, tested changes are the easiest to take.

```bash
git clone https://github.com/Shiv-007i/3D-Engine.git
cd 3D-Engine
npm ci --ignore-scripts
npm test
node cli.mjs demo
```

Tests need no Blender. Some of them open Chrome or Edge if there is one.

1. Open an issue first for anything larger than a repair, so that nobody works twice.
2. Read [AGENTS.md](AGENTS.md): where things are, the licence border, what to run after which change. It is written for AI agents and is just as true for people.
3. Look into [docs/history.md](docs/history.md) before you replace something: it may have been tried.
4. Changed something one can see? Add a picture before and after to the pull request.
5. `npm test` and `npm run format:check` must pass.

What you add to `runtime/` or `templates/` is published under MIT, everything else under GPL-3.0-or-later. Name the source and licence of everything that is not your own work in [docs/licences.md](docs/licences.md).
