// Dream and the neighbours as round toy animals. Each model is a group with
// named parts the animator moves: body, head, feet [l, r], arms [l, r],
// wings (Dream and the owl) and an optional held prop.
import {THREE, part, group, eye} from './toy.js';

// Residents in HavenData.FOLK order, then the four guides.
export const FOLK_KINDS = ['bunny', 'bear', 'chick', 'cat', 'panda', 'puppy', 'fox', 'koala'];
export const GUIDE_KINDS = ['sheep', 'otter', 'squirrel', 'owl'];

const SPECIES = {
  bunny: {fur: '#fbf4f0', belly: '#ffffff', inner: '#f8a9c0', cloth: '#f7a2c6', ears: 'long', bow: '#ff5c7d', feet: '#fbe6ea'},
  bear: {fur: '#b97442', belly: '#f2cf9f', muzzle: '#f3d6ae', ears: 'round', scarf: '#e8433e', feet: '#9b5c31'},
  chick: {fur: '#ffd93b', belly: '#ffe874', ears: 'none', beak: '#ff9a22', tuft: '#ffcb1f', collar: '#3fb0d8', feet: '#ff9a22'},
  cat: {fur: '#f2a35b', belly: '#fff3e2', muzzle: '#fff4e4', ears: 'pointy', inner: '#ffb6a6', stripes: '#d97632', tail: 'thin', collar: '#2bb6a8', feet: '#fff3e2'},
  panda: {fur: '#fbfbf6', belly: '#ffffff', ears: 'round', earColor: '#2b2a33', patches: '#2b2a33', limbs: '#2b2a33', scarf: '#5ec45b', sprout: true, feet: '#2b2a33'},
  puppy: {fur: '#f8efe2', belly: '#ffffff', muzzle: '#fffaf2', ears: 'floppy', earColor: '#b76c3a', patch: '#c98853', collar: '#f2c53d', feet: '#f1e3cf'},
  fox: {fur: '#ea6a2c', belly: '#fff5ea', muzzle: '#fff5ea', ears: 'pointy', inner: '#3d2721', tail: 'bushy', scarf: '#3fb7b0', feet: '#4a2c22'},
  koala: {fur: '#98a7d9', belly: '#d9e0f7', ears: 'fluffy', inner: '#f6b4c8', nose: '#38334f', scarf: '#9b6fd0', flower: true, feet: '#7f8ec4'},
  sheep: {fur: '#ffffff', face: '#f6e6d0', ears: 'sheep', wool: true, scarf: '#f2c12e', staff: true, feet: '#5d4a3f'},
  otter: {fur: '#8e5b36', belly: '#e8c8a1', muzzle: '#ecd0ae', ears: 'tiny', hat: 'sailor', shirt: true, feet: '#6e4427'},
  squirrel: {fur: '#d6773a', belly: '#fff0dc', muzzle: '#fff1df', ears: 'pointy', inner: '#f5b38c', tail: 'curl', hat: 'chef', scarf: '#e8433e', feet: '#b85f2b'},
  owl: {fur: '#7e6cc7', belly: '#cfc6f2', ears: 'tufts', glasses: true, wings: true, lantern: true, beak: '#ffb22e', feet: '#ffb22e'}
};

