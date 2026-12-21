// Everything the terrain painter would have drawn standing up: the meadow
// of trees, shrubs, rocks, wheat and vines (thousands, so instanced), plus
// fences, flower beds, bunting, lanterns, bridges, the gates of closed
// banks and the hills of the skyline. Positions arrive in map percent:
// x of the width, y of the height. W(x) and D(y) turn them into the world.
import {THREE, part, group, mat, rng, shapes} from './toy.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fenceRun, flower, bush} from './buildings.js';
import {toy, shadeBottom} from './look.js';

function painted(geometry, color, m) {
  const g = geometry.clone();
  if (m) g.applyMatrix4(m);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g.index ? g.toNonIndexed() : g;
}
const M = (x, y, z, sx, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(sx, sy, sz));

// One merged, vertex-coloured mesh per kind, each about 1 unit wide.
function kinds(palette) {
  const ball = new THREE.SphereGeometry(1, 7, 5), cyl = new THREE.CylinderGeometry(1, 1, 1, 6), cone = new THREE.ConeGeometry(1, 1, 7);
  const rock = new THREE.DodecahedronGeometry(1, 0);
  const g = {
    oak: [painted(cyl, '#94603a', M(0, .28, 0, .08, .56)), painted(ball, palette.leaf, M(0, .78, 0, .42, .36)),
      painted(ball, palette.light, M(-.24, .66, .08, .3, .27)), painted(ball, palette.light, M(.26, .68, .06, .3, .27)), painted(ball, palette.leaf, M(.05, 1.0, -.05, .28))],
    pine: [painted(cyl, '#8a5433', M(0, .18, 0, .07, .36)), painted(cone, palette.pine, M(0, .52, 0, .45, .55)), painted(cone, palette.pine2, M(0, .82, 0, .34, .45)), painted(cone, palette.pine, M(0, 1.08, 0, .22, .36))],
    blossom: [painted(cyl, '#8a5433', M(0, .28, 0, .08, .56)), painted(ball, palette.blossom, M(0, .78, 0, .42, .36)),
      painted(ball, '#ffc6dc', M(-.24, .66, .08, .3, .27)), painted(ball, '#ffc6dc', M(.26, .68, .06, .3, .27)), painted(ball, palette.blossom, M(.05, 1.0, -.05, .28))],
    shrub: [painted(ball, palette.shrub, M(0, .22, 0, .5, .3)), painted(ball, palette.light, M(-.2, .3, .1, .3, .22)), painted(ball, '#ff9ac0', M(.18, .42, .2, .06)), painted(ball, '#ffffff', M(-.1, .48, .12, .05))],
    rock: [painted(rock, '#b9b3a6', M(0, .15, 0, .45, .28, .4)), painted(rock, '#d2ccc0', M(.25, .1, .15, .22, .16, .22))],
    wheat: [0, 1, 2, 3, 4].map(k => painted(cone, k % 2 ? '#f2c24a' : '#e8b23a', M(-.3 + k * .15, .35, (k % 2) * .12 - .05, .07, .7, .07, 0, (k - 2) * .08))),
    vine: [painted(cyl, '#8a5433', M(0, .35, 0, .04, .7)), painted(ball, palette.leaf, M(0, .55, 0, .38, .3, .22)),
      painted(ball, '#7a3fc4', M(-.12, .38, .15, .1)), painted(ball, '#8d55d0', M(.12, .34, .15, .1)), painted(ball, '#7a3fc4', M(0, .25, .17, .09))]
  };
  const out = {};
  for (const [k, parts] of Object.entries(g)) { out[k] = mergeGeometries(parts); shadeBottom(out[k]); }
  return out;
}
const SHADOW = {oak: true, pine: true, blossom: true, vine: true, wheat: false, shrub: false, rock: false};
const ALIAS = {grass: 'shrub', flower: 'shrub', apple: 'oak'};

export function palette(stage, season, theme, night) {
  const dry = stage === 1, fall = season === 2;
  return {
    leaf: dry ? '#a9b64e' : fall ? '#e7963a' : '#5cb84a', light: dry ? '#c7c968' : fall ? '#f2b84a' : '#84d052',
    pine: dry ? '#6f9a45' : '#2f8a45', pine2: dry ? '#83a94d' : '#3fa04c', blossom: fall ? '#ffb35c' : '#ffa8c8',
    shrub: dry ? '#9fae4c' : fall ? '#d98a3a' : '#4ea845'
  };
}

