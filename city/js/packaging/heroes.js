// 五种先进封装的放大展品：基板有走线、芯片有功能区、凸点和硅通孔都看得见。
// 建模时正面朝 +z，返回前整体转半圈（展台在主路南侧，参观者从北边看）。at = 看点位置（已转过来）。
import * as THREE from 'three';
import { cyl, mat, textPlane } from '../kit.js';
import { b, inst, text, dieTex, grid, die, caps } from '../products.js';

const GREEN = 0x4f6b4d, GOLD = 0xd8ae52, SILVER = 0xc9ced2, SI = 0x8d96a3, COPPER = 0xc07a4a, EPOXY = 0x2c2e31;
const metal = { roughness: 0.3, metalness: 0.7 }, shiny = { roughness: 0.14, metalness: 0.7 };
const ball = (r) => new THREE.SphereGeometry(r, 9, 7);
const cells = (nx, nz, sx, sz, y, x0 = 0, z0 = 0, keep = () => true) => { const L = []; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) if (keep(i, k)) L.push([x0 + (i - (nx - 1) / 2) * sx, y, z0 + (k - (nz - 1) / 2) * sz]); return L; };
const canvasMat = (w, h, draw, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, ...o }); };
const top = (w, d, y, m, x = 0, z = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; return p; };
let seed = 5; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
// 基板表面：从中间往外扇开的走线
const traces = (bg = '#5a7656', line = '#a9b478') => canvasMat(512, 512, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 512, 512); g.strokeStyle = line; g.lineWidth = 1.6;
  for (let s = 0; s < 4; s++) { g.save(); g.translate(256, 256); g.rotate(s * Math.PI / 2); for (let i = -22; i <= 22; i++) { g.beginPath(); g.moveTo(i * 4.6, -116); g.lineTo(i * 4.6, -132 - Math.abs(i)); g.lineTo(i * 9.6, -190 - (i % 3) * 5); g.lineTo(i * 9.6, -238); g.stroke(); g.fillStyle = line; g.beginPath(); g.arc(i * 9.6, -240, 2.6, 0, 7); g.fill(); } g.restore(); }
});
// 有机基板：一层绝缘一层铜，侧面能看到分层；底下是焊球
function substrate(w, d, m = traces()) {
  const g = new THREE.Group();
  g.add(inst(ball(0.11), mat(SILVER, metal), cells(Math.floor(w / 0.4), Math.floor(d / 0.4), 0.4, 0.4, 0.09)));
  for (let k = 0; k < 5; k++) g.add(b(w, 0.045, d, k % 2 ? 0xc9b387 : GREEN, 0, 0.17 + k * 0.062, 0), b(w - 0.02, 0.017, d - 0.02, COPPER, 0, 0.215 + k * 0.062, 0, metal));
  g.add(top(w - 0.04, d - 0.04, 0.486, m)); return g; // 上表面约 0.48
}
const lidLean = (w, d, c, x, y, z, a, ...kids) => { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.x = a; h.add(b(w, 0.1, d, c, 0, 0, d / 2, metal, 0.03), ...kids); return h; };

