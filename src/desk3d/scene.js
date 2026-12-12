// PAPER SPEC (papercraft skill, section 3) for the 3D desk
//   BRIEF    Sean's desk as the home screen, seen from the chair like the user's reference (nushroomsdesk: a photographed
//            desk against a wall, a laptop in the middle, a cork board above it, a lamp, a mug, flowers; you tap the
//            objects). The reference is concepts, not craft: its layout and furniture, translated into printed card.
//   SUBJECT  six objects you click: the laptop (today), the file box (clients), the wall calendar, the cork board, the
//            in-tray (sign-offs), the ledger stack (money); dressing: lamp, mug with steam, pen pot, flowers, a closed
//            notebook, sticky notes, the name tag and stickers on the wall, scraps at the front.
//   STOCK    cream cardstock (cards 0.05-0.25 thick), kraft board (desk, cork), construction-paper notes.
//   PALETTE  wall cream #f4ecda, desk kraft #cfae7c, the brand's cobalt #1f49c9 cutting mat under the laptop, red #e2362f,
//            butter #f6d75a, ink #2b2140; shadow leak plum #5a4458.
//   LIGHT    warm key upper-left toward the chair (dir -0.8 0.95 0.55): shadows fall right and onto the wall; fill 0.3;
//            "room light" off: key down to a glow, a warm fill from the lamp's side, the lamp shade lit.
//   LENS     fov 32, pitch 20 deg (a chair's view, the reference's), sharp band ~62 % of the frame (a UI must stay
//            readable), max blur 7 px @1080; the scraps at the front edge blur.
//   MOTION   objects drop onto the desk (and the wall) with one hop; hover lifts one 0.5; camera glides (5.5 /s ease).
//   LIFE     steam wisps swaying over the mug; nothing else moves on its own (calm, the owner's taste).
//   BANNED   gloss, grey shadows, pure white, pure black, fades or scaling. (The wall and the desk edge are the brief:
//            this is a desk in a room, not a diorama page.)
// The 3D desk: renderer, light, lens, camera and interaction. The desk IS the navigation: hovering an object lifts it
// off the table, clicking it glides the camera in and tells the app which view to open; the app glides back out.
// Paper look from the papercraft kit: matte Lambert paper with shadows that leak the room's plum, PCSS soft
// shadows, a tilt-shift macro lens with a wide sharp band (this is a UI: it has to stay readable).
import * as THREE from 'three';
import { paperTextures, paperLights, enableSoftShadows, PaperPost, PAPER_LIGHT } from './lib/paperkit-3d.js';
import { buildDesk } from './objects.js';

const PITCH = THREE.MathUtils.degToRad(20);
const OVERVIEW = { x: 0, y: 6.4, z: -3.0, dist: 52, yaw: 0, pitch: PITCH };
const PAN = { x: 12, z: 4 };
const ZOOM = { min: 22, max: 60 };

async function loadFonts() {
  if (!document.fonts) return;
  const want = ["700 20px 'Cy Grotesk'", "600 20px 'Caveat'", "700 20px 'Courier Prime'", "400 20px 'Courier Prime'", "400 20px 'Neue Montreal'", "900 20px 'Playfair Display'"];
  await Promise.race([Promise.all(want.map((f) => document.fonts.load(f).catch(() => null))), new Promise((r) => setTimeout(r, 2500))]);
}

