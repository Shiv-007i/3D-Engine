// Life in the streets of a town (town.js): riders on bicycles who fetch and bring, cars that keep to their lane and wait for each other, people on the pavements, and the ways of the riders as coloured lines.
//   const traffic = createTraffic(town, { riders: 8, cars: 10, walkers: 30 });  scene.add(traffic.object);  each picture: traffic.update(dt)
//   traffic.order(shop, home)
//       the rider who is nearest takes it: { from, to, rider, state: 'waiting', 'fetching', 'bringing', 'done', left: metres }
//   traffic.auto = 0.4   orders each second that come by themselves (traffic.spare riders stay free for other orders);  traffic.riders(12)
//       how many are at work;  traffic.replan()  after town.close(): every way is planned anew
//   traffic.done, traffic.metres, traffic.minutes   what has been brought, how far, how long the last ones took (one second is one minute
//       in the town);  traffic.busiest(fits)  the street most ways use;  traffic.on((event, order) => ...)  'new', 'taken', 'fetched', 'done'
//   traffic.guests.push(car)
//       somebody else on the road, { x, z }: cars wait for them, people jump aside;  traffic.cars   where the cars are, { x, z, r }
//   createWay({ colour })          one such line by itself: way.set(points), way.gone(metres), way.time(seconds), way.show(0 to 1)
//   traffic.lines(0 to 1)          how clearly the ways are seen; behind houses they shine through a little
import * as THREE from 'three';
import { dice, pile, track } from './town.js';

const { sin, cos, PI, min, max, abs, exp, floor, hypot, atan2, acos } = Math,
  M = () => new THREE.Matrix4(),
  V = (x, y, z) => new THREE.Vector3(x, y, z);
export const RIDERS = ['#ff2e63', '#2b59ff', '#00a37a', '#ff9500', '#8b3dff', '#00a8dd', '#e2009a', '#c22f1f'],
  CARS = ['#ffffff', '#ffcf3f', '#ff6b57', '#3f7bf0', '#26324a', '#8fd3c1', '#d9dee6'],
  COATS = ['#ff8163', '#2fb0a2', '#26324a', '#ffc94a', '#6fa8ff', '#e25b8b', '#ffffff', '#8a4a7d'],
  SKIN = ['#f3c9a5', '#c98a5e', '#8a5a3c', '#e8b48c'];
const turnBy = (a, b, k) => {
  let d = (b - a) % (2 * PI);
  if (d > PI) d -= 2 * PI;
  if (d < -PI) d += 2 * PI;
  return a + d * k;
};
const tube = (p, colour, a, b, r) => {
    const d = V(...b).sub(V(...a)),
      l = d.length();
    p.add(
      CYL,
      colour,
      M().compose(
        V(...a).addScaledVector(d, 0.5),
        new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
        V(r, l, r),
      ),
    );
  },
  CYL = new THREE.CylinderGeometry(1, 1, 1, 8),
  BALL = new THREE.SphereGeometry(1, 14, 10);

