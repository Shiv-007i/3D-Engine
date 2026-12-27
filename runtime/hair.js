// Long anime hair for the head of face.js: some two hundred locks grown from the scalp, parted, with a fringe, in the light of portrait.js.
//   const key = createKey(), face = createFace({ hair: null });
//   const hair = createHair(key, { colour: '#ceceda', tips: '#ad7cce' });      head.add(face.group, hair.object);
//   key.shadow(renderer, [...lightFace(face, key), hair.mesh]);
// colour, tips   at the head and at the ends;  long: 1 reaches to the waist, 0.4 to the shoulders;  shoulders: false leaves out what falls forward
// fringe         false for a free forehead;  seed: another number, another head of hair;  ink: colour of the outline
// hair.mesh      throws the shadow;  hair.object: mesh, outline and the cap below;  hair.geometry: to save it, or to give it to another tool
// It stands still: for pictures and close talks, not for running. About 270,000 triangles. The head is 0.25 m high, chin at the origin
import * as THREE from 'three';
import { inkLine, LIGHT } from './portrait.js';

const { sin, cos, PI, max, min, abs, sqrt, pow } = Math,
  V3 = (x, y, z) => new THREE.Vector3(x, y, z),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    const t = min(1, max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

export function createHair(
  key,
  {
    colour = '#ceceda',
    tips = '#ad7cce',
    long = 1,
    shoulders = long > 0.5,
    fringe = true,
    seed: first = 5,
    ink = '#1a1430',
  } = {},
) {
  if (!(long >= 0.2 && long <= 2)) throw new Error('hair: long is a number from 0.2 to 2');
  let seed = first;
  const reach = long,
    rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
    span = (a, b) => a + (b - a) * rnd();
  const SIDES = 10,
    hair = { p: [], n: [], a: [], b: [], i: [] };
  // path(t) gives a point, out(t, p) which way its flat side looks
  function lock(
    path,
    out,
    { width = 0.016, thick = 0.006, rows = 34, tip = 0.42, root = 0.5, id = rnd(), kind = 0, curl = 0 },
  ) {
    const first = hair.p.length / 3,
      pts = Array.from({ length: rows + 1 }, (_, j) => path(j / rows));
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        p = pts[j],
        T = pts[min(rows, j + 1)]
          .clone()
          .sub(pts[max(0, j - 1)])
          .normalize(),
        O = out(t, p).clone();
      O.addScaledVector(T, -O.dot(T)).normalize();
      const S = T.clone().cross(O);
      if (curl) (O.applyAxisAngle(T, curl * t), S.applyAxisAngle(T, curl * t));
      const w = width * (root + (1 - root) * ss(0, 0.22, t)) * pow(max(0.0001, 1 - ss(1 - tip, 1.02, t) ** 1.15), 0.8),
        d = thick * (0.55 + 0.45 * ss(0, 0.2, t)) * sqrt(max(0.0002, 1 - ss(0.5, 1.02, t)));
      for (let k = 0; k < SIDES; k++) {
        const g = (k / SIDES) * 2 * PI,
          c = cos(g),
          s = sin(g),
          // the outer side bows, the inner lies flat
          up = s > 0 ? s * d : s * d * 0.45;
        hair.p.push(p.x + S.x * c * w + O.x * up, p.y + S.y * c * w + O.y * up, p.z + S.z * c * w + O.z * up);
        const n = S.clone()
          .multiplyScalar(c * 0.75)
          .addScaledVector(O, s > 0 ? s + 0.35 : s)
          .normalize();
        hair.n.push(n.x, n.y, n.z);
        hair.a.push(c, t, id, kind);
        hair.b.push(T.x, T.y, T.z);
      }
    }
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < SIDES; k++) {
        const a = first + j * SIDES + k,
          b = first + j * SIDES + ((k + 1) % SIDES);
        hair.i.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
      }
  }
  const MID = V3(0, 0.148, -0.006),
    RAD = V3(0.1045, 0.118, 0.1225);
  // a point over the skull: turn round the head (0 is the front), up from its middle, how far off it
  const skull = (turn, up, off = 0) =>
    V3(sin(turn) * cos(up) * (RAD.x + off), sin(up) * (RAD.y + off), cos(turn) * cos(up) * (RAD.z + off)).add(MID);
  const outOf = (_, p) => p.clone().sub(V3(0, min(p.y, 0.15), -0.01));
  const curve = (...pts) => {
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    return (t) => c.getPoint(t);
  };
  const PART = V3(0.022, 0.262, 0.028); // where the hair is parted, a little to her left

  // long hair at the back, in three layers from the inside out
  for (const [n, off, wide, long] of [
    [30, 0.002, 0.03, 0.6 * reach],
    [34, 0.012, 0.023, 0.64 * reach],
    [26, 0.02, 0.014, 0.68 * reach],
  ])
    for (let k = 0; k < n; k++) {
      const s = (k + 0.5) / n + span(-0.012, 0.012),
        turn = mix(1.28, 2 * PI - 1.28, s),
        side = sin(turn),
        a = skull(turn, 1.2, off),
        b = skull(turn, 0.62, off + 0.006),
        c = skull(turn, 0.0, off + 0.01),
        l = long * span(0.86, 1.08),
        w1 = span(-1, 1) * 0.02,
        ph = turn * 1.7 + span(-0.35, 0.35),
        wave = (y, m) =>
          V3(
            side * m + sin(ph + y * 14) * 0.026 * ss(0.02, 0.3, y),
            0,
            cos(turn) * m * 0.55 + cos(ph + y * 12) * 0.018 * ss(0, 0.35, y) - 0.012,
          );
      const down = [0.1 * reach, 0.22 * reach, 0.34 * reach, 0.46 * reach, l].map((y) =>
        V3(c.x * (1 + y * 0.5), c.y - y, c.z * 0.96)
          .add(wave(y, 0.03 + y * 0.085))
          .add(V3(w1 * y * 2, 0, 0)),
      );
      down[4].x += side * span(0.01, 0.05);
      lock(curve(V3(PART.x * 0.6, 0.262 + off, -0.02).lerp(a, 0.35), a, b, c, ...down), outOf, {
        width: wide * span(0.8, 1.15),
        thick: 0.0075,
        rows: 46,
        tip: 0.5,
        root: 0.45,
        kind: 0.1 + off * 20,
      });
    }
  // the crown: from the parting over the top, so that nothing gapes there
  for (let k = 0; k < 40; k++) {
    const turn = (k / 40) * 2 * PI + span(-0.05, 0.05),
      o = 0.017 + 0.004 * rnd(),
      front = max(0, cos(turn));
    lock(
      curve(
        V3(PART.x + sin(turn) * 0.002, 0.2795, PART.z - 0.012 + cos(turn) * 0.002),
        skull(turn, 1.32, o + 0.001),
        skull(turn, 1.0, o),
        skull(turn, mix(0.45, 0.62, front), o),
        skull(turn, mix(0.05, 0.36, front), o - 0.003),
      ),
      outOf,
      { width: span(0.012, 0.019), thick: 0.0055, rows: 30, tip: 0.5, root: 0.3, kind: 0.95 },
    );
  }
  // what falls forward over the shoulders
  if (shoulders)
    for (const s of [-1, 1])
      for (let k = 0; k < 17; k++) {
        const f = k / 16,
          turn = s * mix(1.12, 1.62, f),
          a = skull(turn * 0.8, 1.12, 0.012),
          b = skull(turn, 0.45, 0.017),
          c = skull(turn, -0.02, 0.016),
          x = s * mix(0.094, 0.134, f) + span(-0.006, 0.006),
          z = mix(0.062, 0.008, f),
          ph = f * 1.5 + s * 1.3 + span(-0.2, 0.2);
        lock(
          curve(
            PART.clone().lerp(a, 0.4),
            a,
            b,
            c,
            V3(x * 1.06, 0.06, z * 0.95),
            V3(x * 0.98 + sin(ph) * 0.01, -0.04, z + 0.02),
            V3(x * 1.0 + sin(ph + 1.4) * 0.02, -0.12, z + 0.05),
            V3(x * 1.0 + sin(ph + 2.9) * 0.026, -0.21, z + 0.068),
            V3(x * 1.0 + sin(ph + 4.4) * 0.03, -0.31, z + 0.078),
            V3(x * 0.98 + sin(ph + 5.9) * 0.034, -0.42 - 0.12 * rnd(), z + 0.066),
          ),
          outOf,
          {
            width: rnd() < 0.3 ? 0.005 : span(0.01, 0.017),
            thick: 0.0075,
            rows: 60,
            tip: 0.55,
            root: 0.5,
            kind: 0.55 + 0.35 * rnd(),
            curl: span(-0.7, 0.7),
          },
        );
      }
  // loose thin locks over the large ones
  if (shoulders)
    for (const s of [-1, 1])
      for (let k = 0; k < 9; k++) {
        const x = s * span(0.085, 0.15),
          ph = span(0, 6),
          a = span(0.012, 0.03);
        lock(
          curve(
            skull(s * 1.2, 1.0, 0.02),
            skull(s * 1.35, 0.4, 0.024),
            skull(s * 1.35, -0.1, 0.022),
            V3(x * 0.9 + sin(ph) * a * 0.5, 0.0, 0.07),
            V3(x + sin(ph + 1.5) * a, -0.12, 0.1),
            V3(x + sin(ph + 3) * a, -0.24, 0.112),
            V3(x + sin(ph + 4.5) * a * 1.3, -0.36 - 0.1 * rnd(), 0.105),
          ),
          outOf,
          { width: span(0.0022, 0.0052), thick: 0.003, rows: 56, tip: 0.6, kind: 1, curl: span(-1, 1) },
        );
      }
  // beside the face: two curved locks each, and thin ones round them
  for (const s of [-1, 1])
    for (const [x0, y1, len, w] of [
      [0.079, 0.13, -0.035, 0.0095],
      [0.0885, 0.12, -0.12, 0.0115],
      [0.0955, 0.12, -0.2, 0.0115],
      [0.077, 0.14, 0.045, 0.0055],
      [0.0865, 0.12, -0.075, 0.0045],
      [0.0995, 0.13, -0.15, 0.005],
    ]) {
      const e = span(-0.004, 0.004);
      lock(
        curve(
          PART.clone().add(V3(s * 0.012, 0, 0)),
          V3(s * 0.056, 0.254, 0.064),
          V3(s * (x0 + 0.004), 0.2, 0.078),
          V3(s * (x0 + 0.009), y1, 0.074),
          V3(s * (x0 + 0.004 + e), y1 - 0.06, 0.077),
          V3(s * (x0 - 0.012 + e), mix(y1 - 0.06, len, 0.55), 0.083),
          V3(s * (x0 - 0.004 + e * 2), len - 0.03, 0.09),
        ),
        outOf,
        { width: w, thick: 0.0055, rows: 48, tip: 0.74, root: 0.5, kind: 0.8 },
      );
    }
  if (fringe)
    // the fringe: parted, each lock ends in a point just above or beside the eyes
    for (const [x, y, w, bend] of [
      [-0.078, 0.112, 0.013, -0.012],
      [-0.064, 0.118, 0.0145, -0.01],
      [-0.049, 0.111, 0.0125, -0.006],
      [-0.034, 0.124, 0.0135, -0.002],
      [-0.017, 0.106, 0.0115, 0.004],
      [-0.004, 0.121, 0.0085, 0.006],
      [0.007, 0.137, 0.009, 0.004],
      [0.021, 0.143, 0.0095, 0.007],
      [0.034, 0.128, 0.0105, 0.006],
      [0.048, 0.119, 0.013, 0.01],
      [0.063, 0.113, 0.0135, 0.012],
      [0.077, 0.107, 0.0125, 0.012],
      [-0.056, 0.098, 0.004, -0.01],
      [-0.026, 0.1, 0.0036, 0],
      [0.055, 0.1, 0.004, 0.012],
      [0.009, 0.135, 0.0035, 0.002],
    ]) {
      const face = (u, v, off) =>
        V3(u, v, 0.006 + 0.114 * sqrt(max(0.05, 1 - (u / 0.125) ** 2 - ((v - 0.13) / 0.18) ** 2)) + off);
      lock(
        curve(
          PART.clone().add(V3(x * 0.12, 0, -0.012)),
          V3(mix(PART.x, x, 0.42), 0.257, 0.072),
          face(mix(PART.x, x, 0.78), 0.222, 0.004),
          face(x * 1.04, 0.182, 0.006),
          face(x + bend * 0.2, mix(0.182, y, 0.55), 0.006),
          face(x + bend, y, 0.003),
        ),
        (_, p) => V3(p.x * 0.75, (p.y - 0.13) * 0.55, p.z + 0.02),
        { width: w, thick: 0.0055, rows: 36, tip: 0.62, root: 0.6, kind: 1 },
      );
    }
  // single hairs that will not lie down
  for (let k = 0; k < 150; k++) {
    const turn = span(1.5, 2 * PI - 1.5),
      front = false,
      a = skull(turn, 1.25, 0.012),
      b = skull(turn, span(0.3, 0.8), 0.022),
      c = skull(turn, span(-0.2, 0.2), span(0.012, 0.022)),
      l = front ? 0.02 : span(0.1, 0.5) * reach,
      o = V3(sin(turn), 0, cos(turn));
    if (front && rnd() < 0.7) continue;
    lock(
      curve(
        a,
        b,
        c,
        c.clone().add(V3(o.x * 0.03, -l * 0.5, o.z * 0.02)),
        c.clone().add(V3(o.x * span(0.02, 0.05), -l, o.z * 0.03)),
      ),
      outOf,
      { width: span(0.0006, 0.0014), thick: 0.0008, rows: 26, tip: 0.8, kind: 0.5 },
    );
  }

  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(hair.p, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(hair.n, 3));
  shape.setAttribute('lock', new THREE.Float32BufferAttribute(hair.a, 4));
  shape.setAttribute('along', new THREE.Float32BufferAttribute(hair.b, 3));
  shape.setIndex(hair.i);

  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...key.uniforms, uTop: { value: new THREE.Color(colour) }, uTips: { value: new THREE.Color(tips) } },
    vertexShader: `attribute vec4 lock;attribute vec3 along;varying vec4 vL;varying vec3 vN,vT,vW;void main(){vL=lock;vN=normalize(mat3(modelMatrix)*normal);vT=normalize(mat3(modelMatrix)*along);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 uTop,uTips;varying vec4 vL;varying vec3 vN,vT,vW;${LIGHT}
      float h(float x){return fract(sin(x*127.1)*43758.5453);}
      float line(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
      void main(){
        vec3 V=normalize(cameraPosition-vW),N=normalize(vN),T=normalize(vT);if(dot(N,V)<0.)N=-N;
        vec3 round=normalize(vW-vec3(0.,min(vW.y,.14),-.01));vec3 M=normalize(mix(N,round,.45));
        float x=vL.x,t=vL.y,id=vL.z*97.;
        // threads: long, fine, a little different in each lock
        float a=line(x*7.+id*3.1+t*1.2),b=line(x*21.+id*7.7+t*.7),c=line(x*48.+id),thread=a*.5+b*.32+c*.18;
        float s=lit(vW+N*.002,.0016)*bars(vW),k=dot(M,uKey)+(thread-.5)*.34;
        float day=smoothstep(.02,.20,k)*s,half_=smoothstep(-.35,.45,k);
        float far=(1.-smoothstep(-.36,.04,vW.y+(thread-.5)*.09));
        vec3 top=uTop,low=uTips,base=mix(top,low,far*.86);base*=(.80+.36*thread)*(.88+.24*h(id));base*=vec3(1.10,1.04,.98);
        vec3 dark=mix(top*vec3(.137,.161,.336),low*vec3(.179,.175,.323),far)*(.8+.4*h(id+3.))*(.75+.5*half_)*(.72+.45*thread);
        // near the roots and between the locks it is darker
        float deep=smoothstep(.0,.16,t)*.4+.6;dark*=deep*mix(.72,1.,smoothstep(.0,.6,vL.w));
        vec3 col=mix(dark,base,day);
        col+=vec3(.16,.07,.12)*smoothstep(.0,.12,k)*(1.-smoothstep(.12,.3,k))*s;
        // the ring of light round the head, broken by the threads
        vec3 H=normalize(uKey+V);float th=dot(normalize(T+M*((thread-.5)*.34-.03)),H),sp=pow(max(0.,1.-th*th),130.)*smoothstep(.10,.16,vW.y);
        float ring=smoothstep(.34,.62,sp*(.55+.9*b))*smoothstep(-.05,.25,dot(M,V));
        col+=vec3(.95,.92,.95)*ring*(.06+.42*day)*(.35+.65*thread);
        float th2=dot(normalize(T+M*.22),H);col+=vec3(.55,.42,.75)*pow(max(0.,1.-th2*th2),40.)*.07*(.3+day);
        // light from behind
        float f=pow(1.-max(dot(N,V),0.),2.2),back=max(dot(N,uRim),0.);
        col+=vec3(.45,.85,1.45)*(smoothstep(.16,.62,f*back*2.2))*(.35+.95*thread)*1.5;
        col+=vec3(.35,.45,.8)*pow(max(dot(-V,uRim),0.),3.)*.12*smoothstep(.5,1.,abs(x));
        col*=1.-.20*smoothstep(.72,1.,abs(x));
        gl_FragColor=vec4(col,1.);}`,
  });

  // under the locks: a cap, so that no skin shows between them
  const cap = new THREE.SphereGeometry(1, 64, 48),
    p = cap.attributes.position,
    keep = [];
  for (let i = 0; i < p.count; i++)
    p.setXYZ(
      i,
      MID.x + p.getX(i) * (RAD.x - 0.004),
      MID.y + p.getY(i) * (RAD.y - 0.002),
      MID.z + p.getZ(i) * (RAD.z - 0.004),
    );
  const inHair = (i) => p.getY(i) > 0.205 || p.getZ(i) < 0.015 - (0.2 - p.getY(i)) * 0.18;
  for (let i = 0; i < cap.index.count; i += 3) {
    const t = [0, 1, 2].map((k) => cap.index.getX(i + k));
    if (t.every(inHair)) keep.push(...t);
  }
  cap.setIndex(keep);
  cap.computeVertexNormals();

  const mesh = new THREE.Mesh(shape, material),
    object = new THREE.Group(),
    under = new THREE.Color(colour).multiply(new THREE.Color(0.16, 0.17, 0.29));
  object.add(
    mesh,
    new THREE.Mesh(shape, inkLine(0.00055, ink)),
    new THREE.Mesh(cap, new THREE.MeshBasicMaterial({ color: under, side: THREE.DoubleSide })),
  );
  return {
    object,
    mesh,
    geometry: shape,
    dispose() {
      for (const m of object.children) {
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}
