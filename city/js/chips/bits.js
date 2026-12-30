// 拆解模型的小零件：裸片、基板、凸点、焊球、引脚、金线、外壳。各芯片的构造在 calc.js、store.js、power.js 里拼
// 尺寸：一颗芯片大约 14×10，y = 0 是台面；厚度都放大过，不然看不见
import * as THREE from 'three';
import { box, cyl, mat, FONT } from '../kit.js';

export const K = { pcb: 0x4d7058, pcb2: 0x3f6272, bt: 0x6f8f62, gold: 0xd9ae4f, copper: 0xe59a63, silver: 0xd3d8db, steel: 0xb9c0c5, epoxy: 0x55585e, si: 0x9dabbc, si2: 0x8a98aa, ceramic: 0xf3efe6, glue: 0xe8c98a, tin: 0xc4cbd1, glass: 0xbcd6dc, blue: 0x6d8fae, green: 0x5f9d8c, orange: 0xc98a55, red: 0xb2524a, purple: 0x8d7fae, cream: 0xefe6d6 };
export const metal = { roughness: 0.32, metalness: 0.5 }, shiny = { roughness: 0.26, metalness: 0.28 }, dull = { roughness: 0.62 }, satin = { roughness: 0.42, metalness: 0.12 };
export const clear = (o = 0.3, m = {}) => ({ transparent: true, opacity: o, roughness: 0.12, metalness: 0.1, depthWrite: false, ...m });
export const ball = (r, c, x, y, z, m = satin) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat(c, m)); o.position.set(x, y, z); o.castShadow = true; return o; };
// 半球：朝上的小透镜
export const domes = (list, r, c, m, flat = 0.6) => many(new THREE.SphereGeometry(r, list.length > 200 ? 8 : 22, list.length > 200 ? 4 : 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, flat, 1), c, list, m);
export const G = (...o) => { const g = new THREE.Group(), l = o.flat(3).filter(Boolean); if (l.length) g.add(...l); return g; };
export const at = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
// 方块：先写大小，再写颜色，最后写位置（y 是底面）
export const B = (w, h, d, c, x = 0, y = 0, z = 0, m, r = 0) => box(w, h, d, c, x, y, z, { m, r });
export const Y = (r, h, c, x = 0, y = 0, z = 0, m, seg = 24, r2 = r) => cyl(r, r2, h, c, x, y, z, { m, seg });
export function many(geo, c, list, m = metal, turn) { const o = new THREE.InstancedMesh(geo, mat(c, m), list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), e = new THREE.Euler(); list.forEach((a, i) => { p.set(a[0], a[1], a[2]); q.setFromEuler(e.set(0, (turn && turn(a, i)) || 0, 0)); o.setMatrixAt(i, M.compose(p, q, s)); }); o.castShadow = o.receiveShadow = true; return o; }
export const lattice = (nx, nz, px, pz, y, keep) => { const l = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (!keep || keep(i, j)) l.push([(i - (nx - 1) / 2) * px, y, (j - (nz - 1) / 2) * pz]); return l; };
export const balls = (list, r, c = K.tin) => many(list.length > 140 ? new THREE.SphereGeometry(r, 9, 6) : new THREE.SphereGeometry(r, 18, 12), c, list);
export const posts = (list, r, h, c = K.copper, seg = 12) => many(new THREE.CylinderGeometry(r, r, h, seg), c, list.map(([x, y, z]) => [x, y + h / 2, z]));
export const bricks = (list, w, h, d, c, m = metal, turn) => many(new THREE.BoxGeometry(w, h, d), c, list.map(([x, y, z, ...k]) => [x, y + h / 2, z, ...k]), m, turn);

