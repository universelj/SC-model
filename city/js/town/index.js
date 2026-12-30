// 新城：城墙、两座城之间的路、芯片广场、三台拆开的机器。文字在 content/ 里，坐标在 content/town.js
import * as THREE from 'three';
import { C, BASE, box, cyl, mat, tree } from '../kit.js';
import { WALL, TOWN, KINDS, ZONES, MACHINES } from '../content/town.js';
import { RIVER, RING, byId } from '../content/map.js';
import { chip, put } from './chips.js';
import { machine } from './machines.js';
import { solid } from './solid.js';

const LOW = -0.9, PAVE = 0xe9dcc6, LAWN = 0xd3dcbf, EDGE = byId.packaging.plot.x + byId.packaging.plot.w / 2; // 老城脚下是草地，新城脚下是木色的铺装，都比小区的台子矮一级
const kind = Object.fromEntries(KINDS.map((k) => [k.id, k.color]));
const terrace = (x0, z0, x1, z1, top) => [box(x1 - x0, BASE + LOW - 0.12, z1 - z0, C.side, (x0 + x1) / 2, -BASE, (z0 + z1) / 2), box(x1 - x0, 0.12, z1 - z0, top, (x0 + x1) / 2, LOW - 0.12, (z0 + z1) / 2, { cast: false })];

function paving(pts, round) { // 一整块台地，外角是圆的
  const n = pts.length, line = pts.flatMap(([x, z], i) => { const k = round[i] || 0; if (!k) return [[x, z]]; const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n], u = Math.hypot(a[0] - x, a[1] - z), v = Math.hypot(c[0] - x, c[1] - z); return Array.from({ length: 9 }, (_, m) => { const s = m / 8, q = 1 - s, P = [x + ((a[0] - x) / u) * k, z + ((a[1] - z) / u) * k], Q = [x + ((c[0] - x) / v) * k, z + ((c[1] - z) / v) * k]; return [q * q * P[0] + 2 * q * s * x + s * s * Q[0], q * q * P[1] + 2 * q * s * z + s * s * Q[1]]; }); });
  return [[C.side, BASE + LOW - 0.12, -BASE], [PAVE, 0.12, LOW - 0.12]].map(([c, h, y]) => { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(line.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), mat(c)); o.position.y = y; o.castShadow = c === C.side; o.receiveShadow = true; return o; });
}
/* ---------- 路和色带：沿一串拐点走，拐角是圆的 ---------- */
function rounded(pts, r) { // 拐点 → 带圆角的折线
  const out = []; pts.forEach(([x, z], i) => { const a = pts[i - 1], c = pts[i + 1]; if (!a || !c || !r) return out.push([x, z]); const u = Math.hypot(a[0] - x, a[1] - z), v = Math.hypot(c[0] - x, c[1] - z), k = Math.min(r, u / 2, v / 2), p = [x + ((a[0] - x) / u) * k, z + ((a[1] - z) / u) * k], q = [x + ((c[0] - x) / v) * k, z + ((c[1] - z) / v) * k]; for (let n = 0; n <= 8; n++) { const t = n / 8, s = 1 - t; out.push([s * s * p[0] + 2 * s * t * x + t * t * q[0], s * s * p[1] + 2 * s * t * z + t * t * q[1]]); } return 0; }); return out;
}
function ribbon(pts, w, y, h, color, off = 0, cut = 0) { // cut：两头缩进一点，叠着的几层端面不贴在一起
  if (cut) { const n = pts.length, pull = ([x, z], [a, b]) => { const l = Math.hypot(a - x, b - z); return [x + ((a - x) / l) * cut, z + ((b - z) / l) * cut]; }; pts = [pull(pts[0], pts[1]), ...pts.slice(1, -1), pull(pts[n - 1], pts[n - 2])]; }
  const n = pts.length, side = (s) => pts.map(([x, z], i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1; return new THREE.Vector2(x - (dz / l) * s, -(z + (dx / l) * s)); });
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([...side(off - w / 2), ...side(off + w / 2).reverse()]), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat(color)); m.position.y = y; m.castShadow = false; m.receiveShadow = true; return m;
}
// 两座城之间的路：和城里的主路一样宽、一样高，架在路基上，两边留草带
const street = (pts, w) => [ribbon(pts, w + 4.2, -BASE, BASE - 0.02, C.side), ribbon(pts, w + 3.8, -0.02, 0.18, C.grass, 0, 0.02), ribbon(pts, w + 2.4, 0.16, 0.09, C.walk, 0, 0.04), ribbon(pts, w, 0.17, 0.11, C.road, 0, 0.06)];
const TRIO = [[kind.calc, 2.1], [kind.store, 0], [kind.power, -2.1]], INK = (pts, c, o = 0, w = 0.95, y = 0.29) => ribbon(pts, w, y, 0.07, c, o);

