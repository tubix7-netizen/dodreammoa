// Shared materials and shapes for the toy village. Every model is built
// from a few rounded primitives, in village units: 1 = 1% of the map's
// height. Models stand on y = 0 and face +z, towards the camera.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const geo = {};
export const shapes = {
  get sphere() { return geo.sphere ??= new THREE.SphereGeometry(1, 16, 12); },
  get ball() { return geo.ball ??= new THREE.SphereGeometry(1, 8, 6); },
  get hemi() { return geo.hemi ??= new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2); },
  get cyl() { return geo.cyl ??= new THREE.CylinderGeometry(1, 1, 1, 20); },
  get cyl8() { return geo.cyl8 ??= new THREE.CylinderGeometry(1, 1, 1, 8); },
  get cone() { return geo.cone ??= new THREE.ConeGeometry(1, 1, 20); },
  get cone8() { return geo.cone8 ??= new THREE.ConeGeometry(1, 1, 8); },
  get pyramid() { return geo.pyramid ??= new THREE.ConeGeometry(1, 1, 4); },
  get box() { return geo.box ??= new RoundedBoxGeometry(1, 1, 1, 2, .14); },
  get block() { return geo.block ??= new THREE.BoxGeometry(1, 1, 1); },
  get torus() { return geo.torus ??= new THREE.TorusGeometry(1, .26, 10, 28); },
  get ring() { return geo.ring ??= new THREE.TorusGeometry(1, .08, 6, 32); },
  get arch() { return geo.arch ??= new THREE.TorusGeometry(1, .2, 10, 24, Math.PI); },
  get capsule() { return geo.capsule ??= new THREE.CapsuleGeometry(.5, 1, 6, 12); },
  get gable() { return geo.gable ??= gableRoof(); },
  get star() { return geo.star ??= starShape(); },
  get heart() { return geo.heart ??= heartShape(); },
  get disc() { return geo.disc ??= new THREE.CylinderGeometry(1, 1, .1, 24); }
};

// A pitched roof with eaves: ridge along x, slopes to the front and back.
function gableRoof() {
  const s = new THREE.Shape();
  s.moveTo(-.5, 0); s.lineTo(0, .5); s.lineTo(.5, 0); s.lineTo(.42, -.04); s.lineTo(0, .38); s.lineTo(-.42, -.04); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 2});
  g.translate(0, 0, -.5);
  g.rotateY(Math.PI / 2);
  g.computeVertexNormals();
  return g;
}
function starShape() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .42 : 1;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, {depth: .3, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 3});
  g.center();
  return g;
}
function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -.9);
  s.bezierCurveTo(-.2, -.6, -1, -.2, -1, .3);
  s.bezierCurveTo(-1, .8, -.45, 1, 0, .55);
  s.bezierCurveTo(.45, 1, 1, .8, 1, .3);
  s.bezierCurveTo(1, -.2, .2, -.6, 0, -.9);
  const g = new THREE.ExtrudeGeometry(s, {depth: .3, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 3});
  g.center();
  return g;
}

// Soft clay: smooth Lambert shading with a little warmth in the shadows.
const mats = new Map();
export function mat(color, {glow = 0, shine = false, opacity = 1} = {}) {
  const key = color + '|' + glow + '|' + shine + '|' + opacity;
  let m = mats.get(key);
  if (!m) {
    const c = new THREE.Color(color);
    m = shine ? new THREE.MeshPhongMaterial({color: c, shininess: 70, specular: 0x555555})
      : new THREE.MeshLambertMaterial({color: c});
    if (glow) m.emissive = c.clone().multiplyScalar(glow);
    if (opacity < 1) { m.transparent = true; m.opacity = opacity; m.depthWrite = false; }
    mats.set(key, m);
  }
  return m;
}

// part(group, shape, color, [x,y,z], [sx,sy,sz], [rx,ry,rz], options)
export function part(parent, shape, color, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], o = {}) {
  const m = new THREE.Mesh(typeof shape === 'string' ? shapes[shape] : shape, o.material || mat(color, o));
  m.position.set(p[0], p[1], p[2]);
  if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]);
  m.rotation.set(r[0], r[1], r[2]);
  m.castShadow = o.shadow !== false;
  m.receiveShadow = !!o.receive;
  parent.add(m);
  return m;
}
export function group(parent, p = [0, 0, 0], r = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(p[0], p[1], p[2]);
  g.rotation.set(r[0], r[1], r[2]);
  parent?.add(g);
  return g;
}
// A big glossy eye with a white catch-light, like the painted residents.
export function eye(parent, x, y, z, r = .2, look = 0) {
  part(parent, 'sphere', '#2b1d18', [x, y, z], [r, r * 1.18, r * .62], [0, look, 0], {shine: true, shadow: false});
  part(parent, 'ball', '#ffffff', [x + r * .32, y + r * .38, z + r * .5], r * .34, [0, 0, 0], {glow: .6, shadow: false});
  part(parent, 'ball', '#ffffff', [x - r * .25, y - r * .3, z + r * .52], r * .15, [0, 0, 0], {glow: .6, shadow: false});
}
// Deterministic jitter for decorations.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
}
export {THREE};
