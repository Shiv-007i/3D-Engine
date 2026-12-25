// Japanese cups made only of numbers: thrown, glazed, broken, and mended with gold (kintsugi) as the craft does it.
//   const cup = await createCup({ form: 'chawan', glaze: 'tenmoku', pieces: 12 }); scene.add(cup.object); cup.set({ apart: 0.4, lacquer: 0,
//       gold: 0 }, seconds);
// form     chawan (wide tea bowl), yunomi (tall daily cup), guinomi (small, for sake), kutsu (low and pressed out of round)
// glaze   tenmoku (black iron, brown streaks, blue spots inside), shino (thick milky white, fire red at the edges), oribe (copper green
//     over bare clay), raku (soft black), celadon (pale sea green, fine crackle), kohiki (warm white with grey flecks)
// apart   0 whole, 1 far from each other. crack: 0 whole and unhurt, 1 cracked (0 only makes sense while apart is 0). lacquer, gold: 0 to
//     1, how far each has run along the cracks from the place of the blow. Lacquer comes first and is dark red
// drop   cup.drop({ high: 1.2 }) lets it fall; then each picture: cup.fall(seconds) -> 'falling', 'hit' (once: now it breaks), 'flying',
//     'still'. The pieces bounce, spin and come to rest on the floor at 0
// mend   cup.mend(0 to 1, seconds)   from where they lie the pieces go home one after the other (0 to 0.55), lacquer runs (to 0.75), gold
//     follows (to 1). cup.where() -> 'whole', 'falling', 'flying', 'still'
// Every cup is 1 wide and stands on 0. seed: another seed breaks another way
import * as THREE from 'three';

const { sin, cos, max, min, hypot, ceil, PI } = Math,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const dice = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// The bowl is a disc bent upward: its middle is the bottom, its edge the rim. So cracks can be drawn on a flat plate.
// half outlines: how the wall goes from the middle of the bottom (0) to the rim (1): [radius, height]
const FORMS = {
  chawan: {
    high: 0.56,
    wall: (a) => [sin(a) ** 0.86, 1 - cos(a) ** 0.82],
    end: 0.462,
    thick: 0.075,
    foot: 0.4,
    wave: 0.012,
  },
  yunomi: {
    high: 1.12,
    wall: (a) => [min(1, sin(a * 1.0) ** 0.42) * (0.93 + 0.07 * sin(a)), max(0, (a / (PI * 0.5)) ** 2.6)],
    end: 0.5,
    thick: 0.085,
    foot: 0.62,
    wave: 0.008,
  },
  guinomi: {
    high: 0.72,
    wall: (a) => [sin(a) ** 0.6, 1 - cos(a) ** 0.9],
    end: 0.47,
    thick: 0.095,
    foot: 0.5,
    wave: 0.02,
  },
  kutsu: {
    high: 0.5,
    wall: (a) => [sin(a) ** 0.55, 1 - cos(a) ** 0.72],
    end: 0.47,
    thick: 0.09,
    foot: 0.52,
    wave: 0.045,
  },
};
let F = FORMS.chawan;
const wander = ([x, y]) => {
  const k = max(0, 1 - x * x - y * y) * 0.045;
  return [x + k * (sin(y * 9 + 1) + 0.5 * sin(y * 23 + x * 11)), y + k * (sin(x * 8 + 4) + 0.5 * sin(x * 21 - y * 13))];
};
function bend(p, inside, lip = 0) {
  const [x, y] = wander(p),
    s = min(1, hypot(x, y)),
    a = s * PI * F.end,
    turn = Math.atan2(y, x),
    hand =
      1 +
      F.wave * sin(turn * 3 + 1) +
      F.wave * 0.5 * sin(turn * 5) +
      (F.wave > 0.03 ? F.wave * 0.9 * cos(turn * 2) : 0) +
      (inside ? 0 : 0.004 * sin(s * 42) * s);
  const [out, up] = F.wall(a);
  let r = 0.5 * out * hand,
    h = 0.055 + F.high * up + 0.008 * sin(turn * 2 + 0.6) * s * s;
  if (inside) {
    r *= 1 - F.thick;
    h += 0.045 * (1 - s * s * 0.95);
  }
  return V(r * cos(turn), h + lip, r * sin(turn));
}
function facing(p, inside) {
  const e = 0.004,
    q = hypot(...p) > 0.985 ? [p[0] * 0.985, p[1] * 0.985] : p,
    a = bend([q[0] + e, q[1]], inside).sub(bend([q[0] - e, q[1]], inside)),
    b = bend([q[0], q[1] + e], inside).sub(bend([q[0], q[1] - e], inside));
  return a
    .cross(b)
    .normalize()
    .multiplyScalar(inside ? -1 : 1);
}

