// 드림이의 소망의 마을 in 3D. The village is drawn as a toy diorama under
// the existing map. An orthographic camera looks down at PITCH, and depth
// on the ground is stretched by 1/sin(PITCH), so every point on the ground
// lands exactly where the 2D map puts it. The page keeps its own layer of
// buttons, speech bubbles, badges and taps on top; only the pictures of the
// ground, houses and characters are replaced by models.
import * as THREE from 'three';
import {mat, part, group} from './toy.js';
import {dream, animal, sparrow, animate, slim, FOLK_KINDS, GUIDE_KINDS} from './characters.js';
import {building, home, prop} from './buildings.js';
import {buildNature, buildStanding, buildBridge} from './nature.js';
import {bake} from './bake.js';
import {contactShadow, cloudShade} from './look.js';
import {placeWell, starWell, turnWell} from './star-well.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const PITCH = 50 * Math.PI / 180, S = Math.sin(PITCH), C = Math.cos(PITCH);
const W = x => x * 2, D = y => y / S;
const SUN = new THREE.Vector3(-.42, 1, .5).normalize();

// Nominal widths of the prop models, to match the painted sizes.
const PROP_WIDTH = {cottage: 5.1, cottage2: 4.7, tower: 3.6, mill: 5.6, gazebo: 4.8, bakeryCart: 3, jetty: 5, fountain: 6.6,
  stonegate: 4.4, shell: 3.8, parasol: 4.8, apple: 4.4, oven: 4, beacon: 2.4, oak: 4.2, pine: 3.8, blossom: 4.2};
const SHEETS = {pals: FOLK_KINDS.slice(0, 4), guests: FOLK_KINDS.slice(4, 8), restpals: FOLK_KINDS.slice(0, 4), restguests: FOLK_KINDS.slice(4, 8)};

function kindFromArt(text) {
  const m = /(pals|guests|restpals|restguests|npc(\d)w?|guide(\d)|lambs|buddy(\d))/.exec(text || '');
  if (!m) return null;
  if (m[2] != null) return GUIDE_KINDS[+m[2]];
  if (m[3] != null) return GUIDE_KINDS[+m[3]];
  if (m[1] === 'lambs') return 'sheep';
  if (m[4] != null) return FOLK_KINDS[+m[4] % 8];
  return SHEETS[m[1]];
}

