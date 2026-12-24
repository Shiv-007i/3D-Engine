// node demo/pictures.mjs : plays the demo with written key presses and keeps six pictures in docs/proof/demo.webp
import path from 'node:path';
import { preview } from '../shared/preview.mjs';
import { ENGINE } from '../shared/steps.mjs';

const shots = [
  'play=KeyS:1.3,-:0.6&yaw=0.35&pitch=0.12&back=7',                       // before the house
  'play=KeyS+ShiftLeft:2.1&yaw=2.6&pitch=0.1&back=5',                     // sprinting through the grove
  'play=KeyJ:0.62&yaw=0.9&pitch=0.1&back=4.2',                            // draw and cut
  'play=KeyW:2.2,-:0.3&yaw=0.5&pitch=0.25&back=3',                        // inside the house
  'play=KeyC:0.1,KeyW:1.0,-:0.3&yaw=0.6&pitch=0.3&back=7',                // what is solid
  'play=KeyA+ShiftLeft:1.6,KeyJ:1.2,KeyJ:0.45&yaw=-0.7&pitch=0.08&back=4.6',  // second cut among the trees
];
await preview(path.join(ENGINE, '3d'), path.join(ENGINE, 'docs/proof/demo.webp'), shots, { page: 'demo', columns: 2, tile: [960, 540], window: [1280, 720] });
process.exit();
