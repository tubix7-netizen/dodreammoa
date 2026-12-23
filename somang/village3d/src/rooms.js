// The rooms behind the doors of the village: toy furniture in a doll's house
// whose front wall is taken away. rooms.mjs bakes every room to a picture
// (../art/room-*.webp) and writes where one can walk to ../house-plans.js.
// A room is 10 wide unless it says `w` (x), 8 deep (z, the door is at +z) and
// 4.7 high. Its shell may be round, glazed, split by a wall, or have raised
// floors with steps, a nook in the back wall, and stairs to a room above.
import {part, group, rng, THREE} from './toy.js';

const WOOD = '#d9935a', DARK = '#a8643a', PALE = '#f6d9ae', CREAM = '#fff4de', LEAF = '#5fbf5a';
const HUES = ['#ff7f9f', '#ffb13d', '#6cc7f2', '#8bd36a', '#b48cf2', '#ffd95a', '#ff9d6c'];
const box = (g, c, x, y, z, w, h, d, r, o) => part(g, 'box', c, [x, y + h / 2, z], [w, h, d], r, o);
const cyl = (g, c, x, y, z, r, h, o) => part(g, 'cyl', c, [x, y + h / 2, z], [r, h, r], [0, 0, 0], o);
const ball = (g, c, x, y, z, r, o) => part(g, 'sphere', c, [x, y, z], r, [0, 0, 0], o);

