// Shops, homes, decorations and street props as toy models. Footprints are
// about 6 units wide (a lot on the map), facing +z. Moving parts are stored
// in userData.spin (turning), userData.bob (floating) and userData.glow.
import {THREE, part, group, shapes, mat, rng, eye} from './toy.js';
import {animal} from './characters.js';

const WOOD = '#b7763f', DARK = '#7b4a2b', CREAM = '#fff3dc', STONE = '#c9c1b6', LEAF = '#5fb84a', LEAF2 = '#86cf52';

function base(g, r = 2.9, color = '#9fd36a', rim = '#d8a866') {
  part(g, 'cyl', rim, [0, .12, 0], [r + .18, .24, r * .86 + .18], [0, 0, 0], {receive: true, shadow: false});
  part(g, 'cyl', color, [0, .27, 0], [r, .12, r * .86], [0, 0, 0], {receive: true, shadow: false});
  return .33;
}
function flower(g, x, y, z, color, size = .28) {
  for (let k = 0; k < 5; k++) {
    const a = k * Math.PI * 2 / 5;
    part(g, 'ball', color, [x + Math.cos(a) * size * .55, y, z + Math.sin(a) * size * .55], [size * .5, size * .3, size * .5], [0, 0, 0], {shadow: false});
  }
  part(g, 'ball', '#ffd84a', [x, y + .05, z], size * .32, [0, 0, 0], {shadow: false});
}
function bush(g, x, y, z, r = .7, color = LEAF, flowers = null, seed = 1) {
  part(g, 'sphere', color, [x, y + r * .7, z], [r, r * .8, r]);
  if (flowers) {
    const R = rng(seed);
    for (let k = 0; k < 4; k++) flower(g, x + (R() - .5) * r * 1.2, y + r * 1.2, z + (R() - .2) * r, flowers, .22);
  }
}
function door(g, x, y, z, w = .9, h = 1.5, color = '#c9603a') {
  part(g, 'box', color, [x, y + h / 2, z], [w, h, .2]);
  part(g, 'ball', '#ffd23f', [x + w * .3, y + h * .45, z + .13], .08, [0, 0, 0], {shine: true, shadow: false});
}
function windowPane(g, x, y, z, w = .8, h = .8, frame = '#ffffff') {
  part(g, 'box', frame, [x, y, z], [w + .16, h + .16, .14], [0, 0, 0], {shadow: false});
  part(g, 'box', '#7fd0f0', [x, y, z + .05], [w, h, .1], [0, 0, 0], {glow: .25, shadow: false});
  part(g, 'block', frame, [x, y, z + .1], [.06, h, .04], [0, 0, 0], {shadow: false});
}
function awning(g, w, y, z, colors, depth = 1) {
  const n = Math.max(4, Math.round(w / .5));
  for (let i = 0; i < n; i++) {
    part(g, 'box', colors[i % colors.length], [-w / 2 + (i + .5) * w / n, y, z + depth * .4], [w / n + .02, .14, depth], [.45, 0, 0], {shadow: false});
    part(g, 'sphere', colors[i % colors.length], [-w / 2 + (i + .5) * w / n, y - .38, z + depth * .85], [w / n * .5, .2, .14], [0, 0, 0], {shadow: false});
  }
}
// A pitched roof with rows of shingles on the slope facing the camera, so
// it reads as a roof from the high view rather than a flat lid.
function roofOn(g, w, d, h, y, color, z = 0) {
  part(g, 'gable', color, [0, y, z], [w, h, d]);
  const shade = new THREE.Color(color).multiplyScalar(.68).getStyle(), run = d / 2, a = Math.atan2(h * .5, run);
  for (let k = 0; k < 4; k++) {
    const t = (k + .55) / 4.3;
    part(g, 'block', shade, [0, y + h * .5 * (1 - t) + .07, z + run * t + .03], [w * .97, .12, .16], [a, 0, 0], {shadow: false});
  }
  part(g, 'cyl', new THREE.Color(color).multiplyScalar(.7).getStyle(), [0, y + h * .5 + .02, z], [.14, w, .14], [0, 0, Math.PI / 2], {shadow: false});
}
// A cottage: rounded walls, a pitched roof, a door and two windows.
export function cottage(g, {w = 4.4, d = 3.4, h = 2.8, wall = CREAM, roof: roofColor = '#e8664b', trim = '#ffffff', chimney = true, y = 0} = {}) {
  part(g, 'box', wall, [0, y + h / 2, 0], [w, h, d]);
  part(g, 'block', '#d6c3a3', [0, y + .15, 0], [w + .1, .3, d + .1], [0, 0, 0], {shadow: false});
  roofOn(g, w + .7, d + .9, 2.2, y + h - .05, roofColor);
  door(g, 0, y, d / 2 + .05, .95, 1.6);
  windowPane(g, -w * .3, y + h * .58, d / 2 + .06, .75, .75, trim);
  windowPane(g, w * .3, y + h * .58, d / 2 + .06, .75, .75, trim);
  if (chimney) {
    part(g, 'box', '#c56b4a', [w * .28, y + h + 1.05, -d * .1], [.55, 1.1, .55]);
    part(g, 'box', '#8c4a35', [w * .28, y + h + 1.62, -d * .1], [.7, .18, .7], [0, 0, 0], {shadow: false});
  }
  return y + h;
}
function starTop(g, y, color = '#ffd23f', size = .55, face = false) {
  const s = part(g, 'star', color, [0, y, 0], size, [0, 0, 0], {glow: .35, shine: true});
  if (face) { eye(s, -.28, .08, .3, .09); eye(s, .28, .08, .3, .09); }
  s.userData.keep = true;
  g.userData.spin = g.userData.spin || [];
  g.userData.spin.push({obj: s, axis: 'y', speed: .8});
  return s;
}
function spinner(g, obj, axis, speed) { obj.userData.keep = true; (g.userData.spin ||= []).push({obj, axis, speed}); }
function bobber(g, obj, amount = .25, speed = 1.4) { obj.userData.keep = true; (g.userData.bob ||= []).push({obj, amount, speed, y: obj.position.y}); }

