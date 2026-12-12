// The desk, seen from the chair: a cream paper wall, a kraft desk top, the brand's cobalt cutting mat, and everything on
// it built from printed card (reference: nushroomsdesk, a photographed desk you tap). Six objects are the navigation:
// the laptop (today), the file box (clients), the wall calendar, the cork board, the in-tray (sign-offs) and the ledger
// stack (money), the wallet (Sean's own money), the cart (his bills); the rest is dressing (lamp, mug, pen pot, flowers, a closed notebook, sticky notes, the name tag,
// stickers on the wall, scraps). Prints are made once from the data handed in.
import * as THREE from 'three';
import { printCard, rng, shade, rgba } from './lib/paperkit-2d.js';
import { Spring } from './lib/paper-motion.js';
import { paperMaterial } from './lib/paperkit-3d.js';
import { drinkById } from '../lib/drinks.js';
import { C, COLOUR_HEX, FONT, LIGHT_FLAT, LIGHT_STAND, rectC, rrectC, starPts, circlePts, tornRect, text, grid, speckle, base, ring, fillRRect, flatCard, standCard, slab, block, book, prism, wrapTexture, disc, plain } from './paint.js';

export const WALL_Z = -13;      // the wall's face
export const MAT_T = 0.06;      // the cutting mat's thickness: what sits on the mat sits this high
const hex = (name) => COLOUR_HEX[name] || C.butter;
const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s || '');
const up = (pts, h) => pts.map(([x, y]) => [x, y + h / 2]);   // a centred outline moved so its base is at y = 0

/* =============================================================================================================
   the room: wall, desk top, cutting mat
   ============================================================================================================= */
export function buildRoom(paper) {
  const g = new THREE.Group();
  // the wall: cream plaster paper, lit from the upper left, past every edge of the frame
  const WW = 120, WH = 44;
  const wallPrint = printCard(rectC(WW, WH), { pxPerUnit: 12, sheet: paper.sheet, seed: 10, bleed: C.cream2, paint: (P) => {
    P.gradient(shade(C.cream, 0.05), shade(C.cream, -0.05), Math.PI * 0.8);
    P.felt(0.22);
    speckle(P, shade(C.cream, -0.3), { n: 3000, r: 0.04, alpha: 0.045 }); speckle(P, '#ffffff', { n: 2400, r: 0.04, alpha: 0.1 });
  } });
  const wallMat = paperMaterial({ map: wrapTexture(wallPrint), normalMap: paper.normalMap, normalScale: 0.5 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(WW, WH), wallMat);
  wall.position.set(0, WH / 2, WALL_Z); wall.receiveShadow = true; wall.name = 'wall';
  // the desk top: kraft board printed with a wood grain, from the wall past the bottom of the frame
  const DW = 120, DD = 72;
  const deskPrint = printCard(rectC(DW, DD), { pxPerUnit: 10, sheet: paper.sheet, seed: 12, bleed: C.kraftDeep, paint: (P) => {
    P.gradient(shade(C.kraft, 0.1), shade(C.kraft, -0.04), Math.PI * 0.6); P.felt(0.35);
    P.draw((g2) => {   // grain: long wavy lines in two tones, denser toward the far edge
      g2.lineCap = 'round';
      for (let i = 0; i < 260; i++) {
        const y = P.box.y0 + P.r() * DD, len = 8 + P.r() * 34, x0 = P.box.x0 + P.r() * (DW - len), amp = 0.04 + P.r() * 0.1, ph = P.r() * 6;
        g2.strokeStyle = P.r() < 0.6 ? C.kraftDeep : shade(C.kraft, 0.22); g2.globalAlpha = 0.1 + P.r() * 0.14; g2.lineWidth = 0.03 + P.r() * 0.06;
        g2.beginPath(); for (let k = 0; k <= 24; k++) { const t = k / 24, x = x0 + t * len, yy = y + Math.sin(t * Math.PI * 1.2 + ph) * amp; k ? g2.lineTo(x, yy) : g2.moveTo(x, yy); } g2.stroke();
      }
      for (let i = 0; i < 5; i++) {   // knots
        const x = P.box.x0 + P.r() * DW, y = P.box.y0 + P.r() * DD; g2.strokeStyle = C.kraftDeep; g2.globalAlpha = 0.18; g2.lineWidth = 0.05;
        for (let k = 1; k <= 3; k++) { g2.beginPath(); g2.ellipse(x, y, 0.3 * k, 0.16 * k, 0.3, 0, Math.PI * 2); g2.stroke(); }
      }
    });
    speckle(P, C.kraftDeep, { n: 900, r: 0.04, alpha: 0.12 });
    const cz = WALL_Z + DD / 2;   // print y = cz - world z
    ring(P, -13.0, cz - 6.6, 1.45); ring(P, -11.4, cz - 4.3, 1.1, '#5a3a1c', 0.14);   // where the mug lives
  } });
  const deskMat = paperMaterial({ map: wrapTexture(deskPrint), normalMap: paper.normalMap, normalScale: 0.45 });
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(DW, DD), deskMat);
  desk.rotation.x = -Math.PI / 2; desk.position.set(0, 0, WALL_Z + DD / 2); desk.receiveShadow = true; desk.name = 'desk';
  // the cutting mat: the brand's cobalt graph paper, with a cutting mat's rulers, guides and circles
  const MW = 22, MH = 13, inset = 0.8;
  const mat = flatCard(paper, rrectC(MW, MH, 0.35), (P) => {
    base(P, C.cobalt, { speck: 0.4 });
    const box = { x0: -MW / 2 + inset, y0: -MH / 2 + inset, x1: MW / 2 - inset, y1: MH / 2 - inset };
    grid(P, box, 1, C.core, 0.15, 0.025); grid(P, box, 5, C.core, 0.34, 0.045);
    P.draw((g2) => {
      g2.strokeStyle = C.core; g2.globalAlpha = 0.28; g2.lineWidth = 0.03; g2.beginPath();
      g2.moveTo(box.x0, box.y0); g2.lineTo(box.x1, box.y1); g2.moveTo(box.x0, box.y1); g2.lineTo(box.x1, box.y0);
      for (const r of [1, 2, 3]) { g2.moveTo(r, 0); g2.arc(0, 0, r, 0, Math.PI * 2); }
      g2.stroke();
      g2.globalAlpha = 0.85; g2.beginPath();   // ruler ticks along every border
      for (let i = 0; i <= (MW - 2 * inset) * 2; i++) { const x = box.x0 + i * 0.5, l = i % 2 ? 0.18 : 0.34; g2.moveTo(x, box.y0); g2.lineTo(x, box.y0 - l); g2.moveTo(x, box.y1); g2.lineTo(x, box.y1 + l); }
      for (let i = 0; i <= (MH - 2 * inset) * 2; i++) { const y = box.y0 + i * 0.5, l = i % 2 ? 0.18 : 0.34; g2.moveTo(box.x0, y); g2.lineTo(box.x0 - l, y); g2.moveTo(box.x1, y); g2.lineTo(box.x1 + l, y); }
      g2.stroke();
    });
    for (let i = 0; i <= MW - 2 * inset; i += 2) text(P, String(i), box.x0 + i, box.y0 - 0.42, { size: 0.26, font: FONT.type, weight: '700', color: C.core, align: 'center', baseline: 'top', alpha: 0.9 });
    text(P, 'ONE MAN CREATIVES  ·  SELF-HEALING CUTTING MAT  ·  A2', 0, box.y1 + 0.38, { size: 0.3, font: FONT.display, weight: '700', color: C.core, align: 'center', alpha: 0.92 });
  }, { seed: 14, pxPerUnit: 36, back: false, thickness: MAT_T, edgeWidth: 0.06 });
  mat.position.set(0, 0, 1.5);
  g.add(wall, desk, mat);
  return g;
}

/* =============================================================================================================
   nav objects. Each build returns { group, anchorY, anchorZ, view } where view is the camera's goal when the object
   is opened: { y, z } relative to the group, dist, pitch (rad), yaw (rad).
   ============================================================================================================= */