// Every piece is the part of the plate that lies nearest to its own point. The blow came from one side: small pieces there
const BLOW = [cos(0.5) * 0.72, sin(0.5) * 0.72];
function plate(seed, count) {
  const next = dice(seed),
    points = [];
  let room = 1,
    misses = 0; // when no place is left the pieces may lie closer, or many pieces would search for ever
  while (points.length < count) {
    const near = points.length < 5,
      a = near ? 0.5 + (next() - 0.5) * 1.5 : next() * PI * 2,
      r = near ? 0.45 + next() * 0.5 : Math.sqrt(next()) * 0.86,
      p = [cos(a) * r, sin(a) * r];
    if (points.every((q) => hypot(p[0] - q[0], p[1] - q[1]) > (near ? 0.24 : 0.42) * room)) {
      points.push(p);
      misses = 0;
    } else if (++misses > 80) {
      room *= 0.94;
      misses = 0;
    }
  }
  return points.map((p) => {
    let shape = Array.from({ length: 120 }, (_, i) => ({ at: [cos((i / 60) * PI), sin((i / 60) * PI)], rim: true })); // rim: the side from this corner to the next is the edge of the bowl
    for (const q of points)
      if (q !== p) {
        const n = [q[0] - p[0], q[1] - p[1]],
          c = (q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2) / 2,
          off = (v) => v[0] * n[0] + v[1] * n[1] - c,
          out = [];
        shape.forEach((v, i) => {
          const w = shape[(i + 1) % shape.length],
            a = off(v.at),
            b = off(w.at),
            t = a / (a - b),
            cut = [v.at[0] + (w.at[0] - v.at[0]) * t, v.at[1] + (w.at[1] - v.at[1]) * t];
          if (a <= 0) out.push(v);
          if (a <= 0 && b > 0) out.push({ at: cut, rim: false });
          if (a > 0 && b <= 0) out.push({ at: cut, rim: v.rim });
        });
        shape = out;
      }
    return shape;
  });
}