const big = new THREE.CylinderGeometry(1, 1, 1, 56);
// ---------------------------------------------------------------- furniture
const F = {
  bed(g, c = '#ff9db5', d = '#fff') {
    box(g, WOOD, 0, .15, 0, 2.5, .5, 3.7); box(g, DARK, 0, .1, -1.8, 2.7, 1.9, .3); box(g, DARK, 0, .1, 1.8, 2.7, .95, .28);
    ball(g, '#ffe08a', -1.3, 2, -1.8, .2); ball(g, '#ffe08a', 1.3, 2, -1.8, .2);
    box(g, '#fffaf0', 0, .55, 0, 2.3, .42, 3.4); box(g, c, 0, .72, .55, 2.42, .42, 2.3); box(g, d, 0, .84, -.5, 2.44, .34, .42);
    box(g, '#fff', 0, .9, -1.2, 1.6, .38, .75);
    for (const [x, z] of [[-.6, .3], [.55, .55], [-.35, 1.15], [.7, 1.3]]) part(g, 'heart', d, [x, 1.16, z], [.17, .17, .1], [-Math.PI / 2, 0, 0]);
  },
  table(g, c = WOOD, cloth = '#ffd0da') {
    cyl(g, c, 0, 0, 0, .22, 1); cyl(g, DARK, 0, 0, 0, .7, .14); part(g, big, c, [0, 1.04, 0], [1.35, .18, 1.35]); part(g, big, cloth, [0, 1.12, 0], [1.14, .08, 1.14]);
    F.tea(group(g, [0, 1.16, 0]));
  },
  tea(g) {
    ball(g, '#fff', 0, .25, -.1, .3); part(g, 'torus', '#fff', [.32, .27, -.1], [.14, .14, .14]); ball(g, '#ff7f9f', 0, .56, -.1, .08);
    for (const x of [-.6, .6]) { cyl(g, '#fff', x, 0, .25, .24, .05); cyl(g, x < 0 ? '#9fe0ff' : '#ffc0d2', x, .04, .25, .15, .2); }
  },
  stool(g, c = '#ff9db5') { cyl(g, WOOD, 0, 0, 0, .34, .5); part(g, 'sphere', c, [0, .6, 0], [.5, .2, .5]); },
  chair(g, c = '#8fd3ff') { box(g, WOOD, 0, .1, 0, .95, .6, .9); box(g, c, 0, .62, .03, .95, .22, .9); box(g, WOOD, 0, .5, -.42, 1, 1.25, .18); part(g, 'heart', c, [0, 1.35, -.3], [.24, .24, .16]); },
  sofa(g, c = '#8fd3ff') {
    box(g, c, 0, .12, 0, 3, .65, 1.2); box(g, c, 0, .5, -.5, 3, 1.05, .45); for (const x of [-1.45, 1.45]) box(g, c, x, .12, .05, .45, 1.05, 1.25);
    box(g, '#fff6da', -.62, .72, .08, 1.12, .22, .9); box(g, '#fff6da', .62, .72, .08, 1.12, .22, .9); part(g, 'heart', '#ff7f9f', [.75, 1.2, -.15], [.34, .34, .3], [-.3, 0, .15]);
  },
  shelf(g, seed = 1, c = WOOD, h = 3) {
    const r = rng(seed); box(g, c, 0, 0, -.12, 2.1, h, .5); box(g, '#8f5733', 0, .16, .05, 1.8, h - .3, .3);
    const n = Math.round((h - .3) / .85);
    for (let i = 0; i < n; i++) {
      const y = .2 + i * (h - .35) / n; box(g, c, 0, y - .1, .14, 1.95, .13, .55);
      let x = -.75;
      while (x < .72) {
        const k = r(), w = .15 + r() * .1;
        if (k < .7) { box(g, HUES[Math.floor(r() * 7)], x, y + .03, .18, w, .44 + r() * .14, .34); x += w + .03; }
        else if (k < .85) { ball(g, HUES[Math.floor(r() * 7)], x + .1, y + .2, .2, .17); x += .42; }
        else { cyl(g, '#fff', x + .12, y + .03, .2, .14, .2); ball(g, LEAF, x + .12, y + .38, .2, .2); x += .46; }
      }
    }
    box(g, c, 0, h - .1, -.05, 2.25, .18, .68);
  },
  drawers(g, c = '#ffd59a', k = '#ff7f9f') {
    box(g, c, 0, .12, 0, 1.9, 1.5, .9); for (let i = 0; i < 2; i++) { box(g, CREAM, 0, .26 + i * .68, .42, 1.6, .55, .12); ball(g, k, 0, .55 + i * .68, .52, .1); }
    box(g, WOOD, 0, 1.56, 0, 2.05, .16, 1.02);
  },
  vase(g, c = '#8fd3ff', f = '#ff7f9f') {
    part(g, 'sphere', c, [0, .28, 0], [.26, .3, .26]); cyl(g, c, 0, .45, 0, .14, .2);
    for (const [x, y, z] of [[0, 1.05, 0], [-.26, .9, .08], [.27, .92, .04]]) { part(g, 'cyl8', LEAF, [x * .6, y - .25, z], [.03, .5, .03], [0, 0, -x * 1.2]); F.flower(group(g, [x, y, z + .06]), f, .17); }
  },
  flower(g, c = '#ff7f9f', r = .2) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; ball(g, c, Math.cos(a) * r, Math.sin(a) * r, 0, r * .68); } ball(g, '#ffd95a', 0, 0, r * .45, r * .58); },
  plant(g, c = '#ff9d6c', f) {
    cyl(g, c, 0, 0, 0, .42, .62); cyl(g, c, 0, .5, 0, .5, .16); cyl(g, '#7c4b2c', 0, .62, 0, .4, .06);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; part(g, 'sphere', i % 2 ? LEAF : '#7dd06b', [Math.cos(a) * .32, 1.05 + (i % 3) * .2, Math.sin(a) * .28], [.34, .5, .3], [Math.sin(a) * .5, 0, -Math.cos(a) * .55]); }
    ball(g, '#8bdc76', 0, 1.35, 0, .42);
    if (f) for (const [x, y, z] of [[.3, 1.45, .3], [-.35, 1.2, .35], [.02, 1.75, .25]]) F.flower(group(g, [x, y, z]), f, .13);
  },
  lamp(g, c = '#ffd95a') { cyl(g, DARK, 0, 0, 0, .4, .12); cyl(g, WOOD, 0, .1, 0, .07, 2.3); part(g, 'cone', c, [0, 2.6, 0], [.62, .8, .62], [0, 0, 0], {glow: .35}); ball(g, '#fff6c0', 0, 2.2, 0, .2, {glow: .9, shadow: false}); },
  hearth(g, c = '#e8937a') {
    box(g, c, 0, 0, 0, 2.7, 2.4, 1); box(g, '#5b3028', 0, .1, .4, 1.5, 1.45, .4); box(g, WOOD, 0, 2.3, .08, 3, .24, 1.25); box(g, c, 0, 2.5, -.15, 1.7, 2.2, .7);
    const r = rng(4); for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1; box(g, i % 3 ? '#f3aa90' : '#d47a63', side * (.98 + r() * .12), .1 + Math.floor(i / 2) * .27, .5, .42, .2, .1); }
    part(g, 'cyl8', DARK, [-.15, .28, .62], [.14, 1, .14], [0, 0, 1.45]); part(g, 'cyl8', WOOD, [.1, .36, .7], [.13, .9, .13], [0, .4, 1.7]);
    for (const [x, h, k] of [[-.3, .5, '#ff8a2e'], [.05, .8, '#ffb52e'], [.36, .5, '#ff8a2e'], [.05, .45, '#fff0a0']]) part(g, 'cone', k, [x, .42 + h / 2, .64 + (k === '#fff0a0' ? .12 : 0)], [.21, h, .16], [0, 0, 0], {glow: .85, shadow: false});
    for (const [x, k] of [[-1, 0], [1, 2]]) F.jar(group(g, [x, 2.54, .2]), HUES[k]);
  },
  jar(g, c = '#ff7f9f') { cyl(g, '#fff8ea', 0, 0, 0, .22, .4); cyl(g, c, 0, .08, 0, .235, .2); cyl(g, WOOD, 0, .38, 0, .2, .12); },
  oven(g, c = '#ff8f86') {
    part(g, 'sphere', c, [0, 1.2, 0], [1.45, 1.6, 1.05]); box(g, '#f7cfae', 0, 0, 0, 3, .95, 1.6); box(g, '#5b3028', 0, .95, .78, 1.35, .9, .5); part(g, 'arch', '#f7cfae', [0, 1.35, 1.02], [.74, .74, .7]);
    for (const x of [-.32, .05, .36]) part(g, 'cone', '#ffa52e', [x, 1.3, .95], [.18, .55, .1], [0, 0, 0], {glow: .9, shadow: false});
    cyl(g, c, .55, 2.4, -.2, .28, 1.5); cyl(g, '#f7cfae', .55, 3.8, -.2, .36, .18);
    for (const x of [-1, 1]) F.bread(group(g, [x, .95, .55]));
  },
  bread(g, c = '#e9a04e') { part(g, 'sphere', c, [0, .16, 0], [.32, .2, .22]); for (const x of [-.14, 0, .14]) part(g, 'box', '#fbdca4', [x, .33, .02], [.05, .05, .24], [0, .5, 0]); },
  counter(g, c = '#ff9db5', kind = 'bread', w = 3.6) {
    box(g, c, 0, 0, 0, w, 1.15, 1.1); box(g, CREAM, 0, 1.08, 0, w + .25, .18, 1.35);
    for (let i = 0; i < 4; i++) box(g, i % 2 ? '#fff' : c, -w / 2 + w / 8 + i * w / 4, .12, .54, w / 4 - .08, .86, .1);
    part(g, 'heart', '#ffd95a', [0, .62, .66], [.26, .26, .16]);
    for (let i = 0; i < 4; i++) {
      const h = group(g, [-w / 2 + .5 + i * (w - 1) / 3, 1.26, .05]);
      if (kind === 'bread') { cyl(h, '#fff', 0, 0, 0, .38, .06); i % 2 ? F.cake(group(h, [0, .06, 0])) : F.bread(group(h, [0, .06, 0])); }
      else if (kind === 'juice') { cyl(h, '#ffffff', 0, 0, 0, .2, .56, {opacity: .55}); cyl(h, ['#9b6bf0', '#ff9d3d', '#ff6f8f', '#7fd05a'][i], 0, .03, 0, .17, .4); part(h, 'cyl8', '#ff7f9f', [.08, .66, 0], [.03, .5, .03], [0, 0, -.25]); }
      else if (kind === 'flower') { cyl(h, '#fff', 0, 0, 0, .22, .3); ball(h, LEAF, 0, .42, 0, .28); F.flower(group(h, [0, .56, .2]), HUES[i], .14); }
      else if (kind === 'post') { i === 1 ? F.scale(h) : F.letter(group(h, [0, .1 + i * .02, 0], [-1.2, 0, .1 * i])); }
      else part(h, 'star', '#ffd95a', [0, .32, 0], [.26, .26, .26], [0, 0, 0], {glow: .3});
    }
  },
  cake(g, c = '#ff9db5') { cyl(g, '#fff3dc', 0, 0, 0, .3, .2); cyl(g, c, 0, .18, 0, .31, .1); ball(g, '#ff4f6d', 0, .36, 0, .11); },
  scale(g) { box(g, '#6cc7f2', 0, 0, 0, .5, .22, .45); cyl(g, '#ffd95a', 0, .3, 0, .34, .06); },
  letter(g, c = '#fffdf6') { box(g, c, 0, 0, 0, .7, .46, .08); part(g, 'heart', '#ff5d7f', [0, .24, .07], [.1, .1, .06]); },
  display(g, c = '#ffc2d1') {
    box(g, c, 0, 0, 0, 2.3, .6, .9); for (let i = 0; i < 3; i++) box(g, WOOD, 0, .6 + i * .78, -.2 - i * .02, 2.2, .1, .75); for (const x of [-1.08, 1.08]) box(g, c, x, .4, -.22, .12, 2.6, .75);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const h = group(g, [-.7 + k * .7, .7 + i * .78, -.12]); (i + k) % 2 ? F.cake(h, HUES[(i + k) % 7]) : F.bread(h); }
    box(g, c, 0, 2.95, -.2, 2.5, .22, .95);
  },
  barrel(g, c = '#8d5bd8') {
    part(g, 'cyl', WOOD, [0, .75, 0], [.72, 1.5, .72]); part(g, 'sphere', WOOD, [0, .75, 0], [.82, .95, .82]); for (const y of [.35, 1.15]) part(g, 'cyl', '#8a5a3a', [0, y, 0], [.81, .1, .81]);
    const r = rng(9); for (let i = 0; i < 13; i++) { const a = i * 2.4, q = .15 + .45 * Math.sqrt(i / 13); ball(g, i % 4 ? c : '#a87bea', Math.cos(a) * q, 1.6 + (.5 - q) * .5 + r() * .06, Math.sin(a) * q, .2, {shine: true}); } part(g, 'sphere', LEAF, [.2, 2.02, 0], [.3, .08, .2], [0, .4, .3]);
  },
  press(g) { F.barrel(g); for (const x of [-.95, .95]) box(g, DARK, x, 0, 0, .22, 3, .3); box(g, DARK, 0, 2.85, 0, 2.3, .28, .4); cyl(g, '#ffd95a', 0, 2.1, 0, .1, 1.2); part(g, 'cyl8', '#ff9d6c', [0, 3.3, 0], [.08, 1.5, .08], [0, 0, 1.57]); },
  nest(g) { cyl(g, '#d9a45e', 0, 0, 0, 1.45, .45); part(g, 'torus', '#e8b96f', [0, .55, 0], [1.3, 1.3, 1.1], [Math.PI / 2, 0, 0]); part(g, 'sphere', '#fff6da', [0, .5, 0], [1.15, .28, 1.15]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; F.flower(group(g, [Math.cos(a) * 1.42, .62, Math.sin(a) * 1.42], [-.7, 0, 0]), HUES[i % 7], .15); } },
  basket(g, c = '#ff7f9f') { cyl(g, '#e0a860', 0, 0, 0, .5, .5); part(g, 'torus', '#c98b45', [0, .52, 0], [.5, .5, .4], [Math.PI / 2, 0, 0]); part(g, 'arch', '#c98b45', [0, .55, 0], [.45, .6, .3]); for (const [x, z, k] of [[-.2, .12, c], [.2, .15, '#ffd95a'], [0, -.18, '#8bd36a']]) ball(g, k, x, .62, z, .22); part(g, 'heart', '#ff5d7f', [0, .3, .5], [.16, .16, .1]); },
  mails(g) { box(g, '#4d8fe0', 0, 0, -.1, 2.7, 3.1, .5); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const x = -1 + k * .665, y = .2 + i * .7; box(g, '#dff0ff', x, y, .16, .56, .56, .14); if ((i * 3 + k) % 4) box(g, ['#fff', '#ffd0da', '#fff0b0'][(i + k) % 3], x + .05, y + .06, .25, .38, .28 + (i + k) % 2 * .1, .08, [0, 0, .12 * ((k % 3) - 1)]); } box(g, '#ffd95a', 0, 3.02, 0, 2.9, .22, .72); F.letter(group(g, [0, 3.3, .1])); for (const s of [-1, 1]) part(g, 'sphere', '#fff', [s * .62, 3.62, .05], [.36, .16, .1], [0, 0, s * .5]); },
  yarn(g) { ball(g, '#ff7f9f', 0, .42, 0, .42); part(g, 'ring', '#ffb1c4', [0, .42, 0], .42, [.5, .3, 0]); part(g, 'ring', '#ffb1c4', [0, .42, 0], .42, [1.4, .3, 0]); ball(g, '#6cc7f2', .7, .3, .2, .3); part(g, 'ring', '#b5e6ff', [.7, .3, .2], .3, [1, .6, 0]); },
  cattree(g) { box(g, '#e9b98a', 0, 0, 0, 1.7, .22, 1.4); for (const [x, h] of [[-.45, 2.6], [.5, 1.4]]) { cyl(g, '#f6dfb8', x, .2, 0, .17, h); } part(g, 'sphere', '#ff9db5', [-.45, 2.9, 0], [.72, .2, .62]); part(g, 'sphere', '#8fd3ff', [.5, 1.7, 0], [.62, .18, .56]); cyl(g, '#ffd95a', .5, .98, .55, .02, .7); ball(g, '#ff5d7f', .5, .95, .55, .15); },
  mill(g) { part(g, 'cyl', '#f1c98f', [0, 1.05, 0], [.72, 2.1, .72]); part(g, 'cone', '#4d8fe0', [0, 2.6, 0], [.92, 1.1, .92]); box(g, '#3aa886', 0, 0, .62, .5, .9, .2); const v = group(g, [0, 2.05, .85], [0, 0, .5]); for (let i = 0; i < 4; i++) { const a = group(v, [0, 0, 0], [0, 0, i * 1.571]); box(a, i % 2 ? '#fff' : '#8fe0d2', 0, .15, 0, .36, 1, .06); } ball(v, '#ffd95a', 0, 0, .1, .17); },
  bamboo(g) { cyl(g, '#e9edf2', 0, 0, 0, .55, .6); for (const [x, z, h] of [[-.22, .05, 2.8], [.18, -.12, 3.3], [.1, .2, 2.3]]) { for (let y = 0; y < h; y += .55) cyl(g, y % 1.1 < .5 ? '#7fcf66' : '#6cbf56', x, .5 + y, z, .12, .5); for (const [dx, y] of [[.3, h], [-.3, h - .5], [.28, h - 1]]) part(g, 'sphere', LEAF, [x + dx, y, z + .1], [.34, .1, .12], [0, 0, dx * 1.6]); } },
  cookies(g) { cyl(g, '#ffffff', 0, 0, 0, .62, 1.3, {opacity: .4}); const r = rng(5); for (let i = 0; i < 12; i++) { const h = group(g, [(r() - .5) * .62, .16 + i * .085, (r() - .5) * .62], [r(), r(), r()]); cyl(h, '#e0a052', 0, 0, 0, .26, .1); for (const [x, z] of [[.1, .05], [-.1, .1], [0, -.12]]) ball(h, '#6b3b22', x, .11, z, .05); } cyl(g, '#ff7f9f', 0, 1.28, 0, .56, .2); ball(g, '#ffd95a', 0, 1.58, 0, .16); },
  candy(g, c = '#ff7f9f') { cyl(g, '#fff', 0, 0, 0, .1, 2.1); part(g, 'cyl', c, [0, 2.4, 0], [.72, .26, .72], [Math.PI / 2, 0, 0]); for (let i = 0; i < 7; i++) { const a = i * .9; ball(g, '#fff', Math.cos(a) * (.1 + i * .08), 2.4 + Math.sin(a) * (.1 + i * .08), .16, .1); } cyl(g, '#8bd36a', 0, 0, 0, .45, .18); },
  moonlamp(g) { cyl(g, '#4a5fc0', 0, 0, 0, .55, .18); part(g, 'arch', '#4a5fc0', [.1, 1.5, 0], [1, 1.5, .5], [0, 0, -.2]); part(g, 'cyl8', '#4a5fc0', [-.82, .85, 0], [.13, 1.5, .13]); part(g, 'star', '#ffd95a', [1.02, 1.05, .1], .42, [0, 0, .2], {glow: .6}); },
  scope(g) { for (const a of [0, 2.09, 4.19]) part(g, 'cyl8', WOOD, [Math.sin(a) * .42, .8, Math.cos(a) * .42], [.08, 1.75, .08], [Math.cos(a) * -.5, 0, Math.sin(a) * .5]); const t = group(g, [0, 1.75, 0], [.85, .6, 0]); part(t, 'cyl', '#4d6fe0', [0, .55, 0], [.36, 1.9, .36]); part(t, 'cyl', '#ffd95a', [0, 1.5, 0], [.44, .26, .44]); part(t, 'cyl', '#ffd95a', [0, -.42, 0], [.26, .3, .26]); part(t, 'cyl', '#c8f0ff', [0, 1.65, 0], [.34, .06, .34], [0, 0, 0], {glow: .3}); },
  globe(g) { cyl(g, WOOD, 0, 0, 0, .4, .16); part(g, 'ring', '#ffd95a', [0, .95, 0], .74, [0, .5, .4]); ball(g, '#6cc7f2', 0, .95, 0, .62); for (const [x, y, z] of [[.2, 1.2, .45], [-.3, .85, .45], [.35, .7, .32]]) part(g, 'sphere', '#8bd36a', [x, y, z], [.24, .18, .16]); },
  hammock(g) { for (const x of [-1.6, 1.6]) { cyl(g, '#a8683c', x, 0, 0, .2, 2.5); for (const [dx, y, r] of [[0, 2.9, .72], [.4, 2.55, .45], [-.42, 2.6, .45]]) ball(g, dx ? '#7dd06b' : LEAF, x + dx, y, 0, r); } for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; box(g, i % 2 ? '#fff' : '#ff7f9f', u * 1.32, .75 + u * u * .75, 0, .36, .14, 1.05, [0, 0, u * .85]); } },
  piano(g, c = '#ff9db5') { box(g, c, 0, 0, -.2, 2.7, 2.1, .8); box(g, c, 0, .75, .4, 2.7, .28, .75); for (let i = 0; i < 13; i++) box(g, '#fffdf6', -1.14 + i * .19, 1, .48, .17, .1, .56); for (const i of [0, 1, 3, 4, 5, 7, 8, 10, 11]) box(g, '#4a3340', -1.04 + i * .19, 1.07, .36, .1, .1, .32); box(g, CREAM, 0, 1.32, .16, 1.1, .7, .08, [-.18, 0, 0]); for (const x of [-1.1, 1.1]) cyl(g, WOOD, x, 0, .55, .1, .78); box(g, '#ffd95a', 0, 2.05, -.2, 2.85, .16, .95); },
  loom(g) { for (const x of [-1.05, 1.05]) box(g, WOOD, x, 0, 0, .22, 2.8, .5); box(g, WOOD, 0, 2.6, 0, 2.5, .22, .5); box(g, WOOD, 0, .5, 0, 2.4, .2, .5); for (let i = 0; i < 9; i++) box(g, HUES[i % 7], 0, .75 + i * .19, .06, 1.8, .17, .1); },
  kitchen(g, c = '#8fdcc8') { box(g, c, 0, 0, 0, 3.4, 1.15, 1.05); box(g, CREAM, 0, 1.08, 0, 3.55, .18, 1.2); for (const x of [-1.15, 0, 1.15]) { box(g, '#fff', x, .16, .5, .95, .78, .1); ball(g, '#ffb13d', x + .32, .6, .6, .07); } cyl(g, '#ff7f6e', -1, 1.24, .05, .42, .42); cyl(g, '#ffb09f', -1, 1.62, .05, .45, .1); ball(g, '#fff', -1, 1.78, .05, .09); box(g, '#cfeaf5', .8, 1.2, 0, 1.1, .1, .8); part(g, 'arch', '#b9c6d6', [.8, 1.55, -.3], [.24, .36, .24], [0, 1.57, 0]); for (let i = 0; i < 3; i++) F.jar(group(g, [-.25 + i * .02, 1.26, -.25 + i * .28], [0, 0, 0]), HUES[i + 2]); },
  crates(g, c = '#ff9d3d') { for (const [x, y, z] of [[-.62, 0, 0], [.62, 0, 0], [0, .78, -.05]]) { box(g, WOOD, x, y, z, 1.15, .72, .95); box(g, PALE, x, y + .22, z + .46, 1.02, .16, .08); for (let i = 0; i < 6; i++) ball(g, i % 3 ? c : '#ffcf5a', x - .32 + (i % 3) * .32, y + .75, z - .2 + Math.floor(i / 3) * .4, .19, {shine: true}); } },
  buckets(g) { for (const [x, z, k] of [[-.75, 0, 0], [0, .3, 4], [.75, 0, 5]]) { const h = group(g, [x, 0, z]); cyl(h, '#cfe3f0', 0, 0, 0, .4, .72); cyl(h, '#fff', 0, .66, 0, .44, .1); for (const [a, y] of [[0, 1.2], [1.3, 1.05], [2.6, 1.12], [3.9, 1], [5.1, 1.08]]) { ball(h, LEAF, Math.cos(a) * .22, y - .24, Math.sin(a) * .2, .2); F.flower(group(h, [Math.cos(a) * .26, y, Math.sin(a) * .22 + .1], [-.4, 0, 0]), HUES[k], .13); } } },
  parcels(g) { for (const [x, y, z, w, k] of [[-.5, 0, 0, 1.1, 1], [.62, 0, .1, .9, 0], [-.4, 1.02, 0, .8, 2]]) { box(g, '#e8b478', x, y, z, w, w * .92, w * .9); box(g, HUES[k], x, y + .02, z, w * .22, w * .93, w * .93); box(g, HUES[k], x, y + w * .4, z, w * 1.02, w * .16, w * .92); } },
  flour(g) { for (const [x, z, s] of [[-.5, 0, 1], [.5, .1, .85]]) { part(g, 'sphere', '#fff6e2', [x, .55 * s, z], [.52 * s, .62 * s, .42 * s]); part(g, 'sphere', '#fff6e2', [x, 1.15 * s, z], [.3 * s, .16 * s, .26 * s]); part(g, 'cyl', '#ff9d6c', [x, 1.02 * s, z], [.22 * s, .08, .2 * s]); part(g, 'heart', '#ffb13d', [x, .55 * s, z + .42 * s], [.15, .15, .06]); } },
  stairs(g) { for (let i = 0; i < 7; i++) { box(g, i % 2 ? '#e8b27a' : WOOD, 0, 0, 1.5 - i * .5, 1.7, .38 * (i + 1), .52, [0, 0, 0], {receive: true}); box(g, '#ff9db5', 0, .38 * (i + 1) - .02, 1.5 - i * .5, .95, .06, .5); } for (const x of [-.92, .92]) { cyl(g, DARK, x, 0, 1.7, .1, 1.4); ball(g, '#ffd95a', x, 1.5, 1.7, .17); part(g, 'cyl8', DARK, [x, 2.55, .1], [.08, 4.1, .08], [-.94, 0, 0]); } },
  pond(g) { part(g, big, '#cfd6dd', [0, .1, 0], [2.05, .22, 1.35]); part(g, big, '#6fcdf0', [0, .17, 0], [1.8, .14, 1.14], [0, 0, 0], {shine: true}); part(g, big, '#a5e6fa', [-.3, .2, -.1], [1.1, .12, .6]); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; part(g, 'sphere', i % 3 ? '#e4e8ec' : '#b9c3cc', [Math.cos(a) * 1.95, .2, Math.sin(a) * 1.28], [.3, .2, .24]); } for (const [x, z] of [[-.8, .3], [.9, -.35]]) { part(g, 'cyl', LEAF, [x, .27, z], [.36, .05, .3]); F.flower(group(g, [x, .42, z], [-1, 0, 0]), '#ff9db5', .13); } for (const [x, z, k] of [[.25, .35, '#ff8a4c'], [-.1, -.4, '#fff']]) { part(g, 'sphere', k, [x, .27, z], [.24, .07, .1]); part(g, 'cone', k, [x + .27, .27, z], [.1, .16, .05], [0, 0, 1.57]); } },
  rail(g, w = 4) { box(g, WOOD, 0, .85, 0, w, .14, .16); for (let i = 0; i <= Math.round(w / .6); i++) { const x = -w / 2 + i * w / Math.round(w / .6); cyl(g, i % 2 ? '#fff' : WOOD, x, 0, 0, .07, .9); } for (const x of [-w / 2, w / 2]) { cyl(g, DARK, x, 0, 0, .12, 1.1); ball(g, '#ffd95a', x, 1.18, 0, .16); } },
  tree(g) { cyl(g, '#a8683c', 0, 0, 0, .42, 2.3); for (const [x, y, z, r] of [[0, 3, 0, 1.15], [-.85, 2.6, .2, .75], [.85, 2.7, .1, .8], [.1, 2.5, .7, .7]]) ball(g, y > 2.9 ? '#8bdc76' : LEAF, x, y, z, r); for (const [x, y, z] of [[-.7, 2.6, .9], [.6, 2.9, .85], [0, 3.4, 1], [1.2, 2.4, .6]]) ball(g, '#ff6f6f', x, y, z, .17, {shine: true}); },
  seesaw(g) { part(g, 'cone', '#ffd95a', [0, .35, 0], [.5, .7, .5]); box(g, '#ff9db5', 0, .62, 0, 3.2, .14, .6, [0, 0, .18]); },
  round(g, c = '#ffb27c') { part(g, 'torus', c, [0, .45, 0], [1.25, 1.25, 1.5], [Math.PI / 2, 0, 0]); part(g, big, '#fff6da', [0, .42, 0], [1.05, .3, 1.05]); part(g, 'heart', '#ff7f9f', [.4, .85, -.4], [.3, .3, .25], [-.5, 0, .2]); },
  drum(g) { part(g, 'cyl', '#ff6f6f', [0, .5, 0], [.6, .85, .6]); for (const y of [.12, .92]) part(g, 'cyl', '#ffd95a', [0, y, 0], [.66, .14, .66]); cyl(g, '#fffaf0', 0, .95, 0, .58, .08); }
};
// ------------------------------------------------------------------- walls
const W = {
  window(g, sky = '#a8e4ff', c = '#fff') {
    box(g, c, 0, 0, 0, 2.2, 2, .2); box(g, sky, 0, .16, .06, 1.86, 1.68, .16, [0, 0, 0], {glow: .35}); part(g, 'sphere', '#ffffff', [-.35, .7, .15], [.36, .16, .03], [0, 0, 0], {glow: .4, shadow: false}); part(g, 'sphere', '#ffffff', [.4, 1.25, .15], [.3, .13, .03], [0, 0, 0], {glow: .4, shadow: false});
    box(g, c, 0, .1, .14, .1, 1.8, .1); box(g, c, 0, .95, .14, 1.9, .1, .1); box(g, WOOD, 0, -.18, .22, 2.5, .2, .6);
    for (const s of [-1, 1]) { part(g, 'sphere', '#ffb3c6', [s * 1.02, 1.25, .26], [.32, .95, .14], [0, 0, s * .16]); } box(g, WOOD, 0, 2.05, .2, 2.9, .13, .13);
  },
  night(g) { W.window(g, '#3b4fa8', '#ffe08a'); for (const [x, y, s] of [[-.4, 1.45, .16], [.45, .55, .12], [.5, 1.5, .1]]) part(g, 'star', '#ffe26a', [x, y, .16], s, [0, 0, 0], {glow: .8, shadow: false}); },
  frame(g, c = '#ffd95a', kind = 0) { box(g, c, 0, 0, 0, 1.05, 1.05, .16); box(g, '#fffaf0', 0, .12, .06, .8, .8, .12); if (kind === 0) part(g, 'heart', '#ff5d7f', [0, .52, .16], [.24, .24, .1]); else if (kind === 1) F.flower(group(g, [0, .52, .16]), '#8fd3ff', .15); else part(g, 'star', '#ffb13d', [0, .52, .16], [.24, .24, .12]); },
  clock(g) { part(g, 'cyl', '#ff9d6c', [0, .6, 0], [.62, .18, .62], [Math.PI / 2, 0, 0]); part(g, 'cyl', '#fffdf6', [0, .6, .08], [.5, .1, .5], [Math.PI / 2, 0, 0]); box(g, '#6b4030', 0, .6, .16, .07, .36, .05); part(g, 'box', '#6b4030', [.14, .6, .16], [.28, .07, .05]); },
  cross(g) { box(g, WOOD, 0, 0, 0, .2, 1.15, .16); box(g, WOOD, 0, .66, 0, .74, .2, .16); part(g, 'heart', '#ff7f9f', [0, .77, .12], [.11, .11, .08]); },
  flags(g, w = 9) { for (let i = 0; i < 15; i++) { const u = (i - 7) / 7; part(g, 'cone8', HUES[i % 7], [u * w / 2, u * u * .55 - .25, 0], [.24, .48, .05], [Math.PI, 0, 0]); } },
  lights(g, w = 9) { for (let i = 0; i < 17; i++) { const u = (i - 8) / 8; ball(g, ['#ffe98a', '#ffc0d2', '#c4f0ff'][i % 3], u * w / 2, u * u * .5 - .3 + (i % 2) * .1, 0, .14, {glow: .8, shadow: false}); } },
  board(g) { box(g, WOOD, 0, 0, 0, 1.9, 1.35, .14); box(g, '#3f7a5e', 0, .12, .05, 1.64, 1.1, .12); for (let i = 0; i < 3; i++) box(g, ['#fff', '#ffd95a', '#ffc0d2'][i], -.15 + i * .08, .9 - i * .27, .13, 1 - i * .2, .08, .03); part(g, 'heart', '#ff9db5', [.55, .4, .14], [.13, .13, .05]); },
  letters(g) { box(g, '#e6b27c', 0, 0, 0, 1.8, 1.3, .12); for (const [x, y, k, r] of [[-.5, .7, '#fff', .1], [.1, .75, '#ffd0da', -.08], [.55, .25, '#fff3b5', .12], [-.3, .15, '#d3efff', -.1]]) { box(g, k, x, y, .1, .48, .36, .04, [0, 0, r]); ball(g, '#ff5d7f', x, y + .34, .14, .05); } }
};