// ------------------------------------------------------------------ shops
const SHOP = {
  bakery(g, lv) {
    const y = base(g);
    part(g, 'box', '#fff1df', [0, y + 1.45, 0], [5.2, 2.9, 3.8]);
    windowPane(g, -1.45, y + 1.5, 1.95, 1.3, 1, '#ffffff'); windowPane(g, 1.45, y + 1.5, 1.95, 1.3, 1, '#ffffff');
    door(g, 0, y, 1.95, 1.1, 1.8, '#e36d6d');
    awning(g, 5.4, y + 2.55, 1.9, ['#ff5d78', '#ffffff']);
    let top = y + 2.9;
    const tiers = 1 + Math.min(2, lv - 1);
    for (let t = 0; t < tiers; t++) {
      const r = 2.3 - t * .55;
      part(g, 'cyl', '#fff8f0', [0, top + .5, 0], [r, 1, r * .8]);
      part(g, 'torus', '#ff8fb1', [0, top + .95, 0], [r, r * .8, 1.2], [Math.PI / 2, 0, 0], {shadow: false});
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2 + t;
        part(g, 'sphere', '#ff3d4f', [Math.cos(a) * r * .78, top + 1.15, Math.sin(a) * r * .62], .26, [0, 0, 0], {shine: true});
      }
      top += 1;
    }
    const berry = group(g, [0, top + .45, 0]);
    part(berry, 'sphere', '#ff3048', [0, 0, 0], [.75, .85, .75], [0, 0, 0], {shine: true});
    for (let k = 0; k < 5; k++) part(berry, 'cone', '#4caf3d', [Math.cos(k * 1.26) * .3, .75, Math.sin(k * 1.26) * .3], [.18, .45, .18], [Math.sin(k * 1.26) * .6, 0, -Math.cos(k * 1.26) * .6]);
    eye(berry, -.25, .1, .68, .1); eye(berry, .25, .1, .68, .1);
    bobber(g, berry, .12, 2);
    flower(g, -2.2, y + .2, 2.2, '#ff7aa8'); flower(g, 2.2, y + .2, 2.2, '#ffd23f');
  },
  juice(g, lv) {
    const y = base(g);
    part(g, 'box', '#efe2ff', [0, y + 1.45, 0], [5, 2.9, 3.8]);
    door(g, -1.4, y, 1.95, 1, 1.7, '#8f5fd6');
    part(g, 'box', '#ffffff', [1.1, y + 1.1, 2.15], [2.2, .25, .7]);
    for (let k = 0; k < 3; k++) part(g, 'cyl', ['#ffa531', '#9c5bd6', '#ff6680'][k], [.4 + k * .6, y + 1.5, 2.2], [.18, .55, .18], [0, 0, 0], {glow: .1});
    awning(g, 5.2, y + 2.55, 1.9, ['#9a5be0', '#ffffff']);
    const top = y + 2.9;
    part(g, 'box', '#8d55d0', [0, top + .2, 0], [5.1, .4, 3.9]);
    const R = rng(7), n = 10 + lv * 4;
    for (let k = 0; k < n; k++) {
      const a = R() * Math.PI * 2, r = R() * 1.3;
      part(g, 'sphere', R() > .5 ? '#7a3fc4' : '#9b5fe0', [Math.cos(a) * r, top + .9 + R() * 1.4 - r * .4, Math.sin(a) * r * .8], .5, [0, 0, 0], {shine: true});
    }
    for (const d of [-1, 1]) part(g, 'sphere', LEAF, [d * .8, top + 2.4, 0], [.9, .25, .6], [0, 0, d * .4]);
    if (lv >= 2) {
      const cup = group(g, [2.1, top + .4, 1.3]);
      part(cup, 'cyl', '#ffffff', [0, .55, 0], [.42, 1.1, .42], [0, 0, 0], {opacity: .9});
      part(cup, 'cyl', '#ff9a2e', [0, .45, 0], [.36, .8, .36]);
      part(cup, 'cyl', '#ff5d78', [.15, 1.3, 0], [.05, .9, .05], [0, 0, .3]);
    }
  },
  florist(g, lv) {
    const y = base(g, 3);
    part(g, 'cyl', '#fff6e2', [0, y + 1.4, 0], [2.4, 2.8, 2.1]);
    door(g, 0, y, 2.05, 1, 1.75, '#3fae7a');
    windowPane(g, -1.45, y + 1.45, 1.6, .7, .8); windowPane(g, 1.45, y + 1.45, 1.6, .7, .8);
    part(g, 'hemi', '#3fc69a', [0, y + 2.8, 0], [2.65, 1.7, 2.3]);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      part(g, 'sphere', k % 2 ? '#5fd6a8' : '#2fb48a', [Math.cos(a) * 2.2, y + 2.95, Math.sin(a) * 1.9], [.75, .35, .55], [0, -a, 0]);
    }
    const daisy = group(g, [0, y + 4.6, .2], [-.35, 0, 0]);
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * Math.PI * 2;
      part(daisy, 'sphere', '#ffffff', [Math.cos(a) * .8, Math.sin(a) * .8, 0], [.45, .22, .14], [0, 0, a]);
    }
    part(daisy, 'sphere', '#ffd23f', [0, 0, .08], [.55, .55, .3], [0, 0, 0], {shine: true});
    eye(daisy, -.2, .08, .22, .08); eye(daisy, .2, .08, .22, .08);
    spinner(g, daisy, 'z', .3);
    const R = rng(3);
    for (let k = 0; k < 4 + lv * 2; k++) flower(g, (R() - .5) * 5, y + .2, 1.8 + R() * .8, ['#ff7aa8', '#ffd23f', '#ff8a3d', '#b98cf0'][k % 4]);
  },
  post(g, lv) {
    const y = base(g, 3, '#9fd36a');
    part(g, 'cyl', '#3d86df', [0, y + 1.4, 0], [2.5, 2.8, 2.2]);
    part(g, 'torus', '#ffffff', [0, y + 2.75, 0], [2.5, 2.2, 1.2], [Math.PI / 2, 0, 0], {shadow: false});
    part(g, 'cyl', '#2a62b8', [0, y + 3.0, 0], [2.7, .4, 2.4]);
    door(g, 0, y, 2.2, 1, 1.75, '#ff6b5c');
    awning(g, 2.6, y + 2.3, 1.9, ['#ff5d78', '#ffffff'], .7);
    const env = group(g, [0, y + 4.1, 0], [-.25, 0, 0]);
    part(env, 'box', '#fffaf0', [0, 0, 0], [2.2, 1.4, .5]);
    part(env, 'pyramid', '#f3e7d2', [0, .35, .2], [1.45, .1, .9], [Math.PI / 2, Math.PI / 4, 0], {shadow: false});
    part(env, 'heart', '#ff4d6d', [0, -.05, .32], .32);
    for (const d of [-1, 1]) {
      const w = group(env, [d * 1.15, .2, 0], [0, 0, -d * .2]);
      for (let k = 0; k < 3; k++) part(w, 'sphere', '#ffffff', [d * (.35 + k * .35), .15 - k * .12, 0], [.42 - k * .06, .2, .14]);
      (g.userData.flap ||= []).push(w);
    }
    bobber(g, env, .18, 1.6);
    const box = group(g, [2.3, y, 1.4]);
    part(box, 'cyl', '#e8433e', [0, .7, 0], [.38, 1.4, .38]);
    part(box, 'hemi', '#e8433e', [0, 1.4, 0], .38);
    if (lv >= 2) part(g, 'star', '#ffd23f', [-2.2, y + 3.4, .8], .35, [0, 0, 0], {glow: .3});
  },
  carousel(g, lv) {
    const y = base(g, 3.1, '#ffe8b0', '#e9a24a');
    part(g, 'cyl', '#ffcf6b', [0, y + .2, 0], [2.8, .4, 2.5]);
    const top = group(g, [0, y, 0]);
    part(top, 'cyl', '#ffd23f', [0, 2, 0], [.18, 4, .18], [0, 0, 0], {shine: true});
    const n = 12;
    for (let i = 0; i < n; i++) {
      const piece = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.7, 2, 1, false, i * Math.PI * 2 / n, Math.PI * 2 / n), mat(i % 2 ? '#ffffff' : '#ff4d63'));
      piece.position.y = 4.4; piece.castShadow = true; top.add(piece);
      part(top, 'sphere', i % 2 ? '#ffffff' : '#ff4d63', [Math.cos(-i * Math.PI * 2 / n - Math.PI / n + Math.PI / 2) * 2.95, 3.5, Math.sin(-i * Math.PI * 2 / n - Math.PI / n + Math.PI / 2) * 2.95], [.32, .26, .32], [0, 0, 0], {shadow: false});
    }
    const kinds = ['bunny', 'bear', 'chick', 'cat'];
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, rider = group(top, [Math.cos(a) * 1.9, .5, Math.sin(a) * 1.9]);
      part(rider, 'cyl', '#ffd23f', [0, 1.6, 0], [.07, 3, .07], [0, 0, 0], {shine: true});
      const pony = animal(kinds[i], .32);
      pony.position.y = .3; pony.rotation.y = -a; rider.add(pony);
      bobber(g, rider, .3, 2 + i * .3);
    }
    starTop(g, y + 5.6, '#ffd23f', .5 + lv * .08, true);
    spinner(g, top, 'y', .5);
  },
  observatory(g, lv) {
    const y = base(g, 3);
    part(g, 'cyl', '#2f4796', [0, y + 1.3, 0], [2.4, 2.6, 2.1]);
    part(g, 'torus', '#ffd23f', [0, y + 2.5, 0], [2.4, 2.1, 1.3], [Math.PI / 2, 0, 0], {shadow: false});
    door(g, 0, y, 2.1, .95, 1.6, '#ffd23f');
    windowPane(g, -1.5, y + 1.4, 1.55, .6, .6, '#ffd23f'); windowPane(g, 1.5, y + 1.4, 1.55, .6, .6, '#ffd23f');
    const dome = group(g, [0, y + 2.6, 0]);
    part(dome, 'hemi', '#ffd84a', [0, 0, 0], [2.3, 2, 2.05], [0, 0, 0], {shine: true});
    part(dome, 'box', '#2f4796', [0, 1.1, .9], [.7, 2.2, .6], [-.6, 0, 0], {shadow: false});
    part(dome, 'cyl', '#7f9be8', [0, 1.6, 1.3], [.4, 2.3, .4], [-.9, 0, 0], {shine: true});
    spinner(g, dome, 'y', .12);
    starTop(g, y + 5.1 + lv * .2, '#ffe14d', .55 + lv * .06, true);
  }
};