/* ---------- 城墙：和小区的矮墙一个样子，放大一号，加城垛、角楼和城门 ---------- */
function wall() {
  const g = new THREE.Group(), H = 4, T = 2, gap = 7.4, top = LOW + H, { x: X, z0: A, z1: B, gates } = WALL, merlon = [];
  const run = (x0, z0, x1, z1) => {
    const v = x0 === x1, L = Math.abs(v ? z1 - z0 : x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, n = Math.max(0, Math.round((L - 4) / 3.4)); g.add(box(v ? T : L, H, v ? L : T, C.wall, cx, LOW, cz), box(v ? T + 0.5 : L, 0.32, v ? L : T + 0.5, C.tan, cx, top, cz), box(v ? T + 0.24 : L, 0.5, v ? L : T + 0.24, C.tanLight, cx, LOW, cz));
    for (let k = 0; k <= n; k++) { const t = n ? -L / 2 + 2 + (k * (L - 4)) / n : 0; merlon.push([v ? cx : cx + t, top + 0.32 + 0.55, v ? cz + t : cz]); } };
  run(-X, A, X, A); run(-X, A, -X, B); run(X, A, X, B); { let x = -X; for (const q of gates) { run(x, B, q.x - gap, B); x = q.x + gap; } run(x, B, X, B); }
  const M = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 1.1, 1.7), mat(C.wall), merlon.length), m4 = new THREE.Matrix4(); merlon.forEach((p, i) => M.setMatrixAt(i, m4.makeTranslation(...p))); M.castShadow = M.receiveShadow = true; g.add(M);
  for (const x of [-X, X]) for (const z of [A, B]) g.add(box(5.6, H + 3.4, 5.6, C.white, x, LOW, z, { r: 0.15 }), box(6.3, 0.4, 6.3, C.tan, x, LOW + H + 3.4, z), roof(4.2, 3, x, LOW + H + 3.8, z));
  for (const { x } of gates) { const o = new THREE.Group(); o.position.set(x, 0, B); o.rotation.y = Math.PI / 2; g.add(o); // 城门：两座墩子托着门楼，路从中间穿过去
    for (const s of [-1, 1]) o.add(box(7, 10.6, 4.6, C.white, 0, LOW, s * 8.2, { r: 0.15 }), box(7.5, 0.6, 5.1, C.tanLight, 0, LOW, s * 8.2), box(7.6, 0.5, 5.2, C.tan, 0, LOW + 10.6, s * 8.2));
    o.add(box(5.2, 2.8, 12, C.white, 0, 7.4, 0), box(6.2, 0.5, 13, C.tan, 0, 10.2, 0), box(4.6, 3.8, 13.4, C.white, 0, 10.7, 0), ...[-4.5, -1.5, 1.5, 4.5].map((k) => box(4.7, 1.8, 1.7, 0x9fb1ba, 0, 11.7, k)), roof(5.4, 4, 0, 14.5, 0, 11)); }
  return g;
}
function roof(r, h, x, y, z, half = 0) { const o = new THREE.Mesh(new THREE.CylinderGeometry(half ? r * 0.35 : 0.2, r * 1.414, h, 4, 1), mat(C.tan, { flatShading: true })); o.rotation.y = Math.PI / 4; const g = new THREE.Group(); g.add(o); g.scale.z = half ? half / r : 1; g.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; return g; }

/* ---------- 树：成片的，疏密不一 ---------- */
let seed = 23; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
const wood = (x0, z0, x1, z1, n, keep = () => true) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (!keep(x, z)) continue; const t = tree(x, z, 1.5 + rnd() * 1.1); t.position.y = LOW; g.add(t); } return g; };
const alley = (pts, y = LOW, s = 1.7) => { const g = new THREE.Group(); for (const [x, z] of pts) { const t = tree(x, z, s); t.position.y = y; g.add(t); } return g; };