function piece(shape) {
  const position = [],
    normal = [],
    info = [],
    run = [],
    index = [],
    n = shape.length,
    middle = [0, 1].map((k) => shape.reduce((s, v) => s + v.at[k], 0) / n);
  // how far a point is from the nearest crack: gold and chips follow it
  const cracks = shape
      .map((v, i) => [v, shape[(i + 1) % n]])
      .filter(([v]) => !v.rim)
      .map(([v, w]) => {
        const d = [w.at[0] - v.at[0], w.at[1] - v.at[1]],
          l = hypot(...d) || 1;
        return [v.at, [-d[1] / l, d[0] / l]];
      }),
    far = (p) => min(9, ...cracks.map(([a, m]) => Math.abs((p[0] - a[0]) * m[0] + (p[1] - a[1]) * m[1]))) * 0.5;
  const put = (v, m, kind, distance, s) => {
    position.push(v.x, v.y, v.z);
    normal.push(m.x, m.y, m.z);
    info.push(kind, distance, s);
    run.push(hypot(put.at[0] - BLOW[0], put.at[1] - BLOW[1]) / 1.9);
    return position.length / 3 - 1;
  };
  const RINGS = 16,
    ring = (k) => 1 - (1 - k / RINGS) ** 1.7;
  shape.forEach((v, i) => {
    const w = shape[(i + 1) % n],
      long = hypot(w.at[0] - v.at[0], w.at[1] - v.at[1]),
      m = max(1, ceil(long / 0.03)),
      side = (j) => [v.at[0] + ((w.at[0] - v.at[0]) * j) / m, v.at[1] + ((w.at[1] - v.at[1]) * j) / m];
    for (const inside of [false, true]) {
      const grid = [];
      for (let k = 0; k <= RINGS; k++)
        for (let j = 0; j <= m; j++) {
          const e = side(j),
            t = ring(k),
            p = [middle[0] + (e[0] - middle[0]) * t, middle[1] + (e[1] - middle[1]) * t];
          put.at = p;
          grid.push(put(bend(p, inside), facing(p, inside), inside ? 1 : 0, far(p), hypot(...p)));
        }
      for (let k = 0; k < RINGS; k++)
        for (let j = 0; j < m; j++) {
          const a = grid[k * (m + 1) + j],
            b = grid[k * (m + 1) + j + 1],
            c = grid[(k + 1) * (m + 1) + j],
            d = grid[(k + 1) * (m + 1) + j + 1];
          index.push(...(inside ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
        }
    }
    // between outside and inside: a rounded lip at the rim, a rough broken face at a crack
    const ROWS = v.rim ? 6 : 3,
      wall = [];
    for (let j = 0; j <= m; j++) {
      const e = side(j),
        o = bend(e, false),
        q = bend(e, true),
        out = facing(e, false);
      put.at = e;
      for (let r = 0; r <= ROWS; r++) {
        const t = r / ROWS,
          p = o.clone().lerp(q, t);
        let f;
        if (v.rim) {
          p.y += sin(t * PI) * 0.017;
          f = out
            .clone()
            .multiplyScalar(cos(t * PI))
            .add(V(0, sin(t * PI), 0))
            .normalize();
        } else {
          const a = bend(side(max(0, j - 0.5)), false),
            b = bend(side(min(m, j + 0.5)), false);
          f = b.sub(a).cross(q.clone().sub(o)).normalize().multiplyScalar(-1);
          if (r && r < ROWS) p.addScaledVector(f, 0.004 * sin(p.x * 160 + p.y * 210 + r * 2));
        }
        wall.push(put(p, f, v.rim ? 0 : 2, v.rim ? far(e) : 0, 1));
      }
    }
    for (let j = 0; j < m; j++)
      for (let r = 0; r < ROWS; r++) {
        const a = wall[j * (ROWS + 1) + r],
          b = a + 1,
          c = wall[(j + 1) * (ROWS + 1) + r],
          d = c + 1;
        index.push(a, b, c, b, d, c);
      }
  });
  // every triangle must turn its front to where its normals point, or the light falls on its back
  const at = (i, l = position) => V(l[i * 3], l[i * 3 + 1], l[i * 3 + 2]);
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = index.slice(i, i + 3),
      p = at(a),
      way = at(b).sub(p).cross(at(c).sub(p));
    if (way.dot(at(a, normal).add(at(b, normal)).add(at(c, normal))) < 0) {
      index[i + 1] = c;
      index[i + 2] = b;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 3));
  g.setAttribute('aRun', new THREE.Float32BufferAttribute(run, 1));
  g.setAttribute('aHome', g.attributes.position.clone());
  g.setIndex(index);
  return g;
}

// glazes: c1 body, c2 where it runs thin, clay, how glassy; kind picks the drawing
const GLAZES = {
  tenmoku: { kind: 0, c1: '#0b0a0d', c2: '#8d4a1e', clay: '#8a5a3c', rough: 0.3, coat: 1 },
  shino: { kind: 1, c1: '#e6dccb', c2: '#c2603a', clay: '#c08a62', rough: 0.42, coat: 0.55 },
  oribe: { kind: 2, c1: '#1d5a45', c2: '#d9c9a6', clay: '#c9a981', rough: 0.3, coat: 0.95 },
  raku: { kind: 3, c1: '#1a1716', c2: '#4a2a22', clay: '#3a2c28', rough: 0.55, coat: 0.35 },
  celadon: { kind: 4, c1: '#9fbfae', c2: '#d7e0d0', clay: '#a5846a', rough: 0.22, coat: 1 },
  kohiki: { kind: 5, c1: '#ded6c6', c2: '#a98f76', clay: '#7d6250', rough: 0.5, coat: 0.45 },
};
function glazed(name) {
  const o = GLAZES[name];
  if (!o) throw new Error(`cup: glaze is ${Object.keys(GLAZES).join(', ')}, not ${name}`);
  const U = {
      uGold: { value: 0 },
      uLacquer: { value: 0 },
      uCrack: { value: 1 },
      uC1: { value: new THREE.Color(o.c1) },
      uC2: { value: new THREE.Color(o.c2) },
      uClay: { value: new THREE.Color(o.clay) },
    },
    m = new THREE.MeshPhysicalMaterial({
      roughness: o.rough,
      clearcoat: o.coat,
      clearcoatRoughness: 0.1,
      side: THREE.DoubleSide,
    });
  m.defines = { ...m.defines, GLAZE: o.kind };
  m.customProgramCacheKey = () => `cup${o.kind}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 aInfo,aHome;attribute float aRun;varying vec3 vInfo,vHome;varying float vRun;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo=aInfo;vHome=aHome;vRun=aRun;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `
          #include <common>
          uniform float uGold,uLacquer,uCrack; uniform vec3 uC1,uC2,uClay; varying vec3 vInfo,vHome;
          varying float vRun; float gGlaze,gGold,gLac;
          float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
          float n3(vec3 p){
            vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),
                f.z);
          }
          vec2 spots(vec2 p){
            vec2 i=floor(p); float d=9.,k=0.;
            for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
              vec2 c=i+vec2(x,y); vec2 o=vec2(h3(vec3(c,1.)),h3(vec3(c,7.)));
              float r=.18+.5*h3(vec3(c,3.)),l=length(c+o-p)/r;
              if(l<d){ d=l; k=h3(vec3(c,9.)); }
            }
            return vec2(d,k);
          }
          // the fine net in old glaze: the border between cells
          float net(vec3 p){
            vec3 i=floor(p),f=fract(p); float a=9.,b=9.;
            for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
              vec3 c=vec3(x,y,z),o=vec3(h3(i+c),h3(i+c+17.),h3(i+c+31.)); float d=length(c+o-f);
              if(d<a){ b=a; a=d; }
              else if(d<b)b=d;
            }
            return b-a;
          }
        `,
      )
      .replace(
        '#include <color_fragment>',
        `
          #include <color_fragment>
          {
            float kind=vInfo.x,s=vInfo.z,turn=atan(vHome.z,vHome.x),grain=n3(vHome*260.),soft=n3(vHome*9.),
                mid=n3(vHome*34.);
            vec3 clay=uClay*mix(.72,1.18,n3(vHome*70.))*(.8+.4*grain);
            float edge=.095+.03*n3(vec3(turn*5.,0.,2.))+.012*sin(turn*3.);
            gGlaze=kind>1.5?0.:kind>.5?1.:smoothstep(edge-.002,edge+.002,vHome.y); bool in_=kind>.5&&kind<1.5;
            vec3 g=uC1;
            #if GLAZE==0
            float fur=n3(vec3(turn*46.,vHome.y*5.,1.))*.65+n3(vec3(turn*120.,vHome.y*9.,4.))*.35,thin=smoothstep(.5,
                1.02,s);
            g=mix(uC1,uC2*(.55+.9*n3(vec3(turn*17.,vHome.y*30.,2.))),clamp(smoothstep(.42,.8,
                fur)*thin*.95+smoothstep(.95,1.,s)*.7,0.,1.));
            if(in_){
              vec2 fl=mix(vHome.xz*.78,normalize(vHome.xz+1e-5)*s*.62,smoothstep(.15,.45,s))+(vec2(n3(vHome*14.),
                  n3(vHome*14.+7.))-.5)*.02,q=spots(fl*21.),q2=spots(fl*47.+3.);
              q=q2.x<q.x*.8?q2:q; float r=1.-smoothstep(.35,.62,q.x),halo=(1.-smoothstep(.55,1.45,q.x))*(1.-r);
              g=mix(g,vec3(.006,.010,.030),.8);
              g+=halo*mix(vec3(.02,.16,.62),vec3(.05,.42,.50),q.y)*.62+r*vec3(.035,.05,.085);
              g+=vec3(.55,.7,1.)*smoothstep(.93,.97,grain)*.12;
            }
            #elif GLAZE==1
            float fire=smoothstep(.45,.85,n3(vHome*vec3(5.,8.,5.))*.7+smoothstep(.86,1.,s)*.55);
            float pin=smoothstep(.80,.86,n3(vHome*95.)); g=mix(uC1*(.9+.16*mid),uC2,fire*.72);
            g=mix(g,uC2*.55,pin*.8); gGlaze*=1.-pin*.25;
            #elif GLAZE==2
            float flow=vHome.y+.10*n3(vec3(turn*2.6,0.,1.))+.05*sin(turn*2.+.6),green=smoothstep(.30,.34,
                flow+.16*cos(turn-1.));
            vec3 bare=uC2*(.86+.2*mid);
            float line=1.-smoothstep(.008,.014,abs(fract(turn*2.2+.12*sin(vHome.y*22.))-.5)*.36);
            bare=mix(bare,vec3(.10,.055,.035),line*smoothstep(.13,.17,vHome.y)*(1.-smoothstep(.27,.31,vHome.y)));
            g=mix(bare,uC1*(.45+1.1*soft)*(1.+.5*smoothstep(.9,1.,s)),in_?smoothstep(.35,.6,soft+s*.3):green);
            #elif GLAZE==3
            g=mix(uC1*(.6+.8*mid),uC2,smoothstep(.55,.9,soft)*.5);
            #elif GLAZE==4
            float web=net(vHome*vec3(26.,22.,26.)+soft*2.); g=mix(uC1*(.82+.26*soft),uC2,smoothstep(.93,1.,s)*.7);
            g*=1.-.34*(1.-smoothstep(.0,.045,web));
            #else
            float fleck=smoothstep(.74,.82,n3(vHome*60.));
            g=mix(uC1*(.92+.12*mid),uC2,smoothstep(.6,.95,soft)*.45+smoothstep(.95,1.,s)*.5);
            g=mix(g,vec3(.18,.13,.10),fleck*.7);
            #endif
            vec3 c=mix(clay,g,gGlaze);
            float w=.0062+.0045*n3(vHome*24.),near=kind>1.5?1.:1.-smoothstep(w,w+.0012,vInfo.y),
                wob=(n3(vHome*18.)-.5)*.05,front=vRun+wob;
            gLac=near*smoothstep(-.012,.0,uLacquer*1.12-front)*step(.001,uLacquer);
            gGold=near*smoothstep(-.02,.0,uGold*1.12-front)*step(.001,uGold)*step(h3(floor(vHome*900.)),
                clamp((uGold*1.12-front)*26.,0.,1.));
            // raw clay where the glaze chipped along the crack
            if(kind<1.5){
              c=mix(c,clay*1.15,(1.-smoothstep(.003,.006,vInfo.y+.004*n3(vHome*90.)))*(1.-gLac)*uCrack);
              c=mix(c,vec3(.02),(1.-smoothstep(.0009,.0018,vInfo.y))*uCrack*(1.-gLac)*.85);
            }
            c=mix(c,vec3(.13,.012,.010),gLac); diffuseColor.rgb=mix(c,vec3(1.,.66,.24),gGold);
            gGlaze=max(gGlaze,gLac);
          }
        `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor=mix(mix(mix(.92,roughness+.12*n3(vHome*30.),gGlaze),.16,gLac),.27+.12*n3(vHome*120.),gGold);',
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gGold*.8;')
      .replace(
        '#include <normal_fragment_maps>',
        `
          #include <normal_fragment_maps>
          {
            float hi=max(gLac,gGold)*.0045*(1.-pow(clamp(vInfo.y/.0095,0.,1.),
                2.))+(1.-gGlaze)*(1.-gGold)*.0016*n3(vHome*150.)+gGlaze*(1.-gLac)*(GLAZE==1||GLAZE==3||GLAZE==5?
                .0032:.0011)*n3(vHome*24.);
            vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);
            float d=dot(px,r1); vec3 gr=sign(d)*(dFdx(hi)*r1+dFdy(hi)*r2); normal=normalize(abs(d)*normal-gr);
          }
        `,
      )
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\nmaterial.clearcoat*=gGlaze*(1.-gGold);',
      );
  };
  return { m, U };
}

export async function createCup({ form = 'chawan', glaze = 'tenmoku', seed = 11, pieces = 12 } = {}) {
  if (!FORMS[form]) throw new Error(`cup: form is ${Object.keys(FORMS).join(', ')}, not ${form}`);
  const own = FORMS[form];
  const object = new THREE.Group(),
    { m, U } = glazed(glaze),
    next = dice(seed + 5),
    middle = V(0, 0.055 + own.high * 0.45, 0),
    parts = [],
    turn = new THREE.Quaternion();
  const add = (g) => {
    g.computeBoundingBox();
    const home = g.boundingBox.getCenter(V()),
      mesh = new THREE.Mesh(g.translate(-home.x, -home.y, -home.z), m),
      way = home.clone().sub(middle);
    mesh.castShadow = mesh.receiveShadow = true;
    object.add(mesh);
    parts.push({
      mesh,
      home,
      way: way.normalize().add(V(0, 0.15, 0)),
      far: 0.32 + next() * 0.34,
      axis: V(next() - 0.5, next() - 0.5, next() - 0.5).normalize(),
      angle: 0.6 + next() * 1.3,
      beat: next() * 7,
    });
  };
  // one piece, then a turn for the browser: all at once would freeze a phone for a second
  for (const s of plate(seed, pieces - 1)) {
    F = own;
    add(piece(s));
    await new Promise((go) => setTimeout(go));
  }
  // the foot broke off in one ring: the last piece
  const k = own.foot / 0.4,
    ring = new THREE.LatheGeometry(
      [
        [0.165, 0.074],
        [0.158, 0.02],
        [0.168, 0.002],
        [0.196, 0.002],
        [0.206, 0.02],
        [0.215, 0.082],
      ].map(([x, y]) => new THREE.Vector2(x * k, y)),
      96,
    ),
    count = ring.attributes.position.count;
  ring.setAttribute('aHome', ring.attributes.position.clone());
  ring.setAttribute(
    'aInfo',
    new THREE.Float32BufferAttribute(
      Array.from({ length: count * 3 }, (_, i) => [0, 9, 0.2][i % 3]),
      3,
    ),
  );
  ring.setAttribute('aRun', new THREE.Float32BufferAttribute(new Float32Array(count), 1));
  add(ring);
  // the fall: every piece is a body with 26 points that may touch the floor
  for (const p of parts) {
    const q = p.mesh.geometry.attributes.position,
      step = max(1, Math.floor(q.count / 26));
    p.points = [];
    let far = 0;
    for (let i = 0; i < q.count; i += step) {
      const v = V(q.getX(i), q.getY(i), q.getZ(i));
      p.points.push(v);
      far = max(far, v.length());
    }
    p.turnless = 1 / (0.42 * far * far);
    p.v = V();
    p.w = V();
    p.lie = V().copy(p.home);
    p.lieTurn = new THREE.Quaternion();
  }
  let state = 'whole',
    y = 0,
    vy = 0,
    calm = 0;
  const r = V(),
    at = V(),
    n = V(),
    spin = new THREE.Quaternion(),
    tilt = V(),
    up = V(0, 1, 0);
  function body(p, dt) {
    p.v.y -= 9.8 * 0.62 * dt;
    p.mesh.position.addScaledVector(p.v, dt);
    const speed = p.w.length();
    if (speed > 1e-4) p.mesh.quaternion.premultiply(spin.setFromAxisAngle(n.copy(p.w).divideScalar(speed), speed * dt));
    let touch = 0,
      low = 0;
    for (const o of p.points) {
      r.copy(o).applyQuaternion(p.mesh.quaternion);
      const h = p.mesh.position.y + r.y;
      if (h >= 0.002) continue;
      low = min(low, h);
      touch++;
      at.copy(p.w).cross(r).add(p.v);
      if (at.y < 0) {
        n.copy(r).cross(up);
        const j = (-(1 + (at.y < -0.5 ? 0.34 : 0)) * at.y) / (1 + n.lengthSq() * p.turnless);
        p.v.y += j;
        p.w.addScaledVector(n, j * p.turnless);
        const slide = hypot(at.x, at.z);
        if (slide > 1e-4) {
          const f = min(j * 0.5, slide * 0.4),
            fx = (-at.x / slide) * f,
            fz = (-at.z / slide) * f;
          p.v.x += fx;
          p.v.z += fz;
          tilt.set(fx, 0, fz);
          p.w.addScaledVector(n.copy(r).cross(tilt), p.turnless);
        }
      }
    }
    p.mesh.position.y -= low * 0.6;
    if (touch) {
      p.v.multiplyScalar(1 - min(1, dt * 5.5));
      p.w.multiplyScalar(1 - min(1, dt * 7));
    }
    return p.v.lengthSq() + p.w.lengthSq() * 0.02;
  }
  return {
    object,
    pieces: parts,
    material: m,
    high: 0.055 + own.high,
    where: () => state,
    drop({ high = 1.2 } = {}) {
      for (const p of parts) {
        p.mesh.position.copy(p.home);
        p.mesh.quaternion.identity();
      }
      U.uCrack.value = U.uLacquer.value = U.uGold.value = 0;
      object.position.y = y = high;
      vy = 0;
      calm = 0;
      state = 'falling';
    },
    fall(dt) {
      if (state === 'falling') {
        vy -= 9.8 * dt;
        y += vy * dt;
        if (y > 0) {
          object.position.y = y;
          object.rotation.z = -0.05 * (1 - y);
          return state;
        }
        object.position.y = 0;
        object.rotation.z = 0;
        U.uCrack.value = 1;
        state = 'flying';
        const hard = min(2.3, 0.5 - vy * 0.33);
        for (const p of parts) {
          p.v
            .set(p.way.x + (next() - 0.5) * 0.5, 0, p.way.z + (next() - 0.5) * 0.5)
            .multiplyScalar(hard * (0.42 + next() * 0.4));
          p.v.y = hard * (0.28 + next() * 0.62) * (0.6 + p.home.y);
          p.w.set(next() - 0.5, next() - 0.5, next() - 0.5).multiplyScalar(9 + 9 * next());
        }
        return 'hit';
      }
      if (state === 'flying') {
        const steps = max(1, ceil(dt / 0.004));
        let most = 0;
        for (let i = 0; i < steps; i++) for (const p of parts) most = max(most, body(p, dt / steps));
        calm = most < 0.02 ? calm + dt : 0;
        vy += dt;
        if (calm > 0.25 || vy > 6) {
          state = 'still';
          for (const p of parts) {
            p.lie.copy(p.mesh.position);
            p.lieTurn.copy(p.mesh.quaternion);
          }
        } else if (vy < 0) vy = 0;
      }
      return state;
    },
    mend(k, seconds = 0) {
      if (state === 'whole') state = 'still';
      U.uCrack.value = 1;
      object.position.y = 0;
      object.rotation.z = 0;
      const order = parts.length;
      parts.forEach((p, i) => {
        const q = parts.length - 1 - i,
          own = min(1, max(0, (k / 0.55) * (1 + 0.75) - (q / order) * 0.75)),
          e = own * own * (3 - 2 * own);
        p.mesh.position.copy(p.lie).lerp(p.home, e);
        p.mesh.position.y += sin(e * PI) * (0.34 + 0.05 * sin(seconds * 2 + p.beat));
        p.mesh.quaternion.copy(p.lieTurn).slerp(turn.identity(), e);
      });
      U.uLacquer.value = min(1, max(0, (k - 0.55) / 0.2));
      U.uGold.value = min(1, max(0, (k - 0.75) / 0.25));
      if (k >= 1) state = 'whole';
    },
    dispose() {
      for (const p of parts) p.mesh.geometry.dispose();
      m.dispose();
      object.removeFromParent();
    },
    set({ apart = 0, crack = 1, lacquer = 0, gold = 0 }, seconds = 0) {
      U.uCrack.value = crack;
      U.uLacquer.value = lacquer;
      U.uGold.value = gold;
      object.position.y = apart * 0.26;
      for (const p of parts) {
        const drift = min(1, apart * 2),
          a = apart;
        p.mesh.position.copy(p.home).addScaledVector(p.way, a * p.far * 1.5);
        p.mesh.position.y += sin(seconds * 0.7 + p.beat) * 0.012 * drift;
        p.mesh.quaternion.copy(turn.setFromAxisAngle(p.axis, a * p.angle + sin(seconds * 0.4 + p.beat) * 0.05 * drift));
      }
    },
  };
}
export const forms = Object.keys(FORMS),
  glazes = Object.keys(GLAZES);