const MAKE = {
  fc(g) {
    g.add(substrate(4.9, 4.3)); const S = 2.5, y = 0.48;
    g.add(inst(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10), mat(GOLD, metal), cells(15, 13, 0.155, 0.155, y + 0.01, 0, 0.35)), caps([...cells(9, 1, 0.24, 1, y + 0.03, 0, 1.75), ...cells(1, 6, 1, 0.3, y + 0.03, -1.95, 0.3), ...cells(1, 6, 1, 0.3, y + 0.03, 1.95, 0.3)]));
    // 芯片像翻书一样立起来：朝向你的是有电路、有凸点的那一面
    const h = new THREE.Group(); h.position.set(0, y + 0.12, -0.85); h.rotation.x = 0.62;
    h.add(b(S, 2.15, 0.16, SI, 0, 0, 0, shiny)); const face = new THREE.Mesh(new THREE.PlaneGeometry(S * 0.98, 2.1), dieTex([...grid(4, 4, 8, 8, 60, 50, 0), [8, 212, 236, 36, 1]])); face.position.set(0, 1.075, 0.084); h.add(face);
    h.add(inst(ball(0.055), mat(SILVER, metal), cells(15, 13, 0.155, 0.155, 0).map(([x, , z]) => [x, 1.075 + z, 0.12]))); h.rotation.x = -0.42; g.add(h);
    const a = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(1.75, 2.2, -1.2), new THREE.Vector3(1.95, 2.3, 0.3), new THREE.Vector3(1.75, 0.95, 0.9)), 20, 0.035, 6), mat(0xb22e29)), tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 12), mat(0xb22e29)); tip.position.set(1.74, 0.86, 0.93); tip.rotation.x = Math.PI * 0.9; g.add(a, tip);
    return { die: [0, 2.0, -1.0], bump: [0.9, 1.3, -0.9] };
  },
  wlp(g) {
    // 整片晶圆：每颗芯片都已经长好焊球；外面是蓝膜和铁圈
    const wafer = canvasMat(1024, 1024, (c) => { c.fillStyle = '#8f98a5'; c.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 12; i++) for (let k = 0; k < 12; k++) { const x = 20 + i * 82, z = 20 + k * 82; c.fillStyle = '#5b6673'; c.fillRect(x, z, 76, 76); c.fillStyle = '#7d8896'; c.fillRect(x + 5, z + 5, 30, 22); c.fillRect(x + 40, z + 5, 30, 40); c.fillStyle = '#a08e6d'; c.fillRect(x + 5, z + 32, 30, 38); c.strokeStyle = '#d3a861'; c.lineWidth = 1; c.strokeRect(x + 8, z + 8, 60, 60); } }, shiny);
    g.add(cyl(2.95, 2.95, 0.05, 0x6d8aa2, 0, 0.12, 0, { seg: 64, m: { roughness: 0.35 } })); const r = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.09, 8, 80), mat(SILVER, metal)); r.rotation.x = Math.PI / 2; r.position.y = 0.17; g.add(r, cyl(2.5, 2.5, 0.07, SI, 0, 0.17, 0, { seg: 80, m: shiny }));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.48, 80), wafer); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.243; g.add(disc);
    const L = []; for (let i = 0; i < 12; i++) for (let k = 0; k < 12; k++) { const x = -2.48 + (58 + i * 82) / 1024 * 4.96, z = -2.48 + (58 + k * 82) / 1024 * 4.96; if (Math.hypot(x, z) < 2.2) for (const [u, v] of [[-0.11, -0.11], [0, -0.11], [0.11, -0.11], [-0.11, 0], [0.11, 0], [-0.11, 0.11], [0, 0.11], [0.11, 0.11]]) L.push([x + u, 0.262, z + v]); } g.add(inst(new THREE.SphereGeometry(0.028, 6, 5), mat(SILVER, metal), L));
    // 单独拎出一颗扇出封装：芯片在中间，铜线往外扇到更大的面积
    const o = new THREE.Group(); o.position.set(1.1, 1.0, -0.9); o.rotation.x = 0.75; o.add(b(2.3, 0.2, 2.3, EPOXY, 0, 0, 0, null, 0.02), die(1.0, 1.0, 0, 0.13, 0, dieTex([[8, 8, 118, 110, 0], [130, 8, 118, 60, 1], [130, 74, 118, 90, 3], [8, 124, 118, 124, 4], [130, 170, 118, 78, 2]])));
    const cu = mat(COPPER, metal), pads = []; for (let s = 0; s < 4; s++) for (let i = -3; i <= 3; i++) { const q = s * Math.PI / 2, R = ([x, z]) => [x * Math.cos(q) - z * Math.sin(q), x * Math.sin(q) + z * Math.cos(q)], p = [[i * 0.11, 0.4], [i * 0.11, 0.56], [i * 0.27, 0.78], [i * 0.27, 0.98]].map(R); for (let n = 0; n < 3; n++) { const [x0, z0] = p[n], [x1, z1] = p[n + 1], l = Math.hypot(x1 - x0, z1 - z0), t = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.012, l + 0.02), cu); t.position.set((x0 + x1) / 2, 0.232, (z0 + z1) / 2); t.rotation.y = Math.atan2(x1 - x0, z1 - z0); o.add(t); } if (Math.abs(i) < 4 && !(i === 3 && s % 2)) pads.push([p[3][0], 0.27, p[3][1]]); } o.add(inst(ball(0.085), mat(SILVER, metal), pads)); g.add(o, cyl(0.03, 0.03, 0.9, SILVER, 1.1, 0.24, -1.1, { seg: 8 }));
    return { wafer: [-1.0, 0.35, 0.9], fan: [1.1, 1.6, -0.6] };
  },
  cowos(g) {
    g.add(substrate(5.6, 4.7), b(5.6, 0.16, 0.24, SILVER, 0, 0.48, 2.22, metal), b(5.6, 0.16, 0.24, SILVER, 0, 0.48, -2.22, metal), b(0.24, 0.16, 4.2, SILVER, 2.68, 0.48, 0, metal), b(0.24, 0.16, 4.2, SILVER, -2.68, 0.48, 0, metal), caps([...cells(14, 1, 0.3, 1, 0.51, 0, 1.92), ...cells(14, 1, 0.3, 1, 0.51, 0, -1.92)]));
    const y = 0.58, fine = canvasMat(512, 384, (c) => { c.fillStyle = '#8d97a5'; c.fillRect(0, 0, 512, 384); c.strokeStyle = '#c99a5b'; c.lineWidth = 0.9; for (let k = 0; k < 64; k++) for (const [a, d] of [[120, 172], [340, 392]]) { c.beginPath(); c.moveTo(a, 12 + k * 5.7); c.lineTo(d, 12 + k * 5.7); c.stroke(); } }, shiny);
    g.add(inst(ball(0.055), mat(SILVER, metal), cells(26, 19, 0.17, 0.17, 0.53)), b(4.5, 0.1, 3.4, SI, 0, y, 0, shiny), top(4.48, 3.38, y + 0.106, fine));
    g.add(inst(ball(0.022), mat(GOLD, metal), cells(26, 38, 0.07, 0.07, y + 0.125, 0, 0, (i, k) => k > 35 || k < 2 || i < 2 || i > 23)), b(1.93, 0.1, 2.73, SI, 0, y + 0.15, 0, shiny), die(1.95, 2.75, 0, y + 0.2, 0, dieTex([...grid(6, 7, 5, 5, 41, 29, 0), [5, 210, 120, 40, 1], [130, 210, 120, 40, 3]])));
    for (const x of [-1.62, 1.62]) for (const z of [-1.05, 0, 1.05]) { g.add(b(0.95, 0.06, 0.92, 0x6b7480, x, y + 0.13, z, shiny)); for (let n = 0; n < 8; n++) g.add(b(0.88, 0.032, 0.86, n % 2 ? 0x7c8794 : 0x515b67, x, y + 0.2 + n * 0.042, z, shiny)); g.add(inst(new THREE.BoxGeometry(0.02, 0.33, 0.012), mat(COPPER, metal), cells(9, 1, 0.09, 1, y + 0.36, x, z + 0.436))); }
    g.add(lidLean(4.4, 2.2, SILVER, 0, 0.75, -1.95, -1.18, text('散热盖', 1.4, 0.46, 0, 0.115, 1.2, '#5c6064')));
    return { gpu: [0, 1.0, 0.2], hbm: [1.62, 1.2, 0.2], inter: [-0.95, 0.75, 1.5] };
  },
  hbm(g) {
    // 右前角切开，看穿过每一层的铜柱
    const W = 2.7, D = 2.2, cw = 1.25, cd = 0.62, N = 8, y0 = 0.75, step = 0.29, bank = dieTex([...grid(4, 4, 6, 6, 62, 52, 0), [6, 216, 244, 34, 1]]);
    g.add(b(3.9, 0.2, 3.3, 0x6b7480, 0, 0.1, 0, shiny), inst(ball(0.06), mat(SILVER, metal), cells(20, 17, 0.18, 0.18, 0.06)), b(3.1, 0.24, 2.6, 0x59626e, 0, 0.42, 0, shiny), top(3.08, 2.58, 0.665, dieTex([[6, 6, 80, 244, 4], [92, 6, 74, 120, 1], [92, 132, 74, 118, 3], [172, 6, 78, 244, 0]])), inst(ball(0.045), mat(SILVER, metal), cells(21, 18, 0.14, 0.14, 0.36)));
    const layer = (y) => { const o = new THREE.Group(), z1 = D / 2 - cd; o.add(b(W, 0.16, D - cd, SI, 0, 0, -cd / 2, shiny), b(W - cw, 0.16, cd, SI, -cw / 2, 0, D / 2 - cd / 2, shiny), top(W - 0.02, D - cd - 0.02, 0.163, bank, 0, -cd / 2)); o.position.y = y; o.userData.z = z1; return o; };
    const bumps = [], keep = (i, k) => !(i > 8 && k > 9);
    for (let n = 0; n < N; n++) { g.add(layer(y0 + n * step)); bumps.push(...cells(17, 14, 0.155, 0.155, y0 - 0.055 + n * step, 0, 0, (i, k) => keep(i, k) && (k > 7 || i < 1 || i > 15))); }
    g.add(inst(new THREE.SphereGeometry(0.05, 7, 5), mat(GOLD, metal), bumps));
    const H = N * step, vias = []; for (let i = 0; i < 7; i++) vias.push([W / 2 - 0.12 - i * 0.165, y0 + H / 2 - 0.06, D / 2 - cd + 0.025]); for (let k = 0; k < 3; k++) vias.push([W / 2 - cw + 0.025, y0 + H / 2 - 0.06, D / 2 - 0.12 - k * 0.17]); g.add(inst(new THREE.CylinderGeometry(0.042, 0.042, H, 10), mat(COPPER, metal), vias));
    // 正要贴上去的一层：底面是一排排铜垫
    const t = new THREE.Group(); t.position.set(0, y0 + H + 0.5, -D / 2 + 0.1); t.rotation.x = -0.5; t.add(b(W, 0.16, D, SI, 0, 0, D / 2, shiny), inst(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 8), mat(COPPER, metal), cells(16, 13, 0.16, 0.16, -0.012, 0, D / 2)), top(W - 0.02, D - 0.02, 0.163, bank, 0, D / 2)); g.add(t);
    return { stack: [-0.9, 2.0, 1.1], tsv: [0.75, 1.9, 0.55], next: [0, 4.0, 0.3] };
  },
  sip(g) {
    g.add(b(5.2, 0.2, 4.1, 0x3f5a56, 0, 0.12, 0, null, 0.06), top(5.1, 4.0, 0.325, traces('#456460', '#8fa58c'))); const y = 0.33;
    g.add(b(1.6, 0.08, 1.6, GREEN, -1.35, y, 0.55, null, 0.02), die(1.15, 1.15, -1.35, y + 0.08, 0.55, dieTex([[8, 8, 90, 110, 1], [104, 8, 144, 60, 0], [104, 74, 70, 104, 3], [180, 74, 68, 104, 4], [8, 124, 90, 124, 2], [104, 184, 144, 64, 0]])));
    // 叠起来的存储芯片，用金线连到板上
    for (let n = 0; n < 4; n++) g.add(b(1.05, 0.06, 0.9, n % 2 ? 0x7c8794 : 0x59626e, 0.6 + n * 0.07, y + 0.02 + n * 0.07, 0.75, shiny)); const wire = mat(GOLD, metal); for (let n = 0; n < 4; n++) for (let k = 0; k < 6; k++) { const x = 0.1 + n * 0.07, z = 0.42 + k * 0.13, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, y + 0.09 + n * 0.07, z), new THREE.Vector3(x - 0.16, y + 0.42 + n * 0.05, z), new THREE.Vector3(-0.25 - n * 0.05, y + 0.01, z)); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.009, 4), wire)); }
    g.add(b(0.85, 0.22, 0.85, EPOXY, 2.0, y, 1.35, null, 0.03), text('射频', 0.6, 0.26, 2.0, y + 0.226, 1.35), b(0.8, 0.14, 0.4, SILVER, 2.05, y, 0.3, metal, 0.12), b(0.55, 0.3, 0.55, 0x55585c, 0.2, y, -0.55, null, 0.05), b(0.55, 0.3, 0.55, 0x55585c, 0.95, y, -0.55, null, 0.05), b(0.5, 0.16, 0.5, 0xe4ddcd, 1.75, y, -0.5, { roughness: 0.3 }, 0.03), cyl(0.05, 0.05, 0.02, EPOXY, 1.75, y + 0.16, -0.5, { seg: 12, cast: false }));
    g.add(caps([...cells(8, 2, 0.2, 0.16, y + 0.03, -1.4, 1.72), ...cells(2, 5, 0.18, 0.2, y + 0.03, -0.3, -0.3), ...cells(7, 1, 0.19, 1, y + 0.03, 1.2, 1.85), ...cells(8, 1, 0.2, 1, y + 0.03, -1.4, -0.55)]));
    const s = lidLean(4.6, 2.5, SILVER, 0, y + 0.1, -1.25, -1.1, b(4.6, 0.3, 0.05, SILVER, 0, -0.28, 2.48, metal), b(0.05, 0.3, 2.5, SILVER, 2.28, -0.28, 1.25, metal), b(0.05, 0.3, 2.5, SILVER, -2.28, -0.28, 1.25, metal), inst(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 12), mat(0x6d7276), cells(14, 6, 0.3, 0.32, 0.105, 0, 1.3))); g.add(s);
    return { board: [-1.35, 0.7, 0.7], shield: [0.6, 1.1, -2.3] };
  },
};
export function hero(kind) {
  const g = new THREE.Group(), at = MAKE[kind](g), wrap = new THREE.Group(); g.rotation.y = Math.PI; wrap.add(g);
  return { g: wrap, at: Object.fromEntries(Object.entries(at).map(([k, [x, y, z]]) => [k, [-x, y, -z]])) };
}