/** today: the laptop, its screen a desktop of paper windows (what is due, this week's posts, the note) */
function buildLaptop(paper, info) {
  const g = new THREE.Group();
  const W = 13, D = 9, T = 0.5, LH = 8.6, LEAN = 0.3;
  const body = block(paper, W, T, D, { color: C.cream2 });
  // the deck: keys as cut ink squares with cream legends, a trackpad
  const deck = flatCard(paper, rrectC(W - 0.3, D - 0.3, 0.25), (P) => {
    base(P, C.cream, { speck: 0.3 });
    const rows = ['`1234567890-=', 'QWERTYUIOP[]', 'ASDFGHJKL;\'', 'ZXCVBNM,./'], kw = 0.72, kh = 0.62, gap = 0.1, top = D / 2 - 0.7;
    const keys = [];
    rows.forEach((r, ri) => { const n = r.length + (ri ? 2 : 1), w = n * (kw + gap) - gap; for (let i = 0; i < n; i++) keys.push([-w / 2 + i * (kw + gap), top - ri * (kh + gap) - kh, kw, r[i - (ri ? 1 : 0)] || '']); });
    const sy = top - 4 * (kh + gap) - kh; keys.push([-2.6, sy, 5.2, '']);
    for (let i = 0; i < 3; i++) { keys.push([-2.6 - (i + 1) * (kw + gap), sy, kw, '']); keys.push([2.6 + gap + i * (kw + gap), sy, kw, '']); }
    P.layer((g2) => { for (const [x, y, w] of keys) { g2.beginPath(); g2.roundRect(x, y, w, kh, 0.07); g2.fill(); } }, C.ink, { lip: 0.55, shadow: 0.6, depth: 0.5 });
    for (const [x, y, w, k] of keys) if (k) text(P, k, x + w / 2, y + 0.19, { size: 0.26, font: FONT.type, weight: '700', color: C.core, align: 'center', alpha: 0.85 });
    P.layer((g2) => fillRRect(g2, -2.5, -D / 2 + 0.45, 5, 2.1, 0.14), shade(C.cream, -0.07), { lip: 0.8, shadow: 0.4 });
    P.layer((g2) => { g2.beginPath(); g2.arc(5.5, -D / 2 + 0.6, 0.2, 0, Math.PI * 2); g2.fill(); }, C.butter, { lip: 0.8 });   // a sticker by the trackpad
  }, { seed: 21, pxPerUnit: 56, back: false, thickness: 0.04 });
  deck.position.y = T;
  // the lid: a standing card hinged at the back of the body, leaning back; the screen is the print
  const lid = standCard(paper, up(rrectC(W, LH, 0.3), LH), (P) => {
    base(P, C.cream2, { light: LIGHT_STAND, speck: 0.3 });
    const x0 = -W / 2 + 0.45, x1 = W / 2 - 0.45, y0 = 0.55, y1 = LH - 0.45;
    P.layer((g2) => fillRRect(g2, x0, y0, x1 - x0, y1 - y0, 0.12), C.cobalt, { lip: 0.5, shadow: 0.3 });   // the desktop
    P.layer((g2) => { g2.beginPath(); g2.ellipse(2.5, y0 - 0.9, 7.5, 2.4, 0, 0, Math.PI * 2); g2.fill(); }, C.mintDeep, { lip: 0.7, shadow: 0.5 });   // a paper hill
    P.layer((g2) => { g2.beginPath(); g2.arc(x1 - 1.1, y1 - 1.3, 0.55, 0, Math.PI * 2); g2.fill(); }, C.butter, { lip: 0.8 });   // the sun
    P.layer((g2) => { g2.beginPath(); g2.roundRect(x0, y1 - 0.42, x1 - x0, 0.42, [0, 0, 0.12, 0.12]); g2.fill(); }, C.core, { lip: 0.6, shadow: 0.4 });   // menu bar
    text(P, "sean's desk", x0 + 0.25, y1 - 0.3, { size: 0.24, font: FONT.ui, weight: '700', color: C.ink });
    text(P, info.dateLong, x1 - 0.25, y1 - 0.3, { size: 0.24, font: FONT.ui, weight: '400', color: C.ink, align: 'right', alpha: 0.85 });
    // window: today
    const ax0 = x0 + 0.35, ax1 = -0.2, ay0 = y0 + 1.1, ay1 = y1 - 0.8;
    P.layer((g2) => fillRRect(g2, ax0, ay0, ax1 - ax0, ay1 - ay0, 0.1), C.core, { lip: 0.8, shadow: 0.9 });
    P.layer((g2) => { g2.beginPath(); g2.roundRect(ax0, ay1 - 0.6, ax1 - ax0, 0.6, [0, 0, 0.1, 0.1]); g2.fill(); }, C.red, { lip: 0.7, shadow: 0.3 });
    [C.butter, C.core, C.cobaltLight].forEach((c, i) => P.draw((g2) => { g2.fillStyle = c; g2.beginPath(); g2.arc(ax0 + 0.28 + i * 0.3, ay1 - 0.3, 0.09, 0, Math.PI * 2); g2.fill(); }));
    text(P, 'TODAY', ax0 + 1.25, ay1 - 0.42, { size: 0.36, font: FONT.display, weight: '700', color: C.core, spacing: -0.004 });
    text(P, info.dateLong, ax0 + 0.3, ay1 - 1.08, { size: 0.36, font: FONT.hand, weight: '600', color: C.ink });
    const lines = info.dueLines.length ? info.dueLines : [{ title: 'nothing due. go touch grass.', late: false }];
    lines.slice(0, 7).forEach((l, i) => {
      const y = ay1 - 1.62 - i * 0.43;
      P.draw((g2) => { g2.strokeStyle = C.ink; g2.globalAlpha = 0.75; g2.lineWidth = 0.03; g2.strokeRect(ax0 + 0.3, y - 0.03, 0.24, 0.24); });
      text(P, clip(l.title, 24), ax0 + 0.66, y + 0.03, { size: 0.33, font: FONT.hand, weight: '500', color: l.late ? C.red : C.ink });
    });
    if (info.dueLines.length > 7) text(P, `+${info.dueLines.length - 7} more`, ax0 + 0.66, ay1 - 1.62 - 7 * 0.43, { size: 0.3, font: FONT.hand, color: C.ink, alpha: 0.6 });
    // window: this week
    const bx0 = 0.2, bx1 = x1 - 0.35, by0 = y0 + 2.75, by1 = ay1;
    P.layer((g2) => fillRRect(g2, bx0, by0, bx1 - bx0, by1 - by0, 0.1), C.core, { lip: 0.8, shadow: 0.9 });
    P.layer((g2) => { g2.beginPath(); g2.roundRect(bx0, by1 - 0.6, bx1 - bx0, 0.6, [0, 0, 0.1, 0.1]); g2.fill(); }, C.ink, { lip: 0.6, shadow: 0.3 });
    text(P, 'THIS WEEK', bx0 + 0.3, by1 - 0.4, { size: 0.26, font: FONT.type, weight: '700', color: C.core });
    text(P, `${info.weekPosts} posts`, bx1 - 0.3, by1 - 0.4, { size: 0.3, font: FONT.hand, weight: '600', color: C.butter, align: 'right' });
    info.week.forEach((d, i) => {
      const y = by1 - 1.05 - i * 0.4;
      text(P, d.label, bx0 + 0.3, y + 0.04, { size: 0.24, font: FONT.type, weight: d.today ? '700' : '400', color: d.today ? C.red : C.ink, alpha: d.today ? 1 : 0.7 });
      P.draw((g2) => { d.dots.slice(0, 7).forEach((c, k) => { g2.fillStyle = hex(c); g2.globalAlpha = 0.95; g2.beginPath(); g2.arc(bx0 + 1.5 + k * 0.33, y + 0.1, 0.12, 0, Math.PI * 2); g2.fill(); g2.strokeStyle = rgba(C.ink, 0.6); g2.lineWidth = 0.02; g2.stroke(); }); });
      if (d.today) P.draw((g2) => { g2.strokeStyle = C.red; g2.lineWidth = 0.035; g2.globalAlpha = 0.9; g2.beginPath(); g2.ellipse(bx0 + 0.72, y + 0.1, 0.56, 0.21, -0.06, 0, Math.PI * 2); g2.stroke(); });
    });
    // a sticky on the desktop: the note
    P.layer((g2) => { g2.save(); g2.translate((bx0 + bx1) / 2, y0 + 1.65); g2.rotate(0.04); g2.fillRect(-(bx1 - bx0) / 2 + 0.2, -0.95, bx1 - bx0 - 0.4, 1.9); g2.restore(); }, C.butter, { lip: 0.8, shadow: 0.9 });
    text(P, info.note, (bx0 + bx1) / 2, y0 + 1.45, { size: 0.3, font: FONT.hand, weight: '600', color: C.ink, align: 'center', maxW: bx1 - bx0 - 0.7, rotate: 0.04 });
    // the dock
    P.layer((g2) => fillRRect(g2, -3.3, y0 + 0.15, 6.6, 0.74, 0.18), rgba(C.ink, 0.9), { lip: 0.5, shadow: 0.5 });
    [C.red, C.butter, C.cobaltLight, C.pink, C.mint, C.kraft, C.core].forEach((c, i) => P.layer((g2) => fillRRect(g2, -3.05 + i * 0.92, y0 + 0.27, 0.5, 0.5, 0.1), c, { lip: 0.7, shadow: 0.5 }));
  }, { seed: 22, pxPerUnit: 80, thickness: 0.22, edgeWidth: 0.06, contact: 0, backRes: 0.6, back: (P) => {
    // the outside of the lid is only ever seen shut, from the chair: rotated 180 deg from the standing lid, so
    // everything here is authored upside-down (x -> -x, y -> LH - y, text turned round)
    base(P, C.cream2, { light: LIGHT_STAND, speck: 0.4 });
    P.layer((g2) => { g2.beginPath(); starPts(0.9).forEach(([x, y], i) => (i ? g2.lineTo(x - 1.6, y + LH / 2 - 0.4) : g2.moveTo(x - 1.6, y + LH / 2 - 0.4))); g2.closePath(); g2.fill(); }, C.red, { lip: 0.8 });
    P.layer((g2) => { g2.beginPath(); g2.arc(2.2, LH / 2 + 1.2, 0.95, 0, Math.PI * 2); g2.fill(); }, C.butter, { lip: 0.8 });
    P.draw((g2) => { g2.fillStyle = C.ink; g2.beginPath(); g2.arc(2.52, LH / 2 + 1.0, 0.11, 0, Math.PI * 2); g2.arc(1.88, LH / 2 + 1.0, 0.11, 0, Math.PI * 2); g2.fill(); g2.strokeStyle = C.ink; g2.lineWidth = 0.09; g2.lineCap = 'round'; g2.beginPath(); g2.arc(2.2, LH / 2 + 1.35, 0.45, Math.PI * 0.15, Math.PI * 0.85); g2.stroke(); });
    P.layer((g2) => fillRRect(g2, -3.8, LH / 2 + 2.2, 4.4, 1.0, 0.1), C.cobalt, { lip: 0.8 });
    text(P, 'ONE MAN CREATIVES', -1.6, LH / 2 + 2.85, { size: 0.36, font: FONT.display, weight: '700', color: C.core, align: 'center', rotate: Math.PI });
    P.layer((g2) => fillRRect(g2, 1.6, LH - 1.8, 2.6, 0.6, 0.06), C.pink, { lip: 0.8 });
    text(P, 'post more!!', 2.9, LH - 1.36, { size: 0.34, font: FONT.hand, weight: '600', color: C.ink, align: 'center', rotate: Math.PI });
  } });
  const hingeG = new THREE.Group(); hingeG.position.set(0, T + 0.13, -D / 2 + 0.25); hingeG.add(lid);
  g.add(body, deck, hingeG);
  // the boot screen: a plane over the screen area that draws the start-up (ink, a cursor, the logo and a progress
  // bar) and then clears to show the printed desktop; hidden once the laptop is on
  const sx0 = -W / 2 + 0.45, sx1 = W / 2 - 0.45, sy0 = 0.55, sy1 = LH - 0.45;
  const bc = document.createElement('canvas'); bc.width = 640; bc.height = Math.round(640 * (sy1 - sy0) / (sx1 - sx0)); const bg = bc.getContext('2d');
  const bootTex = new THREE.CanvasTexture(bc); bootTex.colorSpace = THREE.SRGBColorSpace;
  const bootMat = new THREE.MeshBasicMaterial({ map: bootTex, transparent: true, opacity: 1, toneMapped: false });
  const boot = new THREE.Mesh(new THREE.PlaneGeometry(sx1 - sx0, sy1 - sy0), bootMat); boot.position.set((sx0 + sx1) / 2, (sy0 + sy1) / 2, 0.125); boot.visible = false; hingeG.add(boot);
  const drawBoot = (t) => {
    const w = bc.width, h = bc.height; bg.clearRect(0, 0, w, h);
    bg.fillStyle = '#1a1430'; bg.fillRect(0, 0, w, h);
    if (t > 0.5 && t < 0.95 && Math.floor(t * 6) % 2 === 0) { bg.fillStyle = C.core; bg.fillRect(30, 28, 10, 20); }   // a cursor blinking
    if (t > 0.95) {
      const k = Math.min(1, (t - 0.95) / 0.25);
      bg.globalAlpha = k;
      bg.fillStyle = C.butter; bg.beginPath(); starPts(42).forEach(([x, y], i) => (i ? bg.lineTo(w / 2 + x, h / 2 - 64 - y) : bg.moveTo(w / 2 + x, h / 2 - 64 - y))); bg.closePath(); bg.fill();
      bg.fillStyle = C.core; bg.textAlign = 'center'; bg.font = `700 40px ${FONT.display}`; bg.fillText("sean's desk", w / 2, h / 2 + 16);
      bg.font = `400 15px ${FONT.type}`; bg.globalAlpha = k * 0.7; bg.fillText('setting the desk…', w / 2, h / 2 + 44);
      const p = Math.min(1, Math.max(0, (t - 1.1) / 1.0)), bw = 220, bx = w / 2 - bw / 2, by = h / 2 + 64;
      bg.globalAlpha = k; bg.strokeStyle = C.core; bg.lineWidth = 2; bg.strokeRect(bx, by, bw, 12); bg.fillStyle = C.butter; bg.fillRect(bx + 2, by + 2, (bw - 4) * p, 8);
      bg.globalAlpha = 1;
    }
    bootTex.needsUpdate = true;
  };
  // the lid: closed = lying on the deck (-90 deg), open = leaning back (LEAN). A spring with a paper overshoot.
  const open = new Spring({ value: 0, hz: 1.3, zeta: 0.55 });
  let state = 'closed', bootT = 0, resolveBoot = null;   // closed | opening | on
  const laptop = {
    isOpen: () => state !== 'closed',
    open({ instant = false } = {}) {
      if (state !== 'closed') return Promise.resolve();
      if (instant) { state = 'on'; open.reset(1); hingeG.rotation.x = -LEAN; return Promise.resolve(); }   // already on when the desk is re-set
      state = 'opening'; bootT = 0; open.set(1); boot.visible = true; bootMat.opacity = 1; drawBoot(0);
      return new Promise((res) => { resolveBoot = res; });
    },
    close() { if (state === 'closed') return; state = 'closed'; open.set(0); boot.visible = false; resolveBoot?.(); resolveBoot = null; },
    update(dt) {
      const o = open.step(dt);
      hingeG.rotation.x = Math.PI / 2 - Math.max(0, o) * (Math.PI / 2 + LEAN);
      if (state === 'opening') {
        bootT += dt;
        if (bootT < 2.3) drawBoot(bootT);
        else if (bootT < 2.75) { bootMat.opacity = 1 - (bootT - 2.3) / 0.45; }
        else { state = 'on'; boot.visible = false; resolveBoot?.(); resolveBoot = null; }
      }
    },
    settled: () => open.settled && state !== 'opening',
    debug: () => ({ state, bootT: +bootT.toFixed(2), opacity: +bootMat.opacity.toFixed(2), visible: boot.visible, angle: +hingeG.rotation.x.toFixed(2) }),
    // where the label hangs: over the lid's top when open, over the closed lid when shut
    anchor() { const o = Math.max(0, Math.min(1, open.x)); return { y: T + 0.35 + o * (Math.cos(LEAN) * LH - 0.1), z: -o * (D / 2 + Math.sin(LEAN) * LH) }; },
  };
  laptop.update(0);
  g.userData.laptop = laptop;
  return { group: g, anchorY: T + Math.cos(LEAN) * LH + 0.25, anchorZ: -D / 2 - Math.sin(LEAN) * LH, anchorAt: laptop.anchor, view: { y: 4.4, z: -1.5, dist: 19, pitch: 0.3, yaw: 0 } };
}

/** clients: a red magazine file with a cream folder per client, its name on a coloured tab */
function buildFileBox(paper, info) {
  const g = new THREE.Group();
  const W = 5.8, D = 3.8, H = 4.6, FH = 3.3;
  const clients = info.clients.length ? info.clients : [{ short: 'nobody yet', colour: 'butter' }];
  const n = Math.min(6, clients.length);
  g.add(flatCard(paper, rectC(W, D), (P) => { base(P, C.redDeep, { speck: 0.3 }); }, { seed: 30, pxPerUnit: 24, back: false, thickness: 0.05 }));
  for (let i = 0; i < n; i++) {
    const c = clients[i], fw = W - 0.5, fh = H - 0.5 + (n - 1 - i) * 0.22, tabW = 1.7, tabX = -fw / 2 + 0.15 + ((i % 3) * (fw - tabW - 0.3)) / 2;
    const pts = [[-fw / 2, 0], [fw / 2, 0], [fw / 2, fh], [tabX + tabW, fh], [tabX + tabW - 0.08, fh + 0.6], [tabX + 0.08, fh + 0.6], [tabX, fh], [-fw / 2, fh]];
    const f = standCard(paper, pts, (P) => {
      base(P, C.core, { light: LIGHT_STAND, speck: 0.4 });
      P.layer((g2) => fillRRect(g2, tabX + 0.06, fh - 0.08, tabW - 0.12, 0.62, 0.06), hex(c.colour), { lip: 0.8, shadow: 0.5 });
      text(P, clip(c.short, 10), tabX + tabW / 2, fh + 0.2, { size: 0.3, font: FONT.type, weight: '700', color: C.ink, align: 'center', maxW: tabW - 0.25 });
    }, { seed: 31 + i, pxPerUnit: 56, back: 'mirror', thickness: 0.05, contact: 0, folds: [] });
    f.position.set(0, 0.05, -D / 2 + 0.55 + i * ((D - 1.1) / Math.max(1, n - 1)));
    g.add(f);
  }
  const red = (label) => (P) => {
    base(P, C.red, { light: LIGHT_STAND, speck: 0.5 });
    if (label) {
      P.layer((g2) => fillRRect(g2, -1.75, FH - 1.35, 3.5, 0.8, 0.07), C.cream, { lip: 0.8 });
      text(P, 'CLIENTS', 0, FH - 0.78, { size: 0.5, font: FONT.display, weight: '700', color: C.ink, align: 'center', spacing: -0.004 });
      text(P, `${info.clients.length} on the desk`, 0, FH - 2.1, { size: 0.42, font: FONT.hand, weight: '600', color: C.core, align: 'center' });
      P.draw((g2) => { g2.strokeStyle = C.butter; g2.globalAlpha = 0.9; g2.lineWidth = 0.06; g2.beginPath(); for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 + i * (Math.PI * 4 / 5); const x = 2.2 + Math.cos(a) * 0.4, y = 0.7 + Math.sin(a) * 0.4; i ? g2.lineTo(x, y) : g2.moveTo(x, y); } g2.stroke(); });
    }
  };
  const front = standCard(paper, [[-W / 2, 0], [W / 2, 0], [W / 2, FH], [-W / 2, FH]], red(true), { seed: 38, pxPerUnit: 48, back: 'mirror' }); front.position.z = D / 2 - 0.03;
  const backW = standCard(paper, [[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], red(false), { seed: 39, pxPerUnit: 32, back: 'mirror' }); backW.position.z = -D / 2 + 0.03; backW.rotation.y = Math.PI;
  const left = standCard(paper, [[-D / 2, 0], [D / 2, 0], [D / 2, FH], [-D / 2, H]], red(false), { seed: 40, pxPerUnit: 32, back: 'mirror' }); left.position.x = -W / 2 + 0.03; left.rotation.y = -Math.PI / 2;
  const right = standCard(paper, [[-D / 2, 0], [D / 2, 0], [D / 2, H], [-D / 2, FH]], red(false), { seed: 41, pxPerUnit: 32, back: 'mirror' }); right.position.x = W / 2 - 0.03; right.rotation.y = Math.PI / 2;
  g.add(front, backW, left, right);
  return { group: g, anchorY: H + 0.8, anchorZ: 0, view: { y: 2.4, z: 0, dist: 13.5, pitch: 0.42, yaw: 0.05 } };
}