function ears(head, s) {
  const c = s.earColor || s.fur;
  switch (s.ears) {
    case 'long':
      for (const d of [-1, 1]) {
        const e = group(head, [d * .48, 1.05, -.1], [0, 0, -d * .16]);
        part(e, 'capsule', c, [0, .55, 0], [.62, 1.25, .45]);
        part(e, 'capsule', s.inner, [0, .6, .17], [.34, .95, .2], [0, 0, 0], {shadow: false});
      }
      part(head, 'heart', s.bow, [.62, 1.1, .35], .32, [0, 0, -.3]);
      break;
    case 'round':
      for (const d of [-1, 1]) {
        part(head, 'sphere', c, [d * .88, .9, -.1], [.42, .42, .3]);
        if (!s.earColor) part(head, 'sphere', s.muzzle || s.belly, [d * .88, .9, .05], [.24, .24, .16], [0, 0, 0], {shadow: false});
      }
      break;
    case 'pointy':
      for (const d of [-1, 1]) {
        part(head, 'cone', c, [d * .68, 1.08, -.05], [.42, .8, .3], [0, 0, -d * .32]);
        part(head, 'cone', s.inner, [d * .66, 1.04, .1], [.24, .52, .12], [0, 0, -d * .32], {shadow: false});
      }
      break;
    case 'floppy':
      for (const d of [-1, 1]) part(head, 'sphere', c, [d * 1.12, .25, 0], [.36, .78, .32], [0, 0, d * .35]);
      break;
    case 'fluffy':
      for (const d of [-1, 1]) {
        part(head, 'sphere', c, [d * 1.08, .72, -.1], [.6, .62, .36]);
        part(head, 'sphere', s.inner, [d * 1.1, .72, .14], [.36, .38, .16], [0, 0, 0], {shadow: false});
      }
      break;
    case 'sheep':
      for (const d of [-1, 1]) part(head, 'sphere', s.face, [d * 1.05, .3, 0], [.42, .22, .26], [0, 0, d * .3]);
      break;
    case 'tiny':
      for (const d of [-1, 1]) part(head, 'sphere', s.fur, [d * .82, .85, -.1], [.22, .22, .16]);
      break;
    case 'tufts':
      for (const d of [-1, 1]) part(head, 'cone', s.fur, [d * .7, 1.08, -.05], [.3, .6, .24], [0, 0, -d * .5]);
      break;
  }
}

function face(head, s) {
  eye(head, -.4, .2, 1.0, .23);
  eye(head, .4, .2, 1.0, .23);
  for (const d of [-1, 1]) part(head, 'sphere', '#ff9db3', [d * .64, -.1, .93], [.2, .13, .08], [0, d * .45, 0], {shadow: false});
  if (s.patches) for (const d of [-1, 1]) part(head, 'sphere', s.patches, [d * .42, .1, .9], [.3, .36, .18], [0, 0, d * .5], {shadow: false});
  if (s.patch) part(head, 'sphere', s.patch, [.42, .2, .88], [.36, .34, .2], [0, .4, 0], {shadow: false});
  if (s.beak) {
    part(head, 'cone', s.beak, [0, -.12, 1.18], [.22, .34, .2], [Math.PI / 2, 0, 0]);
    return;
  }
  if (s.muzzle) part(head, 'sphere', s.muzzle, [0, -.28, .92], [.48, .34, .3], [0, 0, 0], {shadow: false});
  part(head, 'sphere', s.nose || '#3b2820', [0, -.16, 1.18], [.14, .1, .08], [0, 0, 0], {shine: true, shadow: false});
  part(head, 'sphere', '#c4433f', [0, -.42, 1.1], [.12, .08, .05], [0, 0, 0], {shadow: false});
  if (s.stripes) for (const k of [-1, 0, 1]) part(head, 'capsule', s.stripes, [k * .22, .82, .78], [.1, .28, .08], [-.5, 0, k * .2], {shadow: false});
}