/* ---------- 表面的图案：画在一张小图上贴上去 ---------- */
let seed = 5; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
export function paint(w, d, draw, px = 44) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(d * px); const g = c.getContext('2d'); draw(g, c.width, c.height, px); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function decal(tex, w, d, x, y, z, m = {}) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.1, ...m })); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; return o; }
const TINT = { core: '#9fbfe4', logic: '#a7a9d0', sram: '#e6bd76', io: '#74c4b0', ana: '#d79bb8', array: '#a9c6e6', pass: '#8b97a8', hot: '#e79a63', dark: '#5f6d80', ai: '#8fd0b4' };
// 裸片正面的分区。blocks：[左, 上, 宽, 高, 种类, 字?]，都按 0 到 1 写
export function floor(g, W, H, blocks, o = {}) {
  g.fillStyle = o.bg || '#66748a'; g.fillRect(0, 0, W, H); const u = Math.min(W, H);
  for (const [x, y, w, h, k, word] of blocks) {
    const X = x * W, Y0 = y * H, w1 = w * W, h1 = h * H; g.fillStyle = TINT[k] || k; g.fillRect(X, Y0, w1, h1); g.save(); g.beginPath(); g.rect(X, Y0, w1, h1); g.clip();
    if (k === 'sram' || k === 'array') { g.strokeStyle = 'rgba(30,34,42,.34)'; g.lineWidth = Math.max(1, u / 420); const p = Math.max(5, u / 60); for (let i = p; i < w1; i += p) { g.beginPath(); g.moveTo(X + i, Y0); g.lineTo(X + i, Y0 + h1); g.stroke(); } for (let j = p * 0.7; j < h1; j += p * 0.7) { g.beginPath(); g.moveTo(X, Y0 + j); g.lineTo(X + w1, Y0 + j); g.stroke(); } } else if (k === 'io') { g.fillStyle = 'rgba(25,30,38,.38)'; const p = Math.max(6, u / 44), v = h1 > w1; for (let i = p / 2; i < (v ? h1 : w1); i += p) v ? g.fillRect(X + w1 * 0.16, Y0 + i, w1 * 0.68, p * 0.45) : g.fillRect(X + i, Y0 + h1 * 0.16, p * 0.45, h1 * 0.68); } else for (let i = 0, n = Math.min(900, (w1 * h1) / 130); i < n; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(20,24,32,.22)' : 'rgba(255,255,255,.12)'; g.fillRect(X + rnd() * w1, Y0 + rnd() * h1, 3 + rnd() * u * 0.03, Math.max(1.4, u / 300)); }
    g.restore(); g.strokeStyle = 'rgba(24,28,36,.65)'; g.lineWidth = Math.max(1.5, u / 220); g.strokeRect(X, Y0, w1, h1);
    if (word) { const n = word.length, fs = Math.min(h1 * 0.4, (w1 * 0.84) / n, u * 0.12); g.font = `700 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = fs * 0.22; g.strokeStyle = 'rgba(28,32,40,.72)'; g.lineJoin = 'round'; g.strokeText(word, X + w1 / 2, Y0 + h1 / 2 + fs * 0.05); g.fillStyle = '#fff'; g.fillText(word, X + w1 / 2, Y0 + h1 / 2 + fs * 0.05); }
  }
}
export const tiles = (n, m, x, y, w, h, k, gap = 0.12) => Array.from({ length: n * m }, (_, i) => { const a = w / n, b = h / m; return [x + (i % n) * a + (a * gap) / 2, y + Math.floor(i / n) * b + (b * gap) / 2, a * (1 - gap), b * (1 - gap), k]; });
// 一片裸片：硅的侧面，正面贴着分区图
export const chip = (w, h, d, blocks, x = 0, y = 0, z = 0, o = {}) => G(B(w, h, d, o.c || K.si2, x, y, z, shiny), decal(paint(w, d, (g, W, H) => floor(g, W, H, blocks, o), o.px || Math.min(60, 620 / Math.max(w, d))), w - 0.06, d - 0.06, x, y + h + 0.012, z));

/* ---------- 基板、电路板：好几层铜线压在一起，侧面看得见 ---------- */
export function board(w, h, d, c = K.bt, { y = 0, n = 4, traces = true, pads, x = 0, z = 0 } = {}) {
  const g = G(B(w, h, d, c, x, y, z, dull, 0.08)); for (let i = 1; i <= n; i++) g.add(B(w + 0.03, h * 0.07, d + 0.03, K.copper, x, y + (h * i) / (n + 1) - h * 0.035, z, metal));
  if (traces) g.add(decal(paint(w, d, (q, W, H, px) => {
    q.fillStyle = '#' + new THREE.Color(c).getHexString(); q.fillRect(0, 0, W, H); q.strokeStyle = 'rgba(226,196,120,.34)'; q.lineWidth = px * 0.045; q.lineCap = 'round';
    for (let i = 0; i < 74; i++) { const a = rnd() * Math.PI * 2, r0 = 0.24 + rnd() * 0.08, r1 = 0.4 + rnd() * 0.1, X = (r) => W / 2 + Math.cos(a) * W * r, Z = (r) => H / 2 + Math.sin(a) * H * r, k = (rnd() - 0.5) * W * 0.06; q.beginPath(); q.moveTo(X(r0), Z(r0)); q.lineTo(X((r0 + r1) / 2), Z((r0 + r1) / 2)); q.lineTo(X(r1) + k, Z(r1)); q.stroke(); q.beginPath(); q.arc(X(r1) + k, Z(r1), px * 0.07, 0, 7); q.fillStyle = 'rgba(232,204,130,.5)'; q.fill(); }
    if (pads) for (const [px0, pz0, r] of pads) { q.beginPath(); q.arc(W / 2 + px0 * px, H / 2 + pz0 * px, r * px, 0, 7); q.fillStyle = '#d9b766'; q.fill(); }
  }, 40), w - 0.2, d - 0.2, x, y + h + 0.012, z, { roughness: 0.5, metalness: 0.08 })); return g;
}
/* 小电容、小电阻：两头是银色的 */
export const caps = (list, s = 1) => G(bricks(list, 0.34 * s, 0.24 * s, 0.24 * s, 0xb7936a, satin), bricks(list.flatMap(([x, y, z]) => [[x - 0.2 * s, y, z], [x + 0.2 * s, y, z]]), 0.1 * s, 0.26 * s, 0.26 * s, K.silver));
/* 字：平放在面上 */
export function word(s, h, x, y, z, color = '#d8d8d4', o = {}) {
  const w = h * (o.k || 0.62) * [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 1.55 : 0.95), 0.6), c = document.createElement('canvas'); c.width = Math.round(w * 90); c.height = Math.round(h * 90); const g = c.getContext('2d'); g.font = `700 ${Math.round(c.height * 0.72)}px ${FONT}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, c.width / 2, c.height / 2 + 2, c.width * 0.98);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); if (!o.up) m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.03, z); m.castShadow = false; return m;
}
/* 塑封外壳：黑色，边上有一点斜度，角上一个小圆点 */
export function shell(w, h, d, label, { y = 0, c = K.epoxy, fs = 1.1 } = {}) {
  const s = new THREE.Shape(), e = Math.min(0.28, h * 0.25); s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h - e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2 }).rotateX(-Math.PI / 2), o = new THREE.Mesh(g, mat(c, { roughness: 0.58, metalness: 0.05 })); o.position.y = y; o.castShadow = o.receiveShadow = true;
  return G(o, Y(0.26, 0.02, 0x6a6d72, -w / 2 + 0.85, y + h, d / 2 - 0.85, dull, 20), label && word(label, fs, 0, y + h, 0));
}
/* 一根弯线：a 到 b，拱起 up */
export function wires(list, r, c = K.gold, up = 0.9) { return G(list.map(([a, z, k = up]) => { const A = new THREE.Vector3(...a), Z = new THREE.Vector3(...z), t = Math.max(A.y, Z.y) + k, p = new THREE.CubicBezierCurve3(A, new THREE.Vector3().lerpVectors(A, Z, 0.12).setY(t), new THREE.Vector3().lerpVectors(A, Z, 0.55).setY(t), Z), o = new THREE.Mesh(new THREE.TubeGeometry(p, 14, r, 7), mat(c, metal)); o.castShadow = true; return o; })); }
export const tube = (pts, r, c, m = metal, n = 40, closed = false) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.12), n, r, 10, closed), mat(c, m)); o.castShadow = true; return o; };
/* 鸥翼形引脚：从外壳边上伸出来，弯下去，脚尖贴着板。p：[沿边位置, 朝哪边（0 前 1 右 2 后 3 左）] */
export function legs(list, w, h = 0.9, L = 1.5, t = 0.14, c = K.silver) {
  const s = new THREE.Shape(); [[0, h], [L * 0.38, h], [L * 0.62, t], [L, t], [L, 0], [L * 0.54, 0], [L * 0.32, h - t], [0, h - t]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2); return many(g, c, list, metal, (a) => a[3]);
}
/* 箭头：平放，朝 +x；up 是竖着的 */
export function arrow(L, x, y, z, c = K.red, { ry = 0, rz = 0, s = 1 } = {}) { const r = 0.13 * s, g = G(cyl(r, r, L - 0.7 * s, c, 0, 0, 0, { seg: 12 }), cyl(0.001, 0.36 * s, 0.75 * s, c, 0, L - 0.75 * s, 0, { seg: 18 })); g.rotation.set(0, ry, rz - Math.PI / 2); g.position.set(x, y, z); return g; }
