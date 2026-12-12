// PAPER SPEC (papercraft skill, section 3) for the front door
//   BRIEF    the way into Sean's desk: a mini paper house the size of a mug, built up piece by piece while the app
//            loads, then its front door up close, and a paper key you engrave with your name and the secret word.
//            The same room as the desk (cream wall, kraft desk top): the house stands on the desk.
//   SUBJECT  a cottage pencilled on the desk and then built: cream walls, the brand's red shingle roof, a cobalt door
//            with a butter knob and a brass keyhole, lit windows with red blooms in their boxes, a chimney with paper
//            smoke, a stepping-stone path toward the chair, a round crossed tree, a mailbox with SEAN on its flag, a
//            doormat. First look: the red roof over the cobalt door.
//   STOCK    cream cardstock walls (0.08), red card roof, cobalt door card, kraft board desk, construction-paper smoke.
//   PALETTE  the desk's: kraft #cfae7c, cream #f4ecda, red #e2362f, cobalt #1f49c9, butter #f6d75a, mint #9fd9bd,
//            ink #2b2140, pane glow #ffc45a, shadow leak plum #5a4458.
//   LIGHT    the desk's key (upper-left, toward the chair), fill 0.3 of it; panes glow a little by day.
//   LENS     fov 32; overview pitch 26 deg, dist 23, a little from the left so the lit gable shows; the door view
//            pitch 4 deg, dist 7.4 (the door fills most of the frame's height); the push through the door: dist 1.2.
//   MOTION   the house rises on its base hinge (gables swing out first, the roof closes over them), then the chimney,
//            the door drops in, the tree rises, the mailbox, the mat and the stones drop, 0.1-0.2 s apart; hovering
//            cracks the door a hair; the key turns and the door swings in on its hinge; the camera walks in.
//   LIFE     three smoke wisps swaying over the chimney.
//   BANNED   gloss, grey shadows, pure white or black, fades, scaling.
import * as THREE from 'three';
import { paperTextures, paperLights, enableSoftShadows, PaperPost, PAPER_LIGHT, boxFold, crossCard, hinge, paperMaterial } from '../desk3d/lib/paperkit-3d.js';
import { printCard, shade } from '../desk3d/lib/paperkit-2d.js';
import { Spring } from '../desk3d/lib/paper-motion.js';
import { C, FONT, LIGHT_STAND, rectC, rrectC, text, speckle, base, fillRRect, flatCard, standCard, block, prism, wrapTexture } from '../desk3d/paint.js';

const W = 6.4, D = 5.2, WALL_H = 4.2, ROOF_H = 2.6, OVER = 0.35, T = 0.08;   // the house
const DX = 0.9, DW = 1.7, DH = 3.0;                                          // the door, right of the middle
const WALL_Z = -24;
const PITCH = THREE.MathUtils.degToRad(26);
const OVERVIEW = { x: 0.6, y: 2.4, z: -1.4, dist: 23, yaw: -0.36, pitch: PITCH };
const DOOR = { x: DX, y: DH / 2 + 0.2, z: 0.2, dist: 7.4, yaw: 0, pitch: 0.07 };
const INSIDE = { x: DX, y: 1.8, z: -1.6, dist: 1.2, yaw: 0, pitch: 0.02 };
const KEYHOLE = new THREE.Vector3(DX + DW / 2 - 0.36, 1.3, 0.12);

async function loadFonts() {
  if (!document.fonts) return;
  const want = ["700 20px 'Cy Grotesk'", "600 20px 'Caveat'", "700 20px 'Courier Prime'", "400 20px 'Neue Montreal'"];
  await Promise.race([Promise.all(want.map((f) => document.fonts.load(f).catch(() => null))), new Promise((r) => setTimeout(r, 2000))]);
}

