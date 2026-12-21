// Merge the still parts of a model into a few vertex-coloured meshes.
// Every group keeps its own transform, so anything that turns, floats or
// walks (a group) still moves; only the plain meshes directly inside each
// group are combined. One model then costs a handful of draw calls.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {toy, shadeBottom} from './look.js';

const shared = {};
function material(kind) {
  return shared[kind] ??= kind === 'glow' ? new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false})
    : toy(kind === 'shine' ? 'shine' : 'clay', {vertexColors: true});
}
function classOf(m) {
  if (m.transparent || m.opacity < 1 || m.map || m.depthFunc !== THREE.LessEqualDepth) return null;
  if (m.isMeshBasicMaterial) return 'glow';
  if (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 1.2) return 'glow';
  return m.roughness < .4 ? 'shine' : 'clay';
}
const tmp = new THREE.Matrix4();
function piece(mesh, local) {
  let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.applyMatrix4(local);
  const m = mesh.material, c = m.color.clone();
  if (m.emissive && classOf(m) !== 'glow') c.add(m.emissive);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
export function bake(root) {
  const groups = [];
  root.traverse(n => { if (!n.isMesh) groups.push(n); });
  for (const g of groups) {
    const bins = {};
    for (const child of [...g.children]) {
      if (!child.isMesh || child.children.length || child.userData.keep) continue;
      const kind = classOf(child.material);
      if (!kind) continue;
      child.updateMatrix();
      (bins[kind + (child.castShadow ? '+' : '-')] ||= []).push(piece(child, child.matrix));
      g.remove(child);
    }
    for (const [key, list] of Object.entries(bins)) {
      const geometry = mergeGeometries(list);
      if (!key.startsWith('glow') && g === root) shadeBottom(geometry);
      const merged = new THREE.Mesh(geometry, material(key.slice(0, -1)));
      merged.castShadow = key.endsWith('+');
      merged.matrixAutoUpdate = false;
      g.add(merged);
      for (const l of list) l.dispose();
    }
  }
  return root;
}