export async function createDeskScene(canvas, { info, onPick, onHover, laptopOpen = false } = {}) {
  await loadFonts();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;     // the kit's PCSS reads raw depth
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9dfcb');
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 2, 300);

  const paper = paperTextures(renderer, { color: '#f6efe2', seed: 4, unitsPerTile: 5, fibres: 0.8, mottle: 0.05, normalStrength: 1.8 });
  // key upper-left, a little toward the chair; shadows fall right and onto the wall, where the camera sees them
  const DAY = { key: 3.0, fill: 0.9, sky: 0.45, fillColor: '#f4e6d8', skyColor: '#fff1dc', groundColor: '#a98b68', exposure: 0.9 };
  const NIGHT = { key: 0.6, fill: 1.0, sky: 0.26, fillColor: '#ffc78c', skyColor: '#cfd6ff', groundColor: '#6a5450', exposure: 0.8 };
  const lights = paperLights(scene, {
    key: '#ffe3c0', keyIntensity: DAY.key, keyDir: [-0.8, 0.95, 0.55],
    fill: DAY.fillColor, fillIntensity: DAY.fill, fillDir: [-0.7, 0.45, 0.9],   // from the lamp's side: it is the lamp at night
    sky: '#fff1dc', ground: '#a98b68', skyIntensity: DAY.sky,
    shadowExtent: 36, distance: 90, mapSize: 2048,
  });
  PAPER_LIGHT.leak.value.set('#5a4458');     // shadows in a cream room on a kraft desk go plum, never grey
  enableSoftShadows(lights.key, { softness: 0.24, maxPenumbra: 1.0 });
  const post = new PaperPost(renderer, scene, camera, {
    focusBand: 0.62, ramp: 0.3, maxBlur: 7, nearGain: 1.3,
    exposure: DAY.exposure, contrast: 1.1, saturation: 1.0, tint: [1.0, 0.99, 0.98], greenDesat: 0,
    shadowTint: '#3a2a44', shadowLift: 0.02,
    ao: 1.0, aoRadius: 0.9, aoBias: 0.05, aoTint: '#4a3446',
    haze: '#e8dfcf', hazeStart: 45, hazeEnd: 140, hazeAmount: 0.08,
    edgeLine: 0.25, edgeLineColor: '#5a4048',
    vignette: 0.08, vignetteColor: '#3a2838', grain: 0.01, falloff: 0.1, falloffTint: 0.05,
  });
  let roomLight = true;
  function setRoomLight(on) {
    roomLight = !!on; const m = roomLight ? DAY : NIGHT;
    lights.key.intensity = m.key; lights.fill.intensity = m.fill; lights.fill.color.set(m.fillColor); lights.sky.intensity = m.sky; lights.sky.color.set(m.skyColor); lights.sky.groundColor.set(m.groundColor);
    post.o.exposure = m.exposure; post.apply();
    desk.lamp.userData.setOn(!roomLight);
    idleFrames = 0;
  }

  let idleFrames = 0;
  const desk = buildDesk(paper, info);
  if (laptopOpen) desk.laptop.open({ instant: true });
  scene.add(desk.root);
  const byId = Object.fromEntries(desk.items.map((it) => [it.id, it]));

  /* ---------- camera ---------- */
  const cur = { ...OVERVIEW }, goal = { ...OVERVIEW };
  let focused = null, paused = false, alive = true;
  const par = { yaw: 0, pitch: 0, gy: 0, gp: 0 };   // mouse parallax, eased
  const effDist = (d) => d * Math.max(1, 1.6 / camera.aspect);   // a tall (phone) frame backs off to keep the desk's middle in frame; the lamp and flowers may crop
  function placeCamera() {
    const d = effDist(cur.dist), yaw = cur.yaw + par.yaw, pitch = cur.pitch + par.pitch;
    camera.position.set(cur.x + Math.sin(yaw) * Math.cos(pitch) * d, cur.y + Math.sin(pitch) * d, cur.z + Math.cos(yaw) * Math.cos(pitch) * d);
    camera.lookAt(cur.x, cur.y, cur.z);
    post.focus.set(cur.x, cur.y, cur.z);
  }
  const settledCam = () => Math.abs(cur.x - goal.x) + Math.abs(cur.y - goal.y) + Math.abs(cur.z - goal.z) + Math.abs(cur.dist - goal.dist) + (Math.abs(cur.yaw - goal.yaw) + Math.abs(cur.pitch - goal.pitch)) * 10 < 0.01 && Math.abs(par.yaw - par.gy) + Math.abs(par.pitch - par.gp) < 0.0005;
  function focus(id) {
    const it = byId[id]; if (!it) return unfocus();
    focused = id; const v = it.view;
    Object.assign(goal, { x: it.x, y: it.baseY + v.y, z: it.z + v.z, dist: v.dist, yaw: v.yaw || 0, pitch: v.pitch ?? PITCH });
  }
  function unfocus() { focused = null; Object.assign(goal, OVERVIEW); }
  function tidy() { desk.laptop.close(); unfocus(); idleFrames = 0; }

  /* ---------- pointer ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(-9, -9);
  let hovered = null, pointerIn = false, needPick = false;
  const pointers = new Map();
  let drag = null, pinch0 = null;
  const rect = () => canvas.getBoundingClientRect();
  function setNDC(e) {
    const r = rect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    par.gy = focused ? 0 : -ndc.x * 0.035; par.gp = focused ? 0 : ndc.y * 0.025;
  }
  function pick() {
    needPick = false;
    if (!pointerIn || paused || drag?.moved) { setHover(null); return; }
    camera.updateMatrixWorld();   // the camera was just placed: the raycast needs its fresh world matrix
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(desk.pickables, false)[0];
    setHover(hit ? hit.object.userData.navId : null);
  }
  function setHover(id) {
    if (id === hovered) return;
    hovered = id; canvas.style.cursor = id ? 'pointer' : drag ? 'grabbing' : 'grab';
    onHover?.(id);
  }
  const onMove = (e) => {
    pointerIn = true; setNDC(e); needPick = true;
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {   // pinch to zoom
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0) { goal.dist = THREE.MathUtils.clamp(goal.dist * (pinch0 / d), ZOOM.min, ZOOM.max); }
      pinch0 = d; return;
    }
    if (drag && !focused) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 5) { drag.moved = true; setHover(null); canvas.style.cursor = 'grabbing'; }
      if (drag.moved) {
        const r = rect(), upp = (2 * effDist(cur.dist) * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / r.height;
        goal.x = THREE.MathUtils.clamp(drag.gx - dx * upp, -PAN.x, PAN.x);
        goal.z = THREE.MathUtils.clamp(drag.gz - (dy * upp) / Math.sin(cur.pitch), -PAN.z, PAN.z);
      }
    }
  };
  const onDown = (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch0 = null;
    if (pointers.size > 1) { drag = null; return; }
    setNDC(e); pick();
    drag = { x: e.clientX, y: e.clientY, gx: goal.x, gz: goal.z, moved: false, id: hovered };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onUp = (e) => {
    pointers.delete(e.pointerId); pinch0 = null;
    if (drag && !drag.moved && !paused) {
      setNDC(e); pick();
      if (hovered && hovered === drag.id) {
        // the laptop starts shut: the first click opens it and boots it; the view opens once it is on
        if (hovered === 'today' && !desk.laptop.isOpen()) { focus('today'); desk.laptop.open().then(() => { if (alive) onPick?.('today'); }); }
        else onPick?.(hovered);
      }
    }
    drag = null; canvas.style.cursor = hovered ? 'pointer' : 'grab';
  };
  const onLeave = () => { pointerIn = false; setHover(null); par.gy = 0; par.gp = 0; };
  const onWheel = (e) => { e.preventDefault(); if (paused) return; goal.dist = THREE.MathUtils.clamp(goal.dist * Math.exp(e.deltaY * 0.0012), focused ? byId[focused].view.dist * 0.8 : ZOOM.min, focused ? byId[focused].view.dist * 1.3 : ZOOM.max); };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.style.cursor = 'grab'; canvas.style.touchAction = 'none';

  /* ---------- labels: HTML elements the app hands over, kept on their object ---------- */
  const labels = new Map();
  const _a = new THREE.Vector3();
  function placeLabels(w, h) {
    for (const [id, el] of labels) {
      const it = byId[id]; if (!it) continue;
      const an = it.anchorAt ? it.anchorAt() : { y: it.anchorY, z: it.anchorZ };
      _a.set(it.x, it.group.position.y + an.y, it.z + an.z).project(camera);
      const x = (_a.x * 0.5 + 0.5) * w, y = (1 - (_a.y * 0.5 + 0.5)) * h;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      el.classList.toggle('hot', hovered === id);
    }
  }

  /* ---------- size ---------- */
  let W = 2, H = 2;
  function resize() {
    const host = canvas.parentElement || canvas, w = Math.max(2, host.clientWidth), h = Math.max(2, host.clientHeight);
    if (w === W && h === H) return;
    W = w; H = h;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); post.setSize(w, h);
    post.bandScale = Math.min(1, (w / h) / (16 / 9)) < 1 ? (16 / 9) / (w / h) : 1;
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas.parentElement || canvas);
  resize();

  /* ---------- loop ---------- */
  let last = performance.now(), time = 0, raf = 0, slow = 0, frames = 0;
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000, dt = Math.min(0.05, Math.max(0, raw)); last = now; time += dt;
    // a GPU that cannot hold ~30 fps at the sharp pixel ratio gets a plainer one (once, after the build settles)
    if (++frames > 30 && renderer.getPixelRatio() > 1) { slow = raw > 0.034 ? slow + 1 : 0; if (slow > 45) { renderer.setPixelRatio(1); W = H = 0; resize(); slow = -1e9; } }
    const k = 1 - Math.exp(-dt * 5.5), k2 = 1 - Math.exp(-dt * 3.5);
    for (const key of ['x', 'y', 'z', 'dist', 'yaw', 'pitch']) cur[key] += (goal[key] - cur[key]) * k;
    par.yaw += (par.gy - par.yaw) * k2; par.pitch += (par.gp - par.pitch) * k2;
    placeCamera();
    if (needPick) pick();
    desk.update(dt, paused ? null : hovered);
    const busy = !paused || !settledCam() || !desk.settled();
    if (busy) { idleFrames = 0; post.render(time); placeLabels(W, H); }
    else if (idleFrames++ < 2) { post.render(time); placeLabels(W, H); }   // a last clean frame, then rest
  }
  raf = requestAnimationFrame(frame);

  function dispose() {
    alive = false; cancelAnimationFrame(raf); ro.disconnect();
    canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp); canvas.removeEventListener('pointerleave', onLeave); canvas.removeEventListener('wheel', onWheel);
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = [].concat(o.material || []); for (const m of ms) { for (const key of ['map', 'normalMap', 'emissiveMap']) m[key]?.dispose?.(); m.dispose?.(); } });
    post.dispose(); renderer.dispose();
  }

  window.__desk = { settled: () => settledCam() && desk.settled(), time: () => time, hovered: () => hovered, focus, unfocus, setRoomLight, tidy, openLaptop: () => desk.laptop.open(), laptopDebug: () => desk.laptop.debug(), setDrink: (d) => { desk.setDrink(d); idleFrames = 0; }, setNowPlaying: (t) => { desk.setNowPlaying(t); idleFrames = 0; }, look: (v) => Object.assign(goal, v) };   // for the review captures
  return {
    focus, unfocus, setRoomLight, tidy,
    setDrink(d) { desk.setDrink(d); idleFrames = 0; },
    setNowPlaying(t) { desk.setNowPlaying(t); idleFrames = 0; },
    laptopOpen: () => desk.laptop.isOpen(),
    setPaused(v) { paused = !!v; if (paused) setHover(null); idleFrames = 0; },
    bindLabel(id, el) { if (el) labels.set(id, el); else labels.delete(id); },
    dispose,
  };
}