/* ---------- prints ---------- */
function windowPrint(P, x, y, w, h) {
  P.layer((g) => fillRRect(g, x - w / 2 - 0.13, y - h / 2 - 0.13, w + 0.26, h + 0.26, 0.05), C.cobalt, { lip: 0.8 });
  P.layer((g) => g.fillRect(x - w / 2, y - h / 2, w, h), '#f7dc9a', { shadow: 0.6, lip: 0.3 });
  P.draw((g) => { g.fillStyle = C.cobalt; g.fillRect(x - 0.05, y - h / 2, 0.1, h); g.fillRect(x - w / 2, y - 0.05, w, 0.1); });
  P.glow((g) => { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - w / 2, y - h / 2, w, h); });
  P.layer((g) => g.fillRect(x - w / 2 - 0.22, y - h / 2 - 0.32, w + 0.44, 0.18), C.cream2, { lip: 1 });            // sill
  P.layer((g) => g.fillRect(x - w / 2 - 0.1, y - h / 2 - 0.66, w + 0.2, 0.34), C.kraftDeep, { lip: 0.8 });           // flower box
  P.layer((g) => { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x - w / 2 + 0.2 + i * (w / 3), y - h / 2 - 0.24, 0.15, 0, Math.PI * 2); g.fill(); } }, C.red, { lip: 0.8 });
}
const frontPaint = (P) => {
  base(P, C.cream, { light: LIGHT_STAND, speck: 0.5 });
  P.layer((g) => g.fillRect(-W / 2, 0, W, 0.42), C.kraftDeep, { lip: 0.8 });   // plinth
  windowPrint(P, -1.7, 2.15, 1.35, 1.35);
  P.layer((g) => { g.beginPath(); g.roundRect(DX - DW / 2 - 0.2, 0, DW + 0.4, DH + 0.22, 0.08); g.fill(); }, C.cream2, { lip: 0.9 });   // architrave
  P.layer((g) => fillRRect(g, DX + DW / 2 + 0.36, DH - 0.55, 0.62, 0.62, 0.07), C.butter, { lip: 0.9 });   // house number
  text(P, '1', DX + DW / 2 + 0.67, DH - 0.12, { size: 0.44, font: FONT.display, weight: '700', color: C.ink, align: 'center' });
};
const gablePaint = (P) => {
  base(P, C.cream, { light: LIGHT_STAND, speck: 0.5 });
  const cx = (P.box.x0 + P.box.x1) / 2;
  P.layer((g) => g.fillRect(P.box.x0, 0, P.box.w, 0.42), C.kraftDeep, { lip: 0.8 });
  windowPrint(P, cx, 2.15, 1.25, 1.25);
  const ay = WALL_H + ROOF_H * 0.3;   // the round attic window
  P.layer((g) => { g.beginPath(); g.arc(cx, ay, 0.5, 0, Math.PI * 2); g.fill(); }, C.cobalt, { lip: 0.8 });
  P.layer((g) => { g.beginPath(); g.arc(cx, ay, 0.37, 0, Math.PI * 2); g.fill(); }, '#f7dc9a', { shadow: 0.5, lip: 0.3 });
  P.draw((g) => { g.fillStyle = C.cobalt; g.fillRect(cx - 0.04, ay - 0.37, 0.08, 0.74); g.fillRect(cx - 0.37, ay - 0.04, 0.74, 0.08); });
  P.glow((g) => { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(cx, ay, 0.37, 0, Math.PI * 2); g.fill(); });
};
const roofPaint = (P) => {
  base(P, C.red, { light: LIGHT_STAND, speck: 0.4 });
  const { x0, x1, y0, h } = P.box, rows = 7, rh = h / rows, sw = 0.64;
  for (let r = 0; r < rows; r++) {   // shingle rows, the bottom row first: each row's scallops hang over the one below
    const y = y0 + r * rh - 0.08, off = r % 2 ? sw / 2 : 0;
    P.layer((g) => { for (let x = x0 - sw + off; x < x1 + sw; x += sw) { g.fillRect(x, y + sw / 2, sw, rh + 0.1); g.beginPath(); g.arc(x + sw / 2, y + sw / 2, sw / 2, 0, Math.PI * 2); g.fill(); } }, r % 2 ? C.redDeep : shade(C.red, 0.1), { lip: 0.9, shadow: 0.8 });
  }
};
const doorPaint = (P) => {
  base(P, C.cobalt, { light: LIGHT_STAND, speck: 0.5 });
  P.layer((g) => { fillRRect(g, -DW / 2 + 0.22, DH - 1.4, DW - 0.44, 1.1, 0.06); fillRRect(g, -DW / 2 + 0.22, 0.32, DW - 0.44, 1.4, 0.06); }, C.cobaltDeep, { lip: 0.9, shadow: 0.7 });
  P.layer((g) => { fillRRect(g, -DW / 2 + 0.37, DH - 1.25, DW - 0.74, 0.8, 0.04); fillRRect(g, -DW / 2 + 0.37, 0.47, DW - 0.74, 1.1, 0.04); }, C.cobalt, { lip: 0.8, shadow: 0.5 });
  P.layer((g) => { g.beginPath(); g.arc(DW / 2 - 0.36, 1.72, 0.15, 0, Math.PI * 2); g.fill(); }, C.butter, { lip: 1, shadow: 1 });   // knob
  P.layer((g) => fillRRect(g, DW / 2 - 0.53, 1.02, 0.34, 0.52, 0.05), C.butterDeep, { lip: 0.9 });                                  // keyhole plate
  P.draw((g) => { g.fillStyle = C.ink; g.beginPath(); g.arc(DW / 2 - 0.36, 1.38, 0.075, 0, Math.PI * 2); g.fill(); g.fillRect(DW / 2 - 0.4, 1.1, 0.08, 0.26); });
};
const insidePaint = (P) => {   // the back wall, seen through the open door: a warm lit room with a picture on the wall
  base(P, '#f3dfb0', { light: LIGHT_STAND, speck: 0.3 });
  P.layer((g) => fillRRect(g, -1.2, 1.9, 2.4, 1.6, 0.05), C.kraftDeep, { lip: 0.9 });
  P.layer((g) => g.fillRect(-1.05, 2.05, 2.1, 1.3), C.core, { lip: 0.5 });
  text(P, 'home', 0, 2.45, { size: 0.7, font: FONT.hand, weight: '700', color: C.red, align: 'center' });
  P.layer((g) => g.fillRect(P.box.x0, 0, P.box.w, 0.9), C.cobalt, { lip: 0.8 });   // wainscot
  P.glow((g) => { g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(P.box.x0, 0, P.box.w, P.box.h); });
};