/** calendar: a wall calendar hanging on a pin, this month's grid with a sticker on every day that has a post */
function buildCalendar(paper, info) {
  const g = new THREE.Group();
  const W = 6.6, H = 8.0, cal = info.cal;
  const page = standCard(paper, up(rrectC(W, H, 0.12), H), (P) => {
    base(P, C.core, { light: LIGHT_STAND, speck: 0.5 });
    P.layer((g2) => { g2.beginPath(); g2.roundRect(-W / 2, H - 1.7, W, 1.7, [0, 0, 0.12, 0.12]); g2.fill(); }, C.red, { lip: 0.8, shadow: 0.8 });
    text(P, cal.title, 0, H - 0.95, { size: 0.62, font: FONT.display, weight: '700', color: C.core, align: 'center', upper: true, spacing: -0.006, maxW: W - 0.7 });
    text(P, 'ONE MAN CREATIVES', 0, H - 1.42, { size: 0.22, font: FONT.type, weight: '700', color: C.core, align: 'center', alpha: 0.85, spacing: 0.02 });
    const gx0 = -W / 2 + 0.3, gw = (W - 0.6) / 7, rows = Math.ceil((cal.first + cal.days) / 7), gy1 = H - 2.35, gh = (gy1 - 0.4) / rows;
    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => text(P, d, gx0 + gw * (i + 0.5), gy1 + 0.14, { size: 0.24, font: FONT.type, weight: '700', color: C.cobalt, align: 'center' }));
    P.draw((g2) => {
      g2.strokeStyle = C.cobaltLight; g2.globalAlpha = 0.45; g2.lineWidth = 0.02; g2.beginPath();
      for (let r = 0; r <= rows; r++) { g2.moveTo(gx0, gy1 - r * gh); g2.lineTo(gx0 + 7 * gw, gy1 - r * gh); }
      for (let c = 0; c <= 7; c++) { g2.moveTo(gx0 + c * gw, gy1); g2.lineTo(gx0 + c * gw, gy1 - rows * gh); }
      g2.stroke();
    });
    const stickers = { butter: [], red: [], cobalt: [], pink: [], mint: [], kraft: [] };
    for (let d = 1; d <= cal.days; d++) {
      const i = cal.first + d - 1, col = i % 7, row = Math.floor(i / 7);
      const cx = gx0 + gw * col, cy = gy1 - gh * (row + 1);
      text(P, String(d), cx + 0.09, cy + gh - 0.3, { size: 0.24, font: FONT.type, weight: d === cal.today ? '700' : '400', color: d === cal.today ? C.red : C.ink, alpha: d === cal.today ? 1 : 0.8 });
      (cal.marks[d] || []).slice(0, 3).forEach((c, k) => { (stickers[c] || stickers.butter).push([cx + gw - 0.22 - k * 0.22, cy + 0.2 + (k % 2) * 0.06]); });
      if (d === cal.today) P.draw((g2) => { g2.strokeStyle = C.red; g2.lineWidth = 0.04; g2.beginPath(); g2.ellipse(cx + 0.24, cy + gh - 0.22, 0.24, 0.19, -0.1, 0, Math.PI * 2); g2.stroke(); });
    }
    for (const c in stickers) if (stickers[c].length) P.layer((g2) => { for (const [x, y] of stickers[c]) { g2.beginPath(); g2.arc(x, y, 0.12, 0, Math.PI * 2); g2.fill(); } }, hex(c), { lip: 0.7, shadow: 0.7, depth: 0.7 });
    P.draw((g2) => { g2.fillStyle = C.ink; g2.globalAlpha = 0.85; g2.beginPath(); g2.arc(0, H - 0.28, 0.1, 0, Math.PI * 2); g2.fill(); });   // the hole
  }, { seed: 51, pxPerUnit: 64, folds: [], back: false, thickness: 0.06, contact: 0 });
  page.rotation.z = -0.015;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), plain(C.red)); pin.position.set(0, H - 0.28, 0.2); pin.castShadow = true;
  g.add(page, pin);
  return { group: g, anchorY: H + 0.4, anchorZ: 0, view: { y: H / 2 - 0.2, z: 0, dist: 13.5, pitch: 0.1, yaw: 0 } };
}

/** board: a cork board in a wood frame, hung from a pin by a string, index cards pinned in four lanes */
function buildBoard(paper, info) {
  const g = new THREE.Group();
  const W = 19, H = 10, F = 0.55, lanes = info.lanes;
  const laneW = (W - 2 * F - 0.4) / 4, laneX = (i) => -W / 2 + F + 0.2 + laneW * (i + 0.5);
  const board = standCard(paper, up(rectC(W, H), H), (P) => {
    base(P, C.kraft, { light: LIGHT_STAND, felt: 0.6 });
    speckle(P, C.kraftDeep, { n: 2600, r: 0.045, alpha: 0.35 }); speckle(P, shade(C.kraft, 0.3), { n: 1500, r: 0.04, alpha: 0.35 });
    P.layer((g2) => { g2.fillRect(-W / 2, 0, W, F); g2.fillRect(-W / 2, H - F, W, F); g2.fillRect(-W / 2, 0, F, H); g2.fillRect(W / 2 - F, 0, F, H); }, C.kraftDeep, { lip: 0.9, shadow: 0.8 });
    P.draw((g2) => { g2.strokeStyle = shade(C.kraftDeep, -0.3); g2.globalAlpha = 0.5; g2.lineWidth = 0.03; g2.strokeRect(-W / 2 + F / 2, F / 2, W - F, H - F); });   // the frame's moulding line
    lanes.forEach((l, i) => {
      P.layer((g2) => fillRRect(g2, laneX(i) - laneW / 2 + 0.25, H - F - 0.78, laneW - 0.5, 0.52, 0.05), C.ink, { lip: 0.6 });
      text(P, l.name, laneX(i), H - F - 0.41, { size: 0.3, font: FONT.type, weight: '700', color: C.core, align: 'center', upper: true, spacing: 0.012 });
    });
  }, { seed: 61, pxPerUnit: 64, back: false, thickness: 0.25, edgeWidth: 0.07, folds: [], contact: 0 });
  g.add(board);
  const pinGeo = new THREE.SphereGeometry(0.13, 10, 8), needle = new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), needleMat = plain(C.metal);
  lanes.forEach((l, i) => l.cards.slice(0, 3).forEach((card, k) => {
    const cw = laneW - 0.7, ch = 2.1, tiltR = (((i * 31 + k * 17) % 11) / 11 - 0.5) * 0.1;
    const m = standCard(paper, rectC(cw, ch), (P) => {
      base(P, C.core, { light: LIGHT_STAND, speck: 0.4 });
      P.draw((g2) => { g2.strokeStyle = C.red; g2.globalAlpha = 0.7; g2.lineWidth = 0.03; g2.beginPath(); g2.moveTo(-cw / 2, ch / 2 - 0.55); g2.lineTo(cw / 2, ch / 2 - 0.55); g2.stroke(); g2.strokeStyle = C.cobaltLight; g2.globalAlpha = 0.5; g2.beginPath(); for (let y = ch / 2 - 0.95; y > -ch / 2; y -= 0.38) { g2.moveTo(-cw / 2, y); g2.lineTo(cw / 2, y); } g2.stroke(); });
      P.draw((g2) => { g2.fillStyle = hex(card.colour); g2.beginPath(); g2.arc(-cw / 2 + 0.3, ch / 2 - 0.3, 0.14, 0, Math.PI * 2); g2.fill(); });
      text(P, clip(card.title, 18), -cw / 2 + 0.55, ch / 2 - 0.2, { size: 0.33, font: FONT.hand, weight: '600', color: C.ink, maxW: cw - 0.7 });
      if (card.due) text(P, card.due, -cw / 2 + 0.2, -ch / 2 + 0.22, { size: 0.21, font: FONT.type, color: card.late ? C.red : C.ink, alpha: card.late ? 1 : 0.65, weight: card.late ? '700' : '400' });
    }, { seed: 70 + i * 4 + k, pxPerUnit: 64, folds: [], back: false, thickness: 0.05, edgeWidth: 0.045, contact: 0 });
    const holder = new THREE.Group(); holder.position.set(laneX(i), H - F - 1.15 - k * 2.5, 0.125 + 0.04 + k * 0.012); holder.rotation.z = tiltR;
    m.position.y = -ch;    // hang the card from the pin at its top
    holder.add(m);
    const pin = new THREE.Mesh(pinGeo, plain(k % 2 ? C.red : C.cobalt)); pin.position.set(0, -0.2, 0.18); pin.castShadow = true;
    const nd = new THREE.Mesh(needle, needleMat); nd.rotation.x = Math.PI / 2; nd.position.set(0, -0.2, 0.05);
    holder.add(pin, nd); g.add(holder);
  }));
  // the string it hangs by, and the pin in the wall
  const strMat = plain(C.ink), apex = new THREE.Vector3(0, H + 2.4, 0.1);
  for (const sx of [-W / 2 + 0.6, W / 2 - 0.6]) {
    const a = new THREE.Vector3(sx, H - 0.1, 0.1), len = a.distanceTo(apex);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len, 5), strMat);
    s.position.copy(a).lerp(apex, 0.5); s.rotation.z = Math.atan2(sx - apex.x, apex.y - a.y); s.castShadow = true; g.add(s);
  }
  const nail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), plain(C.red)); nail.position.copy(apex); nail.position.z += 0.1; g.add(nail);
  return { group: g, anchorY: H + 0.5, anchorZ: 0, view: { y: H / 2 + 0.2, z: 0, dist: 21, pitch: 0.1, yaw: 0 } };
}

/** approvals: an in-tray, envelopes waiting for a signature */
function buildTray(paper, info) {
  const g = new THREE.Group();
  const W = 6.6, D = 4.6, wallH = 1.5;
  g.add(flatCard(paper, rectC(W, D), (P) => { base(P, C.cobaltDeep, { speck: 0.5 }); }, { seed: 81, pxPerUnit: 32, back: false }));
  const wallPaint = (label) => (P) => {
    base(P, C.cobalt, { light: LIGHT_STAND });
    speckle(P, C.core, { n: 60, r: 0.02, alpha: 0.25 });
    if (label) {
      text(P, 'IN', -W / 2 + 0.4, 0.38, { size: 0.78, font: FONT.display, weight: '700', color: C.core });
      text(P, 'waiting on sign-off', W / 2 - 0.35, 0.5, { size: 0.22, font: FONT.type, color: C.core, align: 'right', alpha: 0.85 });
    }
  };
  const notch = [[-W / 2, 0], [W / 2, 0], [W / 2, wallH], [1.3, wallH], [1.0, wallH - 0.5], [-1.0, wallH - 0.5], [-1.3, wallH], [-W / 2, wallH]];
  const frontW = standCard(paper, notch, wallPaint(true), { seed: 82, pxPerUnit: 48, back: 'mirror', folds: ['bottom'] }); frontW.position.z = D / 2 - 0.03;
  const backW = standCard(paper, [[-W / 2, 0], [W / 2, 0], [W / 2, wallH], [-W / 2, wallH]], wallPaint(false), { seed: 83, pxPerUnit: 32, back: 'mirror' }); backW.position.z = -D / 2 + 0.03; backW.rotation.y = Math.PI;
  const sideP = [[-D / 2, 0], [D / 2, 0], [D / 2, wallH], [-D / 2, wallH]];
  const leftW = standCard(paper, sideP, wallPaint(false), { seed: 84, pxPerUnit: 32, back: 'mirror' }); leftW.position.x = -W / 2 + 0.03; leftW.rotation.y = -Math.PI / 2;
  const rightW = standCard(paper, sideP, wallPaint(false), { seed: 85, pxPerUnit: 32, back: 'mirror' }); rightW.position.x = W / 2 - 0.03; rightW.rotation.y = Math.PI / 2;
  g.add(frontW, backW, leftW, rightW);
  const letters = info.approvals.length ? info.approvals : [{ title: 'inbox zero', client: '' }];
  letters.slice(0, 4).forEach((a, i) => {
    const env = buildEnvelope(paper, a, 90 + i);
    env.position.set((((i * 37) % 7) / 7 - 0.5) * 0.5, 0.07 + i * 0.065, (((i * 53) % 5) / 5 - 0.5) * 0.4); env.rotation.y = (((i * 29) % 9) / 9 - 0.5) * 0.3;
    g.add(env);
  });
  return { group: g, anchorY: wallH + 0.7, anchorZ: 0, view: { y: 0.8, z: 0, dist: 13, pitch: 0.58, yaw: -0.1 } };
}
function buildEnvelope(paper, a, seed) {
  const w = 4.2, h = 2.8;
  return flatCard(paper, rectC(w, h), (P) => {
    base(P, C.core, { speck: 0.4 });
    P.draw((g2) => {   // airmail border: red and cobalt dashes chasing each other round the edge
      g2.lineWidth = 0.14; g2.setLineDash([0.4, 0.4]);
      g2.strokeStyle = C.red; g2.strokeRect(-w / 2 + 0.17, -h / 2 + 0.17, w - 0.34, h - 0.34);
      g2.lineDashOffset = 0.4; g2.strokeStyle = C.cobalt; g2.strokeRect(-w / 2 + 0.17, -h / 2 + 0.17, w - 0.34, h - 0.34);
      g2.setLineDash([]); g2.strokeStyle = rgba(C.ink, 0.45); g2.lineWidth = 0.025;
      g2.beginPath(); g2.moveTo(-w / 2 + 0.32, h / 2 - 0.32); g2.lineTo(0, -0.05); g2.lineTo(w / 2 - 0.32, h / 2 - 0.32); g2.stroke();
    });
    P.layer((g2) => fillRRect(g2, w / 2 - 1.1, h / 2 - 1.15, 0.7, 0.8, 0.03), C.butter, { lip: 0.7 });
    P.marks('dot', { color: C.red, alpha: 0.5, size: 0.04, density: 0.8, region: { x0: w / 2 - 1.08, y0: h / 2 - 1.13, x1: w / 2 - 0.42, y1: h / 2 - 0.37 } });
    text(P, clip(a.title, 22), -w / 2 + 0.45, -0.4, { size: 0.3, font: FONT.hand, weight: '600', color: C.ink, maxW: w - 1 });
    text(P, a.client, -w / 2 + 0.45, -0.82, { size: 0.19, font: FONT.type, color: C.ink, alpha: 0.7 });
    text(P, 'SIGN HERE', w / 2 - 0.5, -h / 2 + 0.6, { size: 0.26, font: FONT.type, weight: '700', color: C.red, align: 'right', rotate: -0.18, alpha: 0.9 });
  }, { seed, pxPerUnit: 56, back: false, thickness: 0.05 });
}

