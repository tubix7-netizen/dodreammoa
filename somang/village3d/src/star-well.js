// One shared texture and geometry. Only the picture in the garden needs a
// second renderer. It paints on input, never on the village's animation loop.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

let pending;
export function starWell() {
  if (!pending) {
    pending = new GLTFLoader().loadAsync('art/star-well.glb?v=1').then(({scene}) => {
      scene.traverse(m => {
        if (!m.isMesh) return;
        m.castShadow = m.receiveShadow = true;
        m.material.map.anisotropy = 2;
      });
      return scene;
    }).catch(err => { pending = null; throw err; });
  }
  return pending;
}

// The original well spans one unit and its bottom sits at y=0.
export function placeWell(source, width) {
  const model = source.clone();
  model.rotation.y = -.24;
  model.scale.setScalar(width);
  return model;
}

let studio, release;
function makeStudio(model) {
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'low-power'});
  renderer.setSize(400, 400, false);
  const scene = new THREE.Scene();
  const well = placeWell(model, 1);
  well.position.y = -.45;
  const key = new THREE.DirectionalLight('#fff6e4', 1.8);
  key.position.set(-3, 6, 4);
  const rim = new THREE.DirectionalLight('#ffe0b8', 1.15);
  rim.position.set(2, 3, -4);
  scene.add(new THREE.HemisphereLight('#fffaff', '#ffe6d5', 2.12), key, rim, well);
  const camera = new THREE.OrthographicCamera(-.617, .617, .617, -.617, .1, 14);
  return {renderer, draw(yaw, pitch) {
    well.rotation.y = yaw;
    camera.position.set(0, 4 * Math.sin(pitch), 4 * Math.cos(pitch));
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }};
}

export async function turnWell(slot, lost) {
  const src = await starWell();
  const dialog = slot.closest('dialog');
  if (!slot.isConnected || !dialog?.open) return;
  clearTimeout(release);
  studio?.detach?.();
  if (!studio || studio.renderer.getContext().isContextLost()) studio = makeStudio(src);
  const {renderer, draw} = studio;
  const canvas = renderer.domElement;
  let yaw = -.29, pitch = .49, hand = null, frame = 0;
  function update() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (slot.isConnected && !slot.hidden && canvas.parentNode === slot) draw(yaw, pitch);
    });
  }
  const tilt = a => Math.max(.08, Math.min(.98, a));
  function drag(e) {
    if (!hand || hand.id !== e.pointerId) return;
    const scale = 1 / Math.max(80, canvas.clientWidth);
    yaw = hand.a + (e.clientX - hand.x) * scale * 5.2;
    pitch = tilt(hand.p + (e.clientY - hand.y) * scale * 1.58);
    update();
  }
  function cancel(e) {
    if (hand && hand.id === e.pointerId) hand = null;
  }
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '별빛 우물. 방향키로 돌려 보고 처음으로 돌아가려면 홈 키를 누르세요.');
  canvas.tabIndex = 0;
  canvas.onpointerdown = e => {
    if (hand || e.button !== 0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    hand = {id: e.pointerId, a: yaw, p: pitch, x: e.clientX, y: e.clientY};
  };
  canvas.onpointermove = drag;
  canvas.onpointerup = e => { drag(e); cancel(e); };
  canvas.onpointercancel = canvas.onlostpointercapture = cancel;
  canvas.onkeydown = e => {
    switch (e.key) {
      case 'ArrowLeft': yaw -= .34; break;
      case 'ArrowRight': yaw += .34; break;
      case 'ArrowUp': pitch = tilt(pitch + .12); break;
      case 'ArrowDown': pitch = tilt(pitch - .12); break;
      case 'Home': yaw = -.29; pitch = .49; break;
      default: return;
    }
    e.preventDefault();
    e.stopPropagation();
    update();
  };
  const observer = new MutationObserver(() => {
    if (!slot.isConnected || !dialog.open) detach();
  });
  function detach() {
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = null;
    canvas.onpointercancel = canvas.onlostpointercapture = canvas.onkeydown = null;
    canvas.remove();
    slot.classList.remove('ready');
    studio.detach = null;
    release = setTimeout(() => {
      renderer.dispose();
      renderer.forceContextLoss();
      studio = null;
    }, 30000);
  }
  function onLost() {
    detach();
    clearTimeout(release);
    renderer.dispose();
    studio = null;
    lost();
  }
  studio.detach = detach;
  clearTimeout(release);
  canvas.addEventListener('webglcontextlost', onLost);
  observer.observe(dialog, {attributes: true, attributeFilter: ['open'], childList: true, subtree: true});
  slot.append(canvas);
  draw(yaw, pitch);
  slot.classList.add('ready');
}