// 一颗芯片和它的台座：芯片斜靠在台上，朝着正面
export function stand(k, c) {
  const W = 17.6, D = 13.6, s = new THREE.Group(), o = chip(k.id); s.position.set(k.x, 0.16, k.z); s.userData.tag = k.id; s.userData.chip = o; o.scale.setScalar(3.8); o.rotation.x = 0.3; o.position.set(0, 5.3, -0.2);
  s.add(box(W - 1.2, 0.5, D - 1.2, C.wallDark, 0, 0, 0, { cast: false }), box(W, 3.2, D, C.tanPale, 0, 0.4, 0, { r: 0.4 }), box(W + 0.36, 0.6, D + 0.36, c, 0, 2.2, 0, { r: 0.18 }), o, box(W - 3.4, 2.2, 1.6, C.tanPale, 0, 3.5, -4.1, { r: 0.2 })); return s;
}

function build() { // 分三块：城墙和路，新城，路上的三色线。进了小区，看不见的不用画；选中一颗芯片时，三色线整个收起来，只留它那一条
  const old = new THREE.Group(), g = new THREE.Group(), ink = new THREE.Group(), { x: X, z0, z1, road: R } = TOWN, E = WALL.gates[1].x;
  old.add(...terrace(-WALL.x, WALL.z0, WALL.x, WALL.z1, LAWN), wall()); // 老城的草地和墙
  g.add(...paving([[-X, z0], [-X, z1], [X, z1], [X, z0]], [6, 9, 9, 6])); // 新城的地台：一整块，和城墙隔着空带
  const way = rounded([[-EDGE, 0], [-E, 0], [-E, R], [E, R], [E, 0], [EDGE, 0]], 8); old.add(...street(way, 8.6));
  // 环路：两头接上主路，从小河北边绕过去；设备、材料的车从这儿过桥，送进制造小区
  old.add(...street(rounded([[-E, 6], [-E, RING], [E, RING], [E, 6]], 8), 8.6)); const { equip: e, materials: m1, fab } = byId, south = (d) => d.plot.z + d.plot.d / 2, gate = (d) => d.plot.x + d.gaps[0].at;
  for (const [x, z0, z1] of [[0, fab.plot.z - fab.plot.d / 2, RING], [gate(e), RING, south(e)], [gate(m1), RING, south(m1)]]) old.add(...street([[x, z0], [x, z1]], 6)); old.add(...river(E));
  // 三种颜色的路：从制造小区出来，穿过封测小区和出城门，沿新城中间的直路走，在每台机器门口分进去
  const last = MACHINES[0].x; TRIO.forEach(([c, o]) => ink.add(INK(rounded([[33, 0], [E, 0], [E, R], [last + o, R]], 8), c, o)));
  for (const m of MACHINES) { const a = R + 5.3, b = m.z - m.d / 2; g.add(...street1([[m.x, a], [m.x, b + 0.2]], 8.6)); TRIO.forEach(([c, o]) => ink.add(INK([[m.x + o, R + (o ? -o : 0)], [m.x + o, b + 3.4]], c, 0, 0.95, 0.3))); }
  for (const q of ZONES) { const c = kind[q.kind], o = TRIO.find((t) => t[0] === c)[1]; g.add(...street1([[q.x, q.z + q.d / 2 - 0.2], [q.x, R - 5.3]], 5)); ink.add(INK([[q.x, R - o], [q.x, q.z + q.d / 2 - 1.6]], c, 0, 1.3, 0.31)); } // 每片芯片用自己的颜色接到路上
  const A = []; arrows(rounded([[last - 12, R], [-E, R], [-E, 0], [byId.design.plot.x + byId.design.plot.w / 2 - 3, 0]], 8), 6, A); old.add(A[0]); // 需求：从机器出来，进城，到设计小区
  const plot = (m, top, edge) => [box(m.w, BASE, m.d, C.side, m.x, -BASE, m.z), box(m.w - 0.6, 0.18, m.d - 0.6, top, m.x, 0, m.z, { cast: false }), ...(edge ? [box(m.w - 0.8, 0.5, 0.5, edge, m.x, 0, m.z + m.d / 2 - 0.5, { cast: false }), box(m.w - 0.8, 0.5, 0.5, edge, m.x, 0, m.z - m.d / 2 + 0.5, { cast: false })] : [])];
  for (const q of ZONES) { const c = kind[q.kind]; g.add(...plot(q, C.white, c));
    for (const k of q.chips) g.add(stand(k, c)); }
  for (const m of MACHINES) { g.add(...plot(m, C.plot)); const o = machine(m.id, kind); o.position.set(m.x, 0.16, m.z); o.scale.setScalar(m.k); g.add(o); }
  greens(old); return [old, g, ink];
}
const street1 = (p, w) => [ribbon(p, w + 2.2, -BASE, BASE, C.side), ribbon(p, w + 1.8, -0.01, 0.17, C.walk, 0, 0.02), ribbon(p, w, 0.15, 0.08, C.road, 0, 0.04)];
function arrows(pts, gap, out) { const s = new THREE.Shape([[-0.95, -1.1], [0, 0.1], [0.95, -1.1], [0.95, -0.1], [0, 1.1], [-0.95, -0.1]].map((p) => new THREE.Vector2(...p))), geo = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }).rotateX(-Math.PI / 2), L = []; let left = 0;
  for (let i = 0; i + 1 < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0); let t = left; for (; t < l; t += gap) L.push([x0 + ((x1 - x0) * t) / l, z0 + ((z1 - z0) * t) / l, Math.atan2(-(x1 - x0), -(z1 - z0))]); left = t - l; }
  const m = new THREE.InstancedMesh(geo, mat(C.tan), L.length), o = new THREE.Object3D(); o.scale.setScalar(1.25); L.forEach(([x, z, a], i) => { o.position.set(x, 0.29, z); o.rotation.y = a; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.receiveShadow = true; out.push(m); }
/* ---------- 对外：整座新城 ---------- */
export function createTown() { const l = build().map(solid), group = new THREE.Group(); group.add(...l); let gone = []; const flip = (id, on) => l[1].traverse((o) => { const S = o.geometry?.userData.spans?.[id]; if (!S) return; const ix = o.geometry.index; for (const [a, b] of S) { const was = (S.was ||= {})[a] ||= ix.array.slice(a, b); if (on) ix.array.set(was, a); else ix.array.fill(0, a, b); } ix.needsUpdate = true; });
  const hide = (ids) => { for (const id of gone) if (!ids.includes(id)) flip(id, true); for (const id of ids) if (!gone.includes(id)) flip(id, false); gone = ids; }; // 单独拿出来的那颗，它在城里的位置先空着
  return { group, hide, ink: l[2], mats: [...new Set(l.flatMap((g) => g.children.map((o) => o.material)))] }; }
/* 一颗芯片走过的路：老城里一站跳到下一站，出城门，到它的台座，再到用它的机器 */
export function glow(stops, c, machines, fat = 1) { // fat：手机上画粗一点
  const g = new THREE.Group(), E = WALL.gates[1].x, R = TOWN.road, q = ZONES.find((z) => z.kind === c.kind), V = (x, y, z) => new THREE.Vector3(x, y, z), bright = (color, side) => new THREE.MeshBasicMaterial({ color, side, fog: false, toneMapped: false }), own = bright(kind[c.kind], THREE.FrontSide), rim = bright(0xffffff, THREE.BackSide);
  const tube = (curve, r, n) => { for (const [k, m] of [[(r + 0.32) * fat, rim], [r * fat, own]]) g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, n, k, 8), m)); };
  const line = (pts, r) => { const P = rounded(pts, 3.5).map(([x, z]) => V(x, 1.1, z)), path = new THREE.CurvePath(); for (let i = 0; i + 1 < P.length; i++) path.add(new THREE.LineCurve3(P[i], P[i + 1])); tube(path, r, Math.round(path.getLength() / 2)); };
  const hop = (a, b) => { const d = a.distanceTo(b), m = a.clone().lerp(b, 0.5); m.y = Math.max(a.y, b.y) + 4 + d * 0.3; tube(new THREE.QuadraticBezierCurve3(a, m, b), 0.62, 28); };
  const P = stops.map((p) => p.clone().setY(p.y + 1)), end = V(EDGE, 1.1, 0); for (let i = 0; i + 1 < P.length; i++) hop(P[i], P[i + 1]); hop(P.at(-1), end);
  const front = q.z + q.d / 2 - 3.4, up = c.z < q.z, gap = q.x + (c.x < q.x ? -11.5 : 11.5), mid = q.z - 0.5; // 台座之间留着过道，路从过道里走
  line([[EDGE, 0], [E, 0], [E, R], [q.x, R], [q.x, front], ...(up ? [[gap, front], [gap, mid], [c.x, mid]] : c.x === q.x ? [] : [[c.x, front]]), [c.x, c.z + 7]], 0.62); for (const id of machines) { const m = MACHINES.find((x) => x.id === id); line(m.x === q.x ? [[m.x, R], [m.x, m.z - m.d / 2 + 2]] : [[q.x, R], [m.x, R], [m.x, m.z - m.d / 2 + 2]], 0.5); }
  const ball = new THREE.SphereGeometry(1.5, 20, 14); for (const p of P) for (const [m, k] of [[rim, 1.24], [own, 1]]) { const o = new THREE.Mesh(ball, m); o.position.copy(p); o.scale.setScalar(k); g.add(o); }
  for (const [w, d, h, m] of [[21, 17, 0.7, bright(0xffffff, THREE.FrontSide)], [19.6, 15.6, 0.9, own]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(c.x, 0.2 + h / 2, c.z); g.add(o); } // 台座底下亮一圈
  return g;
}
// 小河：从西墙流到东墙，隔开后排的供货和前排的制造；三条路过桥
function river(E) {
  const { z, w } = RIVER, X = WALL.x - 1, L = X * 2, out = [box(L, 0.1, w + 2.4, C.tanPale, 0, LOW, z, { cast: false }), box(L, 0.16, w, 0xa9c9d1, 0, LOW, z, { cast: false })];
  for (const [x, half] of [[-E, 5.4], [0, 4.4], [E, 5.4]]) for (const s of [-1, 1]) { out.push(box(0.6, 1.3, w + 5, C.white, x + s * half, 0.1, z, { r: 0.1 }), box(0.9, 0.25, w + 5.4, C.tan, x + s * half, 1.4, z), ...[-1, 1].map((k) => box(1.2, 2, 1.2, C.white, x + s * half, 0.1, z + k * (w / 2 + 2.6), { r: 0.1 })), ...[-1, 1].map((k) => box(1.4, 0.25, 1.4, C.tan, x + s * half, 2.1, z + k * (w / 2 + 2.6)))); }
  for (const s of [-1, 1]) out.push(box(1.2, 2.6, w + 1.6, C.wallDark, s * (X + 0.1), LOW, z), box(1.3, 1.9, w - 0.4, 0x8a7f6c, s * (X + 0.02), LOW, z)); return out; // 墙脚的水门
}
function greens(g) {
  const row = (x0, z0, x1, z1, gap) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / gap); return Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]); }, R = TOWN.road, E = WALL.gates[1].x;
  // 墙里：河边、墙根、小区之间种几排，不留大块空地。河北边那条留给“老城”几个字
  const X = WALL.x, z = RIVER.z + 7, { equip: e, materials: m, fab, design } = byId, top = (d) => d.plot.z - d.plot.d / 2, low = (d) => d.plot.z + d.plot.d / 2, right = (d) => d.plot.x + d.plot.w / 2, half = fab.plot.w / 2, gap = (right(e) + m.plot.x - m.plot.w / 2) / 2;
  for (const s of [-1, 1]) { g.add(alley(row(s * (half + 5), z, s * (E - 8), z, 7.4), LOW, 1.5)); // 设计、封测背后，沿河
    g.add(alley(row(s * (X - 5), RING - 14, s * (X - 5), WALL.z0 + 6, 7.5), LOW, 1.7), alley(row(s * (X - 11), RING - 18, s * (X - 11), WALL.z0 + 9, 7.5), LOW, 1.5));
    const mid = s * (half - right(design)) / 2; g.add(alley([...row(mid - 4, 13, mid - 4, 24, 5.5), ...row(mid + 4, 15.5, mid + 4, 21, 5.5), ...row(mid - 4, -13, mid - 4, -24, 5.5), ...row(mid + 4, -15.5, mid + 4, -21, 5.5)], LOW, 1.4)); }
  g.add(alley([...row(gap - 5, low(e) - 3, gap - 5, top(e) + 3, 7.5), ...row(gap + 5, low(e) - 6.5, gap + 5, top(e) + 6, 7.5)], LOW, 1.7));
  // 墙外：只在新城的路边和外沿种一排
  const [q0, q1] = ZONES, [m0] = MACHINES, k = (q0.x + q1.x) / 2; for (const s of [-1, 1]) g.add(alley(row(s * (E + 7.4), TOWN.z0 + 8, s * (E + 7.4), R - 10, 8), LOW, 1.7));
  g.add(alley([-1, 1].flatMap((s) => [...row(s * k, q0.z - q0.d / 2 + 4, s * k, q0.z + q0.d / 2 - 2, 9), ...row(s * k, m0.z - m0.d / 2 + 4, s * k, m0.z + m0.d / 2 - 2, 9)]), LOW, 1.7), alley(row(-106, R - 8.4, 106, R - 8.4, 9).filter(([x]) => ZONES.every((q) => Math.abs(x - q.x) > 24)), LOW, 1.6));
}