/** money: two books, spines to the chair, the ledger on top; a receipt sticking out from between them, a price tag */
function buildLedger(paper, info) {
  const g = new THREE.Group();
  const under = book(paper, 6.6, 1.2, 7.8, { cover: C.kraftDeep, seed: 100, spine: (P) => {
    base(P, C.kraftDeep, { light: LIGHT_STAND, felt: 0.5 });
    P.layer((g2) => { g2.fillRect(-3.3, -0.6, 0.5, 1.2); g2.fillRect(2.8, -0.6, 0.5, 1.2); }, C.butter, { lip: 0.8 });
    text(P, 'TAX · RECEIPTS · 2025', 0, -0.12, { size: 0.42, font: FONT.type, weight: '700', color: C.core, align: 'center', maxW: 5.2 });
  } });
  const W = 5.4, D = 6.8, T = 0.85;
  const cover = flatCard(paper, rrectC(W - 0.1, D - 0.1, 0.1), (P) => {
    base(P, C.cobaltDeep, { felt: 0.5 });
    P.layer((g2) => g2.fillRect(-W / 2 + 0.05, -D / 2 + 0.05, 0.6, D - 0.1), C.red, { lip: 0.8 });
    P.layer((g2) => fillRRect(g2, -1.3, 0.3, 3.1, 2.0, 0.06), C.core, { lip: 0.9 });
    text(P, 'LEDGER', 0.25, 1.7, { size: 0.54, font: FONT.type, weight: '700', color: C.ink, align: 'center' });
    text(P, info.monthLabel, 0.25, 1.22, { size: 0.28, font: FONT.type, color: C.ink, align: 'center', alpha: 0.75 });
    text(P, 'one man creatives', 0.25, 0.7, { size: 0.32, font: FONT.hand, color: C.cobalt, align: 'center' });
  }, { seed: 101, pxPerUnit: 48, back: false, thickness: 0.03 });
  const ledger = book(paper, W, T, D, { cover: C.cobaltDeep, seed: 102, spine: (P) => {
    base(P, C.cobaltDeep, { light: LIGHT_STAND, felt: 0.5 });
    P.layer((g2) => g2.fillRect(-W / 2, -T / 2, W, T), C.red, { lip: 0.8, shadow: 0 });
    text(P, `LEDGER  ·  ${info.monthLabel.toUpperCase()}`, 0, -0.12, { size: 0.4, font: FONT.display, weight: '700', color: C.core, align: 'center', spacing: -0.004, maxW: W - 0.5 });
  } });
  const top = new THREE.Group(); top.position.set(0.3, 1.2, 0.3); top.rotation.y = 0.06;
  cover.position.y = T; top.add(ledger, cover);
  g.add(under, top);
  const receipt = flatCard(paper, rectC(1.9, 5.6), (P) => {
    base(P, C.core, { speck: 0.3 });
    const x0 = -0.8, tp = 2.65;
    text(P, 'ONE MAN CREATIVES', 0, tp, { size: 0.17, font: FONT.type, weight: '700', color: C.ink, align: 'center' });
    text(P, '*** RETAINERS ***', 0, tp - 0.32, { size: 0.15, font: FONT.type, color: C.ink, align: 'center', alpha: 0.8 });
    info.receipt.slice(0, 6).forEach((l, i) => {
      text(P, clip(l.name, 9), x0, tp - 0.7 - i * 0.28, { size: 0.16, font: FONT.type, color: C.ink, alpha: 0.85 });
      text(P, l.amount, 0.8, tp - 0.7 - i * 0.28, { size: 0.16, font: FONT.type, color: C.ink, align: 'right', alpha: 0.85 });
    });
    P.draw((g2) => { g2.strokeStyle = C.ink; g2.globalAlpha = 0.6; g2.lineWidth = 0.02; g2.setLineDash([0.08, 0.06]); g2.beginPath(); g2.moveTo(x0, tp - 2.5); g2.lineTo(0.8, tp - 2.5); g2.stroke(); });
    text(P, 'STILL OWED', x0, tp - 2.8, { size: 0.17, font: FONT.type, weight: '700', color: C.ink });
    text(P, info.owed, 0.8, tp - 2.8, { size: 0.18, font: FONT.type, weight: '700', color: info.owedN ? C.red : C.ink, align: 'right' });
    P.draw((g2) => { g2.fillStyle = C.ink; g2.globalAlpha = 0.85; let x = x0; while (x < 0.75) { const w = 0.03 + P.r() * 0.06; g2.fillRect(x, -2.5, w, 0.5); x += w + 0.03 + P.r() * 0.05; } });
    text(P, 'thank you, come again', 0, -2.62, { size: 0.13, font: FONT.type, color: C.ink, align: 'center', alpha: 0.7, baseline: 'top' });
  }, { seed: 103, pxPerUnit: 72, back: false, thickness: 0.03 });
  receipt.position.set(1.4, 1.2, 2.6); receipt.rotation.y = -0.55;
  g.add(receipt);
  const tag = flatCard(paper, [[-1.2, -0.55], [0.8, -0.55], [1.2, 0], [0.8, 0.55], [-1.2, 0.55]], (P) => {
    base(P, C.kraft, { felt: 0.5 });
    P.draw((g2) => { g2.fillStyle = C.ink; g2.globalAlpha = 0.8; g2.beginPath(); g2.arc(0.85, 0, 0.09, 0, Math.PI * 2); g2.fill(); g2.strokeStyle = C.red; g2.globalAlpha = 0.9; g2.lineWidth = 0.04; g2.beginPath(); g2.moveTo(0.85, 0); g2.quadraticCurveTo(1.4, 0.3, 1.2, 0.6); g2.stroke(); });
    text(P, info.owedN ? 'owed' : 'paid up', -1.05, 0.14, { size: 0.28, font: FONT.type, weight: '700', color: C.ink });
    text(P, info.owed, -1.05, -0.3, { size: 0.4, font: FONT.hand, weight: '700', color: info.owedN ? C.red : C.ink });
  }, { seed: 104, pxPerUnit: 72, back: false, thickness: 0.05 });
  tag.position.set(-0.9, 1.2 + T + 0.03, 2.1); tag.rotation.y = 0.35;
  g.add(tag);
  return { group: g, anchorY: 1.2 + T + 0.6, anchorZ: -1.5, view: { y: 1.4, z: 0.5, dist: 12.5, pitch: 0.5, yaw: 0.12 } };
}

/** the wallet: a kraft bifold lying on the mat with its cards fanned out of the top, two notes out of the side and
 *  loose coins beside it; a tag says what is in it. Sean's own money, apart from the ledger's business. */
function buildWallet(paper, info) {
  const g = new THREE.Group();
  const W = 4.0, D = 2.7, H = 0.3, CARD_T = 0.04, COVER_T = 0.12;
  const w = info.wallet || {};
  const cards = (w.cards && w.cards.length ? w.cards : [{ name: 'cash', colour: 'butter', kind: 'cash' }, { name: 'card', colour: 'cobalt', kind: 'card' }, { name: 'e-wallet', colour: 'red', kind: 'ewallet' }]).slice(0, 3);
  // the lower half of the fold: a kraft block; the cards lie on it, and the cover closes over them
  g.add(block(paper, W, H, D, { color: C.kraftDeep }));
  const cardW = 2.3, cardD = 1.45;
  cards.forEach((c, i) => {
    const col = hex(c.colour), dark = ['cobalt', 'red'].includes(c.colour);
    const card = flatCard(paper, rrectC(cardW, cardD, 0.12), (P) => {
      base(P, col, { speck: 0.3 });
      P.layer((g2) => fillRRect(g2, -cardW / 2 + 0.22, 0.12, 0.42, 0.32, 0.05), dark ? C.butter : C.core, { lip: 0.8 });   // the chip
      text(P, clip(c.name, 12).toUpperCase(), -cardW / 2 + 0.22, -0.22, { size: 0.3, font: FONT.display, weight: '700', color: dark ? C.core : C.ink, spacing: -0.004, maxW: cardW - 0.5 });
      text(P, c.kind === 'cash' ? 'notes & coins' : '••••  ••••  ••••', -cardW / 2 + 0.22, -0.5, { size: 0.17, font: FONT.type, weight: '700', color: dark ? C.core : C.ink, alpha: 0.8 });
      P.draw((g2) => { g2.fillStyle = dark ? C.core : C.ink; g2.globalAlpha = 0.5; g2.beginPath(); g2.arc(cardW / 2 - 0.38, -0.4, 0.14, 0, Math.PI * 2); g2.arc(cardW / 2 - 0.22, -0.4, 0.14, 0, Math.PI * 2); g2.fill(); });
    }, { seed: 410 + i, pxPerUnit: 72, back: false, thickness: CARD_T });
    // fanned out of the back of the wallet (toward the wall), each a little higher and turned a little more
    const k = i - (cards.length - 1) / 2;
    card.position.set(k * 0.55, H + i * CARD_T, -D / 2 + 0.25 - 0.3 * (cards.length - 1 - i)); card.rotation.y = -k * 0.16;
    g.add(card);
  });
  // two notes, poking out of the right side between the cards and the cover
  [[C.cobaltLight, '1000'], [C.mint, '500']].forEach(([col, n], i) => {
    const nw = 3.0, nh = 1.3;
    const note = flatCard(paper, rectC(nw, nh), (P) => {
      base(P, col, { speck: 0.5 });
      P.draw((g2) => { g2.strokeStyle = C.ink; g2.globalAlpha = 0.35; g2.lineWidth = 0.03; g2.strokeRect(-nw / 2 + 0.12, -nh / 2 + 0.12, nw - 0.24, nh - 0.24); g2.fillStyle = C.core; g2.globalAlpha = 0.6; g2.beginPath(); g2.arc(0.1, 0, 0.36, 0, Math.PI * 2); g2.fill(); });
      text(P, n, -nw / 2 + 0.2, -0.46, { size: 0.3, font: FONT.type, weight: '700', color: C.ink, alpha: 0.75 });
      text(P, n, nw / 2 - 0.2, 0.3, { size: 0.3, font: FONT.type, weight: '700', color: C.ink, alpha: 0.75, align: 'right' });
    }, { seed: 420 + i, pxPerUnit: 56, back: false, thickness: 0.02 });
    note.position.set(W / 2 - 0.9 + i * 0.35, H + cards.length * CARD_T + i * 0.02, 0.15 - i * 0.3); note.rotation.y = -0.12 + i * 0.1;
    g.add(note);
  });
  // the cover: kraft with a cream stitch inside the edge, the fold line, "wallet" pressed into it and a red snap
  const cover = flatCard(paper, rrectC(W, D, 0.25), (P) => {
    base(P, C.kraftDeep, { felt: 0.6, speck: 0.5 });
    P.draw((g2) => { g2.strokeStyle = C.core; g2.globalAlpha = 0.55; g2.lineWidth = 0.035; g2.setLineDash([0.12, 0.09]); g2.beginPath(); g2.roundRect(-W / 2 + 0.18, -D / 2 + 0.18, W - 0.36, D - 0.36, 0.18); g2.stroke(); });
    P.draw((g2) => { g2.strokeStyle = shade(C.kraftDeep, -0.3); g2.globalAlpha = 0.6; g2.lineWidth = 0.03; g2.beginPath(); g2.moveTo(-W / 2 + 0.1, 0); g2.lineTo(W / 2 - 0.1, 0); g2.stroke(); });
    text(P, 'wallet', -W / 2 + 0.45, -0.55, { size: 0.5, font: FONT.hand, weight: '700', color: shade(C.kraftDeep, -0.35), alpha: 0.9 });
    text(P, 'one man creatives', -W / 2 + 0.45, 0.45, { size: 0.22, font: FONT.type, weight: '700', color: shade(C.kraftDeep, -0.35), alpha: 0.7 });
    P.layer((g2) => fillRRect(g2, W / 2 - 0.85, -0.32, 0.6, 0.64, 0.1), C.red, { lip: 0.8 });
    P.draw((g2) => { g2.fillStyle = C.ink; g2.globalAlpha = 0.6; g2.beginPath(); g2.arc(W / 2 - 0.55, 0, 0.1, 0, Math.PI * 2); g2.fill(); });
  }, { seed: 400, pxPerUnit: 64, back: false, thickness: COVER_T });
  const stackH = H + cards.length * CARD_T + 0.04;
  cover.position.set(0, stackH, 0); cover.rotation.x = -0.03;   // it does not quite close over everything in it
  g.add(cover);
  // coins at the front-left, on the mat
  [[-W / 2 - 0.55, D / 2 + 0.25, C.butter, 0.32], [-W / 2 - 0.1, D / 2 + 0.75, C.metal, 0.28], [-W / 2 - 0.95, D / 2 + 0.95, C.butter, 0.26]].forEach(([x, z, col, r]) => {
    const coin = prism(paper, { r, h: 0.07, segs: 18, color: col }); coin.position.x = x; coin.position.z = z; g.add(coin);
  });
  // the tag: what is in it, and the month's spending
  const tag = flatCard(paper, [[-1.3, -0.55], [0.9, -0.55], [1.3, 0], [0.9, 0.55], [-1.3, 0.55]], (P) => {
    base(P, C.core, { felt: 0.4 });
    P.draw((g2) => { g2.fillStyle = C.ink; g2.globalAlpha = 0.8; g2.beginPath(); g2.arc(0.95, 0, 0.09, 0, Math.PI * 2); g2.fill(); g2.strokeStyle = C.red; g2.globalAlpha = 0.9; g2.lineWidth = 0.04; g2.beginPath(); g2.moveTo(0.95, 0); g2.quadraticCurveTo(1.5, 0.3, 1.3, 0.6); g2.stroke(); });
    // three lines, so a long total never runs into the month's spending
    const extra = [w.toPay ? `${w.toPay} bills due` : null, w.owed ? `${w.owed} owed to you` : null].filter(Boolean).join(' · ');
    text(P, 'in the wallet', -1.15, 0.33, { size: 0.18, font: FONT.type, weight: '700', color: C.ink, alpha: 0.8 });
    text(P, w.total || '₱0', -1.15, 0.0, { size: 0.36, font: FONT.hand, weight: '700', color: C.cobalt, maxW: 1.9 });
    text(P, `${w.spent || '₱0'} out this month`, -1.15, -0.27, { size: 0.15, font: FONT.type, weight: '700', color: w.over ? C.red : C.ink, alpha: 0.85, maxW: 2.0 });
    if (extra) text(P, extra, -1.15, -0.47, { size: 0.13, font: FONT.type, weight: '700', color: w.toPay ? C.red : C.ink, alpha: 0.8, maxW: 1.9 });
  }, { seed: 430, pxPerUnit: 72, back: false, thickness: 0.05 });
  tag.position.set(0.3, 0, D / 2 + 0.75); tag.rotation.y = 0.18;
  g.add(tag);
  return { group: g, anchorY: stackH + COVER_T + 0.7, anchorZ: -0.6, view: { y: 0.3, z: 0.3, dist: 10, pitch: 0.62, yaw: -0.08 } };
}

/** the cart: a red card basket on the mat with a cream handle over it and the month's bills poking out as slips; a
 *  tag at its foot says what is still to pay. Sean's bills and instalments, their own sheet. */
