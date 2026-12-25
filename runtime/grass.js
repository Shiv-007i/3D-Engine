// A meadow that goes with the camera: square tiles from the grass pipeline, thinner with distance, bending in the wind and under feet.
//   const kind = await loadGrass(loader, '/meadow/meadow');
//   const grass = createGrass(kind, { grows: (x, z) => 0..1, area: 60 }); scene.add(grass.group); each frame: grass.update(camera, hero.position);
import * as THREE from 'three';
import { WIND_GLSL, wind } from './wind.js';

export async function loadGrass(loader, base) {
  const g = await loader.loadAsync(`${base}.glb`);
  g.scene.updateMatrixWorld(true);
  const part = (n) => {
    const m = g.scene.getObjectByName(n);
    return m.geometry.clone().applyMatrix4(m.matrixWorld);
  };
  return { geometry: part('grass'), simple: part('grass_far'), ...g.asset.extras };
}

// grows: how thick the grass stands at a place, asked once for every spot of a square `area` metres to each side of the middle
// rings: [distance, share of the blades]; tint: multiplies the grass colour; sky: soft light from above
export function createGrass(
  kind,
  {
    grows = () => 1,
    area = 64,
    detail = 512,
    rings = [
      [9, 1],
      [20, 0.5],
      [44, 0.2],
    ],
    sky = 0x8fa0c8,
    shadow = true,
    height = 1,
  } = {},
) {
  const map = new Uint8Array(detail * detail);
  for (let j = 0; j < detail; j++)
    for (let i = 0; i < detail; i++)
      map[j * detail + i] =
        255 *
        Math.min(1, Math.max(0, grows((((i + 0.5) / detail) * 2 - 1) * area, (((j + 0.5) / detail) * 2 - 1) * area)));
  const where = new THREE.DataTexture(map, detail, detail, THREE.RedFormat);
  where.magFilter = where.minFilter = THREE.LinearFilter;
  where.needsUpdate = true;
  const rgb = (c) => new THREE.Color().setRGB(...c.map((v) => v / 255), THREE.SRGBColorSpace),
    far = rings.at(-1)[0];
  const uniforms = {
    ...wind.uniforms,
    uWhere: { value: where },
    uArea: { value: area },
    uFeet: { value: new THREE.Vector3(1e6, 0, 0) },
    uEye: { value: new THREE.Vector3() },
    uSky: { value: new THREE.Color(sky) },
    uRoot: { value: rgb(kind.colours.root) },
    uTip: { value: rgb(kind.colours.tip) },
    uDry: { value: rgb(kind.colours.dry) },
    uTall: { value: height },
  };
  const group = new THREE.Group(),
    size = kind.size,
    most = 400;
  const layers = rings.map(([to, share], ring) => {
    const from = ring ? kind.simple : kind.geometry,
      g = from.clone();
    g.setDrawRange(0, Math.floor((from.index.count * share) / 3) * 3); // only the nearest ring has blades that bend
    const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms, {
        uFrom: { value: ring ? rings[ring - 1][0] : 0 },
        uTo: { value: to },
        uShare: { value: share },
        uNext: { value: rings[ring + 1]?.[1] ?? 0 },
      });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `
            #include <common>
            attribute vec4 _foot; uniform sampler2D uWhere; uniform float uArea,uFrom,uTo,uShare,uNext,uTall;
            uniform vec3 uFeet,uEye; varying vec3 vBlade; varying float vGust; ${WIND_GLSL}
          `,
        )
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(normal,vec3(0.,1.,0.),.72));')
        .replace(
          '#include <begin_vertex>',
          `
            vec3 foot=(instanceMatrix*vec4(_foot.x,0.,_foot.y,1.)).xyz;
            float thick=texture2D(uWhere,foot.xz/uArea*.5+.5).r,away=distance(foot.xz,uEye.xz);
            // blades leave one by one towards the edge of a ring; those that stay grow wider, so the meadow keeps its cover
            float part=_foot.z/uShare,keep=mix(1.,uNext/uShare,smoothstep(mix(uFrom,uTo,.35),uTo,away));
            float up=smoothstep(part*.8,part*.8+.2,thick)*smoothstep(0.,.08,
                keep-part+.08)*uTall*(.75+.5*fract(_foot.z*97.));
            // neighbours belong to a clump: they share their height and lean the same way
            vec2 cell=floor(foot.xz*1.7+.35*sin(foot.zx*2.3));
            float own=windHash(cell+31.),turn=windHash(cell+7.)*6.283; up*=.62+.62*own; vec3 grown=position;
            grown.xz=vec2(_foot.x,_foot.y)+(grown.xz-_foot.xy)*mix(1.35,2.4,smoothstep(6.,40.,away)); grown.y*=up;
            grown.xz+=vec2(cos(turn),sin(turn))*uv.x*uv.x*.09*up;
            // a blade seen from its edge is thinner than a pixel: it turns a little towards the eye
            vec2 see=normalize(uEye.xz-foot.xz),flat_=normalize(normal.xz+.0001); float thin=1.-abs(dot(see,flat_));
            vec2 sideways=vec2(-see.y,see.x); float half_=dot(position.xz-_foot.xy,vec2(-flat_.y,flat_.x));
            grown.xz+=sideways*half_*thin*thin*1.4;
            float tip=uv.x*uv.x,g=gustAt(foot.xz),flick=sin(uBlown*1.1+foot.x*1.7+foot.z*2.3+_foot.z*40.);
            vec2 bend=uBreeze.xy*(g*.3+.05*flick*(.35+g))*tip;
            // under his feet it lies down
            vec2 off=foot.xz-uFeet.xz; float press=exp(-dot(off,off)*5.)*step(abs(uFeet.y),.6);
            bend+=normalize(off+.001)*press*.34*tip; grown.y*=1.-press*.65; grown.xz+=bend*up;
            grown.y-=dot(bend,bend)*1.1*up;
            // a blade that does not grow here is a point, not a speck on the ground
            if(up<.03)grown=vec3(_foot.x,-.2,_foot.y); vBlade=vec3(uv.x,uv.y,away); vGust=g; vec3 transformed=grown;
          `,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform vec3 uRoot,uTip,uDry,uSky;varying vec3 vBlade;varying float vGust;',
        )
        .replace(
          '#include <map_fragment>',
          `
          // at an edge the value may lie a little below 0, and pow() of that is a black dot
          float high=clamp(vBlade.x,0.,1.);
          vec3 blade=mix(uRoot,mix(uTip,uDry,smoothstep(.62,1.,vBlade.y)*.8),pow(high,1.3)*.85+.15);
          diffuseColor.rgb=blade*(.86+.28*vBlade.y)*(1.+vGust*.32*vBlade.x);`,
        )
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
        .replace(
          '#include <lights_fragment_maps>',
          `#include <lights_fragment_maps>
        irradiance+=uSky*PI*(.45+.75*vBlade.x);
        #if NUM_DIR_LIGHTS>0
        irradiance+=directionalLights[0].color*vBlade.x*.32;
        #endif`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
          #if NUM_DIR_LIGHTS>0
            float through=pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction),0.),3.);
            outgoingLight+=diffuseColor.rgb*directionalLights[0].color*through*vBlade.x*.5;
          #endif
          #include <opaque_fragment>`,
        );
    };
    material.customProgramCacheKey = () => 'meadow';
    const mesh = new THREE.InstancedMesh(g, material, most);
    mesh.frustumCulled = false;
    mesh.receiveShadow = shadow;
    mesh.count = 0;
    group.add(mesh);
    return { mesh, from: ring ? rings[ring - 1][0] : 0, to };
  });
  const frustum = new THREE.Frustum(),
    look = new THREE.Matrix4(),
    box = new THREE.Box3(),
    at = new THREE.Matrix4(),
    eye = uniforms.uEye.value;
  return {
    group,
    uniforms,
    get triangles() {
      return layers.reduce((n, l) => n + (l.mesh.count * l.mesh.geometry.drawRange.count) / 3, 0);
    },
    update(camera, feet) {
      camera.updateMatrixWorld();
      eye.setFromMatrixPosition(camera.matrixWorld);
      if (feet) uniforms.uFeet.value.copy(feet);
      frustum.setFromProjectionMatrix(look.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const l of layers) l.mesh.count = 0;
      const ci = Math.round(eye.x / size),
        cj = Math.round(eye.z / size),
        n = Math.ceil(far / size);
      for (let j = cj - n; j <= cj + n; j++)
        for (let i = ci - n; i <= ci + n; i++) {
          const x = i * size,
            z = j * size,
            away = Math.max(
              0,
              Math.hypot(Math.max(0, Math.abs(x - eye.x) - size / 2), Math.max(0, Math.abs(z - eye.z) - size / 2)),
            );
          if (away > far || Math.abs(x) > area || Math.abs(z) > area) continue;
          const l = layers.find((q) => away < q.to);
          if (!l || l.mesh.count >= most) continue;
          box.min.set(x - size / 2 - 0.4, -0.1, z - size / 2 - 0.4);
          box.max.set(x + size / 2 + 0.4, 0.7, z + size / 2 + 0.4);
          if (frustum.intersectsBox(box)) l.mesh.setMatrixAt(l.mesh.count++, at.makeTranslation(x, 0, z));
        }
      for (const l of layers) {
        l.mesh.visible = l.mesh.count > 0;
        l.mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
