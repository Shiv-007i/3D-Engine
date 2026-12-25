// The far tree is a picture of itself from sixteen sides: one sheet with colour and cover, one with the way each point faces.
// A small rasteriser does it, so no browser or graphics card is needed.
import sharp from 'sharp';

export const VIEWS = 16,
  COLUMNS = 8,
  CELL = 256;
const FINE = 2,
  PITCH = 0.12;
const encode = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
const decode = (c) => (c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92);

async function sampler(image, size) {
  const data = await image.clone().resize(size, size).ensureAlpha().raw().toBuffer();
  const light = Float32Array.from({ length: 256 }, (_, i) => decode(i / 255));
  return (u, v, out) => {
    const x = Math.floor((u - Math.floor(u)) * size) % size,
      y = Math.floor((v - Math.floor(v)) * size) % size,
      i = (y * size + x) * 4;
    out[0] = light[data[i]];
    out[1] = light[data[i + 1]];
    out[2] = light[data[i + 2]];
    out[3] = data[i + 3];
  };
}

export async function photograph(parts) {
  let wide = 0,
    high = 0;
  for (const {
    mesh: { position: p },
  } of parts)
    for (let i = 0; i < p.length; i += 3) {
      wide = Math.max(wide, Math.hypot(p[i], p[i + 2]));
      high = Math.max(high, p[i + 1]);
    }
  wide *= 1.02;
  high *= 1.03;
  const N = CELL * FINE,
    rows = VIEWS / COLUMNS,
    W = COLUMNS * CELL,
    H = rows * CELL;
  const colour = Buffer.alloc(W * H * 4),
    facing = Buffer.alloc(W * H * 3);
  const looks = await Promise.all(parts.map((p) => sampler(p.picture, p.cut ? 64 : 128))),
    texel = [0, 0, 0, 0];

  for (let view = 0; view < VIEWS; view++) {
    const a = (view / VIEWS) * Math.PI * 2,
      s = Math.sin(a),
      c = Math.cos(a),
      cp = Math.cos(PITCH),
      sp = Math.sin(PITCH);
    const depth = new Float32Array(N * N).fill(-Infinity),
      seen = new Float32Array(N * N * 6);
    parts.forEach(({ mesh: m, cut }, which) => {
      const n = m.position.length / 3,
        X = new Float32Array(n),
        Y = new Float32Array(n),
        Z = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const [x, y, z] = [m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2]],
          out = x * s + z * c;
        X[i] = (((x * c - z * s) / wide) * 0.5 + 0.5) * N;
        Y[i] = (1 - (y * cp - out * sp + wide * sp * 0.5) / (high + wide * sp)) * N;
        Z[i] = out * cp + y * sp;
      }
      for (let t = 0; t < m.index.length; t += 3) {
        const [i, j, k] = [m.index[t], m.index[t + 1], m.index[t + 2]];
        const area = (X[j] - X[i]) * (Y[k] - Y[i]) - (X[k] - X[i]) * (Y[j] - Y[i]);
        if (Math.abs(area) < 1e-6) continue;
        const x0 = Math.max(0, Math.floor(Math.min(X[i], X[j], X[k]))),
          x1 = Math.min(N - 1, Math.ceil(Math.max(X[i], X[j], X[k])));
        const y0 = Math.max(0, Math.floor(Math.min(Y[i], Y[j], Y[k]))),
          y1 = Math.min(N - 1, Math.ceil(Math.max(Y[i], Y[j], Y[k])));
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const px = x + 0.5,
              py = y + 0.5;
            const wj = ((px - X[i]) * (Y[k] - Y[i]) - (X[k] - X[i]) * (py - Y[i])) / area,
              wk = ((X[j] - X[i]) * (py - Y[i]) - (px - X[i]) * (Y[j] - Y[i])) / area,
              wi = 1 - wj - wk;
            if (wi < 0 || wj < 0 || wk < 0) continue;
            const z = wi * Z[i] + wj * Z[j] + wk * Z[k],
              at = y * N + x;
            if (z <= depth[at]) continue;
            const mixed = (list, step, o) =>
              wi * list[i * step + o] + wj * list[j * step + o] + wk * list[k * step + o];
            looks[which](mixed(m.uv, 2, 0), mixed(m.uv, 2, 1), texel);
            if (cut && texel[3] < 110) continue;
            depth[at] = z;
            for (let o = 0; o < 3; o++) {
              seen[at * 6 + o] = texel[o] * mixed(m.colour, 3, o);
              seen[at * 6 + 3 + o] = mixed(m.normal, 3, o);
            }
          }
      }
    });
    const left = (view % COLUMNS) * CELL,
      top = Math.floor(view / COLUMNS) * CELL,
      average = [0, 0, 0, 0];
    for (let i = 0; i < N * N; i++)
      if (depth[i] > -Infinity) {
        for (let o = 0; o < 3; o++) average[o] += seen[i * 6 + o];
        average[3]++;
      }
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++) {
        const sum = [0, 0, 0, 0, 0, 0];
        let hits = 0;
        for (let q = 0; q < FINE * FINE; q++) {
          const at = (y * FINE + (q >> 1)) * N + x * FINE + (q & 1);
          if (depth[at] > -Infinity) {
            hits++;
            for (let o = 0; o < 6; o++) sum[o] += seen[at * 6 + o];
          }
        }
        const to = (top + y) * W + left + x,
          l = Math.hypot(sum[3], sum[4], sum[5]) || 1;
        for (let o = 0; o < 3; o++) {
          colour[to * 4 + o] = Math.round(255 * encode(Math.min(1, hits ? sum[o] / hits : average[o] / average[3])));
          facing[to * 3 + o] = hits ? Math.round(127.5 + (127.5 * sum[3 + o]) / l) : o === 1 ? 255 : 128;
        }
        colour[to * 4 + 3] = (255 * hits) / (FINE * FINE);
      }
  }
  const drop = wide * Math.sin(PITCH) * 0.5;
  return {
    wide,
    bottom: -drop,
    top: high + wide * Math.sin(PITCH) - drop,
    colour: await sharp(colour, { raw: { width: W, height: H, channels: 4 } })
      .webp({ quality: 90, alphaQuality: 95 })
      .toBuffer(),
    facing: await sharp(facing, { raw: { width: W, height: H, channels: 3 } })
      .webp({ quality: 90 })
      .toBuffer(),
  };
}
