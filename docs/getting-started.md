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

## 4. Finish

```bash
npm run build
npm run preview
agent-3d visit http://localhost:4173     # weight, slow phone, no motion, no 3D
```

Put the folder `dist/` on any web host.

## Or: your own page from single parts

A bowl of tea from three building blocks. The [reference](runtime.md) lists all of them; each file begins with its own manual.

![A mended bowl with steam](images/first-page.webp)

```bash
mkdir tea
cd tea
npm init -y
npm install --allow-git=root github:Shiv-007i/3D-Engine three@0.188.0 vite
```

`index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>A bowl of tea</title>
    <style>
      body {
        margin: 0;
        background: #2b2f38;
      }
    </style>
  </head>
  <body>
    <script type="module" src="/main.js"></script>
  </body>
</html>
```

`main.js`

```js
import * as THREE from 'three';
import { createCup } from 'agent-3d/cup';
import { createDrift } from 'agent-3d/drift';
import { createStudio } from 'agent-3d/studio';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#2b2f38');
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
camera.position.set(0, 1.5, 3.2);
camera.lookAt(0, 0.45, 0);

createStudio(renderer, scene, { mood: 'soft', size: 1 }); // light, and a shadow to stand on
const cup = await createCup({ glaze: 'tenmoku' }); // 1 wide, stands on 0
cup.set({ apart: 0, crack: 1, lacquer: 1, gold: 1 }, 0); // once broken, mended with gold
scene.add(cup.object);

const steam = createDrift({ kind: 'steam', most: 40, size: 0.35 });
scene.add(steam.object);

function fit() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', fit);
fit();

let last = 0;
let nextPuff = 0;
renderer.setAnimationLoop((now) => {
  const seconds = Math.min(0.05, (now - last) / 1000);
  last = now;
  // a puff every now and then: one in each picture would be a solid cloud
  if (now > nextPuff) {
    nextPuff = now + 160;
    steam.blow([(Math.random() - 0.5) * 0.3, 0.5, 0], [0, 0.12, 0]);
  }
  steam.update(seconds);
  cup.object.rotation.y += seconds * 0.2;
  renderer.render(scene, camera);
});
```

`vite.config.js`, so that three.js is not loaded twice

```js
export default { optimizeDeps: { exclude: ['three', 'agent-3d'] } };
```

```bash
npx vite             # http://localhost:5173
npx vite build       # the finished page, in dist/
```

## With an AI agent

- **Claude Code:** `agent-3d install` once, then ask for what you want in plain words.
- **Others:** tell the agent to read `SKILL.md` in the installed package. It lists every command and names the one guide for each task.