function extras(root, body, head, s) {
  if (s.scarf) {
    part(body, 'torus', s.scarf, [0, .5, 0], [.82, .82, .95], [Math.PI / 2, 0, 0]);
    part(body, 'capsule', s.scarf, [.45, .2, .72], [.26, .46, .14], [.3, 0, .5]);
  }
  if (s.collar) {
    part(body, 'torus', s.collar, [0, .55, 0], [.76, .76, .86], [Math.PI / 2, 0, 0]);
    part(body, 'sphere', '#ffd23f', [0, .3, .82], .17, [0, 0, 0], {shine: true});
  }
  if (s.cloth) part(body, 'sphere', s.cloth, [0, -.2, 0], [1.05, .72, .95]);
  if (s.shirt) for (let k = 0; k < 3; k++) part(body, 'torus', k % 2 ? '#ffffff' : '#244a8c', [0, -.3 + k * .32, 0], [.9 - Math.abs(k - 1) * .06, .9, .9], [Math.PI / 2, 0, 0], {shadow: false});
  if (s.tuft) for (const [x, r] of [[-.15, .3], [.12, .36], [.3, .24]]) part(head, 'cone', s.tuft, [x, 1.25, -.05], [.16, .45, .16], [0, 0, r - .25]);
  if (s.sprout) {
    part(head, 'cyl', '#4f9b3a', [0, 1.3, 0], [.05, .4, .05]);
    for (const d of [-1, 1]) part(head, 'sphere', '#7ccf55', [d * .2, 1.5, 0], [.22, .1, .14], [0, 0, d * .5]);
  }
  if (s.flower) {
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 2 / 5;
      part(head, 'sphere', '#ffffff', [.9 + Math.cos(a) * .17, 1.05 + Math.sin(a) * .17, .2], [.12, .12, .06], [0, 0, 0], {shadow: false});
    }
    part(head, 'sphere', '#ffd23f', [.9, 1.05, .25], .09, [0, 0, 0], {shadow: false});
  }
  if (s.hat === 'sailor') {
    part(head, 'cyl', '#ffffff', [0, 1.05, -.05], [.95, .32, .95], [-.15, 0, 0]);
    part(head, 'cyl', '#21417a', [0, .92, -.02], [.98, .12, .98], [-.15, 0, 0]);
    part(head, 'cyl', '#1b2d55', [0, .95, .72], [.55, .06, .35], [.1, 0, 0]);
    part(head, 'sphere', '#ffd23f', [0, 1.06, .9], .1, [0, 0, 0], {shine: true});
  }
  if (s.hat === 'chef') {
    part(head, 'cyl', '#ffffff', [0, 1.05, -.05], [.7, .35, .7], [-.1, 0, 0]);
    for (const [x, z] of [[-.35, 0], [.35, 0], [0, .25], [0, -.3]]) part(head, 'sphere', '#ffffff', [x, 1.45, z - .05], .45);
  }
  if (s.glasses) for (const d of [-1, 1]) part(head, 'torus', '#e9b236', [d * .42, .12, 1.1], [.3, .3, .3], [0, 0, 0], {shine: true, shadow: false});
  if (s.wool) {
    const r = [[0, 1.0, .3], [-.6, .9, .2], [.6, .9, .2], [-.8, .4, 0], [.8, .4, 0], [0, .3, .7], [-.5, -.2, .5], [.5, -.2, .5], [0, 1.0, -.6], [-.7, .8, -.4], [.7, .8, -.4]];
    for (const [x, y, z] of r) part(body, 'sphere', '#ffffff', [x, y - .1, z], .55);
    for (const [x, z] of [[-.5, .2], [.5, .2], [0, .55], [-.35, -.4], [.35, -.4], [0, -.2]]) part(head, 'sphere', '#ffffff', [x, .95, z], .42);
  }
  if (s.staff) {
    const st = group(root, [1.25, 0, .3]);
    part(st, 'cyl', '#8a5530', [0, 1.6, 0], [.09, 3.2, .09]);
    part(st, 'arch', '#8a5530', [-.32, 3.2, 0], [.33, .33, .45], [0, 0, 0]);
  }
  if (s.lantern) {
    const l = group(root, [-1.2, 1.2, .5]);
    part(l, 'cyl', '#7a4a2a', [0, 0, 0], [.32, .1, .32]);
    part(l, 'cyl', '#ffe27a', [0, -.38, 0], [.26, .6, .26], [0, 0, 0], {glow: .9, opacity: .92});
    part(l, 'cone', '#7a4a2a', [0, .18, 0], [.34, .24, .34]);
    root.userData.light = l;
  }
}

function tail(body, s) {
  if (s.tail === 'thin') part(body, 'capsule', s.fur, [.3, -.1, -.95], [.22, 1.2, .22], [-.8, 0, .4]);
  else if (s.tail === 'bushy') {
    part(body, 'sphere', s.fur, [.4, .1, -1.05], [.55, .9, .5], [-.7, 0, .4]);
    part(body, 'sphere', '#ffffff', [.62, .72, -1.38], [.3, .38, .3]);
  } else if (s.tail === 'curl') {
    part(body, 'sphere', s.fur, [0, .3, -1.05], [.7, 1.1, .55], [-.3, 0, 0]);
    part(body, 'sphere', s.fur, [0, 1.25, -.75], [.55, .5, .45]);
  } else if (s.ears === 'long') part(body, 'sphere', '#ffffff', [0, -.2, -.95], .3);
  else if (s.ears === 'round' || s.ears === 'fluffy') part(body, 'sphere', s.fur, [0, -.3, -.9], .22);
}

