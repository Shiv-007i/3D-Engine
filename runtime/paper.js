// Cut paper: whatever you draw on a 2D canvas is cut out with a pair of scissors, gets a white edge, a thickness, a grain and real shadows. Several layers stand one before the other. For toy theatres, pop-up books, board games, posters with depth.
//   const cut = createCut({ wide: 1, high: 1.5, layers: [{ z: 0, draw(c) { ... } }, { z: 0.05, draw(c) { ... } }] });
//       draw in metres: 0, 0 is the middle of the lower edge, y goes up
//   scene.add(new THREE.Mesh(cut.geometry, cut.material))      one geometry, one picture for all layers: a figure is one draw call
// edge: width of the white border in metres (0: none), edgeColour. thick: metres. pixels: of one layer. Shapes that do not touch become
//     separate pieces of paper
// Drawing helpers that look like layers of paper: E (ellipse), R (round box), G (soft shape through points), L (line), each (c, colour,
//     ...); lay(c, size) sets the small shadow under the next ones
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { outlines, thinned, plates } from './letters.js';

const { PI, cos, sin, ceil, min } = Math;
export const lay = (c, size = 1) => {
    const s = c.__scale * size;
    c.shadowColor = 'rgba(30,12,50,.34)';
    c.shadowBlur = 0.035 * s;
    c.shadowOffsetX = 0.006 * s;
    c.shadowOffsetY = 0.016 * s;
  },
  flat = (c) => {
    c.shadowColor = 'transparent';
  };
export const E = (c, colour, x, y, rx, ry = rx, turn = 0) => {
  c.fillStyle = colour;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, 2 * PI);
  c.fill();
};
export const R = (c, colour, x, y, w, h, r = 0.03) => {
  c.fillStyle = colour;
  c.beginPath();
  c.roundRect(x - w / 2, y, w, h, r);
  c.fill();
};
export const L = (c, colour, wide, points) => {
  c.strokeStyle = colour;
  c.lineWidth = wide;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
// soft: 0 straight edges, 1 round ones
export const G = (c, colour, points, soft = 1) => {
  const n = points.length,
    at = (i) => points[(i + n) % n];
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(...at(0));
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
      k = soft / 6;
    if (soft)
      c.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) * k,
        p1[1] + (p2[1] - p0[1]) * k,
        p2[0] - (p3[0] - p1[0]) * k,
        p2[1] - (p3[1] - p1[1]) * k,
        p2[0],
        p2[1],
      );
    else c.lineTo(...p2);
  }
  c.closePath();
  c.fill();
};

export function paperMaterial(options = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.94, ...options });
  m.onBeforeCompile = (s) => {
    s.vertexShader = `varying vec3 vPaper;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvPaper=position;',
    );
    s.fragmentShader = `
        varying vec3 vPaper;
        float ph(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
        float pn(vec2 p){
          vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+1.),f.x),f.y);
        }
        \n${s.fragmentShader}
      `
      .replace(
        '#include <map_fragment>',
        `
          #include <map_fragment>
          vec2 pg=vPaper.xy*1.+vPaper.zz*.7;
          float fibre=pn(pg*46.)*.5+pn(pg*vec2(150.,38.))*.3+pn(pg*vec2(40.,160.)+9.)*.2;
          diffuseColor.rgb*=.945+.11*fibre;
        `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(dFdx(fibre),dFdy(fibre),0.)*-.5);',
      );
  };
  return m;
}
export function createCut({
  wide = 1,
  high = 1.5,
  layers,
  edge = 0.028,
  edgeColour = '#fffdf6',
  thick = 0.022,
  pixels = 320,
  margin = 0.08,
} = {}) {
  const S = pixels / (wide + 2 * margin),
    w = pixels,
    h = ceil((high + 2 * margin) * S),
    n = layers.length,
    sheet = document.createElement('canvas'),
    across = ceil(Math.sqrt((n * h) / w)),
    down = ceil(n / across);
  sheet.width = w * across;
  sheet.height = h * down;
  const out = sheet.getContext('2d'),
    parts = [];
  layers.forEach(({ draw, z = 0, edge: own = edge }, i) => {
    const a = document.createElement('canvas');
    a.width = w;
    a.height = h;
    const c = a.getContext('2d', { willReadFrequently: true });
    c.__scale = S;
    c.setTransform(S, 0, 0, -S, w / 2, h - margin * S);
    lay(c);
    draw(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    // the border: the same shape, white, pushed out in all directions
    const b = document.createElement('canvas');
    b.width = w;
    b.height = h;
    const e = b.getContext('2d', { willReadFrequently: true }),
      hard = c.getImageData(0, 0, w, h),
      only = document.createElement('canvas');
    only.width = w;
    only.height = h;
    for (let k = 3; k < hard.data.length; k += 4) hard.data[k] = hard.data[k] > 215 ? 255 : 0;
    only.getContext('2d').putImageData(hard, 0, 0);
    const r = own * S;
    if (r > 0) for (let k = 0; k < 28; k++) e.drawImage(only, cos((k / 14) * PI) * r, sin((k / 14) * PI) * r);
    e.drawImage(only, 0, 0);
    e.globalCompositeOperation = 'source-in';
    e.fillStyle = edgeColour;
    e.fillRect(0, 0, w, h);
    e.globalCompositeOperation = 'source-atop';
    e.drawImage(a, 0, 0);
    const px = e.getImageData(0, 0, w, h).data,
      field = new Float32Array(w * h);
    for (let k = 0; k < field.length; k++) field[k] = px[k * 4 + 3] / 255;
    const loops = outlines(field, w, h)
      .filter((l) => l.length > 14)
      .map((l) => thinned(l, 0.55).map(([x, y]) => [(x + 0.5 - w / 2) / S, (h - margin * S - y - 0.5) / S]))
      .filter((l) => l.length > 2);
    if (!loops.length) throw new Error(`paper: layer ${i} is empty`);
    const cx = (i % across) * w,
      cy = Math.floor(i / across) * h;
    out.save();
    out.beginPath();
    out.rect(cx, cy, w, h);
    out.clip();
    for (let k = 0; k < 8; k++) out.drawImage(b, cx + cos((k / 4) * PI) * 2, cy + sin((k / 4) * PI) * 2);
    out.drawImage(b, cx, cy);
    out.restore(); // colour runs two pixels over the cut, so that no dark line stands at the edge
    for (const g of plates(loops, thick, min(0.004, thick * 0.3))) {
      const p = g.attributes.position,
        uv = new Float32Array(p.count * 2);
      for (let k = 0; k < p.count; k++) {
        uv[k * 2] = (cx + p.getX(k) * S + w / 2) / sheet.width;
        uv[k * 2 + 1] = 1 - (cy + h - margin * S - p.getY(k) * S) / sheet.height;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.translate(0, 0, z);
      parts.push(g);
    }
  });
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const geometry = parts.length > 1 ? mergeGeometries(parts) : parts[0];
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return { geometry, map, sheet, material: paperMaterial({ map }), wide, high };
}