function buildCart(paper, info) {
  const g = new THREE.Group();
  const W = 3.4, D = 2.6, wallH = 1.25;
  const c = info.cart || {};
  g.add(flatCard(paper, rectC(W, D), (P) => { base(P, C.redDeep, { speck: 0.5 }); }, { seed: 440, pxPerUnit: 32, back: false }));
  const wallPaint = (label) => (P) => {
    base(P, C.red, { light: LIGHT_STAND });
    speckle(P, C.core, { n: 40, r: 0.02, alpha: 0.25 });
    // the basket's weave: two rows of cream slots
    P.draw((g2) => { g2.fillStyle = C.core; g2.globalAlpha = 0.32; for (let r = 0; r < 2; r++) for (let x = -W / 2 + 0.25; x < W / 2 - 0.3; x += 0.42) g2.fillRect(x, 0.22 + r * 0.46, 0.28, 0.18); });
    if (label) text(P, 'THE CART', 0, 0.98, { size: 0.36, font: FONT.display, weight: '700', color: C.core, align: 'center', spacing: 0.01 });
  };
  const front = standCard(paper, [[-W / 2, 0], [W / 2, 0], [W / 2, wallH], [-W / 2, wallH]], wallPaint(true), { seed: 441, pxPerUnit: 56, back: 'mirror' }); front.position.z = D / 2 - 0.03;
  const back = standCard(paper, [[-W / 2, 0], [W / 2, 0], [W / 2, wallH], [-W / 2, wallH]], wallPaint(false), { seed: 442, pxPerUnit: 32, back: 'mirror' }); back.position.z = -D / 2 + 0.03; back.rotation.y = Math.PI;
  const side = [[-D / 2, 0], [D / 2, 0], [D / 2, wallH], [-D / 2, wallH]];
  const left = standCard(paper, side, wallPaint(false), { seed: 443, pxPerUnit: 32, back: 'mirror' }); left.position.x = -W / 2 + 0.03; left.rotation.y = -Math.PI / 2;
  const right = standCard(paper, side, wallPaint(false), { seed: 444, pxPerUnit: 32, back: 'mirror' }); right.position.x = W / 2 - 0.03; right.rotation.y = Math.PI / 2;
  g.add(front, back, left, right);
  // the handle: a cream arch standing on the rim, across the middle
  const arch = [];
  for (let i = 0; i <= 14; i++) { const a = Math.PI - (i / 14) * Math.PI; arch.push([1.55 * Math.cos(a), 1.5 * Math.sin(a)]); }
  for (let i = 14; i >= 0; i--) { const a = Math.PI - (i / 14) * Math.PI; arch.push([1.3 * Math.cos(a), 1.22 * Math.sin(a)]); }
  const handle = standCard(paper, arch, (P) => { base(P, C.core, { light: LIGHT_STAND, felt: 0.4 }); P.draw((g2) => { g2.strokeStyle = C.red; g2.globalAlpha = 0.5; g2.lineWidth = 0.03; g2.setLineDash([0.1, 0.08]); g2.beginPath(); for (let i = 0; i <= 28; i++) { const a = Math.PI - (i / 28) * Math.PI; const x = 1.42 * Math.cos(a), y = 1.36 * Math.sin(a); if (i) g2.lineTo(x, y); else g2.moveTo(x, y); } g2.stroke(); }); }, { seed: 445, pxPerUnit: 56, back: 'mirror', thickness: 0.08 });
  handle.position.y = wallH - 0.02; handle.position.z = 0;
  g.add(handle);
  // the bills, as slips standing in the basket (the first three unpaid this month, or a note that it is empty)
  const slips = (c.slips && c.slips.length ? c.slips : [{ name: 'nothing to pay', amount: '' }]).slice(0, 3);
  slips.forEach((s, i) => {
    const sw = 1.5, sh = 1.9;
    const slip = standCard(paper, [[-sw / 2, 0], [sw / 2, 0], [sw / 2, sh], [-sw / 2, sh]], (P) => {
      base(P, [C.core, C.butterLight, C.cream][i % 3], { light: LIGHT_STAND, felt: 0.3 });
      P.draw((g2) => { g2.strokeStyle = C.ink; g2.globalAlpha = 0.25; g2.lineWidth = 0.02; g2.beginPath(); for (let y = 0.5; y < sh - 0.1; y += 0.3) { g2.moveTo(-sw / 2 + 0.12, y); g2.lineTo(sw / 2 - 0.12, y); } g2.stroke(); });
      text(P, clip(s.name, 12).toUpperCase(), 0, sh - 0.4, { size: 0.19, font: FONT.type, weight: '700', color: C.ink, align: 'center', maxW: sw - 0.2 });
      if (s.amount) text(P, s.amount, 0, sh - 0.85, { size: 0.3, font: FONT.hand, weight: '700', color: s.late ? C.red : C.cobalt, align: 'center' });
      if (s.due) text(P, `due ${s.due}`, 0, sh - 1.15, { size: 0.15, font: FONT.type, weight: '700', color: C.ink, align: 'center', alpha: 0.7 });
    }, { seed: 450 + i, pxPerUnit: 64, back: 'mirror', thickness: 0.03 });
    slip.position.set((i - (slips.length - 1) / 2) * 0.72, 0.05, -0.45 + i * 0.35); slip.rotation.y = (i - 1) * 0.18; slip.rotation.z = (i - 1) * 0.05;
    g.add(slip);
  });
  // the tag at its foot: what is still to pay
  const tag = flatCard(paper, [[-1.2, -0.5], [0.85, -0.5], [1.2, 0], [0.85, 0.5], [-1.2, 0.5]], (P) => {
    base(P, C.core, { felt: 0.4 });
    P.draw((g2) => { g2.fillStyle = C.ink; g2.globalAlpha = 0.8; g2.beginPath(); g2.arc(0.9, 0, 0.08, 0, Math.PI * 2); g2.fill(); });
    text(P, c.toPay ? 'still to pay' : 'the cart', -1.05, 0.14, { size: 0.19, font: FONT.type, weight: '700', color: C.ink, alpha: 0.8 });
    text(P, c.toPay || 'all paid', -1.05, -0.28, { size: 0.36, font: FONT.hand, weight: '700', color: c.late ? C.red : C.cobalt, maxW: 1.8 });
  }, { seed: 460, pxPerUnit: 72, back: false, thickness: 0.05 });
  tag.position.set(0.2, 0, D / 2 + 0.7); tag.rotation.y = -0.15;
  g.add(tag);
  return { group: g, anchorY: wallH + 1.5 + 0.15, anchorZ: 0.4, view: { y: 0.6, z: 0.2, dist: 10.5, pitch: 0.55, yaw: 0.1 } };
}

/* =============================================================================================================
   dressing: what a desk collects
   ============================================================================================================= */
