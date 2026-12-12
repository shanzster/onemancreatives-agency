// Print helpers for the 3D desk: the brand palette as hex, text on a print, and the few paper constructions the desk
// needs (a card lying flat, a card standing up, a stack of sheets, a folded prism). Everything built here is a sheet with
// thickness; the look rules are the papercraft skill's (matte, cut edge inside the print, shadows in the world's colour).
import * as THREE from 'three';
import { makeCard, paperMaterial } from './lib/paperkit-3d.js';
import { shade, rgba, printCard } from './lib/paperkit-2d.js';

export const C = {
  cobalt: '#1f49c9', cobaltDeep: '#173a9e', cobaltLight: '#5d85ea',
  red: '#e2362f', redDeep: '#b8261f',
  butter: '#f6d75a', butterLight: '#fbea9a', butterDeep: '#e3b92a',
  cream: '#f4ecda', cream2: '#eadfc4', core: '#fcf7ea',
  ink: '#2b2140', kraft: '#cfae7c', kraftDeep: '#ad8d5e',
  pink: '#f29ab8', pinkDeep: '#d57a99', mint: '#9fd9bd', mintDeep: '#7fbf9f',
  metal: '#b9bec6', metalDark: '#7f858e', coffee: '#4a2c14',
};
export const COLOUR_HEX = { butter: C.butter, red: C.red, cobalt: C.cobalt, pink: C.pink, mint: C.mint, kraft: C.kraft };
export const FONT = {
  display: "'Cy Grotesk', 'Arial Black', Impact, sans-serif",
  hand: "'Caveat', 'Segoe Print', cursive",
  type: "'Courier Prime', 'Courier New', monospace",
  ui: "'Neue Montreal', 'Helvetica Neue', Arial, sans-serif",
  serif: "'Playfair Display', Georgia, serif",
};
// toward the key (upper-left, a little toward the camera) in a print's own space
export const LIGHT_FLAT = [-0.82, -0.57];   // a card lying on the desk: print y runs away from the camera
export const LIGHT_STAND = [-0.65, 0.76];   // a card standing up, facing the camera

/* ---------- outlines (shape units, y up) ---------- */
export const rectC = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
export function rrectC(w, h, r = 0.15, segs = 5) {
  const rad = Math.min(r, w * 0.49, h * 0.49), pts = [];
  const corners = [[w / 2 - rad, -h / 2 + rad, -Math.PI / 2], [w / 2 - rad, h / 2 - rad, 0], [-w / 2 + rad, h / 2 - rad, Math.PI / 2], [-w / 2 + rad, -h / 2 + rad, Math.PI]];
  for (const [cx, cy, a0] of corners) for (let i = 0; i <= segs; i++) { const a = a0 + (i / segs) * Math.PI / 2; pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); }
  return pts;
}
export function starPts(r, n = 5, inner = 0.46) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * inner : r; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  return pts;
}
export function circlePts(r, n = 40, rx = r, ry = r) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([Math.cos(a) * rx, Math.sin(a) * ry]); }
  return pts;
}
/** a torn edge: the outline jittered with a seeded random, every edge (scraps lying on the desk) */
export function tornRect(w, h, r, { amp = 0.07, step = 0.22 } = {}) {
  const corners = rectC(w, h), out = [];
  for (let i = 0; i < 4; i++) {
    const [x0, y0] = corners[i], [x1, y1] = corners[(i + 1) % 4];
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / step)), nx = (y1 - y0) / L, ny = -(x1 - x0) / L;
    for (let k = 0; k < n; k++) { const t = k / n, j = k === 0 ? 0 : (r() - 0.5) * 2 * amp; out.push([x0 + (x1 - x0) * t + nx * j, y0 + (y1 - y0) * t + ny * j]); }
  }
  return out;
}

