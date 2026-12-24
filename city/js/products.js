// 芯片品类街上的产品：九类芯片各按真实样子做，不再是一样的黑方块。
// 每个产品约 4×3 大小，平放，y = 0 是底面，+z 朝观众。
import * as THREE from 'three';
import { box, cyl, mat, textPlane } from './kit.js';

const PCB = 0x4f6b4d, PCB2 = 0x37424a, GOLD = 0xd8ae52, EPOXY = 0x2c2e31, SILVER = 0xc9ced2, DIE = 0x59626e;
const metal = { roughness: 0.3, metalness: 0.7 }, shiny = { roughness: 0.12, metalness: 0.75 };
export const b = (w, h, d, c, x = 0, y = 0, z = 0, m, r) => box(w, h, d, c, x, y, z, { m, r, cast: h > 0.1 });
export const inst = (geo, m, list) => { const o = new THREE.InstancedMesh(geo, m, list.length), M = new THREE.Matrix4(); list.forEach((p, i) => o.setMatrixAt(i, M.makeTranslation(...p))); return o; };
export const text = (s, w, h, x, y, z, color = '#d9d9d6') => { const t = textPlane(s, w, h, { color, size: 0.7 }); t.rotation.x = -Math.PI / 2; t.position.set(x, y, z); return t; };
let seed = 11; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
// 裸芯片表面：能看出一块块功能区（核心、缓存、接口）
export function dieTex(blocks) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#6b7480'; g.fillRect(0, 0, 256, 256);
  const pal = ['#8a93a0', '#a58d6a', '#77828f', '#8f7f9a', '#6f8a86'];
  for (const [x, y, w, h, k] of blocks) {
    g.fillStyle = pal[k % pal.length]; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(20,24,30,.28)';
    for (let i = 0; i < (w * h) / 260; i++) g.fillRect(x + rnd() * (w - 8), y + rnd() * (h - 4), 3 + rnd() * 7, 1.6);
    g.strokeStyle = 'rgba(20,24,30,.5)'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.22, metalness: 0.45 });
}
export const grid = (n, m, x0, y0, w, h, k) => Array.from({ length: n * m }, (_, i) => [x0 + (i % n) * w, y0 + Math.floor(i / n) * h, w - 4, h - 4, k + (i % 2) * 0]);
export const die = (w, d, x, y, z, m) => { const o = box(w, 0.09, d, DIE, x, y, z, { m: shiny }), p = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.98, d * 0.98), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y + 0.093, z); const g = new THREE.Group(); g.add(o, p); return g; };
export const caps = (list) => inst(new THREE.BoxGeometry(0.1, 0.06, 0.06), mat(0xb59a74, { roughness: 0.4 }), list);