const wayMat = (colour, ghost, uLines, uTime) =>
  new THREE.ShaderMaterial({
    uniforms: { uColour: { value: new THREE.Color(colour) }, uDone: { value: 0 }, uLines, uTime },
    vertexShader: `
        attribute float far; varying float vFar; varying float vSide; attribute float side;
        void main(){ vFar=far; vSide=side; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
      `,
    fragmentShader: `
      varying float vFar; varying float vSide; uniform vec3 uColour; uniform float uDone,uLines,uTime;
      void main(){
        if(vFar<uDone)discard; float dash=.78+.22*smoothstep(.3,.5,abs(fract(vFar*.4-uTime*1.4)-.5));
        float edge=(1.-smoothstep(.8,1.,abs(vSide))); gl_FragColor=vec4(uColour*dash,edge*uLines*${ghost ? '.26' : '.95'});
        \n#include <colorspace_fragment>\n
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: !ghost,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -12,
    side: THREE.DoubleSide,
  });
function ribbon(points, wide = 0.27) {
  const n = points.length,
    p = new Float32Array(n * 6),
    f = new Float32Array(n * 2),
    s = new Float32Array(n * 2),
    ix = [];
  let far = 0;
  for (let i = 0; i < n; i++) {
    const a = points[max(0, i - 1)],
      b = points[min(n - 1, i + 1)],
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      ox = (-(b[1] - a[1]) / l) * wide,
      oz = ((b[0] - a[0]) / l) * wide;
    if (i) far += hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    p.set([points[i][0] + ox, 0, points[i][1] + oz, points[i][0] - ox, 0, points[i][1] - oz], i * 6);
    f.set([far, far], i * 2);
    s.set([1, -1], i * 2);
    if (i) {
      const k = i * 2;
      ix.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('far', new THREE.BufferAttribute(f, 1));
  g.setAttribute('side', new THREE.BufferAttribute(s, 1));
  g.setIndex(ix);
  return g;
}
export function createWay({ colour = '#ff2e63', wide = 0.27, uLines = { value: 1 }, uTime = { value: 0 } } = {}) {
  const object = new THREE.Group(),
    parts = [false, true].map((ghost) => {
      const w = new THREE.Mesh(undefined, wayMat(colour, ghost, uLines, uTime));
      w.renderOrder = 3;
      w.frustumCulled = false;
      object.add(w);
      return w;
    }),
    way = {
      object,
      set(points) {
        const g = ribbon(
          points.length > 1
            ? points
            : [
                [0, 0],
                [0, 0.01],
              ],
          wide,
        );
        parts[0].geometry.dispose();
        for (const w of parts) w.geometry = g;
      },
      gone(d) {
        for (const w of parts) w.material.uniforms.uDone.value = d;
      },
      time(t) {
        uTime.value = t;
      },
      show(k) {
        uLines.value = k;
        object.visible = k > 0.01;
      },
    };
  object.position.y = 0.11;
  way.set([]);
  return way;
}

export function createTraffic(
  town,
  {
    riders: count = 8,
    most = 24,
    cars = 10,
    walkers = 30,
    seed = 5,
    speed = 6.5,
    auto = 0.35,
    lane = 2.35,
    size = 1.25,
  } = {},
) {
  const object = new THREE.Group(),
    r = dice(seed),
    one = (l) => l[floor(r() * l.length)],
    paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
    many = (p, n) => {
      const m = new THREE.InstancedMesh(p.geometry(), paint, n);
      m.castShadow = true;
      m.frustumCulled = false;
      object.add(m);
      return m;
    },
    H = [0, 1.02, -0.16];
  const [nx, nz] = town.blocks;
  // the bicycle and its rider look to +z
  const frame = pile(),
    coat = pile(),
    wheel = pile(),
    leg = pile();
  {
    const D = '#1d2638';
    tube(frame, D, [0, 0.36, -0.55], [0, 0.88, -0.2], 0.035);
    tube(frame, D, [0, 0.36, 0], [0, 0.88, -0.2], 0.035);
    tube(frame, D, [0, 0.36, 0], [0, 0.86, 0.38], 0.035);
    tube(frame, D, [0, 0.82, -0.18], [0, 0.86, 0.38], 0.035);
    tube(frame, D, [0, 0.36, 0.55], [0, 1.0, 0.36], 0.035);
    tube(frame, D, [-0.28, 1.02, 0.36], [0.28, 1.02, 0.36], 0.035);
    tube(frame, D, [0, 0.36, -0.55], [0, 0.36, 0], 0.03);
    frame.box(D, 0, 0.94, -0.2, 0.18, 0.08, 0.3);
    frame.add(BALL, '#e8b48c', M().makeScale(0.17, 0.2, 0.18).setPosition(0, 1.78, 0.2));
    frame.add(
      new THREE.SphereGeometry(1, 14, 8, 0, 2 * PI, 0, PI / 2),
      '#ffffff',
      M()
        .makeRotationX(0.18)
        .setPosition(0, 1.82, 0.18)
        .scale(V(0.23, 0.21, 0.27)),
    );
    tube(coat, '#ffffff', H, [0, 1.56, 0.1], 0.2);
    coat.add(BALL, '#ffffff', M().makeScale(0.25, 0.16, 0.18).setPosition(0, 1.52, 0.09));
    for (const s of [-1, 1]) {
      tube(coat, '#ffffff', [s * 0.21, 1.5, 0.1], [s * 0.27, 1.22, 0.24], 0.06);
      tube(frame, '#e8b48c', [s * 0.27, 1.22, 0.24], [s * 0.25, 1.05, 0.37], 0.045);
    }
    coat.box('#ffffff', 0, 1.42, -0.32, 0.56, 0.6, 0.46);
    frame.box('#1d2638', 0, 1.42, -0.32, 0.575, 0.06, 0.475);
    wheel.add(new THREE.TorusGeometry(0.34, 0.035, 6, 24).rotateY(PI / 2), '#1d2638', M());
    for (let k = 0; k < 4; k++)
      tube(
        wheel,
        '#c9d2de',
        [0, -0.33 * cos((k * PI) / 4), -0.33 * sin((k * PI) / 4)],
        [0, 0.33 * cos((k * PI) / 4), 0.33 * sin((k * PI) / 4)],
        0.008,
      );
    tube(leg, '#26324a', [0, 0, 0], [0, -1, 0], 0.075);
  }
  const B = {
    frame: many(frame, most),
    coat: many(coat, most),
    wheel: many(wheel, most * 2),
    leg: many(leg, most * 4),
  };
  const shell = pile(),
    rest = pile();
  shell.box('#ffffff', 0, 0.62, 0, 1.6, 0.62, 3.5);
  shell.box('#ffffff', 0, 1.42, -0.25, 1.36, 0.1, 1.62);
  shell.box('#ffffff', 0, 0.96, -0.25, 1.46, 0.1, 2.0);
  rest.box('#2b3a55', 0, 1.17, -0.25, 1.38, 0.42, 1.78);
  rest.box('#26324a', 0, 0.4, 0, 1.64, 0.18, 3.56);
  for (const [x, z] of [
    [-0.74, 1.1],
    [0.74, 1.1],
    [-0.74, -1.1],
    [0.74, -1.1],
  ]) {
    rest.add(
      CYL,
      '#161d2b',
      M()
        .makeRotationZ(PI / 2)
        .setPosition(x, 0.33, z)
        .scale(V(0.34, 0.24, 0.34)),
    );
    rest.add(
      CYL,
      '#d9dee6',
      M()
        .makeRotationZ(PI / 2)
        .setPosition(x * 1.02, 0.33, z)
        .scale(V(0.17, 0.26, 0.17)),
    );
  }
  for (const s of [-1, 1]) {
    rest.box('#fff3c4', s * 0.55, 0.68, 1.76, 0.32, 0.18, 0.05);
    rest.box('#ff4d3d', s * 0.55, 0.68, -1.76, 0.32, 0.16, 0.05);
  }
  const A = { shell: many(shell, cars), rest: many(rest, cars) },
    torso = pile(),
    head = pile(),
    limb = pile();
  torso.add(new THREE.CapsuleGeometry(0.19, 0.42, 4, 10), '#ffffff', M().setPosition(0, 1.08, 0));
  head.add(BALL, '#ffffff', M().makeScale(0.16, 0.19, 0.16).setPosition(0, 1.62, 0));
  tube(limb, '#26324a', [0, 0, 0], [0, -0.82, 0], 0.075);
  const W = { torso: many(torso, walkers), head: many(head, walkers), limb: many(limb, walkers * 2) };
  const beam = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5),
    new THREE.ShaderMaterial({
      uniforms: { uNight: town.uNight },
      vertexShader:
        'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: `
          varying vec2 vP; uniform float uNight;
          void main(){
            float a=max(0.,1.-abs(vP.x)*2./(.35+.65*vP.y));
            gl_FragColor=vec4(vec3(1.,.93,.7)*a*(1.-vP.y)*smoothstep(0.,.08,vP.y)*.75*smoothstep(.2,.5,uNight),1.);
          }
        `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    cars + most,
  );
  beam.frustumCulled = false;
  object.add(beam);

  // ---- the ways of the riders
  const uLines = { value: 1 },
    uTime = { value: 0 };
  const pinShape = new THREE.LatheGeometry(
      [
        [0, 0],
        [0.16, 0.42],
        [0.46, 0.95],
        [0.6, 1.38],
        [0.5, 1.76],
        [0.26, 1.98],
        [0, 2.04],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
      24,
    ),
    dot = new THREE.SphereGeometry(0.27, 16, 12).translate(0, 1.42, 0.42),
    white = new THREE.MeshBasicMaterial({ color: '#ffffff' });

  const shops = town.places.filter((p) => p.kind === 'shop'),
    homes = town.places.filter((p) => p.kind === 'home'),
    heard = [],
    waiting = [],
    minutes = [],
    team = [];
  let clock = 0,
    next = 1.5,
    active = count,
    number = 0;
  if (!shops.length || !homes.length) throw new Error('traffic: the town has no shop or no home; try another seed');
  const tell = (e, o) => {
    for (const f of heard) f(e, o);
  };
  for (let i = 0; i < most; i++) {
    const colour = RIDERS[i % RIDERS.length],
      s = one(town.places).stop,
      p = town.route(s, s, { lane }).at(0),
      line = createWay({ colour, uLines, uTime }),
      pin = new THREE.Group();
    line.object.visible = false;
    object.add(line.object);
    pin.add(
      new THREE.Mesh(
        pinShape,
        new THREE.MeshStandardMaterial({ color: colour, roughness: 0.4, emissive: colour, emissiveIntensity: 0.35 }),
      ),
      new THREE.Mesh(dot, white),
    );
    pin.children[0].castShadow = true;
    pin.scale.setScalar(0);
    object.add(pin);
    B.coat.setColorAt(i, new THREE.Color(colour));
    team.push({
      id: i,
      colour,
      x: p.x,
      z: p.z,
      turn: r() * 6,
      gone: 0,
      way: null,
      order: null,
      pedal: r() * 6,
      v: 0,
      wait: 0,
      lean: 0,
      line,
      pin,
      pop: 0,
    });
  }
  // the whole way of an order: to the shop, then to the door
  function plan(o) {
    const a = o.order,
      here = town.near(o.x, o.z),
      first = a.state === 'fetching' ? town.route(here, a.from.stop, { lane }) : town.route(here, a.to.stop, { lane }),
      then = a.state === 'fetching' ? town.route(a.from.stop, a.to.stop, { lane }) : null;
    if (!first) return false;
    o.way = first;
    o.then = then;
    o.gone = 0;
    o.line.set([...first.points, ...(then?.points ?? [])]);
    return true;
  }
  function give() {
    for (let k = 0; k < waiting.length; ) {
      const a = waiting[k];
      let best = null,
        far = Infinity;
      for (const o of team)
        if (o.id < active && !o.order) {
          const w = town.route(town.near(o.x, o.z), a.from.stop, { lane });
          if (w && w.length < far) {
            far = w.length;
            best = o;
          }
        }
      if (!best) return;
      waiting.splice(k, 1);
      best.order = a;
      a.rider = best;
      a.state = 'fetching';
      a.taken = clock;
      plan(best);
      tell('taken', a);
    }
  }
  // ---- cars go from crossing to crossing; people walk round their block
  const nodes = (a) =>
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]
        .map(([u, v]) => [a[0] + u, a[1] + v])
        .filter((b) => b[0] >= 0 && b[1] >= 0 && b[0] <= nx && b[1] <= nz),
    xz = (a) => [town.X(a[0]), town.Z(a[1])];
  const turnCar = (c) => {
    const [a, b] = c.last,
      on = nodes(b).filter((n) => (n[0] !== a[0] || n[1] !== a[1]) && !town.isClosed(b, n)),
      n = on.length ? on[floor(r() * on.length)] : a,
      [p, q, s] = [xz(a), xz(b), xz(n)],
      side = (f, t) => {
        const l = hypot(t[0] - f[0], t[1] - f[1]);
        return [(-(t[1] - f[1]) / l) * 0.98, ((t[0] - f[0]) / l) * 0.98];
      },
      o1 = side(p, q),
      o2 = side(q, s),
      half = (f, t, o) => [(f[0] + t[0]) / 2 + o[0], (f[1] + t[1]) / 2 + o[1]],
      straight = abs(o1[0] - o2[0]) + abs(o1[1] - o2[1]) < 0.1;
    c.way = track(
      n === a
        ? [half(p, q, o1), [q[0] + o1[0], q[1] + o1[1]], [q[0] + o2[0], q[1] + o2[1]], half(q, s, o2)]
        : straight
          ? [half(p, q, o1), half(q, s, o2)]
          : [half(p, q, o1), [q[0] + o1[0] + o2[0], q[1] + o1[1] + o2[1]], half(q, s, o2)],
      2.6,
    );
    c.last = [b, n];
  };
  const drive = Array.from({ length: cars }, (_, i) => {
    const a = [floor(r() * (nx + 1)), floor(r() * (nz + 1))],
      c = { last: [a, one(nodes(a))], gone: 0, v: 0, top: 5 + r() * 2.5, stuck: 0, r: 0.95 };
    turnCar(c);
    c.gone = r() * c.way.length;
    Object.assign(c, c.way.at(c.gone));
    A.shell.setColorAt(i, new THREE.Color(CARS[i % CARS.length]));
    return c;
  });
  const inner = town.pitch - town.road,
    walk = Array.from({ length: walkers }, (_, i) => {
      const x = town.X(floor(r() * nx)) + town.pitch / 2,
        z = town.Z(floor(r() * nz)) + town.pitch / 2,
        h = inner / 2 - 1.15 - r() * 0.4,
        c = [
          [x, z - h],
          [x - h, z - h],
          [x - h, z + h],
          [x + h, z + h],
          [x + h, z - h],
          [x, z - h],
        ];
      W.torso.setColorAt(i, new THREE.Color(one(COATS)));
      W.head.setColorAt(i, new THREE.Color(one(SKIN)));
      const way = track(r() < 0.5 ? c : c.reverse(), 0.8);
      return { way, gone: r() * way.length, v: 0.9 + r() * 0.5, step: r() * 6, s: 0.9 + r() * 0.2 };
    });
  const traffic = {
    object,
    team,
    waiting,
    minutes,
    done: 0,
    metres: 0,
    auto,
    spare: 2,
    cars: drive,
    guests: [],
    get active() {
      return active;
    },
    get clock() {
      return clock;
    },
    on(f) {
      heard.push(f);
    },
    lines(k) {
      uLines.value = k;
    },
    riders(n) {
      active = max(0, min(most, Math.round(n)));
      give();
    }, // the street that most ways lead through, of those for which fits(x, z) is true: { street: [i, j, k, l], x, z, along, ways }
    busiest(fits = () => true) {
      let best = null;
      for (let i = 0; i <= nx; i++)
        for (let j = 0; j <= nz; j++)
          for (const [k, l] of [
            [i + 1, j],
            [i, j + 1],
          ]) {
            if (k > nx || l > nz || town.isClosed([i, j], [k, l])) continue;
            const x = (town.X(i) + town.X(k)) / 2,
              z = (town.Z(j) + town.Z(l)) / 2,
              along = l === j;
            if (!fits(x, z)) continue;
            const over = (w, from) =>
              w &&
              w.points.some(
                (p, n) =>
                  n &&
                  w.far[n] > from + 3 &&
                  (along
                    ? abs(p[1] - z) < 3 && (p[0] - x) * (w.points[n - 1][0] - x) <= 0
                    : abs(p[0] - x) < 3 && (p[1] - z) * (w.points[n - 1][1] - z) <= 0),
              );
            const ways = team.filter((o) => o.order && (over(o.way, o.gone) || over(o.then, -9))).length;
            if (!best || ways > best.ways) best = { street: [i, j, k, l], x, z, along, ways };
          }
      return best;
    },
    replan() {
      for (const o of team) if (o.order && !o.wait) plan(o);
      give();
    },
    order(from = one(shops), to = one(homes)) {
      const a = {
        number: ++number,
        from,
        to,
        rider: null,
        state: 'waiting',
        made: clock,
        get left() {
          const o = a.rider;
          return !o || a.state === 'done'
            ? 0
            : max(0, (o.way?.length ?? 0) - o.gone) + (a.state === 'fetching' ? (o.then?.length ?? 0) : 0);
        },
        get minutes() {
          return a.left / speed + (a.state === 'waiting' ? 9 : a.state === 'fetching' ? 1.4 : 0);
        },
      };
      waiting.push(a);
      tell('new', a);
      give();
      return a;
    },
    shops,
    homes,
    update,
  };

  const base = M(),
    m = M(),
    q = new THREE.Quaternion(),
    UP = V(0, 1, 0),
    RIGHT = V(1, 0, 0),
    Zero = M().makeScale(0, 0, 0),
    at = (x, y, z, turn, s) => base.compose(V(x, y, z), q.setFromAxisAngle(UP, turn), V(s, s, s)),
    put = (mesh, i, y, z, x, tilt, long = 1) => {
      m.makeRotationX(tilt).setPosition(x, y, z);
      if (long !== 1) m.scale(V(1, long, 1));
      mesh.setMatrixAt(i, m.premultiply(base));
    };
  // how free the way ahead is, 0 to 1
  function free(me, x, z, turn, reach, wide) {
    let k = 1;
    const dx = sin(turn),
      dz = cos(turn);
    for (const list of [drive, team, traffic.guests])
      for (const o of list) {
        if (o === me || (list === team && o.id >= active)) continue;
        const ax = o.x - x,
          az = o.z - z,
          f = ax * dx + az * dz,
          s = abs(ax * dz - az * dx);
        if (f > 0.2 && f < reach && s < wide + (list === team ? 0 : 0.5))
          k = min(k, max(0, (f - reach * 0.45) / (reach * 0.55)));
      }
    return k;
  }

  function update(dt) {
    clock += dt;
    uTime.value = clock;
    next -= dt * traffic.auto;
    if (next <= 0 && dt > 0) {
      next = 0.6 + r() * 0.8;
      if (team.filter((o) => o.id < active && !o.order).length > traffic.spare) traffic.order();
    }
    for (const c of drive) {
      const k = c.stuck > 3 ? 0.5 : free(c, c.x, c.z, c.turn, 5.2, 0.75);
      c.stuck = k < 0.15 ? c.stuck + dt : max(0, c.stuck - dt * (c.stuck > 3 ? 1.5 : 9));
      c.v += (c.top * k - c.v) * (1 - exp(-dt * 4));
      c.gone += c.v * dt;
      if (c.gone >= c.way.length) {
        c.gone -= c.way.length;
        turnCar(c);
      }
      Object.assign(c, c.way.at(c.gone));
    }
    drive.forEach((c, i) => {
      at(c.x, -0.07, c.z, c.turn, 1.05);
      A.shell.setMatrixAt(i, base);
      A.rest.setMatrixAt(i, base);
      m.makeScale(2.6, 1, 6).setPosition(0, 0.12, 1.8);
      beam.setMatrixAt(i, m.premultiply(base));
    });
    for (const o of team) {
      const a = o.order,
        work = o.id < active || a;
      if (o.wait > 0) {
        o.wait -= dt;
        if (o.wait <= 0) {
          o.wait = 0;
          if (a.state === 'fetching') {
            a.state = 'bringing';
            tell('fetched', a);
            plan(o);
          } else {
            a.state = 'done';
            traffic.done++;
            minutes.push(clock - a.made);
            if (minutes.length > 40) minutes.shift();
            o.order = null;
            o.way = null;
            tell('done', a);
            give();
          }
        }
      }
      let k = 0;
      if (o.way && !o.wait) {
        const p = o.way.at(o.gone),
          left = o.way.length - o.gone;
        k = max(0.3, free(o, o.x, o.z, o.turn, 2.6, 0.35)) * min(1, 0.25 + left / 3);
        o.v += (speed * k - o.v) * (1 - exp(-dt * 5));
        const d = min(left, o.v * dt);
        o.gone += d;
        traffic.metres += d;
        const s = 1 - exp(-dt * 9),
          before = o.turn;
        const gx = (p.x - o.x) * s,
          gz = (p.z - o.z) * s,
          g = min(1, (speed * 1.5 * dt) / (hypot(gx, gz) || 1));
        o.x += gx * g;
        o.z += gz * g;
        o.turn = turnBy(o.turn, p.turn, s);
        o.lean += ((dt ? (-turnBy(0, o.turn - before, 1) / dt) * 0.12 : 0) - o.lean) * (1 - exp(-dt * 6));
        if (left < 0.05) o.wait = 1;
      } else {
        o.v *= exp(-dt * 6);
        o.lean *= exp(-dt * 6);
      }
      o.pedal += o.v * dt * 1.5;
      const seen = !!(o.order && o.way);
      o.line.object.visible = seen && uLines.value > 0.01;
      o.line.gone(o.gone);
      o.pop += ((seen ? 1 : 0) - o.pop) * (1 - exp(-dt * 7));
      if (seen) {
        const t = o.order.to;
        o.pin.position.set(t.middle[0], t.high + 0.35 + abs(sin(clock * 2.2 + o.id)) * 0.35, t.middle[1]);
      }
      o.pin.scale.setScalar(o.pop * 1.3);
      o.pin.visible = o.pop > 0.02;
      o.pin.rotation.y = PI / 4;
      const i = o.id;
      if (!work) {
        for (const n of ['frame', 'coat']) B[n].setMatrixAt(i, Zero);
        for (const j of [0, 1]) B.wheel.setMatrixAt(i * 2 + j, Zero);
        for (let j = 0; j < 4; j++) B.leg.setMatrixAt(i * 4 + j, Zero);
        beam.setMatrixAt(cars + i, Zero);
        continue;
      }
      at(o.x, -0.07, o.z, o.turn, size);
      base.multiply(m.makeRotationZ(max(-0.4, min(0.4, o.lean))));
      B.frame.setMatrixAt(i, base);
      B.coat.setMatrixAt(i, base);
      put(B.wheel, i * 2, 0.36, -0.55, 0, o.pedal * 2);
      put(B.wheel, i * 2 + 1, 0.36, 0.55, 0, o.pedal * 2);
      for (const s of [0, 1]) {
        const a2 = o.pedal + s * PI,
          fy = 0.4 + cos(a2) * 0.16,
          fz = sin(a2) * 0.16,
          dy = fy - H[1],
          dz = fz - H[2] - 0.0,
          l = min(0.79, hypot(dy, dz)),
          up = 0.4,
          down = 0.4,
          bend = acos(max(-1, min(1, (up * up + l * l - down * down) / (2 * up * l)))),
          dir = atan2(dz, -dy),
          t1 = dir + bend,
          ky = H[1] - cos(t1) * up,
          kz = H[2] + sin(t1) * up,
          t2 = atan2(fz - kz, -(fy - ky));
        put(B.leg, i * 4 + s * 2, H[1], H[2], s ? 0.1 : -0.1, -t1, up);
        put(B.leg, i * 4 + s * 2 + 1, ky, kz, s ? 0.11 : -0.11, -t2, down);
      }
      m.makeScale(1.4, 1, 3.4).setPosition(0, 0.13, 0.7);
      beam.setMatrixAt(cars + i, m.premultiply(base));
    }
    walk.forEach((p, i) => {
      p.gone = (p.gone + p.v * dt) % p.way.length;
      p.step += p.v * dt * 4.2;
      const w = p.way.at(p.gone);
      p.ax ??= 0;
      p.az ??= 0;
      p.up ??= 0;
      for (const g of traffic.guests) {
        const dx = w.x + p.ax - g.x,
          dz = w.z + p.az - g.z,
          d = hypot(dx, dz);
        if (d < 2.3 && d > 0.01) {
          p.ax += (dx / d) * (2.3 - d) * min(1, dt * 14);
          p.az += (dz / d) * (2.3 - d) * min(1, dt * 14);
          p.up = max(p.up, 0.5);
        }
      }
      p.ax *= exp(-dt * 1.4);
      p.az *= exp(-dt * 1.4);
      p.up = max(0, p.up - dt * 1.6);
      at(w.x + p.ax, 0.03 + abs(sin(p.step)) * 0.04 + sin((p.up / 0.5) * PI) * 0.7, w.z + p.az, w.turn, p.s * 1.08);
      W.torso.setMatrixAt(i, base);
      W.head.setMatrixAt(i, base);
      for (const s of [0, 1]) put(W.limb, i * 2 + s, 0.84, 0, s ? 0.09 : -0.09, sin(p.step + s * PI) * 0.5);
    });
    for (const x of [...Object.values(B), ...Object.values(A), ...Object.values(W), beam])
      x.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return traffic;
}