// ------------------------------------------------------------------ decorations
function tree(g, {canopy = LEAF, light = LEAF2, fruit = null, trunk = '#9a6038', size = 1, seed = 1}) {
  part(g, 'cyl', trunk, [0, 1.1 * size, 0], [.32 * size, 2.2 * size, .32 * size]);
  const R = rng(seed);
  for (const [x, y, z, r] of [[0, 3, 0, 1.55], [-1, 2.5, .2, 1.1], [1, 2.6, .1, 1.15], [0, 2.4, .9, 1], [.3, 3.7, -.3, 1]]) {
    part(g, 'sphere', R() > .4 ? canopy : light, [x * size, y * size, z * size], r * size);
  }
  if (fruit) for (let k = 0; k < 8; k++) {
    const a = R() * Math.PI * 2;
    part(g, 'sphere', fruit, [Math.cos(a) * 1.3 * size, (2.4 + R() * 1.4) * size, (Math.sin(a) * .9 + .6) * size], .25 * size, [0, 0, 0], {shine: true, shadow: false});
  }
}
function fenceRun(g, x0, z0, x1, z1, color = WOOD) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / .9)), a = Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i <= n; i++) part(g, 'box', color, [x0 + (x1 - x0) * i / n, .45, z0 + (z1 - z0) * i / n], [.18, .9, .18]);
  for (const h of [.35, .7]) part(g, 'box', '#e0a35f', [(x0 + x1) / 2, h, (z0 + z1) / 2], [len, .12, .1], [0, -a, 0]);
}