/* ---------- the room (the desk the house stands on) ---------- */
function buildRoom(paper) {
  const g = new THREE.Group();
  const WW = 140, WH = 50;
  const wallPrint = printCard(rectC(WW, WH), { pxPerUnit: 8, sheet: paper.sheet, seed: 10, bleed: C.cream2, paint: (P) => {
    P.gradient(shade(C.cream, 0.05), shade(C.cream, -0.05), Math.PI * 0.8); P.felt(0.22);
    speckle(P, shade(C.cream, -0.3), { n: 2000, r: 0.05, alpha: 0.045 });
  } });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(WW, WH), paperMaterial({ map: wrapTexture(wallPrint), normalMap: paper.normalMap, normalScale: 0.5 }));
  wall.position.set(0, WH / 2, WALL_Z); wall.receiveShadow = true;
  const DWd = 140, DD = 80, cz = WALL_Z + DD / 2;
  const deskPrint = printCard(rectC(DWd, DD), { pxPerUnit: 9, sheet: paper.sheet, seed: 12, bleed: C.kraftDeep, paint: (P) => {
    P.gradient(shade(C.kraft, 0.1), shade(C.kraft, -0.04), Math.PI * 0.6); P.felt(0.35);
    P.draw((g2) => {
      g2.lineCap = 'round';
      for (let i = 0; i < 220; i++) {   // grain
        const y = P.box.y0 + P.r() * DD, len = 8 + P.r() * 34, x0 = P.box.x0 + P.r() * (DWd - len), amp = 0.04 + P.r() * 0.1, ph = P.r() * 6;
        g2.strokeStyle = P.r() < 0.6 ? C.kraftDeep : shade(C.kraft, 0.22); g2.globalAlpha = 0.1 + P.r() * 0.14; g2.lineWidth = 0.03 + P.r() * 0.06;
        g2.beginPath(); for (let k = 0; k <= 24; k++) { const t = k / 24, x = x0 + t * len, yy = y + Math.sin(t * Math.PI * 1.2 + ph) * amp; k ? g2.lineTo(x, yy) : g2.moveTo(x, yy); } g2.stroke();
      }
      // the plan, pencilled on the desk before the house went up: a dashed footprint and the path's marks
      g2.strokeStyle = C.ink; g2.globalAlpha = 0.28; g2.lineWidth = 0.05; g2.setLineDash([0.35, 0.25]);
      g2.strokeRect(-W / 2 - 0.3, cz - 0.3, W + 0.6, D + 0.6);   // print y = cz - world z: the house spans z in [-D, 0]
      g2.setLineDash([]);
      g2.lineWidth = 0.04; g2.globalAlpha = 0.22;
      for (const [x, z] of STONES) { g2.beginPath(); g2.moveTo(x - 0.35, cz - z); g2.lineTo(x + 0.35, cz - z); g2.moveTo(x, cz - z - 0.35); g2.lineTo(x, cz - z + 0.35); g2.stroke(); }
    });
    speckle(P, C.kraftDeep, { n: 900, r: 0.04, alpha: 0.12 });
    text(P, 'sean\u2019s place', W / 2 + 1.2, cz - 0.4, { size: 0.55, font: FONT.hand, weight: '600', color: C.ink, align: 'left', alpha: 0.4, rotate: -0.08 });
  } });
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(DWd, DD), paperMaterial({ map: wrapTexture(deskPrint), normalMap: paper.normalMap, normalScale: 0.45 }));
  desk.rotation.x = -Math.PI / 2; desk.position.set(0, 0, cz); desk.receiveShadow = true;
  g.add(wall, desk);
  return g;
}
const STONES = [[DX + 0.1, 1.9], [DX - 0.35, 3.1], [DX + 0.3, 4.3], [DX - 0.2, 5.5], [DX + 0.45, 6.7], [DX - 0.1, 7.9]];