// A resident about 4.2 units tall.
export function animal(kind, scale = 1) {
  const s = SPECIES[kind] || SPECIES.bear;
  const root = new THREE.Group(), rig = group(root);
  const body = group(rig, [0, 1.25, 0]);
  part(body, 'sphere', s.fur, [0, 0, 0], [1, 1.02, .9]);
  if (s.belly) part(body, 'sphere', s.belly, [0, -.12, .5], [.66, .66, .5], [0, 0, 0], {shadow: false});
  // Heads tip back a little so faces meet the high camera.
  const head = group(rig, [0, 2.95, .1], [-.3, 0, 0]);
  part(head, 'sphere', s.face || s.fur, [0, 0, 0], [1.24, 1.12, 1.1]);
  ears(head, s); face(head, s); tail(body, s);
  const feet = [-1, 1].map(d => { const f = group(rig, [d * .45, .28, .15]); part(f, 'sphere', s.feet || s.fur, [0, 0, 0], [.36, .28, .44]); return f; });
  const arms = [-1, 1].map(d => {
    const a = group(body, [d * .92, .3, .1], [0, 0, d * .5]);
    part(a, 'capsule', s.limbs || s.fur, [0, -.35, 0], [.36, .55, .36]);
    return a;
  });
  let wings = null;
  if (s.wings) wings = arms;
  extras(root, body, head, s);
  root.scale.setScalar(scale);
  root.userData = {...root.userData, rig, body, head, feet, arms, wings, kind, height: 4.3 * scale};
  return root;
}

// Dream: a fluffy white head with a little crest, a round brown body,
// stubby wings and sunny yellow feet. About 5 units tall.
export function dream() {
  const root = new THREE.Group(), rig = group(root);
  const body = group(rig, [0, 1.35, 0]);
  part(body, 'sphere', '#8d4f2a', [0, 0, 0], [1.08, 1.05, .95]);
  part(body, 'sphere', '#b06a3a', [0, -.12, .5], [.7, .7, .5], [0, 0, 0], {shadow: false});
  const head = group(rig, [0, 3.15, .1], [-.3, 0, 0]);
  part(head, 'sphere', '#fbfaf6', [0, 0, 0], [1.38, 1.24, 1.22]);
  for (const [x, y, z, r] of [[-1.1, -.15, -.05, .48], [1.1, -.15, -.05, .48]]) part(head, 'sphere', '#ffffff', [x, y, z], r);
  for (const [x, r, h] of [[-.22, .35, .55], [.1, -.1, .7], [.34, -.5, .5]]) part(head, 'cone', '#ffffff', [x, 1.25, -.1], [.2, h, .2], [0, 0, r]);
  eye(head, -.46, .24, 1.1, .25);
  eye(head, .46, .24, 1.1, .25);
  for (const d of [-1, 1]) part(head, 'sphere', '#ff9db3', [d * .72, -.08, 1.02], [.22, .14, .08], [0, d * .45, 0], {shadow: false});
  // An eagle's hooked beak: a short yellow wedge that curls down at the tip,
  // and a little open smile under it.
  const beak = group(head, [0, -.06, 1.12], [.35, 0, 0]);
  part(beak, 'sphere', '#ffc12e', [0, .02, .12], [.3, .24, .26], [0, 0, 0], {shine: true});
  part(beak, 'cone', '#ffc12e', [0, .02, .3], [.25, .42, .2], [Math.PI / 2, 0, 0], {shine: true});
  part(beak, 'cone', '#f0a312', [0, -.1, .46], [.12, .3, .1], [Math.PI * 1.08, 0, 0], {shine: true});
  part(beak, 'sphere', '#e8941a', [0, -.2, .2], [.2, .07, .2], [0, 0, 0], {shadow: false});
  part(beak, 'sphere', '#c4433f', [0, -.16, .22], [.13, .05, .12], [0, 0, 0], {shadow: false});
  const wings = [-1, 1].map(d => {
    const w = group(body, [d * 1.0, .25, -.05], [0, 0, d * .35]);
    part(w, 'sphere', '#7c4322', [d * .18, -.25, 0], [.32, .72, .55]);
    return w;
  });
  const feet = [-1, 1].map(d => { const f = group(rig, [d * .48, .26, .2]); part(f, 'sphere', '#ffbd2e', [0, 0, 0], [.42, .26, .5], [0, 0, 0], {shine: true}); return f; });
  root.userData = {rig, body, head, feet, arms: wings, wings, kind: 'dream', height: 5};
  return root;
}

