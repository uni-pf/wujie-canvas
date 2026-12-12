import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/RoundedBoxGeometry.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';
import { drawBackdrop } from './background.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-2, 2, 1, -1, .1, 30);
camera.position.set(0, 0, 6);

const studio = new RoomEnvironment();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(studio, .04).texture;
studio.dispose();
pmrem.dispose();
const plate = document.createElement('canvas');
const backdrop = new THREE.CanvasTexture(plate);
backdrop.colorSpace = THREE.SRGBColorSpace;
scene.background = backdrop;

const material = new THREE.MeshPhysicalMaterial({
  color: 0xf3faff,
  transmission: 1,
  ior: 1.46,
  thickness: .52,
  roughness: .045,
  dispersion: .16,
  clearcoat: .85,
  attenuationColor: 0xb7d7ed,
  attenuationDistance: 4,
  envMapIntensity: 1.25,
});
const glass = new THREE.Mesh(new RoundedBoxGeometry(2.15, 1.13, .46, 6, .23), material);
glass.rotation.set(.14, -.22, -.08);
scene.add(glass);
function draw() {
  const width = innerWidth;
  const height = innerHeight;
  renderer.setSize(width, height, false);
  camera.left = -1.42 * width / height;
  camera.right = -camera.left;
  camera.top = 1.42;
  camera.bottom = -1.42;
  if (width < height) {
    camera.left = -1.44;
    camera.right = 1.44;
    camera.top = 1.44 * height / width;
    camera.bottom = -camera.top;
  }
  camera.updateProjectionMatrix();
  drawBackdrop(plate, width, height);
  backdrop.needsUpdate = true;
  renderer.render(scene, camera);
  document.body.dataset.ready = 'three';
}
addEventListener('resize', draw);
draw();
window.reference = { renderer, material, glass, scene, camera, draw };