/* ---------- pieces ---------- */
function buildTree(paper) {
  const pts = [[-0.26, 0], [0.26, 0], [0.26, 0.85]];
  const n = 36, a0 = -1.4, a1 = Math.PI + 1.4;
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([Math.cos(a) * 1.45, 2.25 + Math.sin(a) * 1.45]); }
  pts.push([-0.26, 0.85]);
  return crossCard(pts, { paper, thickness: 0.07, edgeWidth: 0.05, seed: 61, pxPerUnit: 56, rimLight: LIGHT_STAND, paint: (P) => {
    base(P, C.mintDeep, { light: LIGHT_STAND, speck: 0.4 });
    P.layer((g) => g.fillRect(-0.26, 0, 0.52, 1.0), C.kraftDeep, { lip: 0.8 });
    P.layer((g) => { for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = 0.55 + (i % 3) * 0.3; g.beginPath(); g.ellipse(Math.cos(a) * r, 2.25 + Math.sin(a) * r, 0.36, 0.27, a, 0, Math.PI * 2); g.fill(); } }, C.mint, { lip: 0.9, shadow: 0.8 });
    P.layer((g) => { for (const [x, y] of [[-0.6, 2.9], [0.75, 2.5], [0.1, 1.5], [-0.9, 1.9]]) { g.beginPath(); g.ellipse(x, y, 0.3, 0.22, 0.4, 0, Math.PI * 2); g.fill(); } }, C.butter, { lip: 0.9 });
    P.layer((g) => { for (const [x, y] of [[0.4, 3.1], [-0.3, 2.2], [0.9, 1.75], [-1.0, 2.7]]) { g.beginPath(); g.arc(x, y, 0.11, 0, Math.PI * 2); g.fill(); } }, C.red, { lip: 1 });
  } });
}
function buildMailbox(paper) {
  const g = new THREE.Group();
  g.add(block(paper, 0.2, 1.7, 0.2, { color: C.kraftDeep }));
  const box = new THREE.Group(); box.position.y = 1.7;
  box.add(block(paper, 0.62, 0.42, 1.0, { color: C.cobalt }));
  const top = prism(paper, { r: 0.31, h: 1.0, segs: 12, color: C.cobalt }); top.rotation.x = Math.PI / 2; top.position.set(0, 0.42, 0); box.add(top);
  const flag = standCard(paper, [[0, 0], [0.9, 0], [0.9, 0.42], [0, 0.42]], (P) => {
    base(P, C.red, { light: LIGHT_STAND, speck: 0.4 });
    text(P, 'SEAN', 0.45, 0.1, { size: 0.26, font: FONT.display, weight: '700', color: C.core, align: 'center' });
  }, { seed: 66, pxPerUnit: 80, folds: [], contact: 0, thickness: 0.04 });
  flag.position.set(0.3, 0.5, 0.35); flag.rotation.y = 0.35; flag.rotation.z = 0.45;   // faces the chair, so SEAN reads
  box.add(flag); g.add(box);
  return g;
}
function buildMat(paper) {
  return flatCard(paper, rrectC(2.0, 1.05, 0.08), (P) => {
    base(P, C.redDeep, { speck: 0.5 });
    P.layer((g) => fillRRect(g, -0.85, -0.38, 1.7, 0.76, 0.05), C.red, { lip: 0.8 });
    text(P, 'hello', 0, -0.2, { size: 0.58, font: FONT.hand, weight: '700', color: C.core, align: 'center' });
  }, { seed: 67, pxPerUnit: 64, back: false, thickness: 0.04 });
}
function buildStone(paper, i) {
  const n = 9, pts = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, r = 0.42 + (((i * 7 + k * 13) % 5) / 5) * 0.14; pts.push([Math.cos(a) * r * 1.15, Math.sin(a) * r]); }
  return flatCard(paper, pts, (P) => { base(P, i % 2 ? C.cream2 : shade(C.kraft, 0.18), { speck: 0.8 }); speckle(P, C.kraftDeep, { n: 30, r: 0.03, alpha: 0.25 }); }, { seed: 70 + i, pxPerUnit: 48, back: false, thickness: 0.05 });
}
function buildChimney(paper) {
  const pts = [[-0.42, 0], [0.42, 0], [0.42, 1.25], [-0.42, 1.25]];
  return crossCard(pts, { paper, thickness: 0.06, edgeWidth: 0.05, seed: 75, pxPerUnit: 64, folds: [], paint: (P) => {
    base(P, C.cream2, { light: LIGHT_STAND, speck: 0.5 });
    P.layer((g) => g.fillRect(-0.5, 1.02, 1.0, 0.23), C.kraftDeep, { lip: 0.9 });
    P.layer((g) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) g.fillRect(-0.36 + c * 0.38 + (r % 2) * 0.12, 0.12 + r * 0.3, 0.3, 0.2); }, C.red, { lip: 0.7, shadow: 0.6 });
  } });
}
function buildWisp(paper, i) {
  return standCard(paper, rrectC(0.5 + i * 0.12, 0.9 + i * 0.1, 0.25, 6).map(([x, y]) => [x, y + 0.5]), (P) => base(P, C.core, { light: LIGHT_STAND, speck: 0.2 }), { seed: 80 + i, pxPerUnit: 48, folds: [], contact: 0, thickness: 0.03, back: 'mirror' });
}

