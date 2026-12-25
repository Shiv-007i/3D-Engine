// Grows one tree from its job: leaf clouds are placed in the crown, and every cloud grows a branch back to the nearest wood.
// Metres, Y up, foot at 0. The same job always gives the same tree.
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (a) => Math.hypot(...a);
const unit = (a) => {
  const l = length(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

export function chance(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ball(random) {
  const y = random() * 2 - 1,
    a = random() * Math.PI * 2,
    r = Math.sqrt(1 - y * y);
  return [Math.cos(a) * r, y, Math.sin(a) * r];
}

// Clouds keep as far from each other as they can, so the crown has no holes and no lumps.
function clouds(
  { centre, size, clouds: count, cloud: [small, large], flat = 0.8, lowest = -0.4, hollow = 0.45 },
  random,
) {
  const out = [];
  for (let i = 0; i < count; i++) {
    let best,
      room = -1;
    for (let k = 0; k < 24; k++) {
      const d = ball(random);
      if (d[1] < lowest) d[1] = lowest * random();
      const r = hollow + (1 - hollow) * Math.sqrt(random());
      const p = centre.map((c, a) => c + d[a] * size[a] * r);
      const gap = Math.min(9, ...out.map((o) => length(sub(o.p, p))));
      if (gap > room) {
        room = gap;
        best = p;
      }
    }
    out.push({ p: best, r: small + (large - small) * random(), flat });
  }
  return out;
}

function skeleton({ trunk }, puffs, random) {
  const nodes = [{ p: [0, -0.15, 0], parent: -1, way: 0 }];
  const grow = (p, parent) => nodes.push({ p, parent, way: nodes[parent].way + length(sub(p, nodes[parent].p)) }) - 1;
  const turn = random() * 6.28,
    steps = 11;
  for (let i = 1, at = 0; i <= steps; i++) {
    const t = i / steps,
      bend = Math.sin(t * 4.2 + turn) * trunk.gnarl;
    at = grow(
      [
        Math.cos(turn) * trunk.lean * t * t + bend * 0.4 * t,
        trunk.fork * t,
        Math.sin(turn) * trunk.lean * t * t + Math.cos(t * 3.4 + turn) * trunk.gnarl * 0.3 * t,
      ],
      at,
    );
  }
  const fork = steps,
    start = nodes[fork].p;
  for (const puff of [...puffs].sort((a, b) => length(sub(a.p, start)) - length(sub(b.p, start)))) {
    let from = fork,
      cost = Infinity;
    for (let i = fork - 1; i < nodes.length; i++) {
      const c = length(sub(puff.p, nodes[i].p)) + nodes[i].way * 0.35 + (nodes[i].p[1] > puff.p[1] ? 0.8 : 0);
      if (c < cost) {
        cost = c;
        from = i;
      }
    }
    const a = nodes[from].p,
      reach = sub(puff.p, a),
      far = length(reach),
      parts = Math.max(3, Math.round(far / 0.28));
    const before = unit(sub(a, nodes[nodes[from].parent].p));
    const knee = add(add(a, before, far * 0.3), [0, 1, 0], far * (trunk.arch ?? 0.12));
    let at = from;
    for (let i = 1; i <= parts; i++) {
      const t = i / parts,
        p = mix(mix(a, knee, t), mix(knee, puff.p, t), t),
        shake = trunk.gnarl * 0.22 * Math.sin(t * Math.PI);
      at = grow(
        p.map((v) => v + (random() - 0.5) * 2 * shake),
        at,
      );
    }
    nodes[at].tip = true;
  }
  // living wood bends, it has no corners
  const next = nodes.map(() => -1);
  nodes.forEach((n, i) => {
    if (n.parent >= 0 && next[n.parent] < 0) next[n.parent] = i;
  });
  for (let pass = 0; pass < 4; pass++) {
    const smooth = nodes.map((n, i) =>
      n.parent < 0 || n.tip || next[i] < 0 ? n.p : mix(n.p, mix(nodes[n.parent].p, nodes[next[i]].p, 0.5), 0.6),
    );
    smooth.forEach((p, i) => {
      nodes[i].p = p;
    });
  }
  // Wood carries what hangs on it: thick^e of a branch is the sum over its children. e is chosen so that the foot fits the job.
  const thick = (e) => {
    const sum = nodes.map((n) => (n.tip ? 0.03 ** e : 0));
    for (let i = nodes.length - 1; i > 0; i--) sum[nodes[i].parent] += sum[i];
    return sum.map((s) => s ** (1 / e));
  };
  let lo = 1,
    hi = 6;
  for (let i = 0; i < 40; i++) {
    const e = (lo + hi) / 2;
    thick(e)[0] > trunk.radius ? (lo = e) : (hi = e);
  }
  thick(lo).forEach((r, i) => {
    nodes[i].r = r;
  });
  return nodes;
}

const mesh = () => ({ position: [], normal: [], uv: [], colour: [], card: [], index: [] });

function wood(nodes, { bark }, detail) {
  const out = mesh(),
    children = nodes.map(() => []);
  nodes.forEach((n, i) => {
    if (n.parent >= 0) children[n.parent].push(i);
  });
  const chains = [[0]];
  for (const chain of chains)
    for (;;) {
      const next = children[chain.at(-1)].sort((a, b) => nodes[b].r - nodes[a].r);
      if (chain.at(-1) !== 0 || chain.length === 1) for (const side of next.slice(1)) chains.push([chain.at(-1), side]);
      if (!next.length) break;
      chain.push(next[0]);
    }
  for (const [c, chain] of chains.entries()) {
    const thickest = nodes[chain[1]].r;
    if (detail < 1 && thickest < 0.036) continue;
    const kept = detail === 1 ? chain : chain.filter((_, i) => i % 2 === 0 || i === chain.length - 1);
    const sides = Math.max(
      3,
      Math.round((c === 0 ? 11 : thickest > 0.09 ? 8 : thickest > 0.05 ? 6 : 4) * (detail < 1 ? 0.6 : 1)),
    );
    let side = [1, 0, 0],
      way = 0;
    kept.forEach((id, i) => {
      const { p } = nodes[id],
        r = c > 0 && i === 0 ? nodes[kept[1]].r : i === kept.length - 1 ? 0.012 : nodes[id].r;
      const along = unit(sub(nodes[kept[Math.min(i + 1, kept.length - 1)]].p, nodes[kept[Math.max(i - 1, 0)]].p));
      side = unit(add(side, along, -dot(side, along)));
      const other = cross(along, side),
        first = out.position.length / 3;
      if (i) way += length(sub(p, nodes[kept[i - 1]].p));
      const root = c === 0 ? Math.exp(-Math.max(0, p[1]) / 0.3) : 0,
        shade = c === 0 ? 0.62 + 0.38 * clamp(p[1] / 0.5) : 0.9;
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2,
          n = add(
            side.map((v) => v * Math.cos(a)),
            other,
            Math.sin(a),
          );
        out.position.push(...add(p, n, r * (1 + root * (0.55 + 0.3 * Math.cos(a * 5)))));
        out.normal.push(...n);
        out.uv.push((k / sides) * Math.max(1, Math.round((thickest * 6.28) / bark.metres)), way / bark.metres);
        out.colour.push(shade, shade, shade);
        if (i && k) {
          const q = first + k,
            w = sides + 1;
          out.index.push(q - 1 - w, q - w, q - 1, q - 1, q - w, q);
        }
      }
    });
  }
  return out;
}

const linear = (rgb) => rgb.map((c) => (c / 255 > 0.04045 ? ((c / 255 + 0.055) / 1.055) ** 2.4 : c / 255 / 12.92));

// Leaves are cards in random order: any first part of the list is a thinner version of the same tree.
function foliage(puffs, { crown, leaves }, random) {
  const area = puffs.reduce((s, c) => s + c.r * c.r, 0),
    cards = [],
    colours = leaves.colours.map(linear);
  for (const puff of puffs) {
    const own = random();
    for (let i = Math.round((leaves.cards * puff.r * puff.r) / area); i > 0; i--) {
      let d = ball(random);
      while (d[1] < -0.25 && random() < 0.7) d = ball(random);
      const deep = 0.55 + 0.5 * Math.sqrt(random());
      const p = [
        puff.p[0] + d[0] * puff.r * deep,
        puff.p[1] + d[1] * puff.r * deep * puff.flat,
        puff.p[2] + d[2] * puff.r * deep,
      ];
      const outward = unit(p.map((v, a) => (v - crown.centre[a]) / crown.size[a] ** 2));
      const outside = clamp(length(p.map((v, a) => (v - crown.centre[a]) / (crown.size[a] + puff.r * 0.6))));
      const lit = clamp(0.46 + 0.3 * (d[1] * 0.5 + 0.5) + 0.32 * outside * outside) * (0.9 + 0.1 * random());
      const pick = clamp(own * 0.7 + random() * 0.45 + d[1] * 0.12) * (colours.length - 1),
        k = Math.min(colours.length - 2, Math.floor(pick));
      cards.push({
        p,
        face: unit(add(d, ball(random), 0.8)),
        round: unit(add(mix(d, outward, 0.4), [0, 0.18, 0])),
        lit,
        colour: mix(colours[k], colours[k + 1], pick - k),
        size: leaves.size * (0.75 + 0.5 * random()),
        roll: random() * 6.28,
      });
    }
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  const out = mesh();
  cards.forEach((c, i) => {
    const u = unit(cross(Math.abs(c.face[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], c.face)),
      v = cross(c.face, u),
      first = i * 4;
    const right = add(
        u.map((x) => x * Math.cos(c.roll)),
        v,
        Math.sin(c.roll),
      ),
      up = cross(c.face, right);
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const corner = add(
        right.map((r) => r * x),
        up,
        y,
      );
      out.position.push(...add(c.p, corner, c.size / 2));
      out.normal.push(...unit(add(c.round, corner, 0.22)));
      out.uv.push(x * 0.5 + 0.5, 0.5 - y * 0.5);
      out.colour.push(...c.colour.map((v) => v * c.lit));
      out.card.push(...c.p, i / cards.length);
    }
    out.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  });
  return out;
}

export function grow(job) {
  const random = chance(job.seed),
    puffs = clouds(job.crown, random),
    nodes = skeleton(job, puffs, random);
  // what one can bump into: thick wood within reach of a person, as balls [x, y, z, radius]
  const solid = nodes
    .filter((n) => n.p[1] > 0 && n.p[1] < 2.4 && n.r > 0.045)
    .map((n) => [...n.p, n.r].map((v) => +v.toFixed(3)));
  return { trunk: wood(nodes, job, 1), trunkSimple: wood(nodes, job, 0.5), leaves: foliage(puffs, job, random), solid };
}
