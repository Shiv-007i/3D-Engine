// A pop-up book: pages turn about the spine, and what is glued into them stands up and folds away by the true geometry of a V-fold. For children's books, invitations, menus, stories
//   const book = createBook({ wide: 1.5, deep: 2, sheets: [{ front: canvasOrColour, back: canvasOrColour }, ...], end: canvas });
//       end: the last page. wide, deep: metres of one page; the spine lies along z, the reader sits at +z
//   book.fold(1, createCut({ ... }), { z: -0.4 });
//       glued into spread 1 (between the back of sheet 0 and the front of sheet 1). The cut's middle, x = 0, is the fold. z: where on the
//       spine. lean: 0.18, how far the wings come forward
//   scene.add(book.object);  book.turn(2.4);      0 closed, 1 the first spread lies open, 2.4 the third page is on its way
//   book.repaint(0, 'front', canvas)      a new picture on a page (a name on the cover)
// The mechanics: both halves stay rigid, their lower edges stay on the two pages, the fold between them leans back while the book closes.
//     Nothing is faked, so nothing goes through anything
// shortcut: a card taller than the paper behind it looks out over the edge while the page turns; keep high < z + deep / 2 to hide it
import * as THREE from 'three';
import { paperMaterial } from './paper.js';

const { sin, cos, atan2, tan, PI, min, max } = Math;
// one geometry becomes two at x = 0; triangles that cross the fold are cut there
export function halves(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry,
    names = ['position', 'normal', 'uv'],
    out = [{}, {}].map(() => ({ position: [], normal: [], uv: [] })),
    read = (n, i) => {
      const a = g.attributes[n];
      return Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]);
    },
    corner = (i) => Object.fromEntries(names.map((n) => [n, read(n, i)])),
    between = (a, b) => {
      const t = a.position[0] / (a.position[0] - b.position[0]);
      return Object.fromEntries(
        names.map((n) => [n, a[n].map((x, k) => (n === 'position' && k === 0 ? 0 : x + (b[n][k] - x) * t))]),
      );
    };
  for (let i = 0; i < g.attributes.position.count; i += 3) {
    const t = [corner(i), corner(i + 1), corner(i + 2)];
    for (const s of [0, 1]) {
      const inside = (v) => (s ? v.position[0] >= 0 : v.position[0] <= 0),
        poly = [];
      t.forEach((v, k) => {
        const w = t[(k + 1) % 3];
        if (inside(v)) poly.push(v);
        if (v.position[0] * w.position[0] < 0) poly.push(between(v, w));
      });
      for (let k = 1; k < poly.length - 1; k++)
        for (const v of [poly[0], poly[k], poly[k + 1]]) for (const n of names) out[s][n].push(...v[n]);
    }
  }
  return out.map((o) => {
    const h = new THREE.BufferGeometry();
    for (const n of names) h.setAttribute(n, new THREE.Float32BufferAttribute(o[n], n === 'uv' ? 2 : 3));
    return h;
  });
}
export function createBook({ wide = 1.5, deep = 2, thick = 0.028, sheets, end = '#fff6e2', cover = '#d8432f' }) {
  const object = new THREE.Group(),
    edge = new THREE.MeshStandardMaterial({ color: '#fff6e2', roughness: 0.9 }),
    print = (p, back) => {
      const map = new THREE.CanvasTexture(p);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      if (back) {
        map.center.set(0.5, 0.5);
        map.rotation = PI;
      }
      return map;
    },
    picture = (p, back) => {
      if (p?.getContext) return paperMaterial({ map: print(p, back) });
      return paperMaterial({ color: p ?? '#fff6e2' });
    },
    folds = [],
    N = sheets.length;
  // a box whose edge lies on the spine: the front looks up while it lies on the right side
  const board = new THREE.BoxGeometry(wide, thick, deep).translate(wide / 2, 0, 0),
    pages = sheets.map(({ front, back }) => {
      const m = new THREE.Mesh(board, [edge, edge, picture(front), picture(back, true), edge, edge]);
      m.castShadow = m.receiveShadow = true;
      object.add(m);
      return m;
    }),
    last = new THREE.Mesh(board, [edge, edge, picture(end), paperMaterial({ color: cover }), edge, edge]);
  last.castShadow = last.receiveShadow = true;
  object.add(last);
  const M = new THREE.Matrix4(),
    B = new THREE.Vector3(),
    C = new THREE.Vector3(),
    D = new THREE.Vector3(),
    angle = (k, page) => {
      const t = min(1, max(0, page - k));
      return PI * t * t * (3 - 2 * t);
    };
  const book = {
    object,
    pages,
    folds,
    wide,
    deep,
    page: 0,
    fold(spread, cut, { z = 0, lean = 0.18, scale = 1 } = {}) {
      const parts = halves(cut.geometry).map((g) => {
          const m = new THREE.Mesh(g, cut.material);
          m.matrixAutoUpdate = false;
          m.castShadow = m.receiveShadow = true;
          object.add(m);
          return m;
        }),
        f = { spread, z, lean, scale, parts };
      folds.push(f);
      book.turn(book.page);
      return f;
    },
    swap(f, cut) {
      halves(cut.geometry).forEach((g, i) => {
        f.parts[i].geometry.dispose();
        f.parts[i].geometry = g;
        f.parts[i].material = cut.material;
      });
    },
    repaint(k, side, canvas) {
      const m = pages[k].material[side === 'front' ? 2 : 3];
      m.map?.dispose();
      m.map = print(canvas, side === 'back');
      m.needsUpdate = true;
    },
    // flex: radians by which open pages are lifted; the cards sway with them
    turn(page, flex = 0) {
      book.page = page;
      const rise = (k) => (N - k) * thick,
        on = pages.map((_, k) => angle(k, page)),
        at = (k) => (k < 0 ? PI : k >= N ? 0 : on[k]);
      pages.forEach((m, k) => {
        const a = on[k];
        m.rotation.z = a;
        m.position.y = (rise(k) * (1 + cos(a)) + (k + 1) * thick * (1 - cos(a))) / 2 + thick / 2;
      });
      last.position.y = thick / 2;
      for (const f of folds) {
        const a = min(PI, at(f.spread - 1)) - flex,
          b = at(f.spread) + flex,
          h = (a - b) / 2,
          u = (a + b) / 2,
          show = h > 0.03 && page > f.spread - 1 && page < f.spread + 1;
        for (const m of f.parts) m.visible = show;
        if (!show) continue;
        const back = -atan2(cos(h), tan(f.lean)),
          ux = cos(u),
          uy = sin(u),
          y = (pages[f.spread - 1].position.y + (pages[f.spread]?.position.y ?? thick / 2)) / 2 + thick / 2;
        C.set(ux * cos(back), uy * cos(back), sin(back));
        [
          [a, -1],
          [b, 1],
        ].forEach(([t, s], i) => {
          B.set(cos(t) * cos(f.lean), sin(t) * cos(f.lean), sin(f.lean)).multiplyScalar(s);
          D.crossVectors(B, C);
          M.makeBasis(B, C, D).scale(D.setScalar(f.scale));
          M.setPosition(0, y, f.z);
          f.parts[i].matrix.copy(M);
          f.parts[i].matrixWorldNeedsUpdate = true;
        });
      }
      return book;
    },
  };
  return book.turn(0);
}