const MAKE = {
  // CPU：绿色基板、金属顶盖掀起来，露出里面的芯片；边上一颗翻面看触点
  cpu(g) {
    const a = new THREE.Group(); a.position.x = -0.85;
    a.add(b(2.5, 0.12, 2.5, PCB, 0, 0, 0, null, 0.03), die(0.72, 1.05, -0.32, 0.12, 0, dieTex([...grid(2, 4, 8, 8, 118, 50, 0), [8, 210, 236, 38, 1]])), die(0.72, 0.6, 0.55, 0.12, 0.1, dieTex([[8, 8, 110, 236, 3], [126, 8, 118, 110, 4], [126, 126, 118, 118, 2]])));
    const lid = new THREE.Group(); lid.position.set(0, 0.16, -1.05); lid.rotation.x = -0.95; lid.add(b(1.9, 0.07, 1.9, SILVER, 0, 0, 1, metal, 0.05), b(1.5, 0.1, 1.5, SILVER, 0, 0.07, 1, metal, 0.05), text('CPU', 0.9, 0.34, 0, 0.18, 0.9, '#55585c')); a.add(lid);
    a.add(caps(Array.from({ length: 12 }, (_, i) => [-1 + i * 0.18, 0.15, 1.05])));
    const u = new THREE.Group(); u.position.set(1.7, 0, 0.35); u.add(b(1.7, 0.1, 1.7, PCB, 0, 0, 0, null, 0.02)); const L = []; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if (i < 5 || i > 10 || j < 5 || j > 10) L.push([-0.75 + i * 0.1, 0.105, -0.75 + j * 0.1]); u.add(inst(new THREE.BoxGeometry(0.066, 0.012, 0.05), mat(GOLD, metal), L));
    g.add(a, u);
  },
  // GPU：大基板，中间计算芯片，两边各几摞 HBM，外圈金属加强框
  gpu(g) {
    g.add(b(3.9, 0.14, 3, PCB, 0, 0, 0, null, 0.03), b(3.9, 0.12, 0.2, SILVER, 0, 0.14, 1.4, metal), b(3.9, 0.12, 0.2, SILVER, 0, 0.14, -1.4, metal), b(0.2, 0.12, 2.6, SILVER, 1.85, 0.14, 0, metal), b(0.2, 0.12, 2.6, SILVER, -1.85, 0.14, 0, metal));
    g.add(b(2.7, 0.05, 2, 0x8b8f86, 0, 0.14, 0, shiny), die(1.3, 1.7, 0, 0.19, 0, dieTex([...grid(4, 5, 6, 6, 61, 42, 0), [6, 218, 240, 32, 1]])));
    for (const x of [-1, 1]) for (let k = 0; k < 3; k++) { for (let n = 0; n < 5; n++) g.add(b(0.52, 0.028, 0.54, n % 2 ? 0x4d5560 : 0x7d8794, x * 1.0, 0.19 + n * 0.032, -0.62 + k * 0.62, shiny)); }
    g.add(caps([...Array(9)].flatMap((_, i) => [[-1.5 + i * 0.37, 0.17, 1.15], [-1.5 + i * 0.37, 0.17, -1.15]])));
  },
  // SoC：手机主板一角，主芯片上叠着内存
  soc(g) {
    g.add(b(3.9, 0.1, 2.9, PCB2, 0, 0, 0, null, 0.04), b(1.7, 0.1, 1.7, 0x4a5c4a, -0.6, 0.16, 0, null, 0.02)); const L = []; for (let i = 0; i < 12; i++) for (const s of [-1, 1]) L.push([-1.4 + i * 0.145, 0.13, s * 0.78], [-0.6 + s * 0.78, 0.13, -0.8 + i * 0.145]);
    g.add(inst(new THREE.SphereGeometry(0.05, 8, 6), mat(SILVER, metal), L), die(1.05, 1.05, -0.6, 0.26, 0, dieTex([[8, 8, 90, 90, 1], [106, 8, 142, 60, 0], [106, 76, 66, 100, 3], [180, 76, 68, 100, 4], [8, 106, 90, 142, 2], [106, 184, 142, 64, 0]])));
    const top = b(1.7, 0.16, 1.7, EPOXY, 0, 0, 0, { roughness: 0.5 }, 0.03), lid = new THREE.Group(); lid.position.set(-0.6, 0.36, -0.85); lid.rotation.x = -0.75; top.position.z = 0.85; lid.add(top, text('内存叠在上面', 1.3, 0.26, 0, 0.17, 0.85)); g.add(lid);
    g.add(b(0.9, 0.2, 1.1, SILVER, 1.25, 0.1, -0.6, metal, 0.03), b(0.55, 0.14, 0.7, EPOXY, 0.95, 0.1, 0.75, null, 0.02), b(0.5, 0.14, 0.5, EPOXY, 1.6, 0.1, 0.7, null, 0.02), caps(Array.from({ length: 14 }, (_, i) => [0.6 + (i % 7) * 0.18, 0.13, i < 7 ? 0.12 : 1.25])));
  },
  // MCU：四边都是鸥翼形引脚的扁方块
  mcu(g) {
    g.add(b(3.9, 0.08, 2.9, PCB, 0, 0, 0, null, 0.03), b(1.9, 0.22, 1.9, EPOXY, 0, 0.14, 0, { roughness: 0.6 }, 0.03), cyl(0.08, 0.08, 0.01, 0x55585c, -0.75, 0.36, 0.75, { seg: 16, cast: false }), text('MCU', 0.9, 0.34, 0, 0.365, -0.15), text('32 位', 0.7, 0.22, 0, 0.365, 0.25)); const A = [], B = [], P = [], Q = [];
    for (let i = 0; i < 16; i++) for (const s of [-1, 1]) { const u = -0.82 + i * 0.11; A.push([u, 0.22, s * 1.02]); P.push([u, 0.1, s * 1.18]); B.push([s * 1.02, 0.22, u]); Q.push([s * 1.18, 0.1, u]); }
    const m = mat(SILVER, metal); g.add(inst(new THREE.BoxGeometry(0.05, 0.025, 0.16), m, A), inst(new THREE.BoxGeometry(0.16, 0.025, 0.05), m, B), inst(new THREE.BoxGeometry(0.05, 0.02, 0.2), m, P), inst(new THREE.BoxGeometry(0.2, 0.02, 0.05), m, Q));
    g.add(b(0.5, 0.14, 0.2, SILVER, 1.55, 0.08, 0.9, metal, 0.09), caps([[1.5, 0.11, 0.2], [1.5, 0.11, 0], [1.5, 0.11, -0.2], [-1.5, 0.11, 0.4], [-1.5, 0.11, 0.2], [-1.5, 0.11, -0.8]]));
  },
  // 存储：一条内存条 + 一块固态硬盘
  mem(g) {
    const d = new THREE.Group(); d.position.set(0, 0.62, -0.75); d.rotation.x = 1.15; d.add(b(4.2, 0.07, 1.15, PCB, 0, 0, 0)); for (let k = 0; k < 8; k++) if (k !== 4) d.add(b(0.38, 0.08, 0.62, EPOXY, -1.82 + k * 0.52, 0.07, -0.15, null, 0.01)); d.add(b(0.3, 0.06, 0.3, EPOXY, 0.24, 0.07, -0.1)); d.add(inst(new THREE.BoxGeometry(0.034, 0.016, 0.16), mat(GOLD, metal), Array.from({ length: 72 }, (_, i) => [-1.98 + i * 0.056 + (i > 38 ? 0.04 : 0), 0.075, 0.48]))); g.add(d, b(4.3, 0.16, 0.36, 0x33363a, 0, 0, -0.2, null, 0.03));
    const s = new THREE.Group(); s.position.set(0, 0.06, 0.85); s.add(b(3.9, 0.06, 0.95, PCB2, 0, 0, 0), b(0.7, 0.1, 0.7, EPOXY, -1.05, 0.06, 0, null, 0.02), b(1.0, 0.1, 0.8, EPOXY, 0.05, 0.06, 0, null, 0.02), b(1.0, 0.1, 0.8, EPOXY, 1.2, 0.06, 0, null, 0.02), text('闪存', 0.6, 0.24, 0.05, 0.17, 0), text('闪存', 0.6, 0.24, 1.2, 0.17, 0), text('主控', 0.5, 0.2, -1.05, 0.17, 0)); s.add(inst(new THREE.BoxGeometry(0.16, 0.012, 0.03), mat(GOLD, metal), Array.from({ length: 16 }, (_, i) => [-1.84, 0.066, -0.4 + i * 0.053]))); g.add(s);
  },
  // 模拟：8 脚小方块、带散热片的稳压器、电感
  analog(g) {
    g.add(b(3.9, 0.08, 2.9, PCB, 0, 0, 0, null, 0.03)); const leg = [], foot = [];
    for (const [x, z] of [[-1.05, -0.55], [-1.05, 0.75]]) { g.add(b(1.15, 0.26, 0.6, EPOXY, x, 0.13, z, null, 0.03), cyl(0.05, 0.05, 0.01, 0x6a6d70, x - 0.45, 0.39, z + 0.18, { seg: 12, cast: false })); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { leg.push([x - 0.42 + k * 0.28, 0.2, z + s * 0.36]); foot.push([x - 0.42 + k * 0.28, 0.09, z + s * 0.5]); } }
    const m = mat(SILVER, metal); g.add(inst(new THREE.BoxGeometry(0.1, 0.18, 0.05), m, leg), inst(new THREE.BoxGeometry(0.1, 0.025, 0.24), m, foot), text('运放', 0.7, 0.26, -1.05, 0.395, -0.55), text('ADC', 0.7, 0.26, -1.05, 0.395, 0.75));
    g.add(b(1.0, 0.3, 0.85, EPOXY, 0.75, 0.12, -0.35, null, 0.03), b(1.0, 0.06, 0.4, SILVER, 0.75, 0.1, -0.95, metal), ...[-0.32, 0, 0.32].map((x) => b(0.13, 0.05, 0.55, SILVER, 0.75 + x, 0.09, 0.3, metal)), text('稳压器', 0.8, 0.24, 0.75, 0.425, -0.35));
    g.add(b(0.7, 0.42, 0.7, 0x4c4f52, 0.6, 0.08, 1.0, null, 0.06), cyl(0.22, 0.22, 0.4, 0xb9bec2, 1.55, 0.08, 0.2, { m: metal }), cyl(0.22, 0.22, 0.4, 0xb9bec2, 1.55, 0.08, 0.85, { m: metal }));
  },
  // 功率：掀开盖的 IGBT 模块，看得见铜底板、芯片和粗铝线
  power(g) {
    g.add(b(3.9, 0.14, 2.5, 0xc07a4a, 0, 0, 0, metal, 0.03), b(3.3, 0.6, 0.14, 0x3a3d41, 0, 0.14, 1.0), b(3.3, 0.6, 0.14, 0x3a3d41, 0, 0.14, -1.0), b(0.14, 0.6, 2, 0x3a3d41, 1.6, 0.14, 0), b(0.14, 0.6, 2, 0x3a3d41, -1.6, 0.14, 0));
    for (const x of [-1.8, 1.8]) for (const z of [-0.95, 0.95]) g.add(cyl(0.09, 0.09, 0.02, 0x2a2a2a, x, 0.14, z, { seg: 14, cast: false }));
    for (const x of [-0.8, 0.8]) { g.add(b(1.4, 0.05, 1.75, 0xf1efe9, x, 0.14, 0), b(1.25, 0.03, 0.72, 0xc88a58, x, 0.19, -0.42, metal), b(1.25, 0.03, 0.72, 0xc88a58, x, 0.19, 0.42, metal)); for (const dx of [-0.32, 0.28]) { g.add(b(0.46, 0.04, 0.46, 0x8f98a3, x + dx, 0.22, -0.42, shiny)); for (let k = 0; k < 5; k++) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x + dx - 0.16 + k * 0.08, 0.26, -0.45), new THREE.Vector3(x + dx - 0.16 + k * 0.08, 0.62, 0), new THREE.Vector3(x + dx - 0.16 + k * 0.08, 0.22, 0.35)); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.02, 6), mat(SILVER, metal))); } } }
    for (const x of [-1, 0, 1]) g.add(b(0.6, 0.06, 0.45, SILVER, x, 0.76, -1.05, metal), cyl(0.12, 0.12, 0.08, 0x8b9095, x, 0.8, -1.05, { seg: 6 })); for (let k = 0; k < 6; k++) g.add(b(0.05, 0.5, 0.03, GOLD, -1.1 + k * 0.42, 0.7, 1.0, metal));
  },
  // 射频：掀开屏蔽罩的模组，放大器、滤波器、开关挤在一起
  rf(g) {
    g.add(b(3.4, 0.12, 2.5, PCB, 0, 0, 0, null, 0.03));
    g.add(die(0.7, 0.55, -1.05, 0.12, -0.6, dieTex([...grid(3, 2, 8, 8, 80, 118, 1)])), die(0.5, 0.5, -0.2, 0.12, -0.65, dieTex([[8, 8, 236, 110, 4], [8, 126, 236, 118, 0]])), ...[0, 1, 2, 3, 4, 5].map((k) => b(0.38, 0.16, 0.3, k % 2 ? 0xe4ddcd : 0xd2c6ae, -1.2 + (k % 3) * 0.55, 0.12, 0.2 + Math.floor(k / 3) * 0.5, { roughness: 0.3 }, 0.02)));
    const spiral = []; for (let i = 0; i < 60; i++) { const a = i * 0.32, r = 0.06 + i * 0.006; spiral.push(new THREE.Vector3(1.0 + r * Math.cos(a), 0.135, 0.55 + r * Math.sin(a))); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 120, 0.014, 5), mat(GOLD, metal)));
    const lid = new THREE.Group(); lid.position.set(0.95, 0.14, -1.1); lid.rotation.x = -0.6; lid.add(b(1.3, 0.05, 1.15, SILVER, 0, 0.25, 0.58, metal), b(1.3, 0.25, 0.04, SILVER, 0, 0, 1.14, metal), b(0.04, 0.25, 1.15, SILVER, 0.63, 0, 0.58, metal), b(0.04, 0.25, 1.15, SILVER, -0.63, 0, 0.58, metal), text('屏蔽罩', 0.8, 0.26, 0, 0.31, 0.58, '#55585c')); g.add(lid, caps(Array.from({ length: 10 }, (_, i) => [0.35 + (i % 2) * 0.16, 0.15, -0.2 + Math.floor(i / 2) * 0.22])));
  },
  // 图像传感器：玻璃下面的感光面，旁边是镜头模组
  cis(g) {
    g.add(b(2.3, 0.2, 2.0, 0xe9e5dc, -0.75, 0, 0, { roughness: 0.4 }, 0.03), b(1.9, 0.04, 1.6, 0x3b3f45, -0.75, 0.2, 0));
    const c = document.createElement('canvas'); c.width = 256; c.height = 200; const x = c.getContext('2d'); const q = x.createLinearGradient(0, 0, 256, 200); q.addColorStop(0, '#3f5f78'); q.addColorStop(0.4, '#6b8f86'); q.addColorStop(0.65, '#a08a5e'); q.addColorStop(1, '#6a4f72'); x.fillStyle = q; x.fillRect(0, 0, 256, 200); x.globalAlpha = 0.25; ['#c0392b', '#3a9a4e', '#3a9a4e', '#2f6fb5'].forEach((f, k) => { x.fillStyle = f; for (let i = k % 2; i < 64; i += 2) for (let j = k >> 1; j < 50; j += 2) x.fillRect(i * 4, j * 4, 4, 4); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.13), new THREE.MeshStandardMaterial({ map: t, roughness: 0.12, metalness: 0.35 })); s.rotation.x = -Math.PI / 2; s.position.set(-0.75, 0.25, 0); g.add(s);
    g.add(inst(new THREE.BoxGeometry(0.06, 0.02, 0.1), mat(GOLD, metal), Array.from({ length: 40 }, (_, i) => [-1.66 + (i % 20) * 0.096, 0.205, i < 20 ? 0.89 : -0.89])));
    g.add(b(1.25, 0.5, 1.25, 0x2f3134, 1.3, 0, 0, null, 0.04), cyl(0.5, 0.52, 0.35, 0x3a3d41, 1.3, 0.5, 0, { seg: 40 }), cyl(0.4, 0.4, 0.02, 0x1c1e20, 1.3, 0.84, 0, { seg: 40, cast: false }), b(0.5, 0.03, 1.1, 0xb07a3c, 1.3, 0, 1.1)); const lens = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 12, 0, Math.PI * 2, 0, 0.75), mat(0x2f3d5a, { roughness: 0.03, metalness: 0.6 })); lens.position.set(1.3, 0.56, 0); g.add(lens);
  },
};
export function product(id) { const g = new THREE.Group(); (MAKE[id] || MAKE.mcu)(g); return g; }