const DECO = {
  well(g) {
    const y = base(g, 2.4);
    part(g, 'cyl', STONE, [0, y + .55, 0], [1.4, 1.1, 1.4]);
    part(g, 'cyl', '#3d8fc4', [0, y + 1.08, 0], [1.1, .05, 1.1], [0, 0, 0], {glow: .2});
    for (const d of [-1, 1]) part(g, 'cyl', DARK, [d * 1.2, y + 1.6, 0], [.14, 2.2, .14]);
    part(g, 'cyl', DARK, [0, y + 2.4, 0], [.1, 2.5, .1], [0, 0, Math.PI / 2]);
    roofOn(g, 3.2, 2.6, 1.6, y + 2.6, '#38b2b0');
    part(g, 'cyl', '#a8643a', [.3, y + 1.6, 0], [.3, .45, .3]);
  },
  orchard(g) { base(g, 2.6); tree(g, {fruit: '#ff3d3d', seed: 4}); fenceRun(g, -2.2, 1.6, 2.2, 1.6); },
  flowers(g) {
    base(g, 2.6);
    const R = rng(11);
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * Math.PI * 2;
      bush(g, Math.cos(a) * 1.8, .25, Math.sin(a) * 1.5, .55, LEAF, ['#ff7aa8', '#ffd23f', '#ffffff', '#b98cf0'][k % 4], k);
    }
    flower(g, 0, .6, 0, '#ff7aa8', .5);
  },
  thicket(g) {
    base(g, 2.4);
    bush(g, -.6, .2, -.4, 1.1, '#4ea845');
    for (const [x, z, s, c] of [[.9, .6, 1, '#ff4d4d'], [-.7, 1, .8, '#ff7a3d'], [.2, 1.3, .6, '#ff4d4d']]) {
      part(g, 'cyl', '#fff6e0', [x, .3 + .45 * s, z], [.25 * s, .9 * s, .25 * s]);
      part(g, 'hemi', c, [x, .3 + .85 * s, z], [.75 * s, .55 * s, .75 * s], [0, 0, 0], {shine: true});
      for (let k = 0; k < 4; k++) part(g, 'ball', '#ffffff', [x + Math.cos(k * 1.6) * .4 * s, .3 + 1.25 * s, z + Math.sin(k * 1.6) * .35 * s], .1 * s, [0, 0, 0], {shadow: false});
    }
  },
  bench(g) {
    base(g, 2.2);
    part(g, 'box', WOOD, [0, .9, 0], [3, .25, 1]);
    for (const d of [-1, 1]) part(g, 'box', DARK, [d * 1.2, .55, 0], [.2, .7, .8]);
    part(g, 'heart', '#ff4d6d', [0, 2, -.35], [1.1, 1, 1.3], [-.15, 0, 0], {shine: true});
  },
  tulips(g) {
    base(g, 2.2);
    part(g, 'box', '#c9774a', [0, .7, 0], [3.4, .8, 1.4]);
    part(g, 'box', '#6a4a2a', [0, 1.1, 0], [3.2, .05, 1.2], [0, 0, 0], {shadow: false});
    for (let k = 0; k < 7; k++) {
      const x = -1.35 + k * .45, z = (k % 2) * .4 - .2;
      part(g, 'cyl', '#3f9a3a', [x, 1.5, z], [.05, .8, .05]);
      part(g, 'sphere', ['#ff4d6d', '#ffd23f', '#ff8fd1', '#ffffff'][k % 4], [x, 2, z], [.24, .34, .24]);
    }
  },
  lamp(g) {
    base(g, 1.6);
    part(g, 'cyl', '#43506f', [0, 2, 0], [.14, 4, .14]);
    part(g, 'sphere', '#fff1a0', [0, 4.2, 0], .45, [0, 0, 0], {glow: .9});
    (g.userData.glow ||= []).push([0, 4.2, 0]);
    starTop(g, 4.95, '#ffd23f', .35);
  },
  picnic(g) {
    base(g, 2.6);
    part(g, 'box', '#ff5d6c', [0, .42, 0], [3.4, .08, 2.6], [0, .1, 0], {receive: true, shadow: false});
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) part(g, 'box', '#ffffff', [-1.27 + i * .85, .47, -.85 + j * .85], [.8, .02, .8], [0, .1, 0], {shadow: false});
    part(g, 'cyl', '#c98a4a', [.6, .8, -.3], [.6, .7, .45]);
    part(g, 'arch', '#a8642e', [.6, 1.1, -.3], [.55, .55, .5]);
    for (const [x, z] of [[-.8, .4], [-.4, .7], [-1, .9]]) part(g, 'sphere', '#ff3048', [x, .7, z], .25, [0, 0, 0], {shine: true});
  },
  arch(g) {
    base(g, 2.4);
    const a = part(g, 'arch', '#5fbf4a', [0, .3, 0], [1.9, 2.6, 1.6]);
    const R = rng(5);
    for (let k = 0; k < 14; k++) {
      const t = k / 13 * Math.PI;
      flower(g, Math.cos(t) * 1.9, .3 + Math.sin(t) * 2.6, .3, ['#ff7aa8', '#ffffff', '#ffd23f'][k % 3], .32);
    }
  },
  fountain(g) {
    const y = base(g, 2.8);
    part(g, 'cyl', '#d6e6ef', [0, y + .45, 0], [2.4, .9, 2.1]);
    part(g, 'cyl', '#58c8e8', [0, y + .88, 0], [2.1, .06, 1.8], [0, 0, 0], {glow: .25});
    part(g, 'cyl', '#d6e6ef', [0, y + 1.3, 0], [.4, 1.6, .4]);
    part(g, 'cyl', '#d6e6ef', [0, y + 2.05, 0], [1.1, .3, 1]);
    const duck = group(g, [0, y + 2.2, 0]);
    part(duck, 'sphere', '#ffd93b', [0, .45, 0], [.65, .5, .55]);
    part(duck, 'sphere', '#ffd93b', [0, 1.05, .35], .4);
    part(duck, 'sphere', '#ff9a22', [0, .98, .75], [.22, .1, .2]);
    eye(duck, -.15, 1.15, .66, .07); eye(duck, .15, 1.15, .66, .07);
    bobber(g, duck, .1, 2.2);
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2;
      part(g, 'sphere', '#b8f0ff', [Math.cos(a) * 1, y + 1.7, Math.sin(a) * .9], [.12, .35, .12], [0, 0, 0], {glow: .5, opacity: .8, shadow: false});
    }
  },
  swing(g) {
    base(g, 2.4);
    for (const d of [-1, 1]) {
      part(g, 'box', WOOD, [d * 1.5, 1.6, -.4], [.2, 3.3, .2], [-.15, 0, 0]);
      part(g, 'box', WOOD, [d * 1.5, 1.6, .4], [.2, 3.3, .2], [.15, 0, 0]);
    }
    part(g, 'cyl', DARK, [0, 3.2, 0], [.12, 3.3, .12], [0, 0, Math.PI / 2]);
    const seat = group(g, [0, 3.2, 0]);
    for (const d of [-1, 1]) part(seat, 'cyl', '#efe0c4', [d * .55, -1.1, 0], [.03, 2.2, .03]);
    part(seat, 'box', '#ff7aa8', [0, -2.25, 0], [1.4, .16, .6]);
    for (let k = 0; k < 4; k++) flower(seat, -.6 + k * .4, -2.1, 0, ['#ffffff', '#ffd23f'][k % 2], .2);
    (g.userData.swing ||= []).push(seat);
  },
  blossom(g) { base(g, 2.6); tree(g, {canopy: '#ffa8c8', light: '#ffc4da', trunk: '#8a5433', seed: 9}); },
  tree(g) {
    base(g, 3, '#b9e870');
    tree(g, {canopy: '#4fc45a', light: '#7ee06a', fruit: '#ffd84a', size: 1.35, seed: 13});
    (g.userData.glow ||= []).push([0, 4, 0]);
  },
  bunny(g) {
    base(g, 2);
    part(g, 'cyl', '#d9774a', [0, .9, 0], [1.2, 1.3, 1.1]);
    part(g, 'torus', '#e88a5a', [0, 1.55, 0], [1.2, 1.1, 1], [Math.PI / 2, 0, 0], {shadow: false});
    const b = animal('bunny', .55); b.position.y = .9; g.add(b);
  },
  balloons(g) {
    base(g, 1.8);
    part(g, 'box', '#8a5a3a', [0, .5, 0], [.6, .5, .6]);
    const colors = ['#ff4d6d', '#ffd23f', '#4fb6ff', '#7ee06a', '#c48bff'];
    colors.forEach((c, k) => {
      const a = k / colors.length * Math.PI * 2, x = Math.cos(a) * .9, z = Math.sin(a) * .7, h = 4.5 + (k % 2) * .7;
      const b = group(g, [x, h, z]);
      part(b, 'sphere', c, [0, 0, 0], [.7, .85, .7], [0, 0, 0], {shine: true});
      part(g, 'cyl', '#ffffff', [x / 2, (h + .7) / 2, z / 2], [.02, h - .7, .02], [z * .1, 0, -x * .1], {shadow: false});
      bobber(g, b, .2, 1.2 + k * .2);
    });
  },
  wheel(g) {
    base(g, 3);
    for (const d of [-1, 1]) for (const z of [-.5, .5]) part(g, 'box', '#e94f6a', [d * 1.1, 2.4, z], [.25, 4.8, .25], [0, 0, d * .25]);
    const w = group(g, [0, 4.4, 0]);
    part(w, 'torus', '#ffffff', [0, 0, 0], [3, 3, 1.2], [0, 0, 0]);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      part(w, 'cyl', '#ffd23f', [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0], [.07, 3, .07], [0, 0, a + Math.PI / 2], {shadow: false});
      const cab = group(w, [Math.cos(a) * 3, Math.sin(a) * 3, 0]);
      part(cab, 'box', ['#ff4d6d', '#4fb6ff', '#7ee06a', '#ffd23f'][k % 4], [0, -.4, 0], [.8, .7, .7]);
      (g.userData.cabins ||= []).push(cab);
    }
    part(w, 'star', '#ffd23f', [0, 0, .3], .5, [0, 0, 0], {glow: .3});
    spinner(g, w, 'z', .25);
  },
  rainbow(g) {
    base(g, 3, '#c6f0ff', '#9fd8f0');
    ['#ff5b5b', '#ff9a3c', '#ffd93b', '#6fd06a', '#4fb6ff', '#9b7bff'].forEach((c, k) => part(g, 'arch', c, [0, .3, 0], [2.9 - k * .32, 3.6 - k * .32, .9], [0, 0, 0]));
    for (const d of [-1, 1]) for (const [x, y, r] of [[2.6, .7, .8], [3.2, .5, .6], [2.1, .5, .6]]) part(g, 'sphere', '#ffffff', [d * x, y, .3], r);
  },
  feast(g) {
    base(g, 2.8);
    part(g, 'box', WOOD, [0, 1, 0], [4, .25, 2]);
    part(g, 'box', '#ffffff', [0, 1.15, 0], [4.2, .08, 2.2], [0, 0, 0], {shadow: false});
    for (const d of [-1, 1]) for (const z of [-.7, .7]) part(g, 'box', DARK, [d * 1.7, .5, z], [.18, 1, .18]);
    part(g, 'cyl', '#fff8f0', [0, 1.55, 0], [.6, .7, .6]);
    part(g, 'sphere', '#ff3048', [0, 2, 0], .22);
    for (const [x, c] of [[-1.4, '#ffb03b'], [1.4, '#7ee06a'], [-.9, '#ff5d78'], [.9, '#c48bff']]) part(g, 'sphere', c, [x, 1.4, (x > 0 ? .3 : -.3)], .35, [0, 0, 0], {shine: true});
  },
  pavilion(g) {
    const y = base(g, 3.1, '#e8c79a', '#b98a55');
    part(g, 'cyl8', '#d9a066', [0, y + .2, 0], [2.8, .4, 2.5]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; part(g, 'cyl', '#e24a3c', [Math.cos(a) * 2.3, y + 1.7, Math.sin(a) * 2], [.15, 3, .15]); }
    part(g, 'cone8', '#ff8a3d', [0, y + 4, 0], [3.4, 1.8, 3]);
    part(g, 'cone8', '#ffd23f', [0, y + 3.25, 0], [3.45, .3, 3.05], [0, 0, 0], {shadow: false});
    part(g, 'cyl', '#e24a3c', [0, y + .9, 0], [.9, 1, .9]);
    part(g, 'cyl', '#fff1d6', [0, y + 1.42, 0], [.85, .05, .85], [0, 0, 0], {shadow: false});
    starTop(g, y + 5.2, '#ffd23f', .4);
  },
  harbour(g) {
    base(g, 3, '#7fd3e8', '#d8a866');
    for (let i = 0; i < 6; i++) part(g, 'box', i % 2 ? '#c98a4a' : '#b97a3e', [-2 + i * .8, .55, -.6], [.75, .2, 2.6]);
    for (const x of [-2.2, 2.2]) part(g, 'cyl', DARK, [x, .5, .7], [.15, 1.2, .15]);
    const boat = group(g, [.4, .55, 1.4]);
    part(boat, 'sphere', '#ff6b5c', [0, 0, 0], [1.8, .55, .8]);
    part(boat, 'box', '#ffffff', [0, .3, 0], [3, .12, 1.2], [0, 0, 0], {shadow: false});
    part(boat, 'cyl', DARK, [0, 1.6, 0], [.07, 2.6, .07]);
    part(boat, 'cone', '#4fb6ff', [.5, 1.7, 0], [.85, 2.2, .1], [0, 0, 0]);
    bobber(g, boat, .1, 1.3);
  },
  vineyard(g) {
    base(g, 3);
    for (const x of [-1, 1]) for (const z of [-1, 1]) part(g, 'box', WOOD, [x * .9, 2, z * .8], [.25, 4, .25]);
    part(g, 'box', '#d9a066', [0, 3.2, 0], [2.4, .3, 2.2]);
    part(g, 'pyramid', '#8d55d0', [0, 4.4, 0], [2.1, 1.6, 1.9], [0, Math.PI / 4, 0]);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) {
      const x = -2.4 + k * 1.2, z = 1.7 + r * .6 - 1.2 * (1 - r);
      part(g, 'sphere', LEAF, [x, .9, z], [.5, .5, .3]);
      for (let j = 0; j < 3; j++) part(g, 'ball', '#7a3fc4', [x + (j - 1) * .15, .65 - j * .12, z + .25], .16, [0, 0, 0], {shadow: false});
    }
  },
  starhouse(g) {
    DECO.pavilion(g);
    g.traverse(o => { if (o.isMesh && o.material.color?.getHexString() === 'ff8a3d') o.material = mat('#4f62d8'); });
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2;
      part(g, 'sphere', '#fff1a0', [Math.cos(a) * 2.6, 3.2, Math.sin(a) * 2.3], .25, [0, 0, 0], {glow: .9, shadow: false});
    }
  }
};

