// No freeze later: everything that will ever be seen is built and sent to the graphics card before the start, hidden things too.
//   await warm(renderer, scene, camera);        behind the start screen, when all things are in the scene. createStage does it by itself
// Without this the picture stops for 0.1 to 0.8 s when a hidden thing appears. The other cause of such stops: the number of lights changes.
//     Never hide a light; set its intensity to 0.
import * as THREE from 'three';

export async function warm(renderer, scene, camera, draw = () => renderer.render(scene, camera)) {
  const hidden = [],
    culled = [],
    size = renderer.getViewport(new THREE.Vector4());
  scene.traverse((o) => {
    if (o.isLight) {
      for (let p = o; p; p = p.parent) if (!p.visible) o.userData.off = true;
    }
  }); // lights keep their state: their number belongs to every shader
  scene.traverse((o) => {
    let lit = false;
    o.traverse((c) => {
      if (c.isLight && c.userData.off) lit = true;
    });
    if (!o.visible && !lit) {
      hidden.push(o);
      o.visible = true;
    }
    if (o.frustumCulled) {
      culled.push(o);
      o.frustumCulled = false;
    }
  });
  scene.traverse((o) => {
    if (o.isLight) delete o.userData.off;
  });
  try {
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
    renderer.setViewport(0, 0, 4, 4);
    draw();
  } finally {
    // one true picture, four pixels large: only drawing sends geometry and textures over
    for (const o of hidden) o.visible = false;
    for (const o of culled) o.frustumCulled = true;
    renderer.setViewport(size);
  }
}
