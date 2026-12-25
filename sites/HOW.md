# Your website

```
npm install
npm run dev       # opens at http://localhost:5173
npm run build     # the finished page, in dist/: put that folder on any web host
```

**Make it yours, in this order**

1. **Words:** `index.html`. Every scene is one `<section data-shot="...">`. Delete a section and its line in `main.js` to have fewer scenes. The order form only says thank you: connect it to your own mail or shop.
2. **Your thing:** put a `.glb` file into `public/`. In the bowl example write its name behind `MODEL` in `main.js`; in the figure example change the names in `figure(...)`.
3. **Pictures:** the table `SHOTS` in `main.js`: where the camera stands (`eye`), where it looks (`look`), on which side the words are, and the colours. Open `http://localhost:5173/?still=hero` to see one scene standing still.
4. **Colours of buttons, sizes, typefaces:** `style.css`.
5. **The still picture that shows before the 3D is there:** `node <engine>/cli.mjs poster <this folder>`. Make it again whenever the first scene changes.
6. **Is it good enough?** `npm run build`, `npm run preview`, then `node <engine>/cli.mjs visit http://localhost:4173/`

`<engine>` is the folder of https://github.com/Shiv-007i/3D-Engine. Its handbook, `docs/handbook.md`, helps with taste, light, speed and prices.

You may sell this site. Leave the `LICENSE` files and the `OFL-*.txt` beside the fonts where they are.