/* ---------- drawing on a print ---------- */
/** Text in shape units. The print's transform flips y, so text is drawn in pixel space at the point's position. */
export function text(P, str, x, y, { size = 0.5, font = FONT.ui, weight = '400', color = C.ink, align = 'left', baseline = 'alphabetic', alpha = 1, rotate = 0, maxW = null, upper = false, spacing = 0 } = {}) {
  const g = P.g, ppu = 1 / P.px;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.translate((x - P.box.x0) * ppu, (P.box.y1 - y) * ppu);
  if (rotate) g.rotate(rotate);
  g.font = `${weight} ${size * ppu}px ${font}`;
  if (spacing) g.letterSpacing = `${spacing * ppu}px`;
  g.fillStyle = color; g.textAlign = align; g.textBaseline = baseline; g.globalAlpha = alpha;
  g.fillText(upper ? String(str).toUpperCase() : str, 0, 0, maxW ? maxW * ppu : undefined);
  g.restore();
}
export function grid(P, { x0, y0, x1, y1 }, step, color, alpha = 0.14, width = 0.025, both = true) {
  P.draw((g) => {
    g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = width; g.beginPath();
    if (both) for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { g.moveTo(x, y0); g.lineTo(x, y1); }
    for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { g.moveTo(x0, y); g.lineTo(x1, y); }
    g.stroke();
  });
}
export function speckle(P, color, { n = 120, r = 0.02, alpha = 0.3, region = P.box } = {}) {
  P.draw((g) => {
    g.fillStyle = color; g.globalAlpha = alpha;
    for (let i = 0; i < n; i++) {
      const x = region.x0 + P.r() * (region.x1 - region.x0), y = region.y0 + P.r() * (region.y1 - region.y0);
      g.beginPath(); g.arc(x, y, r * (0.5 + P.r()), 0, Math.PI * 2); g.fill();
    }
  });
}
/** The base sheet of a print: two tones from the lit side, a quiet felt mottle, two-tone speckle. */
export function base(P, color, { light = LIGHT_FLAT, felt = 0.35, speck = 1 } = {}) {
  P.gradient(shade(color, 0.07), shade(color, -0.06), Math.atan2(-light[0], -light[1]));
  if (felt) P.felt(felt);
  if (speck) { speckle(P, shade(color, -0.3), { n: 90 * speck, alpha: 0.16 }); speckle(P, shade(color, 0.35), { n: 60 * speck, alpha: 0.2 }); }
}
/** A soft printed ring stain (coffee) at (x, y). */
export function ring(P, x, y, r, color = '#5a3a1c', alpha = 0.26) {
  P.draw((g) => {
    g.strokeStyle = color; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { g.globalAlpha = alpha * (i === 0 ? 1 : 0.45); g.lineWidth = i === 0 ? 0.11 : 0.05; g.beginPath(); g.ellipse(x + (P.r() - 0.5) * 0.05, y + (P.r() - 0.5) * 0.05, r * (1 + i * 0.045), r * (0.94 + i * 0.03), 0.2, 0.3 + P.r() * 0.6, Math.PI * 2 + P.r() * 0.4); g.stroke(); }
  });
}
export const fillRRect = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export { shade, rgba };

/* ---------- constructions ---------- */
/** A card lying on the desk, printed on top, its cut edge all round (no fold). Returns a group whose origin is the
 *  card's centre on the table: print x = world x, print y = world -z (up the page = away from the camera). */