export function buildNature(root, meadow, {W, D, stage, season, theme, night}) {
  const geos = kinds(palette(stage, season, theme, night));
  // Bucket by kind and by a 6 x 3 grid of the map, so whole patches off
  // screen are skipped by the camera and by the shadow pass.
  const by = {};
  for (const p of meadow) {
    const k = ALIAS[p.kind] || p.kind, cell = Math.min(5, Math.floor(p.x / 16.7)) + 6 * Math.min(2, Math.floor(p.y / 33.4));
    (by[k + ':' + cell] ||= []).push(p);
  }
  const material = toy('leaf', {vertexColors: true});
  const meshes = [];
  for (const [key, list] of Object.entries(by)) {
    const k = key.split(':')[0], geo = geos[k];
    if (!geo) continue;
    const mesh = new THREE.InstancedMesh(geo, material, list.length);
    const R = rng(list.length * 31 + k.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach((p, i) => {
      const size = 2 * p.w * (k === 'rock' ? .8 : 1);
      q.setFromEuler(new THREE.Euler(0, R() * Math.PI * 2, 0));
      m.compose(new THREE.Vector3(W(p.x), 0, D(p.y)), q, new THREE.Vector3(size, size * (.9 + R() * .25), size));
      mesh.setMatrixAt(i, m);
      c.setHSL(0, 0, .9 + R() * .2); mesh.setColorAt(i, c);
    });
    mesh.castShadow = !!SHADOW[k];
    mesh.receiveShadow = false;
    mesh.computeBoundingSphere();
    root.add(mesh); meshes.push(mesh);
  }
  return meshes;
}

export function buildStanding(root, s, {W, D, Z, colors}) {
  // Fences: posts and two rails between the painted ends.
  for (const f of s.fences) {
    const g = group(root);
    fenceRun(g, W(f.x), D(f.y), W(f.x + f.len), D(f.y + f.slant));
  }
  for (const b of s.beds) {
    const g = group(root, [W(b.x), 0, D(b.y)]), w = 2 * b.w * .9;
    part(g, 'box', '#c9774a', [0, .3, 0], [w, .6, 1.1]);
    part(g, 'box', '#6a4a2a', [0, .62, 0], [w * .94, .05, .95], [0, 0, 0], {shadow: false});
    const n = Math.max(2, Math.round(w / .6));
    for (let k = 0; k < n; k++) flower(g, -w / 2 + (k + .5) * w / n, .75, (k % 2) * .3 - .15, k % 3 ? b.color : '#fff8dc', .3);
  }
  for (const p of s.pennants) {
    const g = group(root);
    const ax = W(p.x), bx = W(p.x + p.w), z = D(p.y), h = 4.4;
    for (const x of [ax, bx]) {
      part(g, 'cyl', '#8c452a', [x, h / 2, z], [.12, h, .12]);
      part(g, 'sphere', '#ffdb53', [x, h + .1, z], .2, [0, 0, 0], {shine: true});
    }
    const n = Math.max(4, Math.round((bx - ax) / .9));
    for (let j = 0; j < n; j++) {
      const t = (j + .5) / n, x = ax + (bx - ax) * t, y = h - .2 - Math.sin(t * Math.PI) * .9;
      part(g, 'cone', p.colors[(j + p.chapter) % 4], [x, y - .35, z], [.3, .7, .04], [0, 0, Math.PI], {shadow: false});
    }
    const rope = new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map(t => new THREE.Vector3(ax + (bx - ax) * t, h - .2 - Math.sin(t * Math.PI) * .9, z)));
    part(g, new THREE.TubeGeometry(rope, 24, .04, 5), '#fff5c6', [0, 0, 0], 1, [0, 0, 0], {shadow: false});
  }
  for (const l of s.lanterns) {
    const g = group(root, [W(l.x), 0, D(l.y)]);
    part(g, 'cyl', '#864837', [0, 1.6, 0], [.12, 3.2, .12]);
    part(g, 'box', '#984434', [0, 3.5, 0], [.62, .7, .62]);
    part(g, 'box', '#ffdb65', [0, 3.5, 0], [.5, .56, .66], [0, 0, 0], {glow: .9, shadow: false});
    part(g, 'cone', l.colors[0], [0, 4.05, 0], [.48, .45, .48]);
    part(g, 'sphere', '#fff18b', [0, 4.35, 0], .12, [0, 0, 0], {glow: .8});
  }
  for (const gte of s.gates) {
    const g = group(root, [W(gte.x), 0, D(gte.y)]);
    for (const dz of [-1.4, 0, 1.4]) {
      part(g, 'box', '#9c5734', [0, .7, dz], [.3, 1.4, .3]);
      part(g, 'sphere', '#ffe195', [0, 1.45, dz], .18);
    }
    part(g, 'box', '#fbb75a', [0, 1.1, 0], [.12, .16, 3], [0, 0, 0], {shadow: false});
    part(g, 'box', '#fbb75a', [0, .6, 0], [.12, .16, 3], [0, 0, 0], {shadow: false});
    const sign = group(g, [0, 2.6, .4]);
    part(sign, 'box', '#8c4123', [0, 0, 0], [2.4, 1.1, .2]);
    const tex = label(gte.level + '단계');
    part(sign, new THREE.PlaneGeometry(2.2, .9), '#ffffff', [0, 0, .12], 1, [0, 0, 0], {material: new THREE.MeshBasicMaterial({map: tex, transparent: true}), shadow: false});
    part(g, 'cyl', '#8c4123', [0, 1.3, .4], [.08, 2.6, .08]);
  }
  // Hills on the skyline: soft mounds with a few trees on top.
  for (const h of s.skyline) {
    const g = group(root, [W(h.x), 0, D(h.y) - 2]), w = 2 * h.w * .8;
    part(g, 'sphere', colors?.[3] && false ? colors[3] : '#86c45a', [0, 0, 0], [w * .55, w * .32, w * .3]);
    const R = rng(h.i + 7);
    for (let k = 0; k < 3; k++) {
      const t = group(g, [(R() - .5) * w * .6, w * .2, (R() - .5) * w * .15]);
      part(t, 'cone', '#2f8a45', [0, 1.4, 0], [1, 2.4, 1]);
    }
  }
}