/** a table lamp: a cobalt foot, a butter shade with red bands; it glows when the room light goes off */
function buildLamp(paper) {
  const g = new THREE.Group();
  const foot = prism(paper, { r: 2.0, rBottom: 2.8, h: 1.3, segs: 12, color: C.cobalt });
  const neck = prism(paper, { r: 0.8, rBottom: 1.7, h: 2.7, segs: 12, color: C.cobalt }); neck.position.y = 1.3 + 2.7 / 2;
  const stem = prism(paper, { r: 0.3, h: 1.5, segs: 8, color: C.metal }); stem.position.y = 4.0 + 0.75;
  const sr = 2.3, sR = 3.6, sh = 4.0, circ = Math.PI * 2 * sR;
  const print = printCard(rectC(circ, sh), { pxPerUnit: 24, sheet: paper.sheet, seed: 171, bleed: C.butterDeep, paint: (P) => {
    base(P, C.butter, { light: LIGHT_STAND, speck: 0.5 });
    P.layer((g2) => { g2.fillRect(-circ / 2 - 0.1, -sh / 2 + 0.3, circ + 0.2, 0.42); g2.fillRect(-circ / 2 - 0.1, sh / 2 - 0.72, circ + 0.2, 0.42); }, C.red, { lip: 0.7, shadow: 0.6 });
  } });
  const shadeMat = paperMaterial({ map: wrapTexture(print), normalMap: paper.normalMap, normalScale: 0.4, side: THREE.DoubleSide, emissive: C.butter, emissiveIntensity: 0 });
  const geo = new THREE.CylinderGeometry(sr, sR, sh, 14, 1, true).toNonIndexed(); geo.computeVertexNormals();
  const shadeMesh = new THREE.Mesh(geo, shadeMat); shadeMesh.position.y = 5.1 + sh / 2; shadeMesh.castShadow = shadeMesh.receiveShadow = true;
  g.add(foot, neck, stem, shadeMesh);
  g.userData.setOn = (on) => { shadeMat.emissiveIntensity = on ? 1.1 : 0; };
  return g;
}
/** a bouquet of paper flowers in a striped vase */
function buildFlowers(paper) {
  const g = new THREE.Group();
  const vr = 1.3, vh = 4.6, circ = Math.PI * 2 * vr;
  const print = printCard(rectC(circ, vh), { pxPerUnit: 36, sheet: paper.sheet, seed: 181, bleed: C.cream2, paint: (P) => {
    base(P, C.core, { light: LIGHT_STAND, speck: 0.4 });
    P.layer((g2) => { for (let i = 0; i < 10; i++) { g2.beginPath(); g2.roundRect(-circ / 2 + i * circ / 10 + 0.14, -vh / 2 + 0.45, circ / 10 - 0.28, vh - 1.3, 0.1); g2.fill(); } }, C.cobalt, { lip: 0.7, shadow: 0.6 });
  } });
  g.add(prism(paper, { r: vr, rBottom: vr * 0.78, h: vh, segs: 10, print: wrapTexture(print), open: true }), disc(paper, vr * 0.78, C.cream2, { segs: 10, y: 0.01 }));
  const stems = [[-0.5, 0.2, 7.6, -0.14, C.red, 1.35], [0.45, -0.3, 8.9, 0.1, C.butter, 1.15], [0.1, 0.5, 6.6, 0.24, C.pink, 1.25], [-0.7, -0.5, 9.6, -0.22, C.red, 1.0], [0.8, 0.3, 7.2, 0.32, C.butter, 1.4], [-0.2, -0.1, 5.8, 0.02, C.pink, 1.1]];
  stems.forEach(([dx, dz, L, lean, col, fr], i) => {
    const holder = new THREE.Group(); holder.position.set(dx, 0.4, dz); holder.rotation.z = lean; holder.rotation.x = dz * 0.22;
    holder.add(prism(paper, { r: 0.09, h: L, segs: 5, color: C.mintDeep }));
    const centre = col === C.butter ? C.red : C.butter;
    const head = flatCard(paper, starPts(fr, 7, 0.55), (P) => {
      base(P, col, { speck: 0.3 });
      P.layer((g2) => { g2.beginPath(); g2.arc(0, 0, fr * 0.36, 0, Math.PI * 2); g2.fill(); }, centre, { lip: 0.8 });
      P.marks('dot', { color: shade(col, -0.35), alpha: 0.3, size: 0.03, density: 0.7 });
    }, { seed: 185 + i, pxPerUnit: 64, back: 'mirror', thickness: 0.05 });
    head.rotation.x = Math.PI / 2 + 0.25; head.position.y = L + 0.05; holder.add(head);
    const leaf = flatCard(paper, circlePts(1, 20, 0.95, 0.36), (P) => { base(P, C.mint, { speck: 0.3 }); P.draw((g2) => { g2.strokeStyle = C.mintDeep; g2.lineWidth = 0.05; g2.globalAlpha = 0.8; g2.beginPath(); g2.moveTo(-0.85, 0); g2.lineTo(0.85, 0); g2.stroke(); }); }, { seed: 192 + i, pxPerUnit: 40, back: 'mirror', thickness: 0.04 });
    leaf.rotation.x = Math.PI / 2 + 0.5; leaf.rotation.z = (i % 2 ? 1 : -1) * 0.95; leaf.position.set((i % 2 ? 1 : -1) * 0.65, L * (0.5 + (i % 3) * 0.08), 0);
    holder.add(leaf);
    g.add(holder);
  });
  return g;
}
function buildMug(paper, info) {
  // the cute mug: a cream mug with a bunny printed on it (a round-headed, long-eared bunny in a butter jumper, holding
  // the brand's star), iced coffee with ice cubes floating at the rim, on a cobalt coaster
  const g = new THREE.Group();
  const r = 1.25, rb = 1.08, h = 2.7, circ = Math.PI * 2 * r;
  const print = printCard(rectC(circ, h), { pxPerUnit: 72, sheet: paper.sheet, seed: 111, bleed: C.cream2, paint: (P) => {
    base(P, C.core, { light: LIGHT_STAND, speck: 0.3 });
    const ink = (g2) => { g2.strokeStyle = C.ink; g2.lineWidth = 0.075; g2.lineCap = 'round'; g2.lineJoin = 'round'; };
    // a piece of the bunny: one printed layer of colour with the character's thick ink outline round it
    const piece = (path, fill) => { P.layer((g2) => { g2.beginPath(); path(g2); g2.fill(); }, fill, { lip: 0.6, shadow: 0.5 }); P.draw((g2) => { ink(g2); g2.beginPath(); path(g2); g2.stroke(); }); };
    const star = (x, y, rr) => (g2) => { starPts(rr).forEach(([sx, sy], i) => (i ? g2.lineTo(x + sx, y + sy) : g2.moveTo(x + sx, y + sy))); g2.closePath(); };
    const cx = 0, cy = 0.05;   // the bunny stands at the centre of the print: the front of the mug
    // ears (pink inside), then the body in a butter jumper, feet, the brand's star in its paw, then the face on top
    piece((g2) => g2.ellipse(cx - 0.22, cy + 0.95, 0.15, 0.5, -0.12, 0, Math.PI * 2), C.core);
    piece((g2) => g2.ellipse(cx + 0.22, cy + 0.95, 0.15, 0.5, 0.12, 0, Math.PI * 2), C.core);
    P.layer((g2) => { g2.beginPath(); g2.ellipse(cx - 0.22, cy + 0.98, 0.07, 0.32, -0.12, 0, Math.PI * 2); g2.fill(); g2.beginPath(); g2.ellipse(cx + 0.22, cy + 0.98, 0.07, 0.32, 0.12, 0, Math.PI * 2); g2.fill(); }, C.pink, { lip: 0.4, shadow: 0 });
    piece((g2) => g2.ellipse(cx, cy - 0.55, 0.52, 0.5, 0, 0, Math.PI * 2), C.butter);
    P.draw((g2) => { ink(g2); g2.beginPath(); g2.moveTo(cx - 0.5, cy - 0.5); g2.quadraticCurveTo(cx - 0.78, cy - 0.65, cx - 0.62, cy - 0.92); g2.stroke(); });   // the left arm
    piece((g2) => g2.ellipse(cx - 0.22, cy - 1.0, 0.2, 0.11, 0, 0, Math.PI * 2), C.core);
    piece((g2) => g2.ellipse(cx + 0.22, cy - 1.0, 0.2, 0.11, 0, 0, Math.PI * 2), C.core);
    piece(star(cx + 0.64, cy - 0.6, 0.27), C.red);
    piece((g2) => g2.arc(cx + 0.5, cy - 0.5, 0.12, 0, Math.PI * 2), C.core);
    piece((g2) => g2.ellipse(cx, cy + 0.2, 0.5, 0.42, 0, 0, Math.PI * 2), C.core);
    P.draw((g2) => {
      g2.fillStyle = C.ink; g2.beginPath(); g2.arc(cx - 0.2, cy + 0.25, 0.055, 0, Math.PI * 2); g2.fill(); g2.beginPath(); g2.arc(cx + 0.2, cy + 0.25, 0.055, 0, Math.PI * 2); g2.fill();
      ink(g2); g2.lineWidth = 0.055; g2.beginPath(); g2.arc(cx, cy + 0.12, 0.1, Math.PI * 1.15, Math.PI * 1.85); g2.stroke();   // (the print's y is flipped: this arc is a smile)
      g2.fillStyle = C.pink; g2.globalAlpha = 0.7; g2.beginPath(); g2.arc(cx - 0.34, cy + 0.1, 0.08, 0, Math.PI * 2); g2.fill(); g2.beginPath(); g2.arc(cx + 0.34, cy + 0.1, 0.08, 0, Math.PI * 2); g2.fill();
    });
    // round the back: the brand in hand type, and a few small stars
    text(P, 'one man creatives', circ / 2 - 1.9, -0.95, { size: 0.3, font: FONT.hand, weight: '600', color: C.cobalt, align: 'center' });
    P.draw((g2) => { g2.fillStyle = C.red; for (const [x, y, rr] of [[circ / 2 - 2.6, 0.5, 0.11], [circ / 2 - 1.2, 0.85, 0.09], [circ / 2 - 1.9, 0.1, 0.07], [-circ / 2 + 1.0, -0.4, 0.1]]) { g2.beginPath(); star(x, y, rr)(g2); g2.fill(); } });
  } });
  const body = prism(paper, { r, rBottom: rb, h, segs: 14, print: wrapTexture(print), open: true });
  const bottom = disc(paper, rb, C.cream2, { segs: 14, y: 0.01 });
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(r * 0.95, 14), plain('#b9875a')); coffee.rotation.x = -Math.PI / 2; coffee.position.y = h - 0.32; coffee.receiveShadow = true;
  const handle = standCard(paper, rrectC(1.2, 1.65, 0.5), (P) => { base(P, C.core, { light: LIGHT_STAND, speck: 0.3 }); }, { seed: 112, pxPerUnit: 48, folds: [], back: 'mirror', contact: 0, holes: [rrectC(0.6, 1.05, 0.26)], thickness: 0.22 });
  handle.position.set(-(r + 0.45), h / 2 + 0.05, 0);
  const bodyG = new THREE.Group(); bodyG.add(body, bottom, coffee, handle); bodyG.rotation.y = Math.PI + 0.12; bodyG.position.y = 0.08;
  // ice: cubes of near-clear card floating at the rim, a little above the coffee
  const iceMat = paperMaterial({ color: '#eef3ff', map: paper.map, normalMap: paper.normalMap, normalScale: 0.2 }); iceMat.transparent = true; iceMat.opacity = 0.78;
  const marshMat = paperMaterial({ color: C.core, map: paper.map, normalMap: paper.normalMap, normalScale: 0.3 });
  const cubes = [[-0.35, 0.15, 0.3, 0.5], [0.3, -0.1, -0.4, 0.46], [0.05, 0.42, 0.9, 0.42], [-0.15, -0.45, 1.6, 0.4]].map(([x, z, ry, sz]) => {
    const cube = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), iceMat); cube.position.set(x, h - 0.32 + sz * 0.3, z); cube.rotation.set(0.2, ry, 0.15); cube.castShadow = true; bodyG.add(cube); return cube;
  });
  // steam for a hot drink: two wisps of cream card hinged at the rim, swaying; hidden over a cold one
  const wisps = [];
  for (let i = 0; i < 2; i++) {
    const pts = circlePts(1, 24, 0.22, 0.62).map(([x, y]) => [x + Math.sin(y * 4) * 0.08, y + 0.62]);
    const w = standCard(paper, pts, (P) => { base(P, C.core, { light: LIGHT_STAND, speck: 0 }); P.innerShade(C.cream2, { alpha: 0.5, blurPx: 10 }); }, { seed: 116 + i, pxPerUnit: 40, folds: [], back: 'mirror', contact: 0, thickness: 0.03, edgeWidth: 0.035 });
    const hinge = new THREE.Group(); hinge.position.set(-0.3 + i * 0.6, h - 0.1, 0.1 * i); hinge.add(w); hinge.userData.phase = i * 1.7; wisps.push(hinge); bodyG.add(hinge);
  }
  const setDrink = (d) => {
    coffee.material.color.set(d.colour);
    cubes.forEach((c) => { c.visible = d.ice || d.marsh; c.material = d.marsh ? marshMat : iceMat; });
    wisps.forEach((w) => { w.visible = !!d.hot; });
  };
  setDrink(drinkById(info.drink));
  // the coaster: a cobalt square with a cream border and the brand's star
  const coaster = flatCard(paper, rrectC(3.2, 3.2, 0.2), (P) => {
    base(P, C.cobalt, { speck: 0.4 });
    P.draw((g2) => { g2.strokeStyle = C.core; g2.globalAlpha = 0.85; g2.lineWidth = 0.08; g2.strokeRect(-1.35, -1.35, 2.7, 2.7); g2.fillStyle = C.core; g2.globalAlpha = 0.9; g2.beginPath(); starPts(0.3).forEach(([x, y], i) => (i ? g2.lineTo(x + 1.05, y - 1.05) : g2.moveTo(x + 1.05, y - 1.05))); g2.closePath(); g2.fill(); });
  }, { seed: 114, pxPerUnit: 40, back: false, thickness: 0.08 });
  coaster.rotation.y = -0.12; coaster.position.y = -0.08;
  g.add(bodyG, coaster);
  g.userData.wisps = wisps; g.userData.setDrink = setDrink;
  return { group: g, anchorY: h + 0.9, anchorZ: 0, view: { y: 1.4, z: 0, dist: 11, pitch: 0.42, yaw: 0.1 } };
}
/** a hexagonal pen: a prism with a cream cone and an ink tip, lying along x */
function buildPen(paper, colour, L = 5, r = 0.14) {
  const g = new THREE.Group();
  const body = prism(paper, { r, h: L, segs: 6, color: colour }); body.position.y = 0;
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.02, r, 0.55, 6).toNonIndexed(), plain(C.cream)); cone.geometry.computeVertexNormals(); cone.position.y = L / 2 + 0.27; cone.castShadow = true;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0, 0.05, 0.16, 6), plain(C.ink)); tip.position.y = L / 2 + 0.6;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.3, 6).toNonIndexed(), plain(C.ink)); cap.geometry.computeVertexNormals(); cap.position.y = -L / 2 - 0.1;
  const inner = new THREE.Group(); inner.add(body, cone, tip, cap); inner.rotation.z = Math.PI / 2; inner.position.y = r;
  g.add(inner); return g;
}
function buildPencil(paper) {
  const g = new THREE.Group();
  const L = 6.2, r = 0.17;
  const body = prism(paper, { r, h: L, segs: 6, color: C.butter }); body.position.y = 0;
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.03, r, 0.75, 6).toNonIndexed(), plain(C.cream)); cone.geometry.computeVertexNormals(); cone.position.y = L / 2 + 0.37; cone.castShadow = true;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0, 0.05, 0.2, 6), plain(C.ink)); tip.position.y = L / 2 + 0.65;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.3, 6).toNonIndexed(), plain(C.metal)); band.geometry.computeVertexNormals(); band.position.y = -L / 2 - 0.1;
  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.4, 6).toNonIndexed(), plain(C.pink)); eraser.geometry.computeVertexNormals(); eraser.position.y = -L / 2 - 0.42;
  const inner = new THREE.Group(); inner.add(body, cone, tip, band, eraser); inner.rotation.z = Math.PI / 2; inner.position.y = r;
  g.add(inner); return g;
}
function buildPenPot(paper) {
  const g = new THREE.Group();
  const r = 1.0, h = 2.9, circ = Math.PI * 2 * r;
  const print = printCard(rectC(circ, h), { pxPerUnit: 40, sheet: paper.sheet, seed: 121, bleed: C.cobaltDeep, paint: (P) => {
    base(P, C.cobalt, { light: LIGHT_STAND, speck: 0.5 });
    P.layer((g2) => { for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) { g2.beginPath(); g2.arc(-circ / 2 + 0.25 + i * circ / 12 + (k % 2) * circ / 24, -1.0 + k * 0.65, 0.14, 0, Math.PI * 2); g2.fill(); } }, C.core, { lip: 0.6, shadow: 0.6, depth: 0.6 });
  } });
  g.add(prism(paper, { r, h, segs: 9, print: wrapTexture(print), open: true }), disc(paper, r, C.cobaltDeep, { segs: 9, y: 0.01 }), disc(paper, r * 0.96, C.ink, { segs: 9, y: 0.5 }));
  [[C.red, 0.2, -0.2], [C.ink, -0.15, 0.12], [C.butter, 0.05, 0.26], [C.mint, -0.28, -0.1], [C.pink, 0.3, 0.2]].forEach(([c, dx, dz]) => {
    const pen = buildPen(paper, c, 4.2, 0.12);
    pen.children[0].rotation.z = 0; pen.children[0].position.y = 0;   // stand it up: axis along y
    pen.position.set(dx, 0.5 + 2.1, dz); pen.rotation.set(dz * 0.9, 0, -dx * 0.9);
    g.add(pen);
  });
  // scissors: two ink blades crossed, red handles (a flat card standing in the pot)
  const sc = standCard(paper, [[-0.45, 0], [0.45, 0], [0.12, 3.2], [-0.12, 3.2]], (P) => {
    base(P, C.metal, { light: LIGHT_STAND, speck: 0 });
    P.layer((g2) => { g2.beginPath(); g2.ellipse(-0.2, 0.45, 0.24, 0.42, 0.3, 0, Math.PI * 2); g2.fill(); g2.beginPath(); g2.ellipse(0.2, 0.45, 0.24, 0.42, -0.3, 0, Math.PI * 2); g2.fill(); }, C.red, { lip: 0.8 });
  }, { seed: 125, pxPerUnit: 48, folds: [], back: 'mirror', contact: 0, thickness: 0.05 });
  sc.position.set(-0.1, 0.9, -0.35); sc.rotation.set(-0.15, 0.4, 0.1); g.add(sc);
  return g;
}
function buildStickyPad(paper, info) {
  const top = flatCard(paper, rectC(2.4, 2.4), (P) => {
    base(P, C.butter, { speck: 0.5 });
    info.sticky.split('\n').slice(0, 4).forEach((l, i) => text(P, l, 0, 0.8 - i * 0.46, { size: 0.38, font: FONT.hand, weight: '600', color: C.ink, align: 'center', maxW: 2.2 }));
  }, { seed: 141, pxPerUnit: 72, back: false, thickness: 0.03 });
  return slab(paper, 2.4, 0.5, 2.4, { color: C.butter, pages: '#f3d65c', top });
}
/** things stuck to the wall: a flat card turned to face the chair */
function onWall(card, x, y, tilt = 0) { card.rotation.set(Math.PI / 2, tilt, 0); card.position.set(x, y, WALL_Z + 0.01); return card; }
function buildNameTag(paper) {
  const w = 4.4, h = 2.8;
  return flatCard(paper, rrectC(w, h, 0.22), (P) => {
    base(P, C.core, { speck: 0.5 });
    P.layer((g2) => { g2.beginPath(); g2.roundRect(-w / 2 - 0.1, h / 2 - 1.05, w + 0.2, 1.2, 0.2); g2.fill(); }, C.red, { lip: 0.8 });
    text(P, "HELLO I'M", 0, h / 2 - 0.65, { size: 0.44, font: FONT.display, weight: '700', color: C.core, align: 'center', spacing: -0.004 });
    text(P, 'Sean', 0, -0.75, { size: 1.2, font: FONT.hand, weight: '700', color: C.ink, align: 'center' });
    P.draw((g2) => { g2.strokeStyle = C.red; g2.lineWidth = 0.03; g2.globalAlpha = 0.7; g2.beginPath(); g2.moveTo(-w / 2 + 0.3, -h / 2 + 0.3); g2.lineTo(w / 2 - 0.3, -h / 2 + 0.3); g2.stroke(); });
  }, { seed: 151, pxPerUnit: 64, back: false, thickness: 0.05 });
}
function buildSticky(paper, lines, colour = C.pink, seed = 152) {
  return flatCard(paper, rectC(2.3, 2.3), (P) => {
    base(P, colour, { speck: 0.5 });
    lines.forEach((l, i) => text(P, l, 0, 0.7 - i * 0.48, { size: 0.4, font: FONT.hand, weight: '600', color: C.ink, align: 'center', maxW: 2.1 }));
  }, { seed, pxPerUnit: 64, back: false, thickness: 0.03 });
}
function buildWashiStrip(paper, seed) {
  return flatCard(paper, rectC(1.6, 0.5), (P) => { P.fill(C.cream); P.draw((g2) => { g2.fillStyle = C.red; g2.globalAlpha = 0.45; for (let k = -4; k < 5; k++) g2.fillRect(k * 0.2 - 0.05, -0.3, 0.1, 0.6); g2.fillRect(-0.85, -0.05, 1.7, 0.1); }); P.felt(0.4); }, { seed, pxPerUnit: 64, back: false, thickness: 0.02, edgeWidth: 0.025 });
}
function buildSmiley(paper, r = 0.95) {
  return flatCard(paper, circlePts(r, 36), (P) => {
    base(P, C.butter, { speck: 0.4 });
    P.draw((g2) => { g2.fillStyle = C.ink; g2.beginPath(); g2.arc(-r * 0.33, r * 0.24, r * 0.12, 0, Math.PI * 2); g2.arc(r * 0.33, r * 0.24, r * 0.12, 0, Math.PI * 2); g2.fill(); g2.strokeStyle = C.ink; g2.lineWidth = 0.09; g2.lineCap = 'round'; g2.beginPath(); g2.arc(0, -r * 0.05, r * 0.46, Math.PI * 1.15, Math.PI * 1.85); g2.stroke(); });
  }, { seed: 161, pxPerUnit: 64, back: 'mirror', thickness: 0.04 });
}
function buildStar(paper, r, seed, colour = C.butter) {
  return flatCard(paper, starPts(r), (P) => { base(P, colour, { speck: 0.3 }); P.innerShade(shade(colour, -0.4), { alpha: 0.3, blurPx: 8 }); }, { seed, pxPerUnit: 64, back: 'mirror', edgeWidth: 0.04, thickness: 0.04 });
}
function buildWashi(paper) {
  const g = new THREE.Group();
  const r = 1.15, ri = 0.72, h = 0.6, circ = Math.PI * 2 * r;
  const print = printCard(rectC(circ, h), { pxPerUnit: 48, sheet: paper.sheet, seed: 165, bleed: C.cream2, paint: (P) => {
    base(P, C.core, { light: LIGHT_STAND, speck: 0 });
    P.draw((g2) => { g2.fillStyle = C.cobalt; g2.globalAlpha = 0.85; for (let i = 0; i < 18; i++) for (let k = 0; k < 2; k++) { g2.beginPath(); g2.arc(-circ / 2 + 0.2 + i * circ / 18 + k * circ / 36, -0.15 + k * 0.3, 0.09, 0, Math.PI * 2); g2.fill(); } });
  } });
  const outer = prism(paper, { r, h, segs: 24, print: wrapTexture(print), open: true });
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(ri, ri, h, 24, 1, true), plain(C.kraft)); inner.material.side = THREE.BackSide; inner.position.y = h / 2;
  const top = new THREE.Mesh(new THREE.RingGeometry(ri, r, 24), plain(C.cream2)); top.rotation.x = -Math.PI / 2; top.position.y = h; top.receiveShadow = true;
  g.add(outer, inner, top, disc(paper, ri, C.cobaltDeep, { segs: 24, y: 0.01 }));
  return g;
}
function buildScraps(paper) {
  const r = rng(171), out = [];
  const gingham = flatCard(paper, tornRect(3.8, 2.8, r), (P) => {
    P.fill(C.core); P.felt(0.3);
    P.draw((g2) => { g2.fillStyle = C.cobalt; g2.globalAlpha = 0.42; for (let x = -2.1; x < 2.1; x += 0.64) g2.fillRect(x, -1.6, 0.32, 3.2); for (let y = -1.6; y < 1.6; y += 0.64) g2.fillRect(-2.1, y, 4.2, 0.32); });
  }, { seed: 172, pxPerUnit: 40, back: false, thickness: 0.04, edgeWidth: 0.03 });
  gingham.position.set(5.5, 0, 11); gingham.rotation.y = -0.25; out.push(gingham);
  const news = flatCard(paper, tornRect(3.6, 2.6, r), (P) => {
    P.fill(C.cream2); P.felt(0.4);
    P.draw((g2) => { g2.fillStyle = C.ink; g2.globalAlpha = 0.45; for (let y = -1.15; y < 0.1; y += 0.11) { g2.fillRect(-1.6, y, 1.45 - P.r() * 0.3, 0.035); g2.fillRect(0.1, y, 1.45 - P.r() * 0.3, 0.035); } });
    text(P, 'freelancer, 24,', -1.6, 0.85, { size: 0.42, font: FONT.serif, weight: '900', color: C.ink });
    text(P, 'refuses to use outlook', -1.6, 0.42, { size: 0.3, font: FONT.serif, weight: '900', color: C.ink });
  }, { seed: 173, pxPerUnit: 48, back: false, thickness: 0.04, edgeWidth: 0.03 });
  news.position.set(-8, 0, 12.2); news.rotation.y = 0.18; out.push(news);
  const dots = flatCard(paper, tornRect(2.6, 2.1, r), (P) => { P.fill(C.core); P.felt(0.3); P.marks('dot', { color: C.red, alpha: 0.75, size: 0.07, density: 0.75 }); }, { seed: 174, pxPerUnit: 40, back: false, thickness: 0.04, edgeWidth: 0.03 });
  dots.position.set(21, 0, 11); dots.rotation.y = 0.5; out.push(dots);
  return out;
}