export function flatCard(paper, pts, paint, { thickness = 0.06, seed = 1, pxPerUnit = 48, back = 'kraft', edgeWidth = 0.05, light = LIGHT_FLAT } = {}) {
  const m = makeCard(pts, { paint, paper, thickness, edgeWidth, folds: [], contact: { amount: 0, height: 0.1 }, seed, pxPerUnit, back, rimLight: light });
  m.rotation.x = -Math.PI / 2; m.position.y = thickness / 2;
  const g = new THREE.Group(); g.add(m); g.userData.thickness = thickness; g.userData.card = m;
  return g;
}
/** A card standing on the desk, facing the camera (+z), hinged on its base (no cut edge there). */
export function standCard(paper, pts, paint, { thickness = 0.06, seed = 1, pxPerUnit = 48, back = 'kraft', edgeWidth = 0.05, folds = ['bottom'], light = LIGHT_STAND, contact = 0.12, holes = null } = {}) {
  return makeCard(pts, { paint, paper, thickness, edgeWidth, folds, seed, pxPerUnit, back, rimLight: light, contact: { amount: contact, height: 0.35 }, holes });
}
/** A stack of sheets (a book block, a sticky pad): the sides read as page edges; a printed card lies on top. */
const _pages = new Map();
export function pagesTexture(color = '#f1e8d4', line = 'rgba(90,60,30,.3)') {
  const key = color + line;
  if (_pages.has(key)) return _pages.get(key);
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 64, 256);
  for (let y = 1; y < 256; y += 4) { g.fillStyle = line; g.globalAlpha = y % 3 ? 0.7 : 1; g.fillRect(0, y, 64, 1.3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  _pages.set(key, t); return t;
}
export function slab(paper, w, h, d, { color = C.cream, pages = '#f1e8d4', top = null } = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const side = paperMaterial({ color: '#ffffff', map: pagesTexture(pages) });
  const cap = paperMaterial({ color, map: paper.map, normalMap: paper.normalMap, normalScale: 0.4 });
  const mesh = new THREE.Mesh(geo, [side, side, cap, cap, side, side]);
  mesh.castShadow = mesh.receiveShadow = true; mesh.position.y = h / 2;
  const g = new THREE.Group(); g.add(mesh);
  if (top) { top.position.y += h; g.add(top); }
  return g;
}
/** A solid block in one paper colour (a laptop body, a lamp foot): paper lighting on every face. */
export function block(paper, w, h, d, { color = C.cream } = {}) {
  const m = paperMaterial({ color, map: paper.map, normalMap: paper.normalMap, normalScale: 0.35 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.castShadow = mesh.receiveShadow = true; mesh.position.y = h / 2;
  return mesh;
}
/** A closed book: page edges on three sides, the cover colour top and bottom, a printed spine toward the chair (+z). */
export function book(paper, w, h, d, { cover = C.cobaltDeep, pages = '#f1e8d4', spine = null, seed = 1, pxPerUnit = 48 } = {}) {
  const side = paperMaterial({ color: '#ffffff', map: pagesTexture(pages) });
  const cap = paperMaterial({ color: cover, map: paper.map, normalMap: paper.normalMap, normalScale: 0.4 });
  let spineMat = cap;
  if (spine) {
    const print = printCard(rectC(w, h), { pxPerUnit, sheet: paper.sheet, seed, bleed: cover, paint: spine });
    spineMat = paperMaterial({ map: wrapTexture(print), normalMap: paper.normalMap, normalScale: 0.4 });
  }
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, cap, cap, spineMat, side]);
  mesh.castShadow = mesh.receiveShadow = true; mesh.position.y = h / 2;
  return mesh;
}
/** A folded prism (a mug, a pot, a pencil): a cylinder with flat facets, in one colour or wrapped in a print. */
export function prism(paper, { r = 1, rBottom = r, h = 2, segs = 8, color = C.cream, print = null, open = false, double = open } = {}) {
  let geo = new THREE.CylinderGeometry(r, rBottom, h, segs, 1, open);
  geo = geo.toNonIndexed(); geo.computeVertexNormals();
  const side = double ? THREE.DoubleSide : THREE.FrontSide;
  const mat = print ? paperMaterial({ map: print, normalMap: paper.normalMap, normalScale: 0.5, side }) : paperMaterial({ color, map: paper.map, normalMap: paper.normalMap, normalScale: 0.4, side });
  const mesh = new THREE.Mesh(geo, mat); mesh.position.y = h / 2; mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
/** A print to wrap around a prism: a canvas texture covering the whole rectangle. */
export function wrapTexture(print) {
  const t = new THREE.CanvasTexture(print.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function disc(paper, r, color, { segs = 24, y = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, segs), paperMaterial({ color, map: paper.map, normalMap: paper.normalMap, normalScale: 0.3 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true;
  return m;
}
/** Plain small parts in one colour (pins, rings): matte paper lighting, no print. */
export function plain(color) { return paperMaterial({ color }); }
