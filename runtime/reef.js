// Life in the deep that glows by itself: jellyfish that pulse and drift, and a cliff full of coral. One draw call for all jellyfish, four for the cliff, bent on the graphics card.
//   const jellies = createJellies({ places: [[x, y, z, size], ...], colours: ['#ff7ad9', '#7af0ff'] });  scene.add(jellies.object);
//       jellies.update(dt)
//   const reef = createReef({ places: [[x, y, z, radius], ...] });  scene.add(reef.object);  reef.update(dt)
//       rocks with tubes, fans and buds that light up in slow waves
// glow   0 to 3: jellies.glow(1.4), reef.glow(0.8). Dark water only: light adds up
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, PI, sqrt } = Math,
  dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function createJellies({ places, colours = ['#ff7ad9', '#7af0ff', '#b48cff', '#ffb36b'], seed = 3 } = {}) {
  const pos = [],
    part = [],
    ix = [],
    dome = [
      [0, 0.42],
      [0.12, 0.415],
      [0.25, 0.38],
      [0.37, 0.3],
      [0.45, 0.19],
      [0.49, 0.07],
      [0.47, -0.02],
      [0.4, -0.05],
      [0.3, 0.0],
      [0.14, 0.06],
      [0, 0.08],
    ],
    N = 28;
  dome.forEach(([r, y], j) => {
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * 2 * PI,
        k = 1 + (j > 3 && j < 8 ? 0.05 * cos(a * 8) : 0);
      pos.push(cos(a) * r * k, y, sin(a) * r * k);
      part.push(0, j / (dome.length - 1), a);
      if (j && i) {
        const n = j * (N + 1) + i;
        ix.push(n - N - 2, n - 1, n, n - N - 2, n, n - N - 1);
      }
    }
  });
  const strand = (a, r, long, wide, soft) => {
    const from = pos.length / 3;
    for (let j = 0; j <= 14; j++) {
      const v = j / 14,
        w = wide * (1 - v * 0.8) * (soft ? 1 + 0.7 * sin(j * 1.9) : 1);
      for (const s of [-1, 1]) {
        pos.push(cos(a) * r - sin(a) * w * s, 0.02 - v * long, sin(a) * r + cos(a) * w * s);
        part.push(soft ? 2 : 1, v, a + (soft ? 9 : 0));
      }
      if (j) {
        const n = from + j * 2;
        ix.push(n - 2, n - 1, n, n - 1, n + 1, n);
      }
    }
  };
  for (let i = 0; i < 14; i++) strand((i / 14) * 2 * PI, 0.43, 1.7 + ((i * 7) % 5) * 0.22, 0.008, false);
  for (let i = 0; i < 5; i++) strand((i / 5) * 2 * PI + 0.3, 0.12, 1.15, 0.075, true);
  const g = new THREE.InstancedBufferGeometry(),
    r = dice(seed),
    n = places.length,
    at = new Float32Array(n * 4),
    tint = new Float32Array(n * 3),
    beat = new Float32Array(n),
    c = new THREE.Color();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('part', new THREE.Float32BufferAttribute(part, 3));
  g.setIndex(ix);
  places.forEach((p, i) => {
    at.set([p[0], p[1], p[2], p[3] ?? 1], i * 4);
    c.set(colours[i % colours.length]).toArray(tint, i * 3);
    beat[i] = r() * 20;
  });
  g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
  g.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3));
  g.setAttribute('beat', new THREE.InstancedBufferAttribute(beat, 1));
  g.instanceCount = n;
  const U = { uT: { value: 0 }, uGlow: { value: 1 } },
    m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: U,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          attribute vec3 part; attribute vec4 at; attribute vec3 tint; attribute float beat; uniform float uT;
          varying vec3 vC,vN,vV,vP; varying float vFar;
          void main(){
            float t=uT*(1.05+.25*sin(beat*3.))+beat,push=pow(.5+.5*sin(t*1.7),2.2); vec3 p=position; float v=part.y;
            if(part.x<.5){ float k=smoothstep(.0,.6,v); p.xz*=1.-.24*push*k; p.y+=.09*push*(1.-k); }
            else{
              float lag=t*1.7-v*(part.x<1.5?3.4:2.4); p.xz*=(1.-.24*push)*(1.+.2*v*sin(lag));
              p.x+=(sin(lag*.8+part.z)*.14+sin(uT*.6+beat)*.22)*v*v; p.z+=cos(lag*.7+part.z*2.)*.14*v*v;
              p.y+=.12*v*pow(.5+.5*sin(lag),2.);
            }
            float lean=.22*sin(uT*.23+beat); p.xy=mat2(cos(lean),sin(lean),-sin(lean),cos(lean))*p.xy;
            vec3 q=p*at.w+at.xyz+vec3(sin(uT*.13+beat)*.7,.35*push*at.w+sin(uT*.21+beat*2.)*.6,cos(uT*.11+beat)*.5);
            vec4 mv=viewMatrix*vec4(q,1.); vC=tint; vP=part; vV=normalize(-mv.xyz);
            vec3 nn=part.x<.5?normalize(vec3(position.x,position.y*.9+.05,position.z)):vec3(0.,0.,1.);
            vN=normalize(mat3(viewMatrix)*nn); vFar=-mv.z; gl_Position=projectionMatrix*mv;
          }
        `,
        fragmentShader: `
          varying vec3 vC,vN,vV,vP; varying float vFar; uniform float uT,uGlow;
          void main(){
            vec3 c;
            if(vP.x<.5){
              float rim=pow(1.-abs(dot(normalize(vN),vV)),1.9),rib=pow(.5+.5*cos(vP.z*16.),7.)*smoothstep(.08,.5,
                  vP.y)*(1.-smoothstep(.55,.75,vP.y));
              c=vC*(.11+1.05*rim+.4*rib)+vec3(1.)*pow(rim,4.)*.35;
              c+=vC*.7*smoothstep(.55,.62,vP.y)*(1.-smoothstep(.66,.74,vP.y));
            }
            else if(vP.x<1.5)c=vC*(.75*(1.-vP.y)+.45*pow(.5+.5*sin(vP.y*22.-uT*5.+vP.z),9.));
            else c=mix(vC,vec3(1.),.35)*.34*(1.-vP.y); c*=uGlow*exp(-vFar*.028); gl_FragColor=vec4(c,1.);
            \n#include <colorspace_fragment>\n
          }
        `,
      }),
    );
  m.frustumCulled = false;
  m.renderOrder = 3;
  return {
    object: m,
    glow(k) {
      U.uGlow.value = k;
    },
    update(dt) {
      U.uT.value += dt;
    },
  };
}
export function createReef({
  places,
  colours = ['#ff5c8a', '#ff9d4d', '#8f6bff', '#36e0c8', '#ffd84d'],
  rock = '#3a3f72',
  each = 34,
  seed = 8,
  front = [0, 0, 1],
} = {}) {
  const r = dice(seed),
    object = new THREE.Group(),
    stones = [],
    c = new THREE.Color(),
    V = (x, y, z) => new THREE.Vector3(x, y, z),
    Y = V(0, 1, 0),
    q = new THREE.Quaternion(),
    look = V(...front).normalize(),
    hill = (x, y, z) => sin(x * 1.3 + 2) * cos(y * 1.7) + 0.5 * sin(y * 3.1 + z * 2.3) + 0.35 * cos(x * 4.3 - z * 3.7);
  // coral shapes, each about 1 high: a bunch of tubes, a fan, a bud
  const tubes = mergeGeometries(
      Array.from({ length: 7 }, (_, i) => {
        const a = i * 2.4,
          d = sqrt(i / 7) * 0.3,
          h = 0.55 + 0.45 * r(),
          g = new THREE.CylinderGeometry(0.085, 0.055, h, 9, 1, true);
        g.translate(0, h / 2, 0)
          .rotateZ(-cos(a) * d * 1.3)
          .rotateX(sin(a) * d * 1.3)
          .translate(cos(a) * d, 0, sin(a) * d);
        return g;
      }),
    ),
    fan = (() => {
      const list = [],
        grow = (x, y, a, l, w, n) => {
          const x2 = x + sin(a) * l,
            y2 = y + cos(a) * l,
            g = new THREE.CylinderGeometry(w * 0.7, w, l, 5);
          g.translate(0, l / 2, 0)
            .rotateZ(-a)
            .translate(x, y, 0);
          list.push(g);
          if (n)
            for (const s of [-1, 1]) grow(x2, y2, a + s * (0.3 + r() * 0.25), l * (0.72 + r() * 0.1), w * 0.72, n - 1);
        };
      grow(0, 0, 0, 0.3, 0.035, 5);
      return mergeGeometries(list);
    })(),
    bud = new THREE.IcosahedronGeometry(0.3, 2).translate(0, 0.16, 0),
    kinds = [[], [], []];
  for (const [x, y, z, R] of places) {
    const g = new THREE.IcosahedronGeometry(R, 5),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = V().fromBufferAttribute(p, i),
        n = v.clone().normalize();
      v.addScaledVector(n, R * 0.16 * hill(n.x * 2.4 + x, n.y * 2.4 + y, n.z * 2.4));
      p.setXYZ(i, v.x + x, v.y * 1.25 + y, v.z + z);
    }
    g.computeVertexNormals();
    stones.push(g);
    for (let k = 0; k < each; k++) {
      const n = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
      if (n.dot(look) < -0.15) n.reflect(look);
      const d = R * (1 + 0.16 * hill(n.x * 2.4 + x, n.y * 2.4 + y, n.z * 2.4)) - 0.05,
        at = V(n.x * d + x, n.y * d * 1.25 + y, n.z * d + z),
        s = (0.35 + 0.75 * r()) * (R / 3 + 0.35),
        kind = r() < 0.42 ? 0 : r() < 0.55 ? 1 : 2,
        up = n.clone().lerp(Y, 0.45).normalize();
      kinds[kind].push({
        at,
        up,
        s: kind === 2 ? s * 0.75 : s,
        turn: r() * 6,
        col: colours[Math.floor(r() * colours.length)],
      });
    }
  }
  const U = { uT: { value: 0 }, uGlow: { value: 1 } },
    stone = new THREE.Mesh(
      mergeGeometries(stones),
      new THREE.MeshStandardMaterial({ color: rock, roughness: 0.95, flatShading: false }),
    );
  object.add(stone);
  [tubes, fan, bud].forEach((g, k) => {
    const list = kinds[k];
    if (!list.length) return;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = `uniform float uT;varying float vUp;varying vec3 vAt;\n${s.vertexShader}`.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvUp=position.y;vAt=instanceMatrix[3].xyz;transformed.x+=sin(uT*.9+vAt.y*.7+vAt.x)*.06*position.y*position.y;',
      );
      s.fragmentShader = `uniform float uT,uGlow;varying float vUp;varying vec3 vAt;\n${s.fragmentShader}`.replace(
        '#include <emissivemap_fragment>',
        `
          #include <emissivemap_fragment>
          float wave=.45+.55*sin(uT*.8-vAt.y*.55+vAt.x*.3);
          totalEmissiveRadiance+=diffuseColor.rgb*uGlow*(.16+1.15*smoothstep(.25,1.,vUp)*(.35+.65*wave));
        `,
      );
    };
    const x = new THREE.InstancedMesh(g, m, list.length),
      M = new THREE.Matrix4(),
      t = new THREE.Quaternion();
    list.forEach((o, i) => {
      q.setFromUnitVectors(Y, o.up).multiply(t.setFromAxisAngle(Y, o.turn));
      x.setMatrixAt(i, M.compose(o.at, q, V(o.s, o.s, o.s)));
      x.setColorAt(i, c.set(o.col));
    });
    x.frustumCulled = false;
    object.add(x);
  });
  return {
    object,
    glow(k) {
      U.uGlow.value = k;
    },
    update(dt) {
      U.uT.value += dt;
    },
  };
}