/* ---------- the house ---------- */
function buildHouse(paper) {
  const root = new THREE.Group();
  const doorHole = [[DX - DW / 2, 0.08], [DX + DW / 2, 0.08], [DX + DW / 2, DH], [DX - DW / 2, DH]];
  const box = boxFold({ w: W, d: D, wallH: WALL_H, roofH: ROOF_H, overhang: OVER, paper, seed: 50, thickness: T, edgeWidth: 0.06, rimLight: LIGHT_STAND,
    paints: { front: frontPaint, gable: gablePaint, roof: roofPaint }, holes: { front: [doorHole] }, print: { pxPerUnit: 56 } });
  // inside: a back wall and a floor, seen through the open door
  const back = standCard(paper, rectC(W - 0.3, WALL_H - 0.1).map(([x, y]) => [x, y + (WALL_H - 0.1) / 2]), insidePaint, { seed: 55, pxPerUnit: 40, folds: [], contact: 0, back: false });
  back.position.set(0, 0, -D + 0.2);
  const floor = flatCard(paper, rectC(W - 0.4, D - 0.5), (P) => { base(P, C.kraftDeep, { speck: 0.4 }); P.layer((g) => { g.beginPath(); g.ellipse(DX, -1.0, 1.1, 0.7, 0, 0, Math.PI * 2); g.fill(); }, C.red, { lip: 0.8 }); }, { seed: 56, pxPerUnit: 30, back: false, thickness: 0.03 });
  floor.position.set(0, 0.01, -D / 2);
  box.add(back, floor);
  const houseHinge = hinge(box, { at: new THREE.Vector3(0, 0, 0), open: 0, size: 0.55 });
  root.add(houseHinge.group);
  // the chimney rides the ridge
  const chimney = buildChimney(paper); chimney.position.set(1.7, -0.15, 0);
  const chimneyHinge = hinge(chimney, { at: new THREE.Vector3(0, 0, 0), open: 0, size: 0.2 });
  box.userData.ridge.add(chimneyHinge.group);
  // the door on its hinge (its left edge), dropped in from above
  const doorMesh = standCard(paper, rectC(DW, DH).map(([x, y]) => [x, y + DH / 2]), doorPaint, { seed: 58, pxPerUnit: 80, folds: [], contact: 0.06, back: 'mirror', thickness: 0.07 });
  doorMesh.position.x = DW / 2; doorMesh.userData.door = true;
  const doorPivot = new THREE.Group(); doorPivot.add(doorMesh);
  const doorGroup = new THREE.Group(); doorGroup.position.set(DX - DW / 2, 0.02, 0.1); doorGroup.add(doorPivot);
  root.add(doorGroup);
  // smoke above the chimney (world space, where the chimney ends up once the roof is closed)
  const smoke = new THREE.Group(); smoke.position.set(1.7, WALL_H + ROOF_H + 1.1, -D / 2);
  const wisps = [0, 1, 2].map((i) => { const w = buildWisp(paper, i); const h = hinge(w, { at: new THREE.Vector3((i - 1) * 0.28, i * 0.55, (i - 1) * 0.1), open: 0, size: 0.2 }); h.group.rotation.y = (i - 1) * 0.5; smoke.add(h.group); return h; });
  root.add(smoke);
  // dressing
  const drops = [];
  const drop = (o, x, y, z, ry, delay) => { o.position.set(x, y + 6, z); o.rotation.y = ry; root.add(o); drops.push({ o, y, spring: new Spring({ value: 1, hz: 1.9, zeta: 0.5 }), delay, started: false }); };
  drop(doorGroup, DX - DW / 2, 0.02, 0.1, 0, 1.15);
  drop(buildMailbox(paper), W / 2 + 1.9, 0, 1.4, -0.35, 1.5);
  drop(buildMat(paper), DX, 0, 1.0, 0.03, 1.72);
  STONES.forEach(([x, z], i) => drop(buildStone(paper, i), x, 0, z, i * 0.7, 1.75 + i * 0.08));
  const tree = buildTree(paper);
  const treeHinge = hinge(tree, { at: new THREE.Vector3(-W / 2 - 2.4, 0, 0.6), yaw: 0.3, open: 0, size: 0.45 });
  root.add(treeHinge.group);

  let time = 0, built = false;
  const hover = new Spring({ hz: 2.6, zeta: 0.5 }), open = new Spring({ hz: 1.0, zeta: 0.8 });
  const timeline = [[0.25, () => houseHinge.set(1, 0)], [1.3, () => chimneyHinge.set(1, 0)], [1.35, () => treeHinge.set(1, 0)], [2.3, () => wisps.forEach((h, i) => h.set(1, i * 0.12))]];
  let fired = 0;
  function update(dt, hovered) {
    time += dt;
    while (fired < timeline.length && time >= timeline[fired][0]) timeline[fired++][1]();
    houseHinge.update(dt); chimneyHinge.update(dt); treeHinge.update(dt);
    for (const d of drops) {
      if (!d.started && time > d.delay) { d.started = true; d.spring.set(0); }
      const p = d.started ? d.spring.step(dt) : 1;
      d.o.position.y = d.y + Math.max(0, p) * 6;
    }
    hover.set(hovered ? 1 : 0); const h = hover.step(dt), o = open.step(dt);
    doorPivot.rotation.y = h * 0.12 + o * 1.75;
    wisps.forEach((w, i) => { w.update(dt); w.group.rotation.z = Math.sin(time * 0.9 + i * 2.1) * 0.12; w.group.position.y = i * 0.55 + Math.sin(time * 0.6 + i) * 0.08; });
    treeHinge.sway = Math.sin(time * 1.3) * 0.012;
    if (!built && time > 2.4 && houseHinge.spring.atRest && drops.every((d) => d.started && Math.abs(d.spring.x) < 0.03)) built = true;   // everything has landed (the last quiver may still be going)
  }
  const pickables = []; box.traverse((m) => { if (m.isMesh) pickables.push(m); }); pickables.push(doorMesh);
  return { root, update, pickables, openDoor: () => open.set(1), doorOpen: () => open.x > 0.9, isBuilt: () => built, box };
}