// ------------------------------------------------------------------ street props and chapter icons
const PROPS = {
  cottage: g => cottage(g, {roof: '#e8664b'}),
  cottage2: g => cottage(g, {roof: '#3aa8b5', wall: '#fff8ea', w: 4, d: 3.2}),
  tower(g) {
    part(g, 'box', '#fff1dc', [0, 2.6, 0], [3, 5.2, 2.8]);
    part(g, 'box', '#e7cfa6', [0, .25, 0], [3.3, .5, 3.1], [0, 0, 0], {shadow: false});
    door(g, 0, 0, 1.45, 1, 1.8, '#3a77c4');
    const face = group(g, [0, 4, 1.45]);
    part(face, 'cyl', '#ffffff', [0, 0, 0], [1, .2, 1], [Math.PI / 2, 0, 0]);
    part(face, 'torus', '#ffd23f', [0, 0, .08], [1, 1, .4], [0, 0, 0], {shadow: false});
    const hand = part(face, 'box', '#3b2820', [0, .3, .16], [.1, .6, .05], [0, 0, 0], {shadow: false});
    part(face, 'box', '#3b2820', [.22, 0, .16], [.45, .1, .05], [0, 0, 0], {shadow: false});
    part(g, 'pyramid', '#3567b8', [0, 6.5, 0], [2.6, 2.6, 2.4], [0, Math.PI / 4, 0]);
    starTop(g, 8.2, '#ffd23f', .5);
  },
  mill(g) {
    part(g, new THREE.CylinderGeometry(1.1, 1.6, 1, 16), '#fff1dc', [0, 2.2, 0], [1, 4.4, 1]);
    part(g, 'cone', '#e8664b', [0, 5, 0], [1.5, 1.4, 1.5]);
    door(g, 0, 0, 1.55, .9, 1.5, '#3aa8b5');
    windowPane(g, 0, 3, 1.3, .55, .55);
    const blades = group(g, [0, 4, 1.4]);
    for (let k = 0; k < 4; k++) {
      const b = group(blades, [0, 0, 0], [0, 0, k * Math.PI / 2]);
      part(b, 'box', '#c98a4a', [0, 1.6, 0], [.18, 3.2, .1]);
      part(b, 'box', '#fff8f0', [.35, 1.9, 0], [.6, 2.4, .06]);
    }
    part(blades, 'sphere', '#ffd23f', [0, 0, .1], .3);
    spinner(g, blades, 'z', .6);
  },
  gazebo(g) {
    part(g, 'cyl8', '#f0d2a0', [0, .2, 0], [2.4, .4, 2.2]);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .5; part(g, 'cyl', '#ffffff', [Math.cos(a) * 1.9, 1.6, Math.sin(a) * 1.7], [.12, 2.8, .12]); }
    part(g, 'hemi', '#a77be0', [0, 3, 0], [2.5, 1.7, 2.3]);
    part(g, 'sphere', '#ffd23f', [0, 4.8, 0], .3, [0, 0, 0], {shine: true});
  },
  bakeryCart(g) {
    part(g, 'box', '#ffd9a0', [0, 1, 0], [2.6, 1, 1.4]);
    for (const d of [-1, 1]) part(g, 'cyl', '#e8664b', [d * .9, .5, .75], [.5, .14, .5], [Math.PI / 2, 0, 0]);
    for (const d of [-1, 1]) part(g, 'cyl', DARK, [d * 1.1, 2, 0], [.07, 2, .07]);
    awning(g, 2.8, 3, -.3, ['#ff5d78', '#ffffff'], 1.4);
    for (let k = 0; k < 3; k++) part(g, 'capsule', '#d98a3a', [-.7 + k * .7, 1.65, .1], [.4, .5, .4], [0, 0, Math.PI / 2]);
  },
  jetty(g) {
    for (let i = 0; i < 5; i++) part(g, 'box', i % 2 ? '#c98a4a' : '#b97a3e', [-2 + i * 1, .35, 0], [.95, .16, 2.2]);
    for (const x of [-2.4, 2.4]) for (const z of [-1, 1]) part(g, 'cyl', DARK, [x, .2, z], [.14, 1, .14]);
    const boat = group(g, [.6, .2, 1.8]);
    part(boat, 'sphere', '#ffffff', [0, 0, 0], [1.4, .45, .6]);
    part(boat, 'cyl', DARK, [0, 1.3, 0], [.06, 2.2, .06]);
    part(boat, 'cone', '#ff6b5c', [.4, 1.4, 0], [.7, 1.8, .08]);
    bobber(g, boat, .08, 1.2);
  },
  fountain(g) {
    part(g, 'cyl8', '#d9cfc2', [0, .3, 0], [2.6, .6, 2.4]);
    part(g, 'cyl', STONE, [0, 1, 0], [1.6, 1.4, 1.6]);
    part(g, 'cyl', '#58c8e8', [0, 1.72, 0], [1.3, .05, 1.3], [0, 0, 0], {glow: .25});
    for (const d of [-1, 1]) part(g, 'cyl', '#2f8a8c', [d * 1.4, 2.6, 0], [.16, 3, .16]);
    roofOn(g, 3.8, 3, 2, 4, '#30b3b0');
    starTop(g, 5.5, '#ffd23f', .55, true);
    for (const d of [-1, 1]) bush(g, d * 2.1, .3, 1, .5, LEAF, '#ff7aa8', 3 + d);
  },
  stonegate(g) {
    for (const d of [-1, 1]) part(g, 'box', '#b8b0a4', [d * 1.6, 2, 0], [1, 4, 1.2]);
    part(g, 'arch', '#a69d90', [0, 3.6, 0], [1.6, 1.3, 2.6]);
    part(g, 'box', '#c9c1b6', [0, 5, 0], [4.4, .5, 1.4]);
    bush(g, -2.4, 0, .6, .7, LEAF, '#ffffff', 6);
  },
  shell(g) {
    for (let k = 0; k < 7; k++) {
      const a = (k - 3) * .32;
      part(g, 'capsule', k % 2 ? '#ffc4d6' : '#ffadc6', [Math.sin(a) * 1.6, 1.8 + Math.cos(a) * .4, -.2], [.6, 3, .5], [0, 0, -a]);
    }
    part(g, 'sphere', '#fff0f4', [0, .5, .6], [1.6, .5, .8]);
    part(g, 'sphere', '#f8f8ff', [0, .9, .9], .35, [0, 0, 0], {shine: true, glow: .2});
  },
  parasol(g) {
    part(g, 'cyl', '#ffffff', [0, 1.6, 0], [.08, 3.2, .08]);
    const n = 10;
    for (let i = 0; i < n; i++) {
      const piece = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1, 2, 1, false, i * Math.PI * 2 / n, Math.PI * 2 / n), mat(i % 2 ? '#ffffff' : '#ff9a3c'));
      piece.position.y = 3.3; piece.castShadow = true; g.add(piece);
    }
    part(g, 'cyl', '#ffffff', [0, .8, 0], [.9, .1, .9]);
    part(g, 'cyl', '#ffffff', [0, .4, 0], [.1, .8, .1]);
  },
  apple(g) {
    part(g, 'sphere', '#ff4040', [0, 2, 0], [2.2, 2, 2.1], [0, 0, 0], {shine: true});
    part(g, 'cyl', '#7b4a2b', [0, 4.1, 0], [.15, .8, .15], [0, 0, .2]);
    part(g, 'sphere', LEAF, [.6, 4.2, 0], [.7, .2, .4], [0, 0, -.4]);
    door(g, 0, 0, 2, .9, 1.5, '#ffe0a0');
    windowPane(g, -.9, 2.4, 1.85, .5, .5);
  },
  oven(g) {
    part(g, 'hemi', '#d98a5a', [0, 0, 0], [2, 2.3, 1.9]);
    part(g, 'box', '#3b2018', [0, .8, 1.7], [1.1, 1.2, .3], [0, 0, 0], {shadow: false});
    part(g, 'sphere', '#ff8a2e', [0, .6, 1.6], [.4, .25, .1], [0, 0, 0], {glow: .9, shadow: false});
    part(g, 'cyl', '#b86a44', [.9, 2.6, -.3], [.3, 1.2, .3]);
  },
  beacon(g) {
    for (let k = 0; k < 4; k++) {
      part(g, new THREE.CylinderGeometry(1.01 - k * .14, 1.15 - k * .14, 1, 18), k % 2 ? '#ffffff' : '#ff4d5a', [0, .9 + k * 1.6, 0], [1, 1.6, 1]);
    }
    part(g, 'cyl', '#fff1a0', [0, 7.4, 0], [.6, 1, .6], [0, 0, 0], {glow: .9});
    part(g, 'cone', '#3567b8', [0, 8.3, 0], [.85, .9, .85]);
    (g.userData.glow ||= []).push([0, 7.4, 0]);
  },
  oak: g => tree(g, {seed: 21}),
  pine(g) {
    part(g, 'cyl', '#8a5433', [0, .8, 0], [.3, 1.6, .3]);
    for (let k = 0; k < 3; k++) part(g, 'cone', k % 2 ? '#3f9a4a' : '#2f8a45', [0, 2 + k * 1.1, 0], [1.9 - k * .45, 1.9, 1.9 - k * .45]);
  },
  blossom: g => tree(g, {canopy: '#ffa8c8', light: '#ffc4da', trunk: '#8a5433', seed: 22})
};

// A family home: a cottage in the family's colours with a little name flag.
const HOME_ROOFS = ['#ff8fb8', '#d9733e', '#ffcf3b', '#ff9a3c', '#4a4a58', '#c98853', '#ff6a2c', '#8f9ee0'];
export function home(i) {
  const g = new THREE.Group();
  base(g, 2.8);
  cottage(g, {roof: HOME_ROOFS[i % HOME_ROOFS.length], w: 4.6, d: 3.4, h: 2.7, y: .33});
  for (const d of [-1, 1]) bush(g, d * 2.4, .3, 1.5, .45, LEAF, ['#ff7aa8', '#ffffff'][(i + d) & 1], i * 3 + d);
  return g;
}
export function building(id, lv = 1) {
  const g = new THREE.Group(), make = SHOP[id] || DECO[id];
  if (make) make(g, lv);
  else cottage(g);
  return g;
}
export function prop(kind) {
  const g = new THREE.Group();
  (PROPS[kind] || PROPS.cottage)(g);
  return g;
}
export {tree, fenceRun, flower, bush};
