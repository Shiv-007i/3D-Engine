# Getting started

From an empty folder to a 3D page that is yours. You need [Node.js](https://nodejs.org) 22.12 or newer, and Chrome or Edge for the pictures.

## 1. Install

```bash
npm install --global --allow-git=root github:Shiv-007i/3D-Engine
agent-3d check          # what works on this computer, and what is missing
```

Without `--global` it goes into one project; write `npx agent-3d` there instead of `agent-3d`.

## 2. Copy a template

```bash
agent-3d site machine            # look at a template first (product, machine, character, playground, game)
agent-3d new site my_shop        # copy "product" into my_shop/
cd my_shop
npm install
npm run dev                      # http://localhost:5173
```

`my_shop/README.md` says what to change, in which order: words, your own model, camera, colours. The folder needs the engine no longer.

## 3. Look at it with the engine's eyes

Leave `npm run dev` running. In a second window:

```bash
agent-3d judge http://localhost:5173 sheet.webp
```

You get one sheet with every moment on laptop and phone, and a short list: errors, slow pictures, stops, texts that cannot be read. Repair the weakest thing and look again. Three such rounds do more than a longer first prompt.

## 4. Add a building block

Choose one from the [reference](runtime.md) and read the first lines of its file. In a project of your own:

```bash
npm install --allow-git=root github:Shiv-007i/3D-Engine three@0.188.0
```

```js
import * as THREE from 'three';
import { createDrift } from 'agent-3d/drift';

const smoke = createDrift({ kind: 'steam', most: 80 });
scene.add(smoke.object);
// in each picture:
smoke.blow([0, 1, 0], [0, 0.4, 0]);
smoke.update(seconds);
```

With Vite, tell it not to bundle the two ahead of time, or three.js may be loaded twice:

```js
// vite.config.js
export default { optimizeDeps: { exclude: ['three', 'agent-3d'] } };
```

## 5. Finish

```bash
npm run build && npm run preview
agent-3d visit http://localhost:4173     # weight, slow phone, no motion, no 3D
```

Put the folder `dist/` on any web host.

## With an AI agent

- **Claude Code:** `agent-3d install` once, then ask for what you want in plain words.
- **Others:** tell the agent to read `SKILL.md` in the installed package. It lists every command and names the one guide for each task.