// ------------------------------------------------------------------- rooms
// back: [what, x, args]; left/right: [what, z, args]; mid stands free on the
// floor: [what, x, z, args]; wall: [what, x, y, args].
// split: {x, z, paint, dado, floor, open} a wall from the back to z;
// decks: [x0, z0, x1, z1, h]; steps: [x0, z0, x1, z1, h, 'z'|'x-'|'x+'];
// nook: [x0, x1]; up/down: the room above or below.
const R = (o) => ({w: 10, trim: '#fff', kind: 'plank', rug: ['#ffd0da', '#fff'], back: [], left: [], right: [], wall: [], mid: [], decks: [], steps: [], ...o});
const NEST = [WOOD, '#ffe08a'];
export const ROOMS = {
  // Every room keeps the shape and colours its house has outside (`skin`):
  // a bread cart, a grape barrel, a flower basket, a letter box, a windmill,
  // a biscuit house, a moon lamp and a hammock garden.
  home0: R({skin: 'cart', w: 12, paint: '#fff6ea', dado: '#ffb3c4', trim: '#e89a4c', floor: ['#e9b27c', '#f0c08d'], rug: ['#ff9f8f', '#fff3e2'], back: [['oven', -4.2, []], ['kitchen', -.4, ['#ffb7a0']], ['shelf', 3.6, [3, '#e08a5a', 2.6]]], wall: [['window', 1.8, 2.1]], left: [['flour', .9, []]], right: [['bed', 1, ['#ff9db5']]], mid: [['table', -.8, 1, NEST], ['basket', -4.6, 3, []]]}),
  home1: R({skin: 'barrel', w: 12.4, shell: 'round', paint: '#e0995c', dado: '#c67c42', trim: '#ffd05a', floor: ['#c98f5e', '#d49c6b'], rug: ['#a583e8', '#f3eaff'], back: [['press', -3.3, []], ['hearth', 0, ['#b795e6']], ['barrel', 3.2, []]], left: [['crates', .9, ['#9b6bf0']]], right: [['shelf', .6, [7, '#a8683c', 2.4]]], mid: [['bed', 2.7, 1.5, ['#b795f2', '#ffe9a8']], ['sofa', -1.6, .9, ['#c5a5f2']], ['basket', -3.4, 2.9, ['#9b6bf0']]]}),
  home2: R({skin: 'basket', w: 11.4, shell: 'round', paint: '#e2b06a', dado: '#c98f4a', trim: '#f0c888', floor: ['#a8dd86', '#98d178'], rug: ['#ffd95a', '#fffbe6'], back: [['buckets', -3.5, []], ['drawers', -1.5, []], ['shelf', 1.3, [12, '#e8b06a', 2.4]], ['buckets', 3.6, []]], left: [['plant', .8, ['#ff9db5', '#ff7f9f']]], right: [['plant', .9, ['#8fd3ff', '#ffd95a']]], mid: [['nest', 0, .3, []], ['basket', -3.2, 2.7, ['#ffd95a']]]}),
  home3: R({skin: 'letterbox', w: 12, decks: [[-6, -4, 2.4, -1.1, 1.3]], steps: [[2.4, -3.6, 4.7, -1.5, 1.3, 'x-']], paint: '#ff7d76', dado: '#d8404a', trim: '#ffc648', floor: ['#e6b484', '#dda673'], rugAt: [.6, 1.7], rug: ['#6fb4ee', '#fff'], back: [['cattree', -4.7, []], ['shelf', -2, [15, '#d98f5a', 2.4]], ['drawers', .9, ['#ffc894', '#4d8fe0']]], wall: [['letters', 4.6, 2.2]], left: [['mails', 1.6, []]], right: [['bed', 1.5, ['#8fcbff', '#ffe9a8']]], mid: [['rail', -2.4, -1.3, [6.6]], ['table', -.6, 1.6, [WOOD, '#bfe6ff']], ['yarn', 1.6, 3, []], ['basket', -4.6, 3.6, ['#6cc7f2']]]}),
  home4: R({skin: 'mill', w: 11, shell: 'round', up: 'home4up', paint: '#f6dcae', dado: '#c98f5a', trim: '#e8b56e', floor: ['#d8bd84', '#cfb177'], rug: ['#66bf7d', '#f1ffe6'], back: [['bamboo', -3.6, []], ['flour', -1.7, []], ['kitchen', 1.7, ['#8fdcc8']]], wall: [['window', -.8, 1.9]], left: [['drawers', .7, ['#d9c08a', '#66bf7d']]], right: [['stairs', -.7, []]], mid: [['table', -1.3, 1.2, [WOOD, '#d5f5b5']], ['basket', -3.2, 3.1, ['#8bd36a']]]}),
  home4up: R({skin: 'millcap', w: 9.6, shell: 'round', down: 'home4', paint: '#4f8ede', dado: '#3468bd', trim: '#ffd95a', floor: ['#e2ad7a', '#d9a06b'], rug: ['#6cc7f2', '#fff'], back: [], left: [['bamboo', .8, []]], right: [['shelf', .6, [27, '#c9905a', 2.2]]], mid: [['bed', 0, -.4, ['#8fd99a', '#fff']], ['round', -2, 2.1, ['#8bd36a']]]}),
  home5: R({skin: 'candy', w: 11, up: 'home5up', nook: [-2, 1.4], paint: '#ffd9de', dado: '#e8657c', floor: ['#fff0dc', '#f2b7a0'], kind: 'tile', rug: ['#e8657c', '#fff'], hang: 'lights', back: [['hearth', -3.9, ['#f0a07c']], ['cookies', 2.4, []]], wall: [['frame', 2.4, 2.3]], nookBed: ['#ff9db5', '#fff'], left: [['candy', 1.5, []]], right: [['stairs', -1.5, []]], mid: [['table', -.3, 1.3, ['#c9774a', '#fff']], ['candy', 4.6, 3.4, ['#8fd3ff']], ['basket', -4.3, 3.2, []]]}),
  home5up: R({skin: 'candy', down: 'home5', w: 11, shell: 'attic', paint: '#fff0dc', dado: '#ff9d9d', floor: ['#e2ad7a', '#d9a06b'], rug: ['#ffd95a', '#fff'], hang: 'flags', back: [['shelf', -1.4, [21, '#c9774a']], ['cookies', 1.6, []]], wall: [], left: [['drum', .8, []]], right: [['drawers', 1, ['#ffd0a0']]], mid: [['seesaw', 0, .9, []], ['yarn', 2.6, 2.6, []], ['round', -2.9, 2.6, ['#ffb27c']]]}),
  home6: R({skin: 'moon', w: 11.4, shell: 'round', decks: [[-2.6, -5, 2.6, -1.4, 1]], steps: [[-1, -1.4, 1, .1, 1, 'z']], paint: '#59689f', dado: '#38457f', trim: '#ffd95a', floor: ['#7a6bb0', '#8b7cc0'], deck: ['#5a6fc0', '#6880d0'], rugAt: [0, 1.8], rug: ['#4d6fe0', '#ffe26a'], back: [['shelf', -3.9, [33, '#5a4d99', 2.6]], ['moonlamp', 3.6, []]], wall: [['night', 0, 2.2]], left: [['globe', 1.1, []]], right: [['drawers', 1.2, ['#8b7fd0', '#ffd95a']]], mid: [['scope', -1.4, -2.7, []], ['round', 2.35, 2.6, ['#5f7fe8']], ['basket', -2.8, 2.9, ['#ffd95a']]]}),
  home7: R({skin: 'garden', w: 13, shell: 'open', paint: '#5fc774', dado: '#2f9d78', trim: '#fff', floor: ['#7fd08a', '#8bd994'], kind: 'tile', back: [], left: [['plant', 1, ['#6cc7f2', '#fff']]], right: [['bed', .9, ['#a7dcc4', '#fff']]], mid: [['hammock', 0, -4, []], ['pond', -.8, 1.7, []], ['drum', -4.2, 1.6, []], ['basket', 2.9, 3.1, ['#ff7f9f']]]}),
  bakery: R({skin: 'cake', w: 14, split: {x: -1.6, z: .4, left: true, paint: '#ffeccb', dado: '#e39a5c', floor: ['#cf9560', '#d9a26e']}, paint: '#ffdfe5', dado: '#ff8ba4', floor: ['#fff6ea', '#ffc9d3'], kind: 'tile', rugAt: [2.7, 1.6], rug: ['#ff8ba4', '#fff'], hang: 'flags', back: [['oven', -4.6, []], ['display', 1.2, []], ['display', 4.6, ['#ffd9a8']]], wall: [['window', 2.9, 2.2, ['#a8e4ff', '#d8405f']]], left: [['flour', .8, []]], right: [['plant', 1.8, ['#fff', '#ff7f9f']]], mid: [['counter', 2.8, .3, ['#ff8ba4', 'bread']], ['table', -4, 2, []], ['basket', 5.6, 3.3, []]]}),
  juice: R({skin: 'grape', w: 12, decks: [[-6, -4, -.6, -.9, .9]], steps: [[-.6, -3.4, 1, -1.4, .9, 'x-']], paint: '#e6d8ff', dado: '#8f63dc', floor: ['#fbf4ff', '#d9c2f7'], kind: 'tile', deck: ['#c98f5e', '#d49c6b'], rugAt: [1, 1.8], rug: ['#8f63dc', '#fff'], back: [['barrel', -5, []], ['press', -2.3, []], ['shelf', 3.8, [51, '#8d5fc0']]], wall: [['window', 1.4, 1.9]], left: [['crates', 1.6, ['#ff9d3d']]], right: [['crates', 1.3, ['#ff6f8f']]], mid: [['counter', .9, .9, ['#a37bec', 'juice']], ['stool', -.2, 2.5, ['#ffd95a']], ['stool', 2.1, 2.5, ['#ff9db5']], ['basket', -4.6, 3.6, ['#9b6bf0']]]}),
  florist: R({skin: 'petal', w: 13, shell: 'round', paint: '#fbe6c2', dado: '#38b08a', trim: '#1f8f70', floor: ['#fdf3dd', '#bfe8cf'], rug: ['#5cc9a2', '#fffbe6'], back: [['buckets', -3.9, []], ['tree', 0, []], ['buckets', 3.9, []]], wall: [['window', -2.2, 1.7], ['window', 2.2, 1.7]], left: [['plant', -.6, ['#ff9db5', '#ffd95a']], ['plant', 1.5, ['#ffb13d', '#b48cf2']]], right: [['plant', -.6, ['#6cc7f2', '#ff7f9f']], ['plant', 1.5, ['#ff9d6c', '#ffd95a']]], mid: [['counter', 0, .7, ['#5cc9a2', 'flower']], ['basket', 3.6, 2.9, ['#ff7f9f']]]}),
  // Sorting shelves on a long deck, the counter below.
  post: R({skin: 'wings', w: 14, decks: [[-7, -4, 7, -1.7, .8]], steps: [[-1.3, -1.7, 1.3, -.4, .8, 'z']], paint: '#d3ecff', dado: '#3f7fd6', floor: ['#f7fbff', '#bcdcf7'], kind: 'tile', deck: ['#c98f5e', '#d49c6b'], rugAt: [0, 2.4], rug: ['#3f7fd6', '#ffe26a'], back: [['mails', -5, []], ['parcels', -2.2, []], ['shelf', 2.3, [58, '#4d8fe0', 2.6]], ['mails', 5, []]], wall: [['window', -3.4, 2.5, ['#a8e4ff', '#2a55b0']]], left: [['parcels', 1.2, []]], right: [['globe', 1.2, []]], mid: [['counter', 3.4, 1, ['#5a9ae8', 'post']], ['parcels', -3.6, 1.5, []], ['basket', -5.4, 3.5, ['#6cc7f2']]]}),
  observatory: R({skin: 'dome', w: 11.8, shell: 'round', decks: [[-1.9, -6, 1.9, 1.1, .7]], steps: [[-.9, 1.1, .9, 2.1, .7, 'z']], paint: '#ffcf4a', dado: '#2c4f9e', trim: '#ff9a3c', floor: ['#6a76c4', '#7884d2'], deck: ['#ffe3a0', '#ffd986'], back: [['shelf', -3.3, [61, '#6a5cb0', 2.8]], ['globe', 1.9, []], ['moonlamp', 3.8, []]], wall: [['night', 0, 2.1]], left: [['drawers', 1, ['#8b7fd0', '#ffd95a']]], right: [['shelf', 1.1, [67, '#6a5cb0', 2.2]]], mid: [['scope', 0, -1.4, []], ['basket', -2.9, 3, ['#ffd95a']]]}),
  cosy: R({w: 11, shell: 'attic', nook: [.1, 3.4], nookBed: ['#ffb27c', '#fff3dc'], paint: '#ffe9c9', dado: '#e39a5c', floor: ['#cf9560', '#d9a26e'], rugAt: [-.6, 1.4], rug: ['#ff9d6c', '#fff3dc'], back: [['shelf', -4.5, [71, '#d9935a', 2.2]], ['hearth', -1.9, []]], wall: [['cross', -3.4, 2.8]], left: [['drawers', 1, []]], right: [['plant', .2, ['#ff9d6c', '#ff7f9f']], ['kitchen', 2.3, ['#ffc27c']]], mid: [['sofa', -1, 1.5, ['#ffb27c']], ['basket', -4.4, 3.3, []]]}),
  weave: R({w: 12, shell: 'attic', decks: [[.6, -4, 6, -.8, 1.2]], steps: [[-1.6, -3.4, .6, -1.4, 1.2, 'x+']], paint: '#ffdceb', dado: '#d978a8', floor: ['#e2ad7a', '#d9a06b'], rugAt: [-1, 1.6], rug: ['#d978a8', '#fff0f7'], hang: 'flags', back: [['loom', -4.2, []], ['bed', 4.7, ['#f0a0c8', '#fff']], ['drawers', 2.1, ['#ffc6dc', '#d978a8']]], wall: [['window', -1, 2], ['frame', 2.1, 3.3, ['#fff', 1]]], left: [['yarn', 1, []], ['lamp', 2.6, []]], right: [['shelf', 1.8, [44, '#d99ab8', 2.4]]], mid: [['rail', 3.2, -1, [4.9]], ['table', -1.4, 1.6, [WOOD, '#ffd0e4']], ['yarn', 1.6, 3, []], ['basket', 4.6, 3.6, ['#d978a8']]]}),
  music: R({w: 12, shell: 'attic', decks: [[-3.4, -4, 3.4, -1.3, .7]], steps: [[-3, -1.3, -1.2, -.3, .7, 'z'], [1.2, -1.3, 3, -.3, .7, 'z']], paint: '#d5f0f5', dado: '#4fa9bd', floor: ['#dba973', '#e8bb8a'], deck: ['#ff9db5', '#ffafc3'], rugAt: [0, 2.2], rug: ['#4fa9bd', '#fff'], back: [['piano', 0, ['#8fd0e0']], ['drum', -2.2, []]], wall: [['frame', -2.6, 2.9, ['#ff9db5', 2]], ['frame', 2.6, 2.9]], left: [['shelf', .6, [80, '#7fb8c8', 2.4]]], right: [['drawers', .7, ['#ffc27c']]], mid: [['stool', -1.4, 1.6, ['#ffd95a']], ['stool', .1, 1.3, ['#ff9db5']], ['stool', 1.6, 1.6, ['#8bd36a']], ['basket', -3.4, 2.9, ['#ffb13d']]]})
};
// The height of the floor at a place. The game keeps the same sum (house.js).
export function height(q, x, z) {
  for (const [a, b, c, d, h, way] of q.steps) if (x >= a && x <= c && z >= b && z <= d) return h * (way === 'z' ? (d - z) / (d - b) : way === 'x-' ? (c - x) / (c - a) : (x - a) / (c - a));
  for (const [a, b, c, d, h] of q.decks) if (x >= a && x <= c && z >= b && z <= d) return h;
  return 0;
}
const both = new Map();
function curved(c) { if (!both.has(c)) { const m = new THREE.MeshStandardMaterial({color: c, roughness: .6, side: THREE.DoubleSide}); both.set(c, m); } return both.get(c); }
export function build(id) {
  const q = ROOMS[id], root = group(null), blocks = [], mids = [], points = [],  H = q.w / 2, round = q.shell === 'round' || q.shell === 'open';
  const slab = (c, x, y, z, w, h, d, r) => part(root, 'block', c, [x, y, z], [w, h, d], r, {receive: true, shadow: false});
  const smooth = new THREE.CylinderGeometry(1, 1, 1, 72), RAD = H - .3, MID = .1;
  let half = null;
  // How far back the wall is at x, and which way a thing against it looks.
  const wallZ = x => round ? MID - Math.sqrt(Math.max(0, RAD * RAD - x * x)) : -4;
  // ---------------------------------------------------------------- floor
  const second = x => q.split && (q.split.left ? x < q.split.x : x > q.split.x);
  const tiles = (f, x0, x1, kind) => {
    if (kind === 'tile') for (let x = x0; x < x1 - .01; x++) for (let k = 0; k < 9; k++) slab(f[(Math.round(x - x0) + k) % 2], x + .5, -.1, -3.5 + k, .985, .2, .985);
    else for (let k = 0; k < 12; k++) for (let x = x0 - (k % 2) * 1.4, i = 0; x < x1; x += 2.8, i++) { const a = Math.max(x0, x), b = Math.min(x1, x + 2.8); if (b - a > .05) slab(f[(i + k * 2 + (k >> 1)) % 2], (a + b) / 2, -.1, -3.63 + k * .75, b - a - .03, .2, .73); }
  };
  if (round) {
    part(root, smooth, q.dado, [0, -.55, MID], [RAD + .1, .7, RAD + .1]);
    const wedge = new THREE.CylinderGeometry(1, 1, 1, 6, 1, false, 0, Math.PI / 12);
    for (const [r, y, n] of [[RAD, -.13, 0], [RAD * .72, -.105, 1], [RAD * .44, -.08, 0]]) for (let i = 0; i < 24; i++) part(root, wedge, q.floor[(i + n) % 2], [0, y, MID], [r, .2, r], [0, i * Math.PI / 12, 0], {receive: true, shadow: false});
  } else {
    slab(new THREE.Color(q.floor[1]).multiplyScalar(.72).getStyle(), 0, -.22, .4, q.w + .4, .2, 9.2);
    if (q.split) { const s = q.split; tiles(s.left ? s.floor : q.floor, -H, s.x, s.left ? 'plank' : q.kind); tiles(s.left ? q.floor : s.floor, s.x, H, s.left ? q.kind : 'tile'); }
    else tiles(q.floor, -H, H, q.kind);
    slab(q.dado, 0, -.55, 4.98, q.w + .7, .7, .3);
  }
  // Raised floors with their steps.
  for (const [a, b, c, d, h] of q.decks) {
    const f = q.deck || q.floor, inside = round && b < -3;
    if (inside) { const n = 24; for (let i = 0; i < n; i++) { const x0 = a + (c - a) * i / n, x1 = a + (c - a) * (i + 1) / n, z0 = Math.max(b, wallZ(Math.max(Math.abs(x0), Math.abs(x1))) - .1); part(root, 'block', f[(i >> 1) % 2], [(x0 + x1) / 2, h / 2, (z0 + d) / 2], [x1 - x0, h, d - z0], [0, 0, 0], {receive: true}); } }
    else { part(root, 'block', DARK, [(a + c) / 2, h / 2 - .06, (b + d) / 2], [c - a, h - .1, d - b], [0, 0, 0], {receive: true}); const n = Math.round((d - b) / .7); for (let i = 0; i < n; i++) slab(f[i % 2], (a + c) / 2, h - .05, b + (d - b) * (i + .5) / n, c - a, .12, (d - b) / n - .02); }
    part(root, 'block', q.trim, [(a + c) / 2, h - .06, d + .02], [c - a, .16, .08], [0, 0, 0], {receive: true, shadow: false});
  }
  for (const [a, b, c, d, h, way] of q.steps) {
    const n = Math.max(2, Math.round(h / .26)), along = way === 'z' ? d - b : c - a;
    for (let i = 0; i < n; i++) { const y = h * (i + 1) / (n + 1), u = along * (n - i - .5) / n, s = along / n; part(root, 'box', i % 2 ? '#e8b27a' : '#f1c491', way === 'z' ? [(a + c) / 2, y / 2, b + u] : way === 'x-' ? [a + u, y / 2, (b + d) / 2] : [c - u, y / 2, (b + d) / 2], way === 'z' ? [c - a, y, s + .04] : [s + .04, y, d - b], [0, 0, 0], {receive: true}); }
  }
  // ---------------------------------------------------------------- walls
  const ink = (paint, dado) => new THREE.Color(paint).lerp(new THREE.Color(dado), .2).getStyle(), shape = id.charCodeAt(4) % 2 ? 'heart' : 'star';
  const paper = (x0, x1, paint, dado, skip) => { for (let x = x0 + .4, i = 0; x < x1 - .1; x += .92, i++) for (let k = 0; k < 4; k++) { const X = x + (k % 2) * .46; if (X > x1 - .1 || skip?.(X)) continue; part(root, shape, ink(paint, dado), [X, 1.85 + k * .78, wallZ(X) + (round ? .12 : .005)], [.12, .12, .02], round ? [0, -Math.asin(Math.max(-1, Math.min(1, X / RAD))), 0] : [0, 0, 0], {shadow: false}); } };
  if (round) {
    // From one side round the back to the other, open towards the door.
    const from = Math.PI / 2 + .42, open = Math.PI * 2 - 2 * (from - 0) + 0, turn = (r, y, h, c) => { const g = new THREE.CylinderGeometry(r, r, h, 72, 1, true, Math.PI - (Math.PI - 1.25), 2 * (Math.PI - 1.25)); const m = new THREE.Mesh(g, curved(c)); m.position.set(0, y, MID); m.receiveShadow = true; root.add(m); };
    if (q.shell === 'round') { turn(RAD + .12, 2.2, 5.4, q.paint); turn(RAD, .62, 1.25, q.dado); turn(RAD - .05, 1.3, .14, q.trim); turn(RAD + .02, 4.92, .2, q.trim); }
    if (['florist', 'observatory'].includes(id)) paper(-H + 1.4, H - 1.4, q.paint, q.dado);
  } else if (q.shell === 'glass') {
    for (const s of [-1, 1]) { slab('#c9f0ff', s * (H + .18), 2.6, .5, .2, 4.6, 9); slab(q.dado, s * H, .4, .5, .3, .8, 9); for (let z = -4; z <= 5; z += 1.8) slab('#fff', s * (H - .02), 2.6, z, .24, 4.6, .14); for (const y of [.82, 2.8, 4.9]) slab('#fff', s * (H - .02), y, .5, .26, .14, 9); }
    slab(q.paint, 0, 2.4, -4.6, q.w + .7, 5.2, .2);
    for (const [x, r, k] of [[-5, 2.6, '#8fd67c'], [-1.2, 3.2, '#a6e08f'], [2.6, 2.5, '#8fd67c'], [5.6, 2.9, '#a6e08f']]) part(root, 'sphere', k, [x, .6, -4.45], [r, r * .62, .06], [0, 0, 0], {shadow: false});
    for (const [x, y, r] of [[-3.4, 3.9, .7], [-2.7, 4.05, .5], [2.8, 3.7, .75], [3.6, 3.85, .5]]) part(root, 'sphere', '#fff', [x, y, -4.4], [r, r * .5, .04], [0, 0, 0], {shadow: false, glow: .3});
    slab(q.dado, 0, .4, -4.1, q.w, .8, .3); for (let i = 0; i <= 6; i++) slab('#fff', -H + q.w * i / 6, 2.6, -4.12, .15, 4.6, .2); for (const y of [.82, 2.8, 4.9]) slab('#fff', 0, y, -4.1, q.w, .14, .24);
  } else {
    const L = q.split?.left ? q.split : q, Rr = q.split && !q.split.left ? q.split : q;
    for (const [s, k] of [[-1, L], [1, Rr]]) { slab(k.paint, s * (H + .18), 2.2, .5, .36, 5.4, 9); slab(k.dado, s * H, .62, .5, .12, 1.25, 9); slab(q.trim, s * (H - .03), 1.3, .5, .18, .14, 9); slab(q.trim, s * (H + .18), 4.95, .5, .5, .18, 9.1); }
    const stretch = (x0, x1, k) => { const x = (x0 + x1) / 2, w = x1 - x0; slab(k.paint, x, 2.2, -4.18, w, 5.4, .36); slab(k.dado, x, .62, -4, w, 1.25, .12); slab(q.trim, x, 1.3, -3.97, w, .14, .18); };
    if (q.split) { stretch(-H - .3, q.split.x, L); stretch(q.split.x, H + .3, Rr); }
    else if (q.nook) {
      const [a, b] = q.nook, m = (a + b) / 2, w = b - a, deep = 2.9; stretch(-H - .3, a, q); stretch(b, H + .3, q); slab(q.paint, m, 4.35, -4.18, w, 1.1, .36);
      slab(q.dado, m, 1.9, -4 - deep, w, 4, .2); for (const x of [a, b]) slab(q.dado, x + (x === a ? -.08 : .08), 1.9, -4 - deep / 2, .16, 4, deep); slab(q.floor[0], m, -.1, -4 - deep / 2, w, .2, deep);
      for (const x of [a, b]) slab(q.trim, x, 1.9, -3.95, .2, 3.85, .2); slab(q.trim, m, 3.82, -3.95, w + .2, .2, .2);
      for (const s of [-1, 1]) part(root, 'sphere', '#ffb3c6', [m + s * (w / 2 - .22), 2.15, -3.8], [.3, 1.6, .16], [0, 0, s * .08]);
      for (let i = 0; i < 5; i++) part(root, 'star', '#ffe26a', [a + .5 + i * (w - 1) / 4, 3.1 + (i % 2) * .25, -4 - deep + .15], [.15, .15, .06], [0, 0, 0], {glow: .7, shadow: false});
    } else stretch(-H - .3, H + .3, q);
    slab(q.trim, 0, 4.95, -4.18, q.w + .9, .18, .5);
    if (q.split) { const s = q.split; paper(-H, s.x, L.paint, L.dado); paper(s.x, H, Rr.paint, Rr.dado); }
    else paper(-H, H, q.paint, q.dado, x => (q.nook && x > q.nook[0] - .2 && x < q.nook[1] + .2) || (q.shell === 'attic' && Math.abs(x) > H - 2.1));
    if (q.split) {
      const {x, z} = q.split, len = z + 4, slab = (c, X, y, Z, w, h, d) => part(half, 'block', c, [X - x, y, Z - z], [w, h, d], [0, 0, 0], {receive: true, shadow: false}); half = group(root, [x, 0, z]); slab(q.paint, x, 1.6, -4 + len / 2, .34, 3.2, len); for (const s of [-1, 1]) { const k = s < 0 ? L : Rr; slab(k.dado, x + s * .18, .62, -4 + len / 2, .06, 1.25, len); }
      part(half, 'box', q.trim, [0, 3.26, -len / 2], [.6, .2, len + .1], [0, 0, 0], {receive: true}); part(half, 'cyl', q.trim, [0, 1.6, 0], [.3, 3.3, .3]); ball(half, '#ffd95a', 0, 3.5, 0, .28);
    }
    if (q.shell === 'attic') for (const s of [-1, 1]) {
      // The roof comes down at both sides; only its hindmost part is shown.
      part(root, 'block', q.dado, [s * (H - .95), 3.7, -3.45], [3.9, .22, 1.3], [0, 0, -s * .96], {receive: true}); part(root, 'box', WOOD, [s * (H - 1.05), 3.55, -2.8], [4, .26, .26], [0, 0, -s * .96]);
    }
    if (q.shell === 'attic') part(root, 'box', WOOD, [0, 4.85, -2.8], [q.w - 3.2, .28, .3]);
  }
  // What the house looks like outside goes on inside. `rim` walks round a
  // curved wall, `top` along the back wall of a square one.
  const rim = (n, f, r = RAD - .1, out = 1.3) => { for (let i = 0; i < n; i++) { const a = out + (Math.PI * 2 - 2 * out) * i / (n - 1); f(Math.sin(a) * r, MID + Math.cos(a) * r, a, i); } };
  const top = (n, f) => { for (let i = 0; i < n; i++) f(-H + .1 + (q.w - .2) * i / (n - 1), i); };
  const bloom = (x, y, z, k, r) => F.flower(group(root, [x, y, z]), HUES[k % 7], r), grapes = (x, y, z, k = 1) => { for (const [a, b, c] of [[-.4, 0, 0], [0, .05, .15], [.4, 0, 0], [-.2, -.38, .1], [.2, -.38, .1], [0, -.72, .1]]) ball(root, a > 0 ? '#9a63ea' : '#7f49d6', x + a * k, y + b * k, z + c * k, .27 * k, {shine: true}); part(root, 'sphere', LEAF, [x, y + .32 * k, z + .1], [.42 * k, .1, .3 * k]); };
  const wheel = (x) => { const g = group(root, [x, .1, 5.2]); part(g, 'cyl', '#c98032', [0, 0, 0], [1.05, .24, 1.05], [Math.PI / 2, 0, 0]); part(g, 'cyl', '#fff6e0', [0, 0, .06], [.8, .24, .8], [Math.PI / 2, 0, 0]); part(g, 'heart', '#e8455f', [0, 0, .25], [.42, .42, .16]); };
  const skins = {
    cart() { const n = 16; for (let i = 0; i < n; i += 2) slab('#fff', -H + q.w * (i + .5) / n, .62, -3.97, q.w / n, 1.24, .12); top(13, (x, i) => part(root, 'sphere', i % 2 ? '#fff' : '#ff8fa6', [x, 4.25, -3.75], [.5, .42, .22])); for (const [x, r] of [[4.3, -.2], [4.9, .05], [5.45, .3]]) part(root, 'sphere', '#e9a04e', [x, 3.5, -3.6], [.3, 1.1, .26], [0, 0, r]); wheel(-H + 1.2); wheel(H - 1.2); },
    barrel() { rim(34, (x, z, a) => part(root, 'box', '#b06a38', [x, 2.4, z], [.07, 4.8, .1], [0, a, 0]), RAD + .06); for (const y of [2, 3.6]) { const g = new THREE.CylinderGeometry(RAD, RAD, .34, 72, 1, true, 1.25, 2 * (Math.PI - 1.25)), m = new THREE.Mesh(g, curved('#ffc648')); m.position.set(0, y, MID); root.add(m); } rim(9, (x, z, a, i) => grapes(x, 4.2 + (i % 2) * .15, z, 1)); for (const y of [-.42, -.75]) part(root, smooth, '#ffc648', [0, y, MID], [RAD + .16, .1, RAD + .16]); },
    basket() { rim(30, (x, z, a, i) => { for (let k = 0; k < 7; k++) part(root, 'box', (i + k) % 2 ? '#e8bb78' : '#cf9750', [x, .35 + k * .6, z], [.92, .56, (i + k) % 2 ? .3 : .12], [0, a, 0]); }, RAD - .02); rim(15, (x, z, a, i) => { part(root, 'sphere', i % 2 ? LEAF : '#7ed06c', [x, 4.1, z], [.62, .42, .4]); bloom(x, 4.2 + (i % 2) * .2, z + .4, i, .24); }); part(root, 'sphere', '#6cc7f2', [-.6, -.55, RAD + .2], [.6, .3, .2], [0, 0, .2]); part(root, 'sphere', '#6cc7f2', [.6, -.55, RAD + .2], [.6, .3, .2], [0, 0, -.2]); ball(root, '#ffd95a', 0, -.52, RAD + .32, .24); },
    letterbox() { slab('#7c2230', -1.6, 3.72, -3.95, 6.4, .5, .1); slab('#fff3c4', -1.6, 3.7, -3.92, 6, .3, .1); part(root, 'box', '#ffc648', [-1.6, 4.05, -3.85], [6.9, .16, .3]); for (const [x, r] of [[-3.6, .12], [-1, -.1]]) { const g = group(root, [x, 3.35, -3.75], [0, 0, r]); box(g, '#fff0cf', 0, 0, 0, 1.2, .8, .08); part(g, 'heart', '#e8455f', [0, .42, .08], [.2, .2, .08]); } cyl(root, '#ffc648', H - .5, 1.3, -3.6, .09, 3); box(root, '#fff', H - 1.05, 3.4, -3.6, 1, .75, .08); part(root, 'heart', '#e8455f', [H - 1.05, 3.78, -3.5], [.24, .24, .1]); },
    mill() { rim(9, (x, z, a, i) => { for (let k = 0; k < 4; k++) part(root, 'box', (i + k) % 2 ? '#e2bd86' : '#eccb98', [x + (k % 2) * .3, 1.75 + k * .8, z], [.75, .34, .12], [0, a, 0]); }); cyl(root, DARK, 0, 3.4, -3.6, .2, 1.4); },
    millcap() { rim(17, (x, z, a, i) => part(root, 'box', i % 2 ? '#3f7bd0' : '#6aa6ee', [x, 2.9, z], [1, 3.4, .14], [0, a, 0])); const g = group(root, [0, 3.1, -3.75]); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .5, h = group(g, [0, 0, 0], [0, 0, a]); box(h, '#fff', 0, .3, .1, .16, 1.9, .1); for (let j = 0; j < 3; j++) box(h, k % 2 ? '#5cc3ae' : '#9fe0ff', .36, .5 + j * .56, .08, .5, .48, .08); } part(g, 'cyl', '#ffd95a', [0, 0, .2], [.34, .3, .34], [Math.PI / 2, 0, 0]); part(g, 'star', '#ff9d6c', [0, 0, .42], [.24, .24, .12]); },
    candy() { if (q.shell === 'attic') for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const u = (i - 4) * .44; ball(root, '#fff', s * (H - 1.05 - u * .574), 3.55 + u * .82, -2.6, .29); if (i % 2) ball(root, HUES[(i + s + 7) % 7], s * (H - .7 - u * .574), 3.8 + u * .82, -2.6, .2, {shine: true}); } else top(22, x => ball(root, '#fff', x, 4.35, -3.8, .32)); for (const [x, y, k] of [[-H + .7, 3.6, 0], [H - .9, 2.9, 4], [-1.6, 4, 3], [1.8, 3.8, 2]]) if (q.shell !== 'attic') ball(root, HUES[k], x, y, -3.85, .24, {shine: true}); for (let i = 0; i < 9; i++) ball(root, i % 2 ? '#fff' : HUES[i % 7], -H + .6 + i * (q.w - 1.2) / 8, -.5, 5.15, .2); },
    moon() { for (let i = 0; i < 9; i++) { const a = 1.42 + i * .1; for (const s of [-1, 1]) if (i < 6) ball(root, i % 2 ? '#f4f2ff' : '#dcdcfa', s * Math.sin(a) * (RAD - .55), .3, MID + Math.cos(a) * (RAD - .55), .3 + (i % 3) * .1); } rim(12, (x, z, a, i) => part(root, 'star', '#ffe26a', [x, 2.2 + (i * 7 % 5) * .5, z], [.2, .2, .08], [0, a + Math.PI, 0], {glow: .7, shadow: false})); part(root, 'arch', '#3f62d8', [0, 1.1, -4.6], [3.1, 3.2, 1.6]); part(root, 'star', '#ffd23f', [-3, 3.1, -3.4], [.75, .75, .3], [0, .3, .15], {glow: .5}); },
    garden() { rim(17, (x, z, a, i) => { part(root, 'sphere', i % 2 ? '#4fb85c' : '#6fcf6c', [x, .45, z], [.8, .7 + (i % 3) * .15, .6]); bloom(x * .97, 1 + (i % 2) * .2, z + .4, i, .2); }, RAD - .3, 1.35); for (const x of [-4.6, 4.6]) F.tree(group(root, [x, 0, -3])); part(root, new THREE.TorusGeometry(1, .012, 8, 72), '#fff', [0, .03, MID], [RAD - .15, RAD - .15, 3], [Math.PI / 2, 0, 0]); part(root, smooth, '#ffd05a', [0, -.7, MID], [RAD + .16, .12, RAD + .16]); },
    cake() { top(26, (x, i) => { ball(root, '#fff', x, 4.3, -3.8, .36); if (i % 5 === 2) part(root, 'sphere', '#fff', [x, 3.85, -3.85], [.26, .5, .14]); }); for (const x of [-H + .8, .4, H - .8]) { part(root, 'cone', '#e8344f', [x, 3.95, -3.45], [.42, .9, .42], [Math.PI, 0, 0], {shine: true}); part(root, 'sphere', LEAF, [x, 4.4, -3.45], [.44, .1, .44]); } for (const z of [-1.4, 3]) for (const s of [1]) { slab('#fff', s * (H - .02), 2.6, z, .2, 2, 1.9); slab('#a8e4ff', s * (H - .06), 2.6, z, .2, 1.7, 1.6); slab('#fff', s * (H - .1), 2.6, z, .2, 1.7, .12); } },
    grape() { const n = 15; for (let i = 0; i < n; i++) { const x = -H + q.w * (i + .5) / n, k = i % 2 ? '#fff' : '#8a4fd8'; part(root, 'box', k, [x, 4.05, -3.5], [q.w / n, .14, 1.5], [.5, 0, 0]); part(root, 'sphere', k, [x, 3.66, -2.86], [q.w / n / 2, .3, .14]); } grapes(-H + 1.2, 3.1, -3.4, 1.1); grapes(H - 1, 3.1, -3.4, 1.1); },
    petal() { rim(9, (x, z, a) => { cyl(root, '#1f8f70', x, 0, z, .16, 4.8); }); rim(17, (x, z, a, i) => part(root, 'sphere', i % 2 ? '#2fb48c' : '#5fd6ab', [x, 4.1, z], [.68, 1, .26], [0, a, 0]), RAD - .45); },
    wings() { slab('#2a55b0', 0, 4.4, -3.9, q.w, .5, .3); const g = group(root, [0, 3.55, -3.7]); box(g, '#fff6e0', 0, -.55, 0, 1.7, 1.15, .14); part(g, 'box', '#e8b56e', [-.42, .22, .09], [.95, .08, .06], [0, 0, -.65]); part(g, 'box', '#e8b56e', [.42, .22, .09], [.95, .08, .06], [0, 0, .65]); part(g, 'heart', '#e8344f', [0, -.05, .14], [.3, .3, .14]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) part(g, 'sphere', '#fff', [s * (1.3 + i * .22), .35 - i * .22, -.02], [.75 - i * .1, .17, .1], [0, 0, s * (.35 - i * .1)]); for (let i = 0; i < 6; i++) part(root, 'star', '#ffd95a', [[-6, -5, -2, 2, 5, 6][i], 4.35, -3.7], [.2, .2, .1]); for (const s of [-1, 1]) for (const z of [-.2, 2.8]) { slab('#2a55b0', s * (H - .02), 2.6, z, .2, 2, 1.9); slab('#a8e4ff', s * (H - .07), 2.6, z, .2, 1.7, 1.6); } },
    dome() { rim(11, (x, z, a, i) => { cyl(root, '#2c4f9e', x, 0, z, .17, 4.8); }); rim(21, (x, z, a, i) => part(root, 'box', ['#2f3f9e', '#ffc83c', '#ff9a3c'][i % 3], [x, 4.2, z], [.92, 1.1, .16], [0, a, 0]), RAD - .12); const g = group(root, [H - 1.1, 3.1, -1.6], [0, -.9, 0]); part(g, 'cyl', '#2c5fc8', [0, 0, 0], [.75, 1.3, .75], [Math.PI / 2, 0, 0]); part(g, 'cyl', '#ffb52e', [0, 0, .55], [.84, .3, .84], [Math.PI / 2, 0, 0]); part(g, 'cyl', '#9fe6ff', [0, 0, .7], [.62, .12, .62], [Math.PI / 2, 0, 0], {glow: .4}); }
  };
  skins[q.skin]?.();
  // ----------------------------------------------------- rug and door mat
  if (q.shell !== 'open' && q.shell !== 'glass' && id !== 'observatory') { const [x, z] = q.rugAt || [0, .8]; for (const [c, y, k, m] of [[q.rug[0], .03, 1, 1], [q.rug[1], .045, .86, .84], [q.rug[0], .06, .74, .7]]) part(root, smooth, c, [x, y, z], [3 * k, .06, (q.rugAt ? 1.75 : 2.1) * m], [0, 0, 0], {receive: true, shadow: false}); }
  part(root, 'box', q.down ? '#7c4b2c' : '#a8643a', [0, .05, 4.25], [2.5, .12, 1.1], [0, 0, 0], {receive: true, shadow: false});
  if (q.down) for (let i = 0; i < 4; i++) slab(i % 2 ? '#e8b27a' : WOOD, 0, .14 - i * .015, 3.92 + i * .25, 2, .04, .2);
  else part(root, 'heart', '#ffd95a', [0, .12, 4.25], [.28, .28, .05], [-Math.PI / 2, 0, 0], {shadow: false});
  // ------------------------------------------------------------ furniture
  const foot = (g, name) => { g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); blocks.push([b.min.x, b.min.z, b.max.x, b.max.z].map(n => +n.toFixed(2))); points.push([name, +((b.min.x + b.max.x) / 2).toFixed(2), +((b.min.z + b.max.z) / 2).toFixed(2), +b.max.y.toFixed(2)]); };
  for (const [n, x, a] of q.back) {
    const depth = /oven|hearth/.test(n) ? .9 : n === 'bed' ? 2.05 : n === 'tree' ? 1 : .65, k = round ? Math.max(-1, Math.min(1, x / RAD)) : 0, z = wallZ(x) + depth * (round ? Math.sqrt(1 - k * k) + .25 : 1), X = round ? x * (1 - depth / RAD * .8) : x;
    const g = group(root, [X, height(q, X, Math.max(z, -3.9)), z], [0, round ? -Math.asin(k) * .8 : 0, 0]); F[n](g, ...(a || [])); foot(g, n);
  }
  if (q.nookBed) { const g = group(root, [(q.nook[0] + q.nook[1]) / 2, 0, -4.75]); F.bed(g, ...q.nookBed); foot(g, 'bed'); }
  for (const [side, s] of [['left', -1], ['right', 1]]) for (const [n, z, a] of q[side]) {
    const flat = n === 'bed' || n === 'stairs', edge = round ? Math.sqrt(Math.max(1, RAD * RAD - (z - MID) ** 2)) : H, x = s * (edge - (n === 'bed' ? 1.45 : n === 'stairs' ? 1.05 : /sofa|crates|parcels|buckets|flour|kitchen/.test(n) ? .9 : .75));
    const g = group(root, [x, height(q, x, z), z], [0, flat ? 0 : -s * (Math.PI / 2 - (round ? .35 : 0)), 0]); F[n](g, ...(a || [])); foot(g, n);
  }
  for (const [n, x, y, a] of q.wall) W[n](group(root, [x, y, wallZ(x) + (round ? .3 : .08)], [0, round ? -Math.asin(x / RAD) : 0, 0]), ...(a || []));
  if (q.hang) W[q.hang](group(root, [0, 4.5, round ? -3.2 : -3.75]), q.shell === 'attic' ? 5 : round ? 6.6 : q.w - 1);
  const walls = blocks.length;
  for (const [n, x, z, a] of q.mid) { const g = group(root, [x, height(q, x, z), z]); F[n](g, ...(a || [])); foot(g, n); mids.push(g); }
  if (half) { const {x, z} = q.split; blocks.push([x - .3, -4, x + .3, z + .25]); points.push(['wall', x, z, 3]); mids.push(half); }
  return {root, blocks, points, mids, walls, plan: {w: q.w, ...(round ? {round: [RAD, MID]} : {}), ...(q.decks.length ? {decks: q.decks, steps: q.steps} : {}), ...(q.up ? {up: q.up} : {}), ...(q.down ? {down: q.down} : {})}};
}
