// Downhill from the side: an endless-looking course of snow (or sand, or roofs) with crests, gaps and stones, and somebody who glides over it, jumps, turns over in the air, lands or falls. For 2.5D games in front of painted layers (layers.js).
//   const course = createCourse({ long: 2600, seed: 3 });
//       course.y(x), course.lean(x) (angle of the ground), course.gap(x), course.things: [{ kind: 'stone' | 'gap' | 'light', x, y, ... }]
//   const rider = createRider(course);
//       each picture: rider.update(dt, hold)
//       hold: is the one button down? On the ground it jumps, in the air it turns backwards
//   rider.x, .y, .turn (its angle), .speed, .air (seconds in the air), .down (seconds until it stands again), .flips; rider.on((event, data) => ...)
//       'jump', 'land', 'flip', 'fall', 'light', 'end'
//   robot(rider, course)   true if it would press the button now: for tests, trailers and the world behind the title
//   const snow = createGround(course, world.uniforms);  scene.add(snow.object);  snow.update(cameraX, half of the width one sees)
//       the moods of createLayers colour it
//   const scarf = createScarf({ colour: '#ff5a3c' });  scarf.update(dt, x, y, vx, vy)
import * as THREE from 'three';

const { sin, cos, PI, min, max, abs, exp, hypot, atan2, floor } = Math,
  dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function createCourse({ long = 2600, seed = 3, steep = 0.3, every = 58, start = 60, calm = 220 } = {}) {
  const r = dice(seed * 7919 + 13),
    a = r() * 6,
    b = r() * 6,
    c = r() * 6,
    things = [],
    gaps = [],
    kicks = [],
    flat = (x) => {
      const k = min(1, max(0, (x - (long - 40)) / 90));
      return k * k * (3 - 2 * k);
    };
  // what lies on the way: the farther down, the more
  for (let x = start; x < long - 120; ) {
    const hard = min(1, (x / long) * 1.25),
      q = r();
    if (x > calm && q < 0.24 + 0.1 * hard) {
      const wide = 7 + 3.5 * hard * r();
      gaps.push([x, x + wide]);
      kicks.push([x - 1.5, 1.1]);
      things.push({ kind: 'gap', x, to: x + wide });
      for (let i = 0; i < 5; i++)
        things.push({ kind: 'light', x: x - 1 + (i * (wide + 3)) / 4, up: 2.4 + 1.9 * sin(((i + 0.5) / 5) * PI) });
      x += wide + every * (0.9 + 0.5 * r());
    } else if (x > calm * 0.6 && q < 0.5 + 0.12 * hard) {
      things.push({ kind: 'stone', x, r: 0.55 + 0.35 * r() });
      if (r() < 0.6)
        for (let i = 0; i < 4; i++)
          things.push({ kind: 'light', x: x - 4 + i * 2.8, up: 2.2 + 1.6 * sin(((i + 0.5) / 4) * PI) });
      x += every * (0.75 + 0.5 * r());
    } else {
      const n = 4 + floor(r() * 5),
        high = r() < 0.35 ? 2.6 : 1.1;
      if (high > 2) kicks.push([x - 3, 1.5]);
      for (let i = 0; i < n; i++)
        things.push({ kind: 'light', x: x + i * 2.7, up: high > 2 ? 1.5 + 2.6 * sin(((i + 0.5) / n) * PI) : high });
      x += n * 2.7 + every * (0.45 + 0.4 * r());
    }
  }
  const wave = (x) => 5.4 * sin(x / 41 + a) + 2.3 * sin(x / 18.5 + b) + 0.55 * sin(x / 7.7 + c),
    y = (x) => {
      const f = flat(x),
        end = -steep * (long + 5) + wave(long + 5) * 0.2;
      let v = -steep * x + wave(x) * min(1, max(0.12, x / 60));
      for (const [k, h] of kicks) {
        const d = x - k;
        if (d > -14 && d < 6) v += h * (d < 0 ? exp((-d * d) / 26) : exp((-d * d) / 5));
      }
      return v + (end - v) * f;
    };
  const course = {
    long,
    seed,
    things,
    gaps,
    y,
    lean(x) {
      return atan2(y(x + 0.15) - y(x - 0.15), 0.3);
    },
    gap(x) {
      for (const [p, q] of gaps) if (x > p && x < q) return true;
      return false;
    },
  };
  for (const t of things) {
    t.y =
      t.kind === 'light'
        ? (course.gap(t.x)
            ? y(gaps.find(([p, q]) => t.x > p && t.x < q)[0]) -
              (t.x - gaps.find(([p, q]) => t.x > p && t.x < q)[0]) * steep
            : y(t.x)) + t.up
        : y(t.x);
    t.got = false;
  }
  things.sort((p, q) => p.x - q.x);
  return course;
}
export function createRider(course, { gravity = 17, leap = 9.3, least = 7.5, most = 30, spin = 7, reach = 1.5 } = {}) {
  const heard = [],
    tell = (e, o) => {
      for (const f of heard) f(e, o);
    };
  const me = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    turn: 0,
    ground: true,
    air: 0,
    down: 0,
    safe: 0,
    lights: 0,
    flips: 0,
    falls: 0,
    whole: 0,
    boost: 0,
    done: false,
    held: false,
    get speed() {
      return hypot(me.vx, me.vy);
    },
    on(f) {
      heard.push(f);
      return me;
    },
    reset() {
      Object.assign(me, {
        x: 2,
        y: course.y(2),
        vx: 6,
        vy: -1,
        turn: course.lean(2),
        ground: true,
        air: 0,
        down: 0,
        safe: 0,
        lights: 0,
        flips: 0,
        falls: 0,
        whole: 0,
        boost: 0,
        done: false,
        held: true,
      });
      for (const t of course.things) t.got = false;
      return me;
    },
    update,
  };
  function fall() {
    if (me.down > 0 || me.safe > 0) return;
    me.down = 1.25;
    me.safe = 3.2;
    me.falls++;
    me.whole = 0;
    const lost = min(3, me.lights);
    me.lights -= lost;
    tell('fall', lost);
  }
  function step(dt, hold, press) {
    if (me.down > 0) {
      me.down -= dt;
      if (me.down <= 0) {
        me.turn = course.lean(me.x);
        me.vx = max(me.vx, 6.5);
      }
    }
    me.safe = max(0, me.safe - dt);
    const ease = me.x > course.long ? 1 : 0;
    if (me.ground) {
      const a = course.lean(me.x),
        along = me.vx * cos(a) + me.vy * sin(a);
      let v =
        along +
        (-gravity * sin(a) * 0.62 - 0.011 * along * along - (me.down > 0 ? along * 2.4 : 0) + me.boost * 9) * dt;
      me.boost = max(0, me.boost - dt);
      v = ease ? v * exp(-dt * 1.1) : max(me.down > 0 ? 1.5 : least, min(most, v));
      me.vx = v * cos(a);
      me.vy = v * sin(a);
      me.turn += (a - me.turn) * (1 - exp(-dt * 16));
      if (press && me.down <= 0 && !ease) {
        me.ground = false;
        me.air = 0;
        me.vy += leap;
        me.whole = 0;
        me.from = me.turn;
        tell('jump');
      } else {
        const x = me.x + me.vx * dt,
          y = me.y + me.vy * dt - gravity * 0.5 * dt * dt,
          g = course.gap(x) ? -1e9 : course.y(x);
        if (y > g + 0.05) {
          me.ground = false;
          me.air = 0;
          me.whole = 0;
          me.from = me.turn;
        } else {
          me.x = x;
          me.y = g;
          return end();
        }
      }
    }
    me.vy -= gravity * dt;
    me.x += me.vx * dt;
    me.y += me.vy * dt;
    me.air += dt;
    if (hold && me.air > 0.12 && me.down <= 0) {
      me.turn += spin * dt;
    } else me.turn += (atan2(me.vy, me.vx) * 0.5 - near(me.turn, atan2(me.vy, me.vx) * 0.5)) * (1 - exp(-dt * 2.2));
    const over = floor((me.turn - me.from + 1.0) / (2 * PI));
    if (over > me.whole) {
      me.whole = over;
      me.flips++;
      tell('flip', over);
    }
    const g = course.gap(me.x) ? -1e9 : course.y(me.x);
    if (me.y <= g) {
      const a = course.lean(me.x),
        off = abs(near(me.turn, a) - a),
        into = -(me.vy * cos(a) - me.vx * sin(a));
      me.y = g;
      me.ground = true;
      const along = me.vx * cos(a) + me.vy * sin(a);
      me.vx = max(6, along) * cos(a);
      me.vy = max(6, along) * sin(a);
      if (off > 1.05) fall();
      else {
        if (me.whole) me.boost = min(1.6, 0.55 * me.whole + 0.35);
        const fine = off < 0.2 && me.air > 0.7;
        if (fine) me.boost = min(1.8, me.boost + 0.6);
        tell('land', { flips: me.whole, hard: into, fine });
      }
      me.turn = a + (near(me.turn, a) - a) * (off > 1.05 ? 0 : 1);
      me.air = 0;
      me.whole = 0;
    } else if (course.gap(me.x) && me.y < course.y(me.x) - 9) {
      const [, to] = course.gaps.find(([p, q]) => me.x > p && me.x < q);
      me.x = to + 1.2;
      me.y = course.y(me.x);
      me.ground = true;
      me.vx = 5;
      me.vy = 0;
      me.air = 0;
      me.safe = 0;
      fall();
    }
    end();
  }
  const near = (a, b) => {
    while (a - b > PI) a -= 2 * PI;
    while (a - b < -PI) a += 2 * PI;
    return a;
  };
  function end() {
    for (const t of course.things) {
      if (t.x < me.x - 3) continue;
      if (t.x > me.x + 3) break;
      if (t.kind === 'light' && !t.got && me.down <= 0 && hypot(t.x - me.x, t.y - me.y - 0.9) < reach) {
        t.got = true;
        me.lights++;
        tell('light', t);
      }
      if (t.kind === 'stone' && abs(t.x - me.x) < t.r * 0.8 && me.y < course.y(t.x) + t.r * 0.75) fall();
    }
    if (!me.done && me.x > course.long + 4 && me.ground && me.speed < 3.5) {
      me.done = true;
      tell('end');
    }
  }
  function update(dt, hold = false) {
    const n = max(1, Math.ceil(dt / 0.009)),
      press = hold && !me.held;
    me.held = hold;
    for (let i = 0; i < n; i++) step(dt / n, hold, press && i === 0);
    return me;
  }
  return me.reset();
}
// presses when it must (gap, stone) and turns over when the time in the air is enough for it
export function robot(me, course, { brave = true } = {}) {
  if (me.ground) {
    if (me.held) return false;
    const v = me.vx;
    for (const t of course.things) {
      if (t.x < me.x) continue;
      if (t.x > me.x + 26) break;
      if (t.kind === 'gap' && t.x - me.x < v * 0.1 + 0.5) return true;
      if (t.kind === 'stone' && t.x - me.x < v * 0.24 + t.r) return true;
    }
    return false;
  }
  let x = me.x,
    y = me.y,
    vy = me.vy,
    t = 0;
  while (t < 4) {
    t += 0.03;
    vy -= 17 * 0.03;
    x += me.vx * 0.03;
    y += vy * 0.03;
    if (!course.gap(x) && y <= course.y(x)) break;
  }
  const a = course.lean(x),
    left = (((a - me.turn) % (2 * PI)) + 2 * PI) % (2 * PI);
  if (!brave) return false;
  if (left < 0.5 || left > 2 * PI - 0.6) return me.whole ? false : t > 1.02;
  return left / 7 < t - 0.06;
}
export function createGround(course, U, { deep = 60, step = 0.5, most = 420, z = 0 } = {}) {
  const make = (order, back) => {
    const p = new Float32Array(most * 3 * 3),
      d = new Float32Array(most * 3),
      ix = [];
    for (let i = 0; i < most - 1; i++)
      for (let k = 0; k < 2; k++) {
        const a = i * 3 + k;
        ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('under', new THREE.BufferAttribute(d, 1).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(ix);
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...U, uBack: { value: back } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `
            attribute float under; varying float vU; varying vec2 vP; varying float vX;
            void main(){
              vU=under; vP=position.xy; vec4 q=modelViewMatrix*vec4(position,1.); vX=q.x/-q.z;
              gl_Position=projectionMatrix*q;
            }
          `,
        fragmentShader: `
          uniform vec3 uGlow,uLit,uShade,uAir,uLow; uniform vec4 uSun; uniform float uTime,uBack; varying float vU;
          varying vec2 vP; varying float vX;
          float lh(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
          float ln(vec2 p){
            vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+1.),f.x),f.y);
          }
          void main(){
            vec3 snow=mix(uLit,vec3(.88,.95,1.12),.32),blue=mix(uShade,uAir,.35);
            float n=ln(vec2(vP.x*.16+vU*.3,vU*1.5))*.6+ln(vec2(vP.x*.7+vU,vU*4.))*.4,
                l=exp(-vU*.42)*.62+.2+(n-.5)*.34*smoothstep(0.,1.2,vU);
            float drift=smoothstep(.5,.62,ln(vec2(vP.x*.09-vU*.12,vU*.55+3.)))*smoothstep(.4,1.8,vU)*.2;
            vec3 c=mix(blue,snow,clamp(l+drift,0.,1.)); float near=exp(-pow((uSun.x-vX)*1.3,2.));
            c+=uGlow*uSun.w*(exp(-vU*7.)*(.25+.65*near)+exp(-vU*.8)*near*.12); vec2 cell=fract(vP*5.)-.5;
            float spark=step(.985,lh(floor(vP*5.)))*(1.-smoothstep(.04,.2,length(cell)))*smoothstep(.75,1.,
                sin(uTime*2.+lh(floor(vP*5.)+4.)*40.+vP.x))*exp(-vU*.7);
            c+=(uGlow*.6+.4)*spark*.6; c=mix(c,mix(uAir,uLow,.3),uBack*.38);
            c=mix(c,uShade*.7,smoothstep(3.,26.,vU)*.55);
            c=max(vec3(0.),mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.35)); gl_FragColor=vec4(c,1.);
            \n#include <colorspace_fragment>\n
          }
        `,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = order;
    return m;
  };
  const front = make(400, 0),
    back = make(380, 1),
    object = new THREE.Group();
  front.position.z = z;
  back.position.z = z - 2.4;
  object.add(back, front);
  const lay = (mesh, x0, x1, lift, holes) => {
    const p = mesh.geometry.attributes.position,
      d = mesh.geometry.attributes.under,
      s = max(step, (x1 - x0) / (most - 6));
    let n = 0;
    const put = (x, y) => {
      if (n >= most) return;
      p.setXYZ(n * 3, x, y, 0);
      p.setXYZ(n * 3 + 1, x, y - 1.6, 0);
      p.setXYZ(n * 3 + 2, x, y - deep, 0);
      d.setX(n * 3, 0);
      d.setX(n * 3 + 1, 1.6);
      d.setX(n * 3 + 2, deep);
      n++;
    };
    const from = floor(x0 / s) * s;
    let open = false;
    for (let x = from; x < x1; x += s) {
      const g = holes && course.gaps.find(([a, b]) => x > a && x < b);
      if (g) {
        if (!open) {
          put(g[0], course.y(g[0]) + lift);
          put(g[0] + 0.25, course.y(g[0]) - deep);
          open = true;
        }
        continue;
      }
      if (open) {
        const e = course.gaps.find(([a, b]) => b <= x && x - b < s * 1.01);
        if (e) {
          put(e[1] - 0.2, course.y(e[1]) - deep);
          put(e[1], course.y(e[1]) + lift);
        }
        open = false;
      }
      put(x, course.y(x) + lift);
    }
    mesh.geometry.setDrawRange(0, max(0, n - 1) * 12);
    p.needsUpdate = d.needsUpdate = true;
  };
  return {
    object,
    front,
    back,
    update(x, half = 30) {
      lay(front, x - half - 4, x + half + 4, 0, true);
      lay(back, x - half - 8, x + half + 8, 0.55, false);
    },
  };
}
// cloth that flies behind: a chain of points, drawn as a tapering band
export function createScarf({ links = 16, long = 2.6, wide = 0.17, colour = '#ff5a3c', order = 460 } = {}) {
  const pts = Array.from({ length: links }, () => ({ x: 0, y: 0, px: 0, py: 0 })),
    p = new Float32Array(links * 6),
    ix = [];
  for (let i = 0; i < links - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(ix);
  const mat = new THREE.MeshBasicMaterial({
      color: colour,
      side: THREE.DoubleSide,
      depthTest: false,
      transparent: true,
    }),
    object = new THREE.Mesh(g, mat);
  object.frustumCulled = false;
  object.renderOrder = order;
  let time = 0,
    laid = false;
  return {
    object,
    material: mat,
    long,
    update(dt, x, y, vx = 0, vy = 0, size = 1) {
      time += dt;
      const L = (this.long * size) / (links - 1);
      if (!laid || abs(x - pts[0].x) > 12) {
        pts.forEach((q, i) => {
          q.x = q.px = x - i * L;
          q.y = q.py = y;
        });
        laid = true;
      }
      const h = min(dt, 0.033),
        speed = hypot(vx, vy);
      pts.forEach((q, i) => {
        if (!i) return;
        const ax = -vx * 1.6,
          ay =
            -vy * 1.1 -
            9 +
            (sin(time * 11 - i * 0.62) * 24 + sin(time * 6.3 - i * 0.31) * 13) * speed * (0.25 + i / links),
          nx = q.x + (q.x - q.px) * 0.93 + ax * h * h,
          ny = q.y + (q.y - q.py) * 0.93 + ay * h * h;
        q.px = q.x;
        q.py = q.y;
        q.x = nx;
        q.y = ny;
      });
      pts[0].x = x;
      pts[0].y = y;
      for (let k = 0; k < 6; k++)
        for (let i = 1; i < links; i++) {
          const a = pts[i - 1],
            b = pts[i],
            dx = b.x - a.x,
            dy = b.y - a.y,
            d = hypot(dx, dy) || 1e-6,
            o = (d - L) / d;
          if (i === 1) {
            b.x -= dx * o;
            b.y -= dy * o;
          } else {
            a.x += dx * o * 0.5;
            a.y += dy * o * 0.5;
            b.x -= dx * o * 0.5;
            b.y -= dy * o * 0.5;
          }
        }
      pts[0].x = x;
      pts[0].y = y;
      for (let i = 0; i < links; i++) {
        const a = pts[max(0, i - 1)],
          b = pts[min(links - 1, i + 1)],
          dx = b.x - a.x,
          dy = b.y - a.y,
          d = hypot(dx, dy) || 1,
          w = wide * size * (0.75 + (0.55 * i) / links) * 0.5;
        p.set(
          [
            pts[i].x - (dy / d) * w,
            pts[i].y + (dx / d) * w,
            0.05,
            pts[i].x + (dy / d) * w,
            pts[i].y - (dx / d) * w,
            0.05,
          ],
          i * 6,
        );
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}