// A wooden bridge across one river, from bank to bank with an arch and rails.
export function buildBridge(root, b, {W, D, theme}) {
  const trim = ['#b66934', '#676096', '#126e8a', '#8e3b2b', '#b96434', '#9a4770'][theme] || '#b66934';
  const deck = ['#f3ae59', '#c3badd', '#77cfcc', '#ec8757', '#ffca5c', '#f994aa'][theme] || '#f3ae59';
  const x0 = W(b.bank[0] - 1.2), x1 = W(b.bank[1] + 1.2), z0 = D(b.y - b.h), z1 = D(b.y + b.h);
  const len = x1 - x0, depth = z1 - z0, n = Math.max(6, Math.round(len / 1.1)), g = group(root, [x0, 0, (z0 + z1) / 2]);
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, y = .35 + Math.sin(t * Math.PI) * 1.2;
    part(g, 'box', i % 2 ? deck : '#eba555', [t * len, y, 0], [len / n * .96, .3, depth], [0, 0, (.5 - t) * .6], {receive: true});
  }
  for (const dz of [-depth / 2 + .2, depth / 2 - .2]) {
    for (let j = 0; j <= 4; j++) {
      const t = j / 4, y = .35 + Math.sin(t * Math.PI) * 1.2;
      part(g, 'box', trim, [t * len, y + .75, dz], [.3, 1.2, .3]);
      if (j % 4 === 0) part(g, 'sphere', '#ffd451', [t * len, y + 1.5, dz], .25, [0, 0, 0], {glow: .4});
    }
    const rail = new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map(t => new THREE.Vector3(t * len, .35 + Math.sin(t * Math.PI) * 1.2 + 1.25, dz)));
    part(g, new THREE.TubeGeometry(rail, 24, .12, 6), trim, [0, 0, 0], 1);
  }
  return g;
}

const labels = new Map();
function label(text) {
  if (labels.has(text)) return labels.get(text);
  const c = document.createElement('canvas'); c.width = 256; c.height = 104;
  const x = c.getContext('2d');
  x.fillStyle = '#ffe4a1'; x.beginPath(); x.roundRect(4, 4, 248, 96, 22); x.fill();
  x.fillStyle = '#713e22'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  labels.set(text, t);
  return t;
}