// For neighbours: fold the body and the head into the rig so the baked
// model costs a few draw calls. Arms and feet keep swinging on their own.
export function slim(model) {
  const u = model.userData, rig = u.rig, keep = new Set([...(u.arms || []), ...(u.feet || [])]);
  model.updateMatrixWorld(true);
  const moving = n => { for (let p = n; p && p !== rig; p = p.parent) if (keep.has(p)) return true; return false; };
  for (const g of [u.body, u.head]) {
    if (!g) continue;
    const meshes = [];
    g.traverse(n => { if (n.isMesh && !moving(n)) meshes.push(n); });
    for (const m of meshes) rig.attach(m);
    for (const k of keep) if (k.parent && k.parent !== rig && !keep.has(k.parent)) rig.attach(k);
    g.removeFromParent();
  }
  u.body = u.head = null;
  return model;
}

// A sparrow for the square: tiny and quick.
export function sparrow(pale) {
  const root = new THREE.Group(), rig = group(root);
  part(rig, 'sphere', pale ? '#d9e2f3' : '#e69d49', [0, .55, 0], [.5, .42, .62]);
  part(rig, 'sphere', pale ? '#ffffff' : '#fff1cf', [0, .5, .22], [.36, .3, .4], [0, 0, 0], {shadow: false});
  part(rig, 'sphere', pale ? '#d9e2f3' : '#e69d49', [0, .95, .3], .32);
  part(rig, 'cone', '#f38328', [0, .95, .66], [.1, .22, .1], [Math.PI / 2, 0, 0]);
  eye(rig, -.13, 1.02, .55, .06); eye(rig, .13, 1.02, .55, .06);
  part(rig, 'sphere', pale ? '#9bb0d3' : '#904830', [0, .62, -.5], [.22, .1, .4], [.4, 0, 0]);
  root.userData = {rig, kind: 'bird', height: 1.3};
  return root;
}

// Walk and idle motion. t in seconds, speed 0..1.
export function animate(model, t, speed, phase = 0) {
  const u = model.userData;
  if (!u.rig) return;
  const step = t * 9 + phase, bounce = Math.abs(Math.sin(step));
  if (speed > .05) {
    u.rig.position.y = bounce * .32 * speed;
    u.rig.rotation.z = Math.sin(step) * .07 * speed;
    u.body?.scale.set(1 + (1 - bounce) * .05, 1 - (1 - bounce) * .06, 1);
    u.feet?.forEach((f, i) => { f.position.y = .28 + Math.max(0, Math.sin(step + i * Math.PI)) * .35 * speed; });
    u.arms?.forEach((a, i) => { a.rotation.x = Math.sin(step + i * Math.PI) * .6 * speed; });
  } else {
    const breathe = Math.sin(t * 2.2 + phase);
    u.rig.position.y = 0;
    u.rig.rotation.z *= .8;
    if (u.body) u.body.scale.set(1 + breathe * .015, 1 + breathe * .025, 1);
    else u.rig.scale.set(1 + breathe * .012, 1 + breathe * .02, 1);
    if (u.head) u.head.rotation.z = Math.sin(t * .9 + phase) * .05;
    u.feet?.forEach(f => { f.position.y = .28; });
    u.arms?.forEach((a, i) => { a.rotation.x *= .85; });
  }
  if (u.wings && u.kind === 'dream') u.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (-.35 - (speed > .05 ? Math.abs(Math.sin(step * 1.5)) * .5 : Math.sin(t * 3) * .05)); });
}