/* =============================================================================================================
   projects, campaigns, the library, music
   ============================================================================================================= */
/** projects: the closed PROJECTS notebook, a coloured tab sticking out of the fore-edge for every open project */
function buildProjectsBook(paper, info) {
  const W = 6, D = 7.6, T = 0.6;
  const cover = flatCard(paper, rrectC(W - 0.1, D - 0.1, 0.15), (P) => {
    base(P, C.kraft, { felt: 0.5 });
    P.layer((g2) => fillRRect(g2, -2.3, 1.9, 4.6, 0.95, 0.08), C.red, { lip: 0.8 });
    text(P, 'PROJECTS', 0, 2.25, { size: 0.56, font: FONT.display, weight: '700', color: C.core, align: 'center', spacing: -0.004 });
    text(P, `${info.projects.filter((p) => p.status !== 'done').length} on the go`, 0, 1.2, { size: 0.42, font: FONT.hand, weight: '600', color: C.ink, align: 'center' });
    P.layer((g2) => { g2.beginPath(); starPts(0.7).forEach(([x, y], i) => (i ? g2.lineTo(x + 1.7, y - 0.6) : g2.moveTo(x + 1.7, y - 0.6))); g2.closePath(); g2.fill(); }, C.butter, { lip: 0.8 });
    P.layer((g2) => { g2.beginPath(); g2.arc(-1.5, -0.7, 0.65, 0, Math.PI * 2); g2.fill(); }, C.pink, { lip: 0.8 });
    P.draw((g2) => { g2.fillStyle = C.ink; g2.beginPath(); g2.arc(-1.72, -0.56, 0.08, 0, Math.PI * 2); g2.arc(-1.28, -0.56, 0.08, 0, Math.PI * 2); g2.fill(); g2.strokeStyle = C.ink; g2.lineWidth = 0.06; g2.lineCap = 'round'; g2.beginPath(); g2.arc(-1.5, -0.8, 0.3, Math.PI * 1.15, Math.PI * 1.85); g2.stroke(); });
    P.layer((g2) => fillRRect(g2, -2.4, -3.0, 2.6, 0.55, 0.05), C.mint, { lip: 0.8 });
    text(P, 'ship it!!', -1.1, -2.62, { size: 0.34, font: FONT.hand, weight: '600', color: C.ink, align: 'center' });
    P.draw((g2) => { g2.fillStyle = C.ink; g2.globalAlpha = 0.5; for (let i = 0; i < 11; i++) { g2.beginPath(); g2.arc(-W / 2 + 0.3, -D / 2 + 0.6 + i * 0.64, 0.09, 0, Math.PI * 2); g2.fill(); } });
  }, { seed: 231, pxPerUnit: 48, back: false, thickness: 0.03 });
  const g = slab(paper, W, T, D, { color: C.kraft, pages: '#f1e8d4', top: cover });
  const ringGeo = new THREE.TorusGeometry(0.3, 0.035, 8, 18), ringMat = plain(C.metal);
  for (let i = 0; i < 11; i++) { const r = new THREE.Mesh(ringGeo, ringMat); r.position.set(-W / 2, T / 2, -D / 2 + 0.6 + i * 0.64); r.castShadow = true; g.add(r); }
  // the tabs: one per open project, in the client's colour, poking out of the right edge at different depths
  const open = info.projects.filter((p) => p.status !== 'done').slice(0, 6);
  open.forEach((p, i) => {
    const tab = flatCard(paper, rrectC(1.5, 0.55, 0.08), (P) => { base(P, hex(p.colour), { speck: 0.3 }); text(P, clip(p.title, 9), 0, -0.1, { size: 0.22, font: FONT.type, weight: '700', color: C.ink, align: 'center', maxW: 1.35 }); }, { seed: 240 + i, pxPerUnit: 72, back: false, thickness: 0.03 });
    tab.position.set(W / 2 + 0.45, 0.06 + (i / Math.max(1, open.length - 1)) * (T - 0.12), -D / 2 + 0.9 + i * ((D - 1.8) / Math.max(1, open.length - 1)));
    g.add(tab);
  });
  return { group: g, anchorY: T + 0.6, anchorZ: -1.0, view: { y: 0.5, z: 0.4, dist: 12.5, pitch: 0.62, yaw: 0.05 } };
}

/** campaigns: a poster pinned to the wall, ON AIR, with what is running */
function buildPoster(paper, info) {
  const g = new THREE.Group();
  const W = 6.4, H = 7.4;
  const page = standCard(paper, up(rectC(W, H), H), (P) => {
    base(P, C.core, { light: LIGHT_STAND, speck: 0.5 });
    P.layer((g2) => g2.fillRect(-W / 2, H - 1.3, W, 1.3), C.red, { lip: 0.8, shadow: 0.8 });
    text(P, 'CAMPAIGNS', 0, H - 0.78, { size: 0.64, font: FONT.display, weight: '700', color: C.core, align: 'center', spacing: -0.006, maxW: W - 0.5 });
    text(P, 'on air this month', 0, H - 1.12, { size: 0.22, font: FONT.type, weight: '700', color: C.core, align: 'center', alpha: 0.9, spacing: 0.02 });
    P.layer((g2) => fillRRect(g2, -W / 2 + 0.35, H - 2.95, W - 0.7, 1.35, 0.1), C.butter, { lip: 0.8 });
    text(P, 'ON AIR', 0, H - 2.05, { size: 0.86, font: FONT.display, weight: '700', color: C.red, align: 'center', spacing: -0.008 });
    text(P, `${info.liveAds.length} live · ${info.liveLeads} leads so far`, 0, H - 2.65, { size: 0.26, font: FONT.type, weight: '700', color: C.ink, align: 'center' });
    const rows = info.liveAds.length ? info.liveAds : [{ name: 'nothing running', platform: '', client: '' }];
    rows.slice(0, 5).forEach((r, i) => {
      const y = H - 3.6 - i * 0.72;
      P.draw((g2) => { g2.fillStyle = r.platform ? C.cobalt : C.kraft; g2.beginPath(); g2.arc(-W / 2 + 0.6, y + 0.1, 0.16, 0, Math.PI * 2); g2.fill(); });
      text(P, clip(r.name, 22), -W / 2 + 0.95, y + 0.2, { size: 0.3, font: FONT.hand, weight: '600', color: C.ink, maxW: W - 1.3 });
      text(P, [r.platform, r.client].filter(Boolean).join(' · '), -W / 2 + 0.95, y - 0.14, { size: 0.18, font: FONT.type, color: C.ink, alpha: 0.65 });
    });
    P.draw((g2) => { g2.strokeStyle = C.cobaltLight; g2.globalAlpha = 0.5; g2.lineWidth = 0.02; g2.beginPath(); for (let i = 0; i < 5; i++) { const y = H - 3.95 - i * 0.72; g2.moveTo(-W / 2 + 0.4, y); g2.lineTo(W / 2 - 0.4, y); } g2.stroke(); });
    text(P, 'one man creatives', 0, 0.35, { size: 0.26, font: FONT.hand, weight: '600', color: C.cobalt, align: 'center' });
  }, { seed: 251, pxPerUnit: 64, folds: [], back: false, thickness: 0.05, contact: 0 });
  page.rotation.z = 0.012;
  g.add(page);
  const pinGeo = new THREE.SphereGeometry(0.15, 10, 8);
  [[-W / 2 + 0.3, H - 0.3, C.cobalt], [W / 2 - 0.3, H - 0.3, C.butter], [-W / 2 + 0.3, 0.3, C.red], [W / 2 - 0.3, 0.3, C.cobalt]].forEach(([x, y, c]) => { const pin = new THREE.Mesh(pinGeo, plain(c)); pin.position.set(x, y, 0.16); pin.castShadow = true; g.add(pin); });
  return { group: g, anchorY: H + 0.4, anchorZ: 0, view: { y: H / 2 - 0.2, z: 0, dist: 13, pitch: 0.1, yaw: 0 } };
}

/** email: a stack of airmail envelopes held with a red rubber band, the next send on top */
function buildMailStack(paper, info) {
  const g = new THREE.Group();
  const w = 4.3, h = 2.9, n = Math.max(3, Math.min(7, info.mailCount + 2));
  const envelope = (seed, top) => flatCard(paper, rectC(w, h), (P) => {
    base(P, C.core, { speck: 0.4 });
    P.draw((g2) => {
      g2.lineWidth = 0.14; g2.setLineDash([0.4, 0.4]);
      g2.strokeStyle = C.red; g2.strokeRect(-w / 2 + 0.17, -h / 2 + 0.17, w - 0.34, h - 0.34);
      g2.lineDashOffset = 0.4; g2.strokeStyle = C.cobalt; g2.strokeRect(-w / 2 + 0.17, -h / 2 + 0.17, w - 0.34, h - 0.34);
      g2.setLineDash([]);
      if (top) { g2.strokeStyle = rgba(C.ink, 0.45); g2.lineWidth = 0.025; g2.beginPath(); g2.moveTo(-w / 2 + 0.32, h / 2 - 0.32); g2.lineTo(0, -0.05); g2.lineTo(w / 2 - 0.32, h / 2 - 0.32); g2.stroke(); }
    });
    if (top) {
      P.layer((g2) => fillRRect(g2, w / 2 - 1.0, h / 2 - 1.05, 0.62, 0.72, 0.03), C.butter, { lip: 0.7 });
      P.marks('dot', { color: C.red, alpha: 0.5, size: 0.04, density: 0.8, region: { x0: w / 2 - 0.98, y0: h / 2 - 1.03, x1: w / 2 - 0.4, y1: h / 2 - 0.35 } });
      text(P, 'EMAIL', -0.95, h / 2 - 0.6, { size: 0.46, font: FONT.display, weight: '700', color: C.red, spacing: -0.004 });
      text(P, info.mailNext ? clip(info.mailNext, 20) : 'nothing scheduled', -0.95, -0.3, { size: 0.3, font: FONT.hand, weight: '600', color: C.ink, maxW: 2.3 });
      text(P, info.mailNextWhen || '', -0.95, -0.72, { size: 0.17, font: FONT.type, color: C.ink, alpha: 0.7, maxW: 2.0 });
    }
  }, { seed, pxPerUnit: 56, back: false, thickness: 0.05 });
  for (let i = 0; i < n; i++) {
    const e = envelope(300 + i, i === n - 1);
    e.position.set((((i * 37) % 7) / 7 - 0.5) * 0.35, i * 0.06, (((i * 53) % 5) / 5 - 0.5) * 0.3); e.rotation.y = (((i * 29) % 9) / 9 - 0.5) * 0.14;
    g.add(e);
  }
  // the rubber band: a red loop around the stack, two thin strips over the top and the ends down the sides
  const bandMat = plain(C.red), bh = n * 0.06 + 0.06;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, h + 0.1), bandMat); top.position.set(-1.5, bh + 0.02, 0); top.castShadow = true;
  const front = new THREE.Mesh(new THREE.BoxGeometry(0.22, bh, 0.04), bandMat); front.position.set(-1.5, bh / 2, h / 2 + 0.05);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.22, bh, 0.04), bandMat); back.position.set(-1.5, bh / 2, -h / 2 - 0.05);
  g.add(top, front, back);
  // a wax-seal-ish butter sticker with the count
  const seal = flatCard(paper, circlePts(0.42, 24), (P) => { base(P, C.butter, { speck: 0.3 }); text(P, String(info.mailCount), 0, -0.12, { size: 0.42, font: FONT.display, weight: '700', color: C.ink, align: 'center' }); }, { seed: 320, pxPerUnit: 72, back: false, thickness: 0.03 });
  seal.position.set(1.62, bh + 0.03, 1.0); g.add(seal);
  return { group: g, anchorY: bh + 0.8, anchorZ: -0.8, view: { y: 0.6, z: 0.3, dist: 10.5, pitch: 0.6, yaw: 0.05 } };
}

