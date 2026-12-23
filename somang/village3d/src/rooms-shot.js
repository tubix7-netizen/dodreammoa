// Runs in the page that rooms.mjs opens: takes the pictures of one room.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {build, ROOMS} from './rooms.js';
export const VIEW = {w: 1040, h: 1080, at: [0, 15.4, 19.2], to: [0, .8, .55], fov: 26.5};
let renderer, scene, camera;
function ready() {
  renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .38;
  const sun = new THREE.DirectionalLight('#fff1dc', 3); sun.position.set(-7, 11, 6.5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5; sun.shadow.bias = -.0005; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, {left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40});
  const warm = new THREE.PointLight('#ffcf96', 20, 18, 1.8); warm.position.set(0, 4.6, 1.5);
  scene.add(new THREE.HemisphereLight('#fff8ec', '#f7c9b0', .5), sun, warm);
  camera = new THREE.PerspectiveCamera(VIEW.fov, VIEW.w / VIEW.h, 1, 80); camera.position.set(...VIEW.at); camera.lookAt(...VIEW.to); camera.updateMatrixWorld();
}
const veil = m => { const v = new THREE.MeshBasicMaterial(); v.colorWrite = false; v.depthWrite = false; return v; };
export function shoot(id) {
  if (!renderer) ready();
  const {root, blocks, points, mids, walls, plan} = build(id), wide = Math.round(VIEW.w * plan.w / 10), out = {...plan, px: wide, walls, blocks, points, mids: []};
  renderer.setSize(wide * 1.7, VIEW.h * 1.7, false); camera.aspect = wide / VIEW.h; camera.updateProjectionMatrix(); scene.add(root);
  root.traverse(n => { if (n.isMesh && !n.material.transparent) n.receiveShadow = true; });
  // The outer walls would keep the sun out: only the furniture casts shadows.
  const keep = new Map(); mids.forEach(g => g.traverse(n => n.isMesh && keep.set(n, n.material)));
  const hide = veil(); for (const n of keep.keys()) n.material = hide;
  const shot = () => { renderer.setClearColor(0, 0); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); };
  out.base = shot();
  for (const [n, m] of keep) n.material = m;
  // Each free-standing piece is a cut-out of its own, so Dream can walk behind it.
  for (const [i, g] of mids.entries()) { root.children.forEach(c => c.visible = c === g); out.mids.push({z: g.position.z, png: shot(), ...(points[walls + i][0] === 'wall' ? {wall: g.position.x} : {})}); }
  scene.remove(root); return out;
}
globalThis.Rooms = {shoot, ids: Object.keys(ROOMS), VIEW};
