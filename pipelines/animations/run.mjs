// job -> clips on one character's bones -> one small file -> check -> film strip
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { Document } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, resample } from '@gltf-transform/functions';
import { gltf, standardErrors } from '../../shared/gltf.mjs';
import { preview } from '../../shared/preview.mjs';
import { ENGINE, open, STORE } from '../../shared/steps.mjs';
import { skeleton } from '../characters/movement.mjs';
import { act, script } from './act.mjs';
import { dull, feel } from './feel.mjs';
import { bladeOf, clearArms, fist, hold, learnFist, secondHand, spot, wearer } from '../../runtime/skeleton.js';
import { calibrate, clip, wear } from './retarget.mjs';

const RATE = 30,
  SOURCE = path.join(STORE, 'clips/source');
const ORIGIN =
  'https://raw.githubusercontent.com/Mesh2Motion/mesh2motion-app/342da14956893dab0d2a4687588c2ce09f423e01/static/assets/human/animations';
const here = (name) => path.join(ENGINE, 'pipelines/animations', name);

async function fetchClip(name) {
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`not a clip name: ${name}`);
  const file = path.join(SOURCE, `${name}.glb`);
  if (fs.existsSync(file)) return file;
  const reply = await fetch(`${ORIGIN}/${name}.glb`, { signal: AbortSignal.timeout(60000) });
  if (!reply.ok) throw new Error(`Mesh2Motion has no clip ${name}`);
  fs.mkdirSync(SOURCE, { recursive: true });
  // a GLB says in its head how long it is, so half a file is noticed before it is kept
  const glb = Buffer.from(await reply.arrayBuffer());
  if (glb.length < 12 || glb.toString('latin1', 0, 4) !== 'glTF' || glb.readUInt32LE(8) !== glb.length)
    throw new Error(`${name}.glb did not arrive whole; try again`);
  fs.writeFileSync(file, glb);
  return file;
}

const toLine = (p, a, b) => {
  const l = new THREE.Line3(a, b),
    n = new THREE.Vector3();
  l.closestPointToPoint(p, true, n);
  return n.distanceTo(p);
};

// how deep the blade goes into him, in metres; the hat counts too
function wound(w) {
  const { guard, dir } = bladeOf(w),
    b = w.bones,
    head = spot(b.Head),
    q = w.bones.Head.getWorldQuaternion(new THREE.Quaternion())
      .multiply(w.rest.get(b.Head).world.clone().invert())
      .invert();
  let deep = 0;
  for (let s = 0.12; s <= 0.72; s += 0.04) {
    const p = guard.clone().addScaledVector(dir, s);
    for (const [from, to, r] of [
      ['Hips', 'Neck', 0.13],
      ['LeftUpLeg', 'LeftLeg', 0.1],
      ['RightUpLeg', 'RightLeg', 0.1],
      ['LeftLeg', 'LeftFoot', 0.08],
      ['RightLeg', 'RightFoot', 0.08],
    ])
      deep = Math.max(deep, r - toLine(p, spot(b[from]), spot(b[to])));
    const h = p.clone().sub(head).applyQuaternion(q),
      up = h.y - 0.105;
    if (up > 0 && up < 0.17) deep = Math.max(deep, 0.29 * (1 - up / 0.17) - Math.hypot(h.x, h.z));
    deep = Math.max(deep, 0.1 - p.distanceTo(head.clone().add(new THREE.Vector3(0, 0.08, 0))));
  }
  return deep;
}