export function attach(o) {
  if (attach.live) return attach.live;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({antialias: true, stencil: true, powerPreference: 'high-performance'});
    if (!renderer.getContext()) throw Error('no gl');
  } catch {
    return null;
  }
  const {map, wrap, area} = o;
  const phone = Math.min(screen.width, screen.height) < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.6 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  let odd = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Neutral tone mapping keeps the toy colours true while bright edges roll off.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  const canvas = renderer.domElement;
  canvas.className = 'village3d';
  canvas.setAttribute('aria-hidden', 'true');
  area.prepend(canvas);
  o.village.classList.add('v3d');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9fd36a');
  // A small studio of soft light for reflections, a warm sun with soft
  // shadows from the upper left, and a cool light from behind that rims
  // the tops and edges of everything.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  pmrem.dispose();
  const hemi = new THREE.HemisphereLight('#fff6e6', '#cfe0b0', .55);
  const sun = new THREE.DirectionalLight('#ffe8c6', 3);
  const rim = new THREE.DirectionalLight('#d4e8ff', .9);
  scene.environmentIntensity = .55;
  sun.castShadow = true;
  sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  scene.add(hemi, sun, sun.target, rim, rim.target);

  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, 1, 3000);
  camera.up.set(0, C, -S);
  camera.position.set(0, S * 1200, C * 1200);
  camera.lookAt(0, 0, 0);

  // Ground: the painted lanes and water, unlit, with shadows laid over it.
  const groundGeo = new THREE.PlaneGeometry(W(100), D(100));
  groundGeo.rotateX(-Math.PI / 2);
  groundGeo.translate(W(50), 0, D(50));
  const groundTex = new THREE.CanvasTexture(document.createElement('canvas'));
  groundTex.colorSpace = THREE.SRGBColorSpace;
  groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const groundMat = new THREE.MeshBasicMaterial({map: groundTex, toneMapped: false});
  const ground = new THREE.Mesh(groundGeo, groundMat);
  const shade = new THREE.Mesh(groundGeo, new THREE.ShadowMaterial({opacity: .3, color: '#4a2c12'}));
  shade.receiveShadow = true; shade.position.y = .02;
  const clouds = cloudShade(W(100), D(100));
  clouds.position.set(W(50), .08, D(50));
  scene.add(ground, shade, clouds);

  const world = group(scene), lots = group(scene), cast = group(scene), garden = group(scene);
  const flowers = map.querySelector('#bloomPlants');
  let firstFlower, well = null, square = null;
  // Only replace the old well, never a later chapter's gate or duck fountain.
  // Leave the original geometry in place if the connection drops.
  starWell().then(source => {
    if (!running) return;
    well = source;
    if (square) square.clear().add(placeWell(well, 5.26));
    lotKey = '';
  }).catch(() => {});
  let layoutVersion = -1, lotKey = '', spinning = [], bobbing = [], swings = [], flappers = [], cabins = [];

  function disposeTree(g) {
    g.traverse(n => { if (n.isInstancedMesh) n.dispose(); });
    g.clear();
  }
  function collect(model) {
    const u = model.userData;
    if (u.spin) spinning.push(...u.spin);
    if (u.bob) bobbing.push(...u.bob);
    if (u.swing) swings.push(...u.swing);
    if (u.flap) flappers.push(...u.flap);
    if (u.cabins) cabins.push(...u.cabins);
  }
  function rebuildWorld(L) {
    disposeTree(world);
    square = null;
    spinning = []; bobbing = []; swings = []; flappers = []; cabins = [];
    const ctx = {W, D, Z: o.plan.paint || o.plan.zoom || 1, stage: L.stage, season: L.season, theme: L.theme, night: L.night, colors: L.colors};
    if (L.standing) {
      buildNature(world, L.standing.meadow, ctx);
      const standing = group(world);
      buildStanding(standing, L.standing, ctx);
      for (const g of [...standing.children]) bake(g);
    }
    for (const b of L.water) bake(buildBridge(world, b, ctx));
    for (const f of L.figures) {
      const nominal = PROP_WIDTH[f.kind] || 4.6;
      let m;
      if (f.gate && f.kind === 'fountain') {
        m = new THREE.Group();
        square = group(m);
        square.add(well ? placeWell(well, 5.26) : bake(prop('fountain')));
      } else m = bake(prop(f.patch ? 'oak' : f.kind));
      const k = 2 * f.w * ((f.tree ? o.plan.tree : 0) || o.plan.big || 1) / (o.plan.zoom || 1) / nominal * (f.tree ? 1 : .92);
      m.scale.setScalar(k);
      m.position.set(W(f.x), 0, D(f.y));
      if (!f.tree) m.add(contactShadow(f.kind === 'jetty' ? 0 : (PROP_WIDTH[f.kind] || 4.6) * 1.15, (PROP_WIDTH[f.kind] || 4.6) * .8, .3));
      else m.add(contactShadow(4.2, 3.2, .28));
      world.add(m); collect(m);
    }
    groundTex.image = L.ground;
    groundTex.needsUpdate = true;
    const night = L.night, star = L.starlit;
    hemi.intensity = night ? .4 : star ? .5 : .55;
    hemi.color.set(night ? '#8f9cff' : star ? '#d7ccff' : '#fff6e6');
    sun.intensity = night ? .8 : star ? 2.2 : 3;
    sun.color.set(night ? '#a9b4ff' : '#ffe8c6');
    rim.intensity = night ? 1.5 : .9;
    rim.color.set(night ? '#9fb4ff' : '#d4e8ff');
    scene.environmentIntensity = night ? .3 : star ? .45 : .55;
    lotKey = '';
  }
  // The painted map supplies the same four anchor points to both views.
  // The planter nodes are replaced only when a choice or the island changes.
  function syncGarden() {
    if (!flowers || flowers.firstElementChild === firstFlower) return;
    firstFlower = flowers.firstElementChild;
    disposeTree(garden);
    for (const el of flowers.children) {
      const model = el.dataset.building;
      if (!model) continue;
      const m = bake(building(model));
      m.scale.setScalar(W(parseFloat(el.style.width)) / 5.6);
      m.position.set(W(parseFloat(el.style.left)), 0, D(parseFloat(el.style.top) - .85));
      m.add(contactShadow(5.5, 4.6, .28));
      garden.add(m);
    }
  }
  function rebuildLots(S) {
    disposeTree(lots);
    const P = o.plan.places;
    S.places.forEach((p, i) => {
      if (!p) return;
      const el = map.querySelector('.lot[data-i="' + i + '"]');
      const m = p.home == null && p.b === 'well' && well ? placeWell(well, 5.9)
        : bake(p.home != null ? home(p.home) : building(p.b, p.lv || 1));
      const px = el ? el.offsetWidth : 0, s = map.clientHeight / 100;
      const target = px && s ? px / s : (P[i].big ? 7.3 : 4.1);
      m.scale.setScalar(target * .9 / 6.2);
      m.position.set(W(P[i].x), 0, D(P[i].y));
      m.add(contactShadow(7.4, 6.2, .3));
      m.userData.lot = i;
      lots.add(m); collect(m);
    });
  }

  // ------------------------------------------------------------------ characters
  // The models were made for a 1.5x map: keep their size on screen at any
  // zoom, and shrink the little folk as the 2D sprites are shrunk.
  const FIG = (o.plan.tiny || 1) * 1.5 / (o.plan.zoom || 1), PLAN = (o.plan.big || 1) * 1.5 / (o.plan.zoom || 1);
  const hero = bake(dream());
  hero.scale.setScalar(FIG);
  hero.add(contactShadow(3.6, 2.8, .38));
  scene.add(hero);
  // Drumming sets the crest alight, as in the painted Dream.
  const flames = group(hero.userData.head, [0, 1.1, -.1]);
  flames.scale.setScalar(1.35);
  for (const [x, r, h, w, c] of [[-.42, .45, 1.6, .42, '#ff5a1a'], [.42, -.45, 1.5, .42, '#ff5a1a'], [-.12, .15, 2.3, .5, '#ff8a1f'],
      [.18, -.15, 2.1, .48, '#ffb41f'], [0, 0, 1.4, .36, '#ffe066'], [0, 0, .8, .24, '#fff6c8']])
    part(flames, 'cone', c, [x, h * .42, 0], [w, h, w], [0, 0, r], {glow: .95, shadow: false});
  flames.visible = false;
  const drum = group(hero, [0, .62, 1.65]);
  part(drum, 'cyl', '#e8433e', [0, 0, 0], [.72, .9, .72]);
  part(drum, 'cyl', '#fff1d0', [0, .46, 0], [.66, .04, .66], [0, 0, 0], {shadow: false});
  for (const y of [.42, -.42]) part(drum, 'torus', '#ffd23f', [0, y, 0], [.72, .72, .45], [Math.PI / 2, 0, 0], {shadow: false});
  drum.visible = false;
  // Seen through anything in front: a soft silhouette where Dream is hidden
  // by something else. Dream's own pixels are marked in the stencil, so
  // the head never ghosts over the body.
  const ghost = new THREE.MeshBasicMaterial({color: '#fff4c4', transparent: true, opacity: .5, depthFunc: THREE.GreaterDepth, depthWrite: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.KeepStencilOp});
  const solid = [], own = new Map();
  hero.traverse(n => { if (n.isMesh && !n.material.transparent) solid.push(n); });
  for (const n of solid) {
    let m = own.get(n.material);
    if (!m) {
      m = n.material.clone();
      Object.assign(m, {stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp});
      own.set(n.material, m);
    }
    n.material = m;
    const g = new THREE.Mesh(n.geometry, ghost); g.renderOrder = 10; n.add(g);
  }

  // Friends from the capsule draw (cast.js) have no models here: their own
  // pictures stand in the scene, always turned to the camera. One world unit
  // is a hundredth of the map height, on the ground and on the picture.
  const loader = new THREE.TextureLoader(), pictures = new Map();
  function picture(src) {
    if (!pictures.has(src)) {
      const tex = loader.load(src, () => { for (const c of copies) if (c.source === tex.source) c.needsUpdate = true; });
      tex.colorSpace = THREE.SRGBColorSpace; pictures.set(src, tex);
    }
    return pictures.get(src);
  }
  const copies = new Set();
  function card() {
    const model = new THREE.Group(), figure = new THREE.Sprite(new THREE.SpriteMaterial({transparent: true, alphaTest: .35, toneMapped: false}));
    model.add(figure, contactShadow(3.2, 2.5, .34));
    model.children[1].scale.setScalar(FIG);
    return Object.assign(model, {figure, src: null});
  }
  function paintCard(model, {src, cols, rows, col, row, face = 1, size, foot, lift = 0, turn = 0, sx = 1, sy = 1}) {
    const {figure} = model, m = figure.material;
    if (model.src !== src) {
      model.src = src;
      if (m.map) { copies.delete(m.map); m.map.dispose(); }
      m.map = picture(src).clone(); copies.add(m.map); m.needsUpdate = true;
    }
    const flip = face * Math.sign(sx || 1) < 0;
    m.map.repeat.set((flip ? -1 : 1) / cols, 1 / rows);
    m.map.offset.set((flip ? col + 1 : col) / cols, 1 - (row + 1) / rows);
    m.rotation = -turn;
    figure.center.set(.5, 1 - foot);
    figure.scale.set(size * Math.abs(sx), size * sy, 1);
    // Up on the screen, not up in the world.
    figure.position.set(0, lift * C, -lift * S);
  }
  // Which picture an element shows: null for the characters with a model.
  function cardOf(el) {
    const m = /--sheet:\s*url\(["']?(art\/cast(\d)[^"')]*).*--rest:\s*url\(["']?([^"')]*).*--row:\s*(\d)/.exec(el.querySelector('.sprite')?.getAttribute('style') || '');
    return m && {id: 'card' + m[2] + m[4], src: m[1], rest: m[3], row: +m[4], dream: m[2] === '2'};
  }
  const actors = new Map();
  function actor(el, kind) {
    const pic = cardOf(el);
    if (pic) kind = pic.dream ? 'dream' : pic.id;
    let a = actors.get(el);
    if (a && a.kind !== kind) { cast.remove(a.model); actors.delete(el); a = null; }
    if (!a && kind.startsWith('card')) {
      a = {model: card(), kind, x: null, y: null, speed: 0, heading: 1, phase: Math.random() * 6, pic, width: el.offsetWidth};
      cast.add(a.model); actors.set(el, a);
    }
    if (!a && kind === 'dream') {
      a = {model: bake(dream()), kind, x: null, y: null, speed: 0, heading: 0, phase: Math.random() * 6};
      a.model.add(contactShadow(3.6, 2.8, .38)); a.model.scale.setScalar(FIG * .92);
      cast.add(a.model); actors.set(el, a);
    }
    if (!a) {
      const model = bake(kind === 'bird' ? sparrow(el.querySelector('path')?.getAttribute('fill') === '#9babbf')
        : kind.startsWith('plan') ? planModel(kind) : slim(animal(kind, kind === 'sheep' ? 1.05 : .95)));
      if (!kind.startsWith('plan')) model.add(contactShadow(kind === 'bird' ? 1.3 : 3.2, kind === 'bird' ? 1 : 2.5, .34));
      model.scale.setScalar(kind.startsWith('plan') ? .8 * PLAN : FIG);
      a = {model, kind, x: null, y: null, speed: 0, heading: 0, phase: Math.random() * 6};
      cast.add(model); actors.set(el, a);
    }
    a.seen = true;
    return a;
  }
  function planModel(kind) {
    const i = +kind.slice(4);
    if (i === 1) {
      const g = new THREE.Group(), b = group(g, [0, 9, 0]);
      for (let k = 0; k < 8; k++) part(b, new THREE.SphereGeometry(2, 16, 12, k * Math.PI / 4, Math.PI / 4), k % 2 ? '#ffffff' : '#ff6b5c', [0, 0, 0], [1, 1.15, 1]);
      part(b, 'cyl', '#b77a3e', [0, -3.1, 0], [.8, .8, .8]);
      g.userData.bob = [{obj: b, amount: .6, speed: .7, y: 9}];
      return g;
    }
    return building(['balloons', null, 'fountain', 'starhouse'][i], 1);
  }
  const pct = v => parseFloat(v) || 0;
  // The page moves folk in steps of a fifth of a second: walk them evenly.
  function walk(a, x, y, dt) {
    if (a.x == null || Math.hypot(x - a.x, y - a.y) > 6) return place(a, x, y, dt);
    const k = Math.min(1, dt * 9);
    place(a, a.x + (x - a.x) * k, a.y + (y - a.y) * k, dt);
  }
  function place(a, x, y, dt) {
    if (a.x != null) {
      const dx = W(x - a.x), dz = D(y - a.y), d = Math.hypot(dx, dz);
      const v = dt > 0 ? d / dt : 0;
      a.speed += (Math.min(1, v / 6) - a.speed) * Math.min(1, dt * 10);
      if (d > .01) a.heading = Math.atan2(dx, dz);
    }
    a.x = x; a.y = y;
    a.model.position.set(W(x), 0, D(y));
    let r = a.heading - a.model.rotation.y;
    r = Math.atan2(Math.sin(r), Math.cos(r));
    // Turn back towards the camera after standing still for a moment.
    if (a.speed < .05) { a.still = (a.still || 0) + dt; if (a.still > 1.2) r = Math.atan2(Math.sin(-a.model.rotation.y * .7), Math.cos(-a.model.rotation.y * .7)) * .3; }
    else a.still = 0;
    a.model.rotation.y += r * Math.min(1, dt * 9);
  }
  function syncActors(dt, t) {
    for (const a of actors.values()) a.seen = false;
    // Asking the page for styles is slow: ask about each one three times a second.
    const visible = el => {
      if (el.hidden) return false;
      if (!(el.seenAt > t - .33)) { el.seenAt = t + Math.random() * .1; el.shows = getComputedStyle(el).visibility !== 'hidden'; }
      return el.shows;
    };
    for (const el of map.querySelectorAll('#walkers .walker')) {
      if (!visible(el)) continue;
      const a = actor(el, FOLK_KINDS[+el.dataset.i % 8]);
      walk(a, pct(el.style.left), pct(el.style.top), dt);
      if (el.classList.contains('townRest')) a.speed *= .5;
    }
    for (const el of map.querySelectorAll('#crowd .walker')) {
      if (!visible(el)) continue;
      const a = actor(el, el.dataset.kind || 'bear');
      walk(a, pct(el.style.left), pct(el.style.top), dt);
      if (el.classList.contains('townRest')) a.speed *= .3;
    }
    for (const el of map.querySelectorAll('#visits .mkVisitor')) {
      const sp = el.querySelector('.sprite'), kind = kindFromArt(sp?.getAttribute('style'));
      const k = Array.isArray(kind) ? kind[+(/--row:\s*(\d)/.exec(sp.getAttribute('style'))?.[1] || 0)] : kind;
      if (!k && !cardOf(el) || !visible(el)) continue;
      walk(actor(el, k), pct(el.style.left), pct(el.style.top), dt);
    }
    for (const el of map.querySelectorAll('.who, .frPal')) {
      if (!visible(el)) continue;
      let k = kindFromArt(el.querySelector('img')?.getAttribute('src') || el.querySelector('.sprite')?.getAttribute('style') || el.innerHTML.slice(0, 400));
      if (Array.isArray(k)) k = k[+(/--row:\s*(\d)/.exec(el.innerHTML)?.[1] || 0)];
      if (!k && !cardOf(el)) continue;
      place(actor(el, k), pct(el.style.left), pct(el.style.top), dt);
    }
    for (const el of map.querySelectorAll('.townBird')) {
      const a = actor(el, 'bird');
      place(a, pct(el.style.left), pct(el.style.top), dt);
      a.model.position.y = el.classList.contains('takingOff') ? 2.4 : 0;
    }
    for (const el of map.querySelectorAll('#visits>img[id^=mkArt]')) {
      const a = actor(el, 'plan' + el.id.slice(5));
      place(a, pct(el.style.left), pct(el.style.top), dt);
    }
    for (const [el, a] of actors) {
      if (!a.seen) { cast.remove(a.model); actors.delete(el); continue; }
      if (a.kind === 'bird') { a.model.userData.rig.rotation.x = Math.sin(t * 6 + a.phase) * .15 - .1; continue; }
      if (a.kind.startsWith('plan')) continue;
      if (a.kind.startsWith('card')) {
        const still = el.classList.contains('townRest') || el.classList.contains('atCounter') || a.speed < .04, side = Math.sin(a.heading);
        if (Math.abs(side) > .1) a.face = side < 0 ? -1 : 1;
        paintCard(a.model, {src: still ? a.pic.rest : a.pic.src, cols: 8, rows: 4, col: Math.floor((t + a.phase) / (still ? 2.4 : .88) * 8) % 8, row: a.pic.row, face: a.face || 1,
          size: (el.offsetWidth || a.width) / map.clientHeight * 100, foot: .909, lift: el.classList.contains('groove') ? Math.sin(t * 2.6 + a.phase * .15) ** 2 * .6 : 0});
        continue;
      }
      animate(a.model, t, a.speed, a.phase);
      dance(a, t, dt, el.classList.contains('groove'));
    }
  }
  // Those close enough to Dream's drum sway from foot to foot at an easy pace,
  // however fast the drum goes, and ease into it and out of it again.
  function dance(a, t, dt, on) {
    a.sway = (a.sway || 0) + ((on ? 1 : 0) - (a.sway || 0)) * Math.min(1, dt * 5);
    const u = a.model.userData, k = a.sway, beat = t * 5.2 + a.phase * .15, side = Math.sin(beat);
    if (k < .01 || !u.rig) return;
    u.rig.position.y += side * side * .55 * k;
    u.rig.rotation.z += (side * .12 - u.rig.rotation.z) * k;
    u.arms?.forEach((arm, i) => { arm.rotation.x += (-1.35 - Math.sin(beat + i * Math.PI) * .4 - arm.rotation.x) * k; });
  }
  const me = {x: null, y: null, speed: 0, heading: 0, model: hero};
  const stand = card(); stand.visible = false; scene.add(stand);
  function syncHero(dt, t) {
    const h = o.hero();
    if (!h) { hero.visible = stand.visible = false; return; }
    const other = h.skin && h.who !== 'dream';
    hero.visible = !other; stand.visible = !!other;
    place(me, h.x, h.y, dt);
    if (other) {
      // The hidden 2D figure is already on the right frame: copy it.
      const box = map.querySelector('#hero'), spr = box.querySelector('.spr'), skin = h.skin, look = getComputedStyle(spr);
      const [px, py] = spr.style.backgroundPosition.split(' ').map(parseFloat), size = spr.offsetWidth / map.clientHeight * 100;
      const num = v => (v === 'none' ? [] : v.split(' ')).map(parseFloat), move = num(look.translate), zoom = num(look.scale);
      stand.position.set(W(h.x) + (move[0] || 0) / 100 * size, 0, D(h.y));
      paintCard(stand, {src: /url\(["']?([^"')]*)/.exec(spr.style.backgroundImage)?.[1], cols: skin.cols, rows: skin.rows,
        col: Math.round(px / 100 * (skin.cols - 1)), row: Math.round(py / 100 * (skin.rows - 1)), face: +spr.style.getPropertyValue('--face') || 1,
        size, foot: skin.foot, lift: -(move[1] || 0) / 100 * size, turn: (num(look.rotate)[0] || 0) * Math.PI / 180, sx: zoom[0] ?? 1, sy: zoom[1] ?? zoom[0] ?? 1});
      const hop = spr.classList.contains('hop') ? Math.abs(Math.sin(t * 7)) * .8 : 0;
      if (hop) { stand.figure.position.y += hop * C; stand.figure.position.z -= hop * S; }
      return;
    }
    const drumming = !!h.drumming;
    flames.visible = drumming; drum.visible = drumming;
    if (drumming) {
      flames.children.forEach((f, i) => { f.scale.y = (.8 + Math.abs(Math.sin(t * 14 + i * 1.7)) * .6) * [1.1, 1.5, 1, .8][i]; });
      hero.userData.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (-.6 - Math.abs(Math.sin(t * 12 + i * Math.PI)) * .9); });
      hero.userData.rig.position.y = Math.abs(Math.sin(t * 12)) * .2;
      if (me.speed < .05) hero.rotation.y += (0 - hero.rotation.y) * Math.min(1, dt * 8);
    } else animate(hero, t, me.speed, 0);
    const hop = map.querySelector('#hero .spr.hop');
    if (hop) hero.userData.rig.position.y += Math.abs(Math.sin(t * 7)) * .8;
  }

  // ------------------------------------------------------------------ camera and frame
  let width = 0, height = 0, last = performance.now(), running = true;
  // If a device cannot keep up, draw fewer pixels first, then drop shadows.
  let slow = 0, frames = 0, quality = 2;
  function pace(dt) {
    if (quality === 0 || dt <= 0) return;
    frames++;
    slow += dt > 1 / 32 ? 1 : 0;
    if (frames < 90) return;
    if (slow > 45) {
      quality--;
      if (quality === 1) renderer.setPixelRatio(1);
      else { renderer.shadowMap.enabled = false; shade.visible = false; scene.traverse(n => { if (n.material) [].concat(n.material).forEach(m => { m.needsUpdate = true; }); }); }
      width = 0;
    }
    frames = slow = 0;
  }
  function fit() {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    canvas.style.left = wrap.offsetLeft + 'px'; canvas.style.top = wrap.offsetTop + 'px';
    if (w !== width || h !== height) {
      width = w; height = h;
      renderer.setSize(w, h, false);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    }
  }
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (document.hidden || o.village.hidden || !map.clientHeight) return;
    const t = now / 1000;
    pace(dt);
    fit();
    const L = o.terrain.layout();
    if (L.ground && L.version !== layoutVersion) { layoutVersion = L.version; rebuildWorld(L); }
    const S = o.state();
    if (S) {
      // Only what stands where, and how high: a gather must not build the town anew.
      let key = o.plan.page + ':' + map.clientHeight;
      for (const p of S.places) key += p ? '|' + (p.home ?? '') + p.b + (p.lv || 1) : '|';
      if (key !== lotKey) { lotKey = key; rebuildLots(S); }
    }
    syncGarden();
    syncHero(dt, t);
    syncActors(dt, t);
    for (const s of spinning) s.obj.rotation[s.axis] += s.speed * dt;
    for (const b of bobbing) b.obj.position.y = b.y + Math.sin(t * b.speed) * b.amount;
    for (const sw of swings) sw.rotation.x = Math.sin(t * 1.6) * .35;
    for (const f of flappers) f.rotation.z = Math.sin(t * 5) * .25;
    for (const c of cabins) c.rotation.z = -c.parent.rotation.z;

    // Camera window = the part of the map in sight, in village units.
    const s = map.clientHeight / 100, x0 = HavenSight.size.sx / s, y0 = HavenSight.size.sy / s;
    camera.left = x0; camera.right = x0 + width / s;
    camera.top = -y0; camera.bottom = -(y0 + height / s);
    camera.updateProjectionMatrix();
    // Shadows only where we look.
    const cx = x0 + width / s / 2, cz = (y0 + height / s / 2) / S, r = Math.hypot(width / s, height / s / S) / 2 + 14;
    sun.target.position.set(cx, 0, cz);
    sun.position.copy(SUN).multiplyScalar(200).add(sun.target.position);
    rim.target.position.set(cx, 0, cz);
    rim.position.set(cx + 40, 160, cz - 220);
    clouds.userData.drift.offset.set(t * .006, t * .0025);
    Object.assign(sun.shadow.camera, {left: -r, right: r, top: r, bottom: -r, near: 1, far: 420});
    sun.shadow.camera.updateProjectionMatrix();
    // The shadows follow at half the pace; nobody can tell.
    odd = !odd; if (odd) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  const live = attach.live = {
    stop() { running = false; renderer.dispose(); canvas.remove(); o.village.classList.remove('v3d'); attach.live = null; },
    get renderer() { return renderer; }, scene
  };
  return live;
}

globalThis.Village3D = {attach, PITCH, turnWell};