/** the library: a row of books between two bookends, spines to the chair, and a Loom cassette leaning on the end */
function buildBooks(paper, info) {
  const g = new THREE.Group();
  const list = (info.reading.length ? info.reading : [{ title: 'nothing on the shelf', by: '', colour: 'kraft', status: 'to-read' }]).slice(0, 6);
  const spineColours = [C.red, C.cobalt, C.butter, C.mint, C.pink, C.kraft];
  let x = 0; const widths = list.map((_, i) => 0.55 + ((i * 7) % 4) * 0.08);
  const total = widths.reduce((a, b) => a + b, 0) + 0.1 * (list.length - 1);
  x = -total / 2;
  list.forEach((r, i) => {
    const w = widths[i], h = 3.4 + ((i * 5) % 3) * 0.35, d = 2.4 + ((i * 3) % 2) * 0.25, col = spineColours[i % spineColours.length];
    const b = book(paper, w, h, d, { cover: col, seed: 260 + i, pxPerUnit: 80, spine: (P) => {
      base(P, col, { light: LIGHT_STAND, speck: 0.4 });
      P.layer((g2) => { g2.fillRect(-w / 2, h / 2 - 0.5, w, 0.2); g2.fillRect(-w / 2, -h / 2 + 0.3, w, 0.2); }, col === C.butter || col === C.mint || col === C.pink ? C.ink : C.core, { lip: 0.6, shadow: 0.4 });
      text(P, clip(r.title, 20), 0, 0.08, { size: Math.min(0.3, w * 0.5), font: FONT.type, weight: '700', color: col === C.butter || col === C.mint || col === C.pink ? C.ink : C.core, align: 'center', rotate: -Math.PI / 2, maxW: h - 1.4 });
    } });
    b.position.set(x + w / 2, h / 2, 0); g.add(b);   // book() centres the box: keep its own height
    if (r.status === 'reading') {   // a butter bookmark poking out of the one being read
      const mark = flatCard(paper, rectC(0.25, 1.2), (P) => { base(P, C.butter, { speck: 0.3 }); }, { seed: 270 + i, pxPerUnit: 64, back: 'mirror', thickness: 0.02 });
      mark.rotation.x = Math.PI / 2; mark.position.set(x + w / 2, h + 0.1, -0.5); g.add(mark);
    }
    x += w + 0.1;
  });
  // bookends: cobalt L brackets
  for (const side of [-1, 1]) {
    const foot = block(paper, 1.0, 0.12, 2.4, { color: C.cobaltDeep }); foot.position.set(side * (total / 2 + 0.5), 0.06, 0);
    const up = block(paper, 0.14, 2.6, 2.4, { color: C.cobaltDeep }); up.position.set(side * (total / 2 + 0.93), 1.3, 0);
    g.add(foot, up);
  }
  // the Loom cassette: an ink tape with a butter label, leaning on the right bookend
  const tape = flatCard(paper, rrectC(2.2, 1.4, 0.08), (P) => {
    base(P, C.ink, { speck: 0 });
    P.layer((g2) => fillRRect(g2, -0.9, -0.1, 1.8, 0.6, 0.05), C.butter, { lip: 0.8 });
    text(P, 'LOOM', 0, 0.34, { size: 0.36, font: FONT.display, weight: '700', color: C.ink, align: 'center' });
    text(P, `${info.loomsUnwatched} to watch`, 0, -0.45, { size: 0.22, font: FONT.type, weight: '700', color: C.core, align: 'center' });
    P.draw((g2) => { g2.strokeStyle = C.core; g2.lineWidth = 0.05; g2.globalAlpha = 0.8; for (const cx of [-0.45, 0.45]) { g2.beginPath(); g2.arc(cx, 0.2, 0.17, 0, Math.PI * 2); g2.stroke(); } });
  }, { seed: 281, pxPerUnit: 72, back: 'mirror', thickness: 0.25 });
  tape.rotation.set(Math.PI / 2 - 0.25, 0, 0); tape.position.set(total / 2 + 1.25, 0.75, 1.2); g.add(tape);
  return { group: g, anchorY: 4.6, anchorZ: 0, view: { y: 1.9, z: 0, dist: 11.5, pitch: 0.25, yaw: 0 } };
}

/** music: a record player. The vinyl's label is whatever Spotify is playing (its album art) and it spins while it plays. */
function buildTurntable(paper) {
  const g = new THREE.Group();
  const W = 6.0, D = 5.1, T = 0.9;
  g.add(block(paper, W, T, D, { color: C.cream2 }));
  const platter = prism(paper, { r: 2.3, h: 0.14, segs: 32, color: C.cobaltDeep }); platter.position.y = T; g.add(platter);
  // the vinyl: a printed disc (grooves in ink), its label painted from the album art when a track arrives
  const S = 512, vc = document.createElement('canvas'); vc.width = vc.height = S; const vg = vc.getContext('2d');
  const tex = new THREE.CanvasTexture(vc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const paintVinyl = (img) => {
    const c = S / 2; vg.clearRect(0, 0, S, S);
    vg.fillStyle = '#1a1430'; vg.beginPath(); vg.arc(c, c, c - 2, 0, Math.PI * 2); vg.fill();
    for (let r = c * 0.42; r < c * 0.97; r += 2.6) { vg.strokeStyle = `rgba(255,245,225,${(r / c) % 0.09 < 0.012 ? 0.22 : 0.06 + (Math.sin(r * 0.37) + 1) * 0.03})`; vg.lineWidth = 1; vg.beginPath(); vg.arc(c, c, r, 0, Math.PI * 2); vg.stroke(); }
    vg.save(); vg.beginPath(); vg.arc(c, c, c * 0.37, 0, Math.PI * 2); vg.clip();
    if (img) vg.drawImage(img, c - c * 0.37, c - c * 0.37, c * 0.74, c * 0.74);
    else {   // nothing playing: a plain butter label with the brand
      vg.fillStyle = C.butter; vg.fillRect(0, 0, S, S);
      vg.fillStyle = C.red; vg.fillRect(c - c * 0.37, c - 22, c * 0.74, 44);
      vg.fillStyle = C.core; vg.textAlign = 'center'; vg.font = `700 22px ${FONT.display}`; vg.fillText('ONE MAN', c, c + 8);
      vg.fillStyle = C.ink; vg.font = `700 13px ${FONT.type}`; vg.fillText('CREATIVES', c, c - 40); vg.fillText('33⅓', c, c + 56);
    }
    vg.restore();
    vg.fillStyle = C.cream2; vg.beginPath(); vg.arc(c, c, 7, 0, Math.PI * 2); vg.fill();
    tex.needsUpdate = true;
  };
  paintVinyl(null);
  const vinyl = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(2.15, 48), paperMaterial({ map: tex, normalMap: paper.normalMap, normalScale: 0.15 })); face.rotation.x = -Math.PI / 2; face.position.y = 0.09; face.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.08, 48, 1, true), plain('#1a1430')); rim.position.y = 0.045;
  vinyl.add(face, rim); vinyl.position.y = T + 0.14; g.add(vinyl);
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), plain(C.metal)); spindle.position.y = T + 0.3; g.add(spindle);
  // the tonearm: pivots at the back-right corner, swings onto the record when something plays
  const arm = new THREE.Group(); arm.position.set(W / 2 - 0.55, T + 0.75, -D / 2 + 0.6);
  const armBase = prism(paper, { r: 0.36, h: 0.7, segs: 10, color: C.metalDark }); armBase.position.y = -0.4; arm.add(armBase);
  const L = 3.3;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, L, 8), plain(C.metal)); tube.rotation.x = Math.PI / 2; tube.position.z = L / 2; tube.castShadow = true;
  const head = block(paper, 0.32, 0.22, 0.6, { color: C.ink }); head.position.set(0, -0.25, L - 0.1);
  arm.add(tube, head); g.add(arm);
  // the yaw that points the arm at the spindle; playing, it sits ~0.6 rad short of that so the stylus lands in the outer groove
  const px = W / 2 - 0.55, pz = -D / 2 + 0.6, AIM = Math.atan2(-px, -pz), PLAY = AIM + 0.62, REST = 0.08;
  const swing = new Spring({ value: 0, hz: 0.9, zeta: 0.7 });
  let playing = false, img = null;
  g.userData.player = {
    setNowPlaying(track) {
      playing = !!track?.isPlaying; swing.set(playing ? 1 : 0);
      const url = track?.art || null;
      if (!url) { img = null; paintVinyl(null); return; }
      if (img && img.src === url) return;
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => { img = im; paintVinyl(im); }; im.onerror = () => { img = null; paintVinyl(null); };
      im.src = url;
    },
    update(dt) {
      const sw = swing.step(dt);
      arm.rotation.y = PLAY * sw + REST * (1 - sw);
      if (playing) vinyl.rotation.y -= dt * 3.49;   // 33 and a third rpm
    },
    settled: () => swing.settled && !playing,
  };
  return { group: g, anchorY: T + 1.5, anchorZ: -1.0, view: { y: 1.2, z: 0, dist: 12.5, pitch: 0.55, yaw: -0.1 } };
}

/* =============================================================================================================
   the desk
   ============================================================================================================= */
const NAV = [
  { id: 'today', build: buildLaptop, x: 0, y: MAT_T, z: 1.0, rot: 0 },
  { id: 'clients', build: buildFileBox, x: -16.5, y: 0, z: -8.2, rot: 0.14 },
  { id: 'calendar', build: buildCalendar, x: -14.2, y: 9.4, z: WALL_Z + 0.08, rot: 0 },
  { id: 'board', build: buildBoard, x: 0.4, y: 8.2, z: WALL_Z + 0.16, rot: 0 },
  { id: 'approvals', build: buildTray, x: 13.8, y: 0, z: -6.8, rot: -0.1 },
  { id: 'money', build: buildLedger, x: 14.6, y: 0, z: 6.4, rot: 0.08 },
  { id: 'brew', build: buildMug, x: -13.6, y: 0.08, z: 5.4, rot: 0 },
  { id: 'projects', build: buildProjectsBook, x: -19.5, y: 0, z: 6.8, rot: 0.14 },
  { id: 'campaigns', build: buildPoster, x: -21.0, y: 9.0, z: WALL_Z + 0.06, rot: 0 },
  { id: 'library', build: buildBooks, x: 20.2, y: 0, z: -10.2, rot: 0 },
  { id: 'music', build: buildTurntable, x: 21.0, y: 0, z: 2.8, rot: -0.08 },
  { id: 'mail', build: buildMailStack, x: -16.6, y: 0, z: -1.6, rot: 0.12 },
  { id: 'wallet', build: buildWallet, x: -9.0, y: MAT_T, z: 5.2, rot: -0.1 },
  { id: 'cart', build: buildCart, x: 9.0, y: MAT_T, z: -2.6, rot: 0.12 },
];

export function buildDesk(paper, info) {
  const root = new THREE.Group();
  root.add(buildRoom(paper));
  const items = [], pickables = [];
  NAV.forEach((n, i) => {
    const built = n.build(paper, info);
    const g = built.group; g.position.set(n.x, n.y, n.z); g.rotation.y = n.rot;
    g.traverse((o) => { if (o.isMesh) { o.userData.navId = n.id; pickables.push(o); } });
    const item = { id: n.id, group: g, x: n.x, baseY: n.y, z: n.z, anchorY: built.anchorY, anchorZ: built.anchorZ || 0, anchorAt: built.anchorAt || null, view: built.view, lift: new Spring({ hz: 2.6, zeta: 0.5 }), drop: new Spring({ value: 1, hz: 1.9, zeta: 0.5 }), delay: 0.12 + i * 0.09, started: false };
    g.position.y = n.y + 7;   // dropped in from above when the scene opens
    items.push(item); root.add(g);
  });
  // dressing
  const place = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; root.add(o); return o; };
  const lamp = place(buildLamp(paper), -23.5, 0, -6.5, 0);
  place(buildPenPot(paper), -10.4, 0, -8.6, 0.2);
  place(buildFlowers(paper), 23.5, 0, -6.5, 0);
  place(buildPencil(paper), -3.5, MAT_T, 7.1, -0.12);
  place(buildStickyPad(paper, info), 9.3, MAT_T, 6.2, 0.1);
  place(buildWashi(paper), -6.8, 0, -7.6, 0);
  place(buildStar(paper, 0.55, 176), 7.4, 0, 10.2, 0.4);
  // stuck on the wall
  root.add(onWall(buildNameTag(paper), 13.8, 9.8, -0.06));
  root.add(onWall(buildSticky(paper, ['be nice', 'to clients', '(mostly)']), 12.4, 6.9, 0.05));
  root.add(onWall(buildSmiley(paper), -9.2, 10.6, 0.1));
  root.add(onWall(buildStar(paper, 0.5, 177, C.red), 11.4, 12.6, 0.3));
  root.add(onWall(buildStar(paper, 0.42, 178), -7.6, 13.4, -0.2));
  root.add(onWall(buildStar(paper, 0.32, 179, C.red), 16.8, 12.2, 0.9));
  [[-15.1, 14.0, -0.5], [15.0, 10.9, 0.45]].forEach(([x, y, r], i) => root.add(onWall(buildWashiStrip(paper, 180 + i), x, y, r)));
  for (const s of buildScraps(paper)) root.add(s);
  const mug = items.find((it) => it.id === 'brew').group, laptop = items.find((it) => it.id === 'today').group.userData.laptop, player = items.find((it) => it.id === 'music').group.userData.player;
  let time = 0;
  const update = (dt, hovered) => {
    time += dt;
    for (const it of items) {
      if (!it.started && time > it.delay) { it.started = true; it.drop.set(0); }
      const d = it.started ? it.drop.step(dt) : 1;
      it.lift.set(hovered === it.id ? 1 : 0); const l = it.lift.step(dt);
      it.group.position.y = it.baseY + Math.max(0, d) * 7 + l * 0.5;
      it.group.rotation.z = l * 0.03;
    }
    mug.userData.wisps.forEach((w, i) => { w.rotation.z = Math.sin(time * 1.6 + w.userData.phase) * 0.09; w.rotation.x = Math.sin(time * 1.1 + i) * 0.05; });
    laptop.update(dt); player.update(dt);
  };
  const settled = () => items.every((it) => it.started && it.drop.settled && it.lift.settled) && laptop.settled() && player.settled();
  return { root, items, pickables, update, settled, lamp, laptop, setDrink: (d) => mug.userData.setDrink(d), setNowPlaying: (t) => player.setNowPlaying(t) };
}