async function make(w, fit, c) {
  const names = [c.from ?? c.base ?? 'idle-a'].flat(),
    sources = [];
  for (const n of names) sources.push(await clip(await fetchClip(n)));
  const line = c.keys && script(c.keys),
    speed = c.rate ?? 1;
  const length = line && !c.legs ? line.length : sources.reduce((s, x) => s + x.length, 0) / speed,
    count = Math.max(2, Math.round(length * (c.cuts ? 60 : RATE))),
    frames = [];
  const all = [...w.rest.keys()].filter((o) => /^mixamorig/.test(o.name) || o.name === 'sword');
  const m = { slide: 0, floor: 0, blade: 0, seam: 0 },
    places = [];
  for (let f = 0; f <= count; f++) {
    let t = (f / count) * length;
    if (line) act(w, fit, sources[0], line, c.loop ? Math.min(t, length) : t, { legs: c.legs, pace: speed });
    else {
      t *= speed;
      let i = 0;
      while (i < sources.length - 1 && t > sources[i].length) t -= sources[i++].length;
      sources[i].pose(Math.min(t, sources[i].length));
      wear(w, fit, sources[i]);
      if (!c.sword) for (const S of ['Left', 'Right']) clearArms(w, S, c.clear ?? 1);
      else {
        clearArms(w, 'Left', c.both ? 0 : (c.clear ?? 1));
        fist(w, 'Right', 1);
        hold(w);
        if (c.both) {
          secondHand(w, 1);
          fist(w, 'Left', 1);
        }
      }
    }
    if (c.sword !== false && (c.sword || line))
      m.blade = Math.max(m.blade, line && line.at(t).sheath > 0.02 ? 0 : wound(w));
    const feet = ['Left', 'Right'].map((S) => ({
      at: spot(w.bones[`${S}Foot`]),
      toe: spot(w.bones[`${S}ToeBase`]),
      rest: w.rest.get(w.bones[`${S}Foot`]).at.y,
      toeRest: w.rest.get(w.bones[`${S}ToeBase`]).at.y,
    }));
    places.push({ feet, tip: bladeOf(w).tip });
    for (const x of feet) m.floor = Math.max(m.floor, x.rest - x.at.y - 0.012, x.toeRest - x.toe.y - 0.012);
    frames.push(new Map(all.map((o) => [o, { q: o.quaternion.clone(), p: o.position.clone() }])));
  }
  if (c.loop) {
    // else the last picture is the first again; what little is missing is spread over the last fifth
    const first = frames[0],
      last = frames.at(-1),
      from = Math.floor(count * 0.8);
    for (const o of all) m.seam = Math.max(m.seam, first.get(o).q.angleTo(last.get(o).q) * 57.3);
    // many clips end one picture before they start again: then the first picture simply follows
    const open = m.seam > 3;
    if (open) {
      frames.push(new Map(all.map((o) => [o, { q: first.get(o).q.clone(), p: first.get(o).p.clone() }])));
      m.closing = 1 / 24;
    }
    for (const o of all) {
      for (let f = open ? count + 2 : from; f <= count; f++) {
        const k = ((f - from) / (count - from)) ** 2,
          x = frames[f].get(o);
        x.q.slerp(first.get(o).q, k);
        x.p.lerp(first.get(o).p, k);
      }
    }
  }
  // a foot on the ground tells how fast he really goes
  const step = length / count,
    pace = [];
  for (let f = 1; f < places.length; f++)
    places[f].feet.forEach((x, i) => {
      const y = places[f - 1].feet[i];
      if (x.toe.y - x.toeRest < 0.025 && y.toe.y - y.toeRest < 0.025) pace.push((y.toe.z - x.toe.z) / step);
    });
  pace.sort((a, b) => a - b);
  const going = c.moves ? (pace[pace.length >> 1] ?? 0) : 0;
  if (c.moves) m.slide = pace.length ? pace.reduce((s, v) => s + Math.abs(v - going), 0) / pace.length : 0;
  // measured finer than the pictures of the clip, or a fast strike would look slow
  if (c.cuts) {
    const tips = [],
      gap = 1 / 240;
    for (let t = 0; t <= length; t += gap) {
      act(w, fit, sources[0], line, t, { legs: c.legs, pace: speed });
      tips.push(bladeOf(w).tip);
    }
    m.feel = feel(tips, gap, c);
  }
  const whole = length + (m.closing ?? 0);
  return {
    frames,
    all,
    step,
    whole,
    info: {
      seconds: +whole.toFixed(3),
      loop: !!c.loop,
      speed: +(c.speed ?? going).toFixed(2),
      ...(c.cuts && { hit: m.feel.lands, free: c.free, step: c.step }),
    },
    m,
  };
}