export async function createHouseScene(canvas, { onHover, onDoor } = {}) {
  await loadFonts();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9dfcb');
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.4, 300);
  const paper = paperTextures(renderer, { color: '#f6efe2', seed: 4, unitsPerTile: 5, fibres: 0.8, mottle: 0.05, normalStrength: 1.8 });
  const lights = paperLights(scene, { key: '#ffe3c0', keyIntensity: 3.0, keyDir: [-0.8, 0.95, 0.55], fill: '#f4e6d8', fillIntensity: 0.9, fillDir: [-0.7, 0.45, 0.9], sky: '#fff1dc', ground: '#a98b68', skyIntensity: 0.45, shadowExtent: 22, distance: 80, mapSize: 2048, target: new THREE.Vector3(0, 0, -1) });
  PAPER_LIGHT.leak.value.set('#5a4458');
  enableSoftShadows(lights.key, { softness: 0.24, maxPenumbra: 1.0 });
  const post = new PaperPost(renderer, scene, camera, {
    focusBand: 0.56, ramp: 0.3, maxBlur: 8, nearGain: 1.3, exposure: 0.9, contrast: 1.1, saturation: 1.0, tint: [1.0, 0.99, 0.98], greenDesat: 0,
    shadowTint: '#3a2a44', shadowLift: 0.02, ao: 1.0, aoRadius: 0.8, aoBias: 0.05, aoTint: '#4a3446',
    haze: '#e8dfcf', hazeStart: 40, hazeEnd: 140, hazeAmount: 0.08, edgeLine: 0.25, edgeLineColor: '#5a4048',
    vignette: 0.1, vignetteColor: '#3a2838', grain: 0.01, falloff: 0.1, falloffTint: 0.05,
  });
  scene.add(buildRoom(paper));
  const house = buildHouse(paper);
  scene.add(house.root);

  /* ---------- camera ---------- */
  const cur = { ...OVERVIEW }, goal = { ...OVERVIEW };
  let where = 'overview', alive = true, paused = false;
  const par = { yaw: 0, pitch: 0, gy: 0, gp: 0 };
  const effDist = (d) => d * Math.max(1, 0.85 / camera.aspect);   // a tall (phone) frame backs off until the house fits its width
  function placeCamera() {
    const d = effDist(cur.dist), yaw = cur.yaw + par.yaw, pitch = cur.pitch + par.pitch;
    camera.position.set(cur.x + Math.sin(yaw) * Math.cos(pitch) * d, cur.y + Math.sin(pitch) * d, cur.z + Math.cos(yaw) * Math.cos(pitch) * d);
    camera.lookAt(cur.x, cur.y, cur.z); post.focus.set(cur.x, cur.y, cur.z);
  }
  const camSettled = () => Math.abs(cur.x - goal.x) + Math.abs(cur.y - goal.y) + Math.abs(cur.z - goal.z) + Math.abs(cur.dist - goal.dist) + (Math.abs(cur.yaw - goal.yaw) + Math.abs(cur.pitch - goal.pitch)) * 10 < 0.02;
  const go = (v, name) => { where = name; Object.assign(goal, v); };

  /* ---------- pointer ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(-9, -9);
  let hovered = false, pointerIn = false, needPick = false, down = null;
  const rect = () => canvas.getBoundingClientRect();
  function setNDC(e) { const r = rect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); par.gy = where === 'overview' ? -ndc.x * 0.03 : 0; par.gp = where === 'overview' ? ndc.y * 0.02 : 0; }
  function pick() {
    needPick = false;
    if (!pointerIn || paused || where !== 'overview' || !house.isBuilt()) return setHover(false);
    camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera);
    setHover(ray.intersectObjects(house.pickables, false).length > 0);
  }
  function setHover(v) { if (v === hovered) return; hovered = v; canvas.style.cursor = v ? 'pointer' : 'default'; onHover?.(v); }
  const onMove = (e) => { pointerIn = true; setNDC(e); needPick = true; };
  const onDown = (e) => { setNDC(e); pick(); down = { x: e.clientX, y: e.clientY, hot: hovered }; };
  const onUp = (e) => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) { setNDC(e); pick(); if (hovered && down.hot) onDoor?.(); } down = null; };
  const onLeave = () => { pointerIn = false; setHover(false); par.gy = 0; par.gp = 0; };
  canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointerleave', onLeave);
  canvas.style.touchAction = 'none';

  /* ---------- HTML anchors ---------- */
  let labelEl = null, keyEl = null;
  const _a = new THREE.Vector3();
  const toScreen = (v, w, h) => { _a.copy(v).project(camera); return [(_a.x * 0.5 + 0.5) * w, (1 - (_a.y * 0.5 + 0.5)) * h]; };
  function placeAnchors(w, h) {
    if (labelEl) { const [x, y] = toScreen(_a.set(DX, DH + 0.45, 0.1), w, h); labelEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; labelEl.classList.toggle('hot', hovered); }
    if (keyEl) { const [x, y] = toScreen(KEYHOLE, w, h); keyEl.style.setProperty('--kx', `${x.toFixed(1)}px`); keyEl.style.setProperty('--ky', `${y.toFixed(1)}px`); }
  }

  /* ---------- size ---------- */
  let Wpx = 2, Hpx = 2;
  function resize() {
    const host = canvas.parentElement || canvas, w = Math.max(2, host.clientWidth), h = Math.max(2, host.clientHeight);
    if (w === Wpx && h === Hpx) return; Wpx = w; Hpx = h;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); post.setSize(w, h);
    post.bandScale = (w / h) < (16 / 9) ? (16 / 9) / (w / h) : 1;
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas.parentElement || canvas); resize();

  /* ---------- loop ---------- */
  let last = performance.now(), time = 0, raf = 0, frames = 0, slow = 0, frozen = false;
  const waiters = [];
  function tick(dt) {   // one step of the world: camera glide, springs, the HTML anchors, whoever waits on a state
    time += dt;
    const k = 1 - Math.exp(-dt * 4.5), k2 = 1 - Math.exp(-dt * 3.5);
    for (const key of ['x', 'y', 'z', 'dist', 'yaw', 'pitch']) cur[key] += (goal[key] - cur[key]) * k;
    par.yaw += (par.gy - par.yaw) * k2; par.pitch += (par.gp - par.pitch) * k2;
    placeCamera();
    if (needPick) pick();
    house.update(dt, hovered);
    for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i].test()) waiters.splice(i, 1)[0].resolve();
  }
  function render() { post.render(time); placeAnchors(Wpx, Hpx); }
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000, dt = Math.min(0.05, Math.max(0, raw)); last = now;
    if (frozen) return;
    if (++frames > 30 && renderer.getPixelRatio() > 1) { slow = raw > 0.034 ? slow + 1 : 0; if (slow > 45) { renderer.setPixelRatio(1); Wpx = Hpx = 0; resize(); slow = -1e9; } }
    tick(dt); render();
  }
  raf = requestAnimationFrame(frame);
  /** review captures: freeze the wall clock and step the world on a fixed 60 Hz clock (papercraft skill, section 5.6) */
  const step = (seconds) => { frozen = true; for (let n = Math.round(seconds * 60); n > 0; n--) tick(1 / 60); render(); };
  const when = (test) => new Promise((resolve) => waiters.push({ test, resolve }));

  function dispose() {
    alive = false; cancelAnimationFrame(raf); ro.disconnect();
    canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointerleave', onLeave);
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = [].concat(o.material || []); for (const m of ms) { for (const key of ['map', 'normalMap', 'emissiveMap']) m[key]?.dispose?.(); m.dispose?.(); } });
    post.dispose(); renderer.dispose();
  }

  const api = {
    whenBuilt: () => when(() => house.isBuilt()),
    goDoor() { go({ ...DOOR, x: camera.aspect > 1.3 ? DX + 1.2 : DX }, 'door'); setHover(false); return when(() => camSettled()); },   // a wide frame keeps the door left of centre, room for the key
    goOverview() { go(OVERVIEW, 'overview'); },
    /** swing the door in and walk through it; resolves once the camera is inside */
    openDoor() { house.openDoor(); setHover(false); setTimeout(() => go(INSIDE, 'inside'), 450); return when(() => house.doorOpen() && cur.dist < 1.7); },
    setPaused(v) { paused = !!v; if (paused) setHover(false); },
    bindLabel(el) { labelEl = el; },
    hoverDoor(v) { if (where === 'overview' && house.isBuilt()) setHover(!!v); },   // the HTML label over the door counts as the door
    bindKey(el) { keyEl = el; },
    dispose,
  };
  window.__house = { ...api, step, resume: () => { frozen = false; last = performance.now(); }, time: () => time, look: (v) => Object.assign(goal, v), settled: () => camSettled() && house.isBuilt() };   // for review captures
  return api;
}
