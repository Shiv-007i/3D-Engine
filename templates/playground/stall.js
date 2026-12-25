// The dressing of the stall, all drawn here: deck, posts, striped awning, painted sign, bulbs, bunting and price tags. It is only looked at, nothing of it falls.
import * as THREE from 'three';

const { sin, PI, random } = Math;
export function draw(w, h, paintIt) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paintIt(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// a soft round light: bulbs, dust and sparks share it
export const soft = () =>
  draw(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#fff');
    r.addColorStop(0.3, 'rgba(255,255,255,.55)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });

const STRIPES = ['#e8483c', '#19a39a', '#7a55d0', '#e8a12c', '#d8407e'],
  TITLES = ['EVERYTHING MUST GO', 'FRESH PAINT', 'THROW THE PUPPETS', 'NOTHING WEIGHS', 'LAST CHANCE'];
const PRICES = [
  ['1 €', '3 €', '2 €', '½ €'],
  ['NEW', '4 €'],
  ['FREE', '2 €'],
  ['0 g', '0 €'],
  ['ALL', '1 €', '−90%', 'GO!'],
];

// a painted shop sign: every letter set by hand, a little askew, with a dark edge and a drop of shadow
function board(text, colour) {
  return draw(1536, 320, (g, w, h) => {
    for (const [inset, fill] of [
      [0, '#3a1a0c'],
      [14, '#ffd35a'],
      [32, colour],
    ]) {
      g.fillStyle = fill;
      g.beginPath();
      g.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, 60 - inset);
      g.fill();
    }
    let size = 190;
    const set = () => {
      g.font = `italic 700 ${size}px Atkinson, sans-serif`;
      return g.measureText(text).width + text.length * 4;
    };
    while (set() > w - 130) size -= 4;
    let x = (w - set()) / 2;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    [...text].forEach((c, i) => {
      const wide = g.measureText(c).width + 4;
      g.save();
      g.translate(x + wide / 2, h / 2 + 6 + sin(i * 2.3) * 5);
      g.rotate(sin(i * 1.7) * 0.035);
      g.textAlign = 'center';
      g.lineWidth = 26;
      g.strokeStyle = '#2a0b06';
      g.strokeText(c, 6, 9);
      g.strokeText(c, 0, 0);
      g.fillStyle = '#fff6da';
      g.fillText(c, 0, 0);
      g.restore();
      x += wide;
    });
  });
}

export function createStall(scene, far, places) {
  const glow = soft(),
    bulbs = [],
    tags = [],
    signs = [],
    flat = (t, more) => new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, ...more });
  const wood = draw(64, 256, (g, w, h) => {
    g.fillStyle = '#6b3f24';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = i % 2 ? '#7d4c2b' : '#58321d';
      g.fillRect(random() * w, random() * h, 3, 20 + random() * 50);
    }
  });
  const deck = draw(512, 256, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = ['#8a5631', '#7a4a2a', '#96603a'][i % 3];
      g.fillRect(0, i * 32, w, 31);
      g.fillStyle = '#c08a58';
      g.fillRect(0, i * 32, w, 2);
      g.fillStyle = '#24140a';
      g.fillRect(0, i * 32 + 28, w, 4);
      g.fillRect((i * 173) % w, i * 32, 5, 31);
      g.fillRect((i * 173 + 260) % w, i * 32, 5, 31);
    }
    g.globalCompositeOperation = 'destination-in';
    const r = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w / 2);
    r.addColorStop(0.45, '#000');
    r.addColorStop(1, 'transparent');
    g.save();
    g.translate(0, h / 4);
    g.scale(1, 0.5);
    g.fillStyle = r;
    g.fillRect(0, -h / 2, w, h * 2);
    g.restore();
  });
  for (let n = 0; n < 5; n++) {
    const x = n * far,
      group = new THREE.Group(),
      { mid, half } = places[n],
      left = mid - half,
      right = mid + half,
      wide = 2 * half,
      add = (geo, mat, px, py, pz) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(px, py, pz);
        group.add(m);
        return m;
      };
    group.position.x = x;
    scene.add(group);
    add(
      new THREE.PlaneGeometry(wide * 1.15, 2.6).rotateX(-PI / 2),
      flat(glow, { color: 0x000000, opacity: 0.5, depthWrite: false }),
      mid,
      0.001,
      0.15,
    );
    add(
      new THREE.PlaneGeometry(wide + 3, 4.6).rotateX(-PI / 2),
      flat(deck, { depthWrite: false }),
      mid,
      -0.004,
      0,
    ).renderOrder = -1;
    for (const px of [left, right])
      add(new THREE.BoxGeometry(0.16, 3.6, 0.16), new THREE.MeshStandardMaterial({ map: wood }), px, 1.8, -1);
    // the awning: stripes and a scalloped edge, painted into one picture
    const cloth = draw(1024, 160, (g, w, h) => {
      const s = w / 14;
      for (let i = 0; i < 14; i++) {
        g.fillStyle = i % 2 ? '#fff0d0' : STRIPES[n];
        g.fillRect(i * s, 0, s + 1, h - s / 2);
        g.beginPath();
        g.arc(i * s + s / 2, h - s / 2, s / 2, 0, PI);
        g.fill();
      }
      const sh = g.createLinearGradient(0, 0, 0, h);
      sh.addColorStop(0, 'rgba(40,0,40,.45)');
      sh.addColorStop(0.6, 'rgba(255,180,90,.12)');
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = sh;
      g.fillRect(0, 0, w, h);
    });
    add(new THREE.PlaneGeometry(wide + 0.5, 0.8), flat(cloth), mid, 3.75, -0.9).rotation.x = -0.35;
    const across = Math.min(wide * 0.9, 4.8),
      sign = board(TITLES[n], ['#b8261f', '#126e68', '#5b37b0', '#b8261f', '#b02564'][n]);
    sign.anisotropy = 8;
    signs.push(add(new THREE.PlaneGeometry(across, (across * 320) / 1536), flat(sign), mid, 3.6, -0.4));
    // two strings across: bulbs above, little flags below
    const sag = (t, y, d) => [left + wide * t, y - sin(t * PI) * d];
    for (let i = 0; i <= 18; i++) {
      const [px, py] = sag(i / 18, 3.3, 0.12);
      bulbs.push(px + group.position.x, py, -0.4);
    }
    for (const px of [left, right])
      for (let i = 0; i < 6; i++) bulbs.push(px + group.position.x, 0.7 + i * 0.44, -0.88);
    const flags = [],
      tint = [],
      c = new THREE.Color();
    for (const [a, y, d] of [
      [0, 2.85, 0.5],
      [1, 2.3, 0.3],
    ])
      for (let i = 0; i < 22; i++) {
        if (a && i > 4 && i < 17) continue;
        const [p, q] = sag(i / 22, y, d),
          [r, s] = sag((i + 0.85) / 22, y, d);
        flags.push(p, q, -0.95, r, s, -0.95, (p + r) / 2, (q + s) / 2 - 0.27, -0.93);
        c.set(['#ff5a4e', '#ffc93c', '#3fd0c4', '#ff7ab8', '#9d7bff'][(i + n + a) % 5]);
        for (let k = 0; k < 3; k++) tint.push(c.r, c.g, c.b);
      }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(flags, 3));
    fg.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    add(fg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0);
    PRICES[n].forEach((text, i) => {
      const t = draw(128, 160, (g, w, h) => {
        g.strokeStyle = '#f6e3b8';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(64, 0);
        g.lineTo(64, 60);
        g.stroke();
        g.fillStyle = '#ffe9b0';
        g.beginPath();
        g.moveTo(64, 44);
        g.lineTo(120, 74);
        g.lineTo(120, 154);
        g.lineTo(8, 154);
        g.lineTo(8, 74);
        g.fill();
        g.fillStyle = '#7a1c14';
        g.beginPath();
        g.arc(64, 68, 8, 0, 7);
        g.fill();
        g.font = '800 52px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(text, 64, 134, 104);
      });
      const tag = add(
        new THREE.PlaneGeometry(0.56, 0.7).translate(0, -0.35, 0),
        flat(t),
        [left + 0.45, right - 0.45, left + 1.2, right - 1.2][i],
        2.95 - (i > 1 ? 0.12 : 0),
        -0.5,
      );
      tags.push(tag);
    });
  }
  const lamp = (size, colour, more) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
    const p = new THREE.Points(
      g,
      new THREE.PointsMaterial({ map: glow, size, color: colour, transparent: true, depthWrite: false, ...more }),
    );
    p.frustumCulled = false;
    scene.add(p);
    return p;
  };
  const halo = lamp(0.9, '#ffb03e', { blending: THREE.AdditiveBlending, opacity: 0.8 });
  lamp(0.26, '#fffbe0');
  // a sign is shown only near its own resting point, so it is never seen cut in half
  return (time, at) => {
    signs.forEach((m, n) => {
      m.material.opacity = Math.max(0, Math.min(1, (0.3 - Math.abs(at - n)) * 6));
    });
    tags.forEach((t, i) => {
      t.rotation.z = sin(time * 1.3 + i * 1.7) * 0.09;
    });
    halo.material.opacity = 0.75 + sin(time * 3) * 0.08;
  };
}
