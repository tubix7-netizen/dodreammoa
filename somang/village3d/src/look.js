// The toy look: soft plastic-and-clay materials lit by a small studio
// environment, with a warm rim on every edge (the glow round a figure's
// outline) and a gentle darkening towards the ground. Shared by the single
// parts (toy.js), the merged models (bake.js) and the meadow (nature.js).
import * as THREE from 'three';

const RIM = `
#include <emissivemap_fragment>
{
  vec3 rimView = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition);
  float rim = pow(1.0 - clamp(dot(normalize(normal), rimView), 0.0, 1.0), 2.6);
  totalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0, 0.96, 0.86), 0.55) * rim * RIM_STRENGTH;
}`;
function withRim(m, strength) {
  m.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <emissivemap_fragment>', RIM.replace('RIM_STRENGTH', strength.toFixed(3)));
  };
  m.customProgramCacheKey = () => 'rim' + strength;
  return m;
}
// kind: 'clay' (soft, most things), 'shine' (eyes, beaks, stars, fruit),
// 'leaf' (the meadow: rougher, less rim).
export function toy(kind = 'clay', o = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? 0xffffff, vertexColors: !!o.vertexColors, metalness: 0,
    roughness: kind === 'shine' ? .24 : kind === 'leaf' ? .78 : .56,
    envMapIntensity: kind === 'shine' ? 1.0 : kind === 'leaf' ? .45 : .7
  });
  if (o.emissive) m.emissive = o.emissive;
  return withRim(m, kind === 'leaf' ? .22 : kind === 'shine' ? .3 : .38);
}

// Darken the lowest part of a merged piece a little, as if light reached
// less of it: a cheap ambient occlusion that makes toys sit on the ground.
export function shadeBottom(geometry) {
  const p = geometry.attributes.position, c = geometry.attributes.color;
  if (!c) return;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < lo) lo = y; if (y > hi) hi = y; }
  const span = Math.max(.001, hi - lo);
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, (p.getY(i) - lo) / (span * .45)), k = .74 + .26 * t * t * (3 - 2 * t);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  c.needsUpdate = true;
}

// A soft round shadow under something standing on the ground.
let blobTex = null;
export function contactShadow(width, depth = width * .8, opacity = .34) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(48,30,14,1)'); g.addColorStop(.5, 'rgba(48,30,14,.55)'); g.addColorStop(1, 'rgba(48,30,14,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({map: blobTex, transparent: true, opacity, depthWrite: false, toneMapped: false}));
  m.rotation.x = -Math.PI / 2;
  m.scale.set(width, depth, 1);
  m.position.y = .05;
  m.renderOrder = 1;
  m.castShadow = m.receiveShadow = false;
  m.userData.keep = true;
  return m;
}

// Slow drifting cloud shade over the whole village.
export function cloudShade(width, depth) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
  let s = 7;
  const r = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
  for (let k = 0; k < 22; k++) {
    const cx = r() * 256, cy = r() * 256, rad = 26 + r() * 46;
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
      const g = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, rad);
      g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(cx + dx - rad, cy + dy - rad, rad * 2, rad * 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 1.6);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({color: '#23331a', alphaMap: tex, transparent: true, opacity: .16, depthWrite: false, toneMapped: false}));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  m.userData.drift = tex;
  return m;
}