export async function run(project, id) {
  const jobFile = path.join(project, '3d/animations', `${id}.json`);
  // a missing or broken file is told by open()
  if (fs.existsSync(jobFile) && /"library"\s*:/.test(fs.readFileSync(jobFile, 'utf8')))
    return (await import('./library.mjs')).library(project, id);
  const { job, root, out, step, finish } = open(project, 'animations', id);
  const body = path.join(root, 'out', job.character, `${job.character}.glb`),
    file = `${out}.glb`,
    measures = path.join(root, '.work', id, 'measures.json');
  if (!fs.existsSync(body)) throw new Error(`make the character first: character ${job.character}`);
  await step(
    'clips',
    [body, here('run.mjs'), here('act.mjs'), here('retarget.mjs')],
    job.clips,
    [file, measures],
    async () => {
      const w = wearer(await skeleton(body)),
        fit = calibrate(w, await clip(await fetchClip('rest-pose')));
      learnFist((w.reset(), w));
      const io = await gltf(),
        doc = new Document(),
        buffer = doc.createBuffer(),
        nodes = new Map(),
        old = await io.read(body),
        joints = new Set(old.getRoot().listSkins()[0].listJoints());
      const copy = (n) => {
        const o = doc
          .createNode(n.getName())
          .setTranslation(n.getTranslation())
          .setRotation(n.getRotation())
          .setScale(n.getScale());
        nodes.set(n.getName().replace(':', ''), o);
        n.listChildren()
          .filter((c) => joints.has(c) || c.listChildren().length)
          .forEach((c) => o.addChild(copy(c)));
        return o;
      };
      const scene = doc.createScene();
      old
        .getRoot()
        .listScenes()[0]
        .listChildren()
        .forEach((n) => scene.addChild(copy(n)));
      const infos = {},
        found = {};
      for (const [name, c] of Object.entries(job.clips)) {
        const { frames, all, step: gap, whole, info, m } = await make(w, fit, c),
          animation = doc.createAnimation(name);
        const times = doc
          .createAccessor()
          .setBuffer(buffer)
          .setType('SCALAR')
          .setArray(Float32Array.from(frames, (_, i) => Math.min(i * gap, whole)));
        const put = (o, key, type, size) => {
          const data = new Float32Array(frames.length * size);
          let before;
          frames.forEach((f, i) => {
            const v = f.get(o)[key];
            if (key === 'q' && before && v.dot(before) < 0) v.set(-v.x, -v.y, -v.z, -v.w);
            before = v;
            v.toArray(data, i * size);
          });
          const s = doc
            .createAnimationSampler()
            .setInput(times)
            .setOutput(doc.createAccessor().setBuffer(buffer).setType(type).setArray(data))
            .setInterpolation('LINEAR');
          animation.addSampler(s).addChannel(
            doc
              .createAnimationChannel()
              .setSampler(s)
              .setTargetNode(nodes.get(o.name))
              .setTargetPath(key === 'q' ? 'rotation' : 'translation'),
          );
        };
        for (const o of all) {
          put(o, 'q', 'VEC4', 4);
          if (o.name === 'sword' || /Hips$/.test(o.name)) put(o, 'p', 'VEC3', 3);
        }
        infos[name] = info;
        found[name] = m;
      }
      doc.getRoot().getAsset().extras = { clips: infos };
      await doc.transform(resample({ tolerance: 1e-4 }), quantize({ pattern: /^$/ }));
      doc
        .createExtension(EXTMeshoptCompression)
        .setRequired(true)
        .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
      await io.write(file, doc);
      fs.writeFileSync(measures, JSON.stringify({ infos, found }));
    },
  );
  const { infos, found } = JSON.parse(fs.readFileSync(measures, 'utf8')),
    problems = await standardErrors(file),
    size = fs.statSync(file).size / 1e6;
  for (const [n, m] of Object.entries(found)) {
    if (m.floor > 0.04 && !job.clips[n].falls && !job.clips[n].air)
      problems.push(`${n}: a foot goes ${(m.floor * 100).toFixed(1)} cm into the ground`);
    if (m.blade > 0.03) problems.push(`${n}: the blade goes ${(m.blade * 100).toFixed(1)} cm into him`);
    if (m.feel) problems.push(...dull(m.feel, job.clips[n].feel).map((x) => `${n} feels dull: ${x}`));
    if (m.slide > 0.6) problems.push(`${n}: feet slide, ${m.slide.toFixed(2)} m/s`);
    if (m.seam > 40) problems.push(`${n}: the loop jumps by ${m.seam.toFixed(0)} degrees`);
  }
  if (size > job.budget.megabytes) problems.push(`${size.toFixed(2)} MB, budget ${job.budget.megabytes}`);
  const names = Object.keys(job.clips),
    shots = names.flatMap((n) =>
      (job.clips[n].show ?? [0.15, 0.4, 0.65, 0.9]).map(
        (k) =>
          `asset=${id}&clip=${n}&at=${(infos[n].loop ? infos[n].seconds : 0) + k * infos[n].seconds}&turn=${job.clips[n].turn ?? -35}`,
      ),
    );
  // the viewer reads which character to show
  fs.writeFileSync(
    path.join(path.dirname(out), 'report.json'),
    JSON.stringify({ asset: id, kind: 'animations', character: job.character }),
  );
  await step(
    'preview',
    [
      file,
      body,
      ...['viewer/main.js', 'viewer/character.js', 'runtime/cloth.js', 'runtime/anime.js'].map((f) =>
        path.join(ENGINE, f),
      ),
    ],
    shots,
    [`${out}.webp`],
    () => preview(root, `${out}.webp`, shots, { columns: 8, tile: [240, 300], window: [480, 600] }),
  );
  finish({
    character: job.character,
    files: [file],
    metrics: { clips: names.length, megabytes: +size.toFixed(2), ...infos },
    problems,
  });
}
