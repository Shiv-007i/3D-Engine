# Your game

```
npm install
npm run dev       # opens at http://localhost:5173
npm run build     # the finished game, in dist/: put that folder on any web host
```

Keys, mouse, one finger and a gamepad all work already, and so do the loading page, the title, pause and the end.

**Make it yours, in this order.** All of it is in `main.js`, about 250 lines in five parts.

1. **SETTINGS:** how many lights, how long the night, how fast the boat. Play after every change.
2. **The world:** the colours of the hour (`moods`) and the painted layers (`ridge`, `firs`).
3. **The things in it:** boat, lights and rocks are small functions that make a shape. Replace one at a time.
4. **The rules:** `begin` starts a round, `update` runs in every picture, `game.end` shows the last page with its numbers.
5. **The words:** title and help stand in `createGame({ ... })`, the page's name in `index.html`.

**Look at it without playing:** `http://localhost:5173/?auto=1` plays by itself.
**Try to break it:** `agent-3d monkey http://localhost:5173/`, all keys at once, pauses, swipes and small windows, and says what went wrong.

This folder needs nothing but `npm install`. For `agent-3d`: `npm install --global --allow-git=root github:Shiv-007i/3D-Engine`
How to build games with it: https://github.com/Shiv-007i/3D-Engine/blob/main/docs/making-games.md

You may sell this. Leave `engine/LICENSE` where it is.
