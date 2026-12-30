// 芯片广场上的 18 种芯片。CPU、GPU、手机主芯片、单片机、IGBT 模块、射频、图像传感器用品类街上的那几件（products.js），这里补上其余的。
// 大小、朝向和 products.js 一样：约 4×3，平放，y = 0 是底面，+z 朝观众
import * as THREE from 'three';
import { cyl, mat } from '../kit.js';
import { b, inst, text, dieTex, grid, die, caps, product } from '../products.js';

const PCB = 0x4f6b4d, PCB2 = 0x3d5a66, GOLD = 0xd8ae52, EPOXY = 0x35373a, SILVER = 0xc9ced2, SI = 0x8d96a3, COPPER = 0xc07a4a;
const metal = { roughness: 0.3, metalness: 0.7 }, shiny = { roughness: 0.14, metalness: 0.7 };
const put = (g, x, y, z, ry = 0, rx = 0) => { g.position.set(x, y, z); g.rotation.set(rx, ry, 0); return g; }, group = (...o) => { const g = new THREE.Group(); g.add(...o); return g; };
// 两边或四边伸出引脚的黑方块：n 每边几只脚
function gull(w, d, h, n, sides = 2, label = '', c = EPOXY) {
  const g = group(b(w, h, d, c, 0, 0.12, 0, { roughness: 0.55 }, 0.05), cyl(0.07, 0.07, 0.012, 0x6a6d70, -w / 2 + 0.2, 0.12 + h, d / 2 - 0.2, { seg: 14, cast: false })), A = [], B = [], P = [], Q = [], p = (w - 0.2) / n, q = (d - 0.2) / n;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = (i - (n - 1) / 2) * p, v = (i - (n - 1) / 2) * q; A.push([u, 0.2, s * (d / 2 + 0.07)]); P.push([u, 0.06, s * (d / 2 + 0.24)]); if (sides > 2) { B.push([s * (w / 2 + 0.07), 0.2, v]); Q.push([s * (w / 2 + 0.24), 0.06, v]); } }
  const m = mat(SILVER, metal), k = Math.min(0.13, p * 0.55), e = Math.min(0.13, q * 0.55); g.add(inst(new THREE.BoxGeometry(k, 0.2, 0.05), m, A), inst(new THREE.BoxGeometry(k, 0.04, 0.26), m, P)); if (sides > 2) g.add(inst(new THREE.BoxGeometry(0.05, 0.2, e), m, B), inst(new THREE.BoxGeometry(0.26, 0.04, e), m, Q));
  if (label) g.add(text(label, Math.min(w * 0.8, label.length * 0.36), 0.36, 0, 0.125 + h, 0)); return g;
}
const board = (c = PCB, w = 3.9, d = 2.9) => b(w, 0.1, d, c, 0, 0, 0, null, 0.04);
const stack = (n, w, d, t = 0.12) => group(...Array.from({ length: n }, (_, i) => b(w, t * 0.78, d, i % 2 ? 0x7c8794 : 0x515b67, 0, i * t, 0, shiny)));
const MAKE = {
  // AI 芯片：没有顶盖的专用加速芯片，表面一格一格全是同样的计算单元，两边贴着 HBM
  ai(g) {
    g.add(b(3.9, 0.16, 3, PCB2, 0, 0, 0, null, 0.04), b(3.3, 0.08, 2.4, 0xb9bfc4, 0, 0.16, 0, metal), die(1.7, 1.9, 0, 0.24, 0, dieTex(grid(8, 8, 6, 6, 31, 31, 1))));
    for (const x of [-1.25, 1.25]) for (const z of [-0.5, 0.5]) g.add(put(stack(6, 0.62, 0.82, 0.07), x, 0.24, z)); g.add(caps(Array.from({ length: 22 }, (_, i) => [-1.7 + (i % 11) * 0.34, 0.19, i < 11 ? 1.36 : -1.36])));
  },
  // FPGA：金属盖掀开一半，里面是一格格能改接线的逻辑块
  fpga(g) {
    g.add(board(), b(2.7, 0.14, 2.5, 0x5b7a74, 0, 0.1, 0, null, 0.03), die(1.7, 1.7, 0, 0.24, 0.1, dieTex([...grid(6, 6, 8, 8, 40, 40, 4), ...grid(1, 6, 116, 8, 12, 40, 1)])));
    const lid = group(b(2.3, 0.12, 2.1, SILVER, 0, 0, 1.05, metal, 0.04), text('FPGA', 1.3, 0.46, 0, 0.125, 1.05, '#5c6064')); g.add(put(lid, 0, 0.5, -1.05, 0, -0.95)); g.add(caps(Array.from({ length: 16 }, (_, i) => [i % 2 ? 1.6 : -1.6, 0.13, -1.1 + Math.floor(i / 2) * 0.3])));
  },
  // HBM：两摞堆起来的内存，铜柱上下穿过每一层
  hbm(g) {
    g.add(b(3.9, 0.16, 2.9, 0x6b7480, 0, 0, 0, shiny)); for (const x of [-0.95, 0.95]) { g.add(b(1.6, 0.14, 2.1, 0x59626e, x, 0.16, 0, shiny)); for (let n = 0; n < 8; n++) g.add(b(1.42, 0.15, 1.9, n % 2 ? 0x9aa4b0 : 0x6f7a87, x, 0.34 + n * 0.2, 0, shiny)); g.add(inst(new THREE.BoxGeometry(0.06, 1.6, 0.05), mat(COPPER, metal), Array.from({ length: 9 }, (_, i) => [x - 0.56 + i * 0.14, 1.14, 0.94])), die(1.4, 1.88, x, 1.93, 0, dieTex([...grid(4, 4, 6, 6, 62, 52, 0), [6, 216, 244, 34, 1]]))); }
  },
  // 内存 DRAM：一前一后两条内存条，插在槽里
  dram(g) {
    g.add(b(4.4, 0.1, 2.9, 0xdcd6cb, 0, 0, 0, null, 0.04)); for (const z of [-0.7, 0.75]) { const d = group(b(4.2, 1.5, 0.09, PCB, 0, 0, 0)); for (let k = 0; k < 8; k++) d.add(b(0.4, 0.78, 0.1, EPOXY, -1.8 + k * 0.514, 0.5, 0.08)); d.add(inst(new THREE.BoxGeometry(0.05, 0.16, 0.02), mat(GOLD, metal), Array.from({ length: 56 }, (_, i) => [-1.95 + i * 0.071, 0.14, 0.056]))); g.add(put(d, 0, 0.16, z, 0, -0.42), b(4.4, 0.2, 0.34, 0x55595d, 0, 0.1, z, null, 0.04)); }
  },
  // 闪存 NAND：固态硬盘，一颗掀开看里面一层层叠着的存储芯片
  nand(g) {
    g.add(b(4.3, 0.1, 1.9, PCB2, 0, 0, 0, null, 0.03), b(0.9, 0.24, 0.9, 0x565b52, -1.35, 0.1, 0, { roughness: 0.5 }, 0.03), text('主控', 0.76, 0.34, -1.35, 0.345, 0), b(1.15, 0.26, 1.35, EPOXY, -0.15, 0.1, 0, null, 0.03), text('闪存', 0.8, 0.36, -0.15, 0.365, 0), b(1.25, 0.08, 1.45, 0x6b8a7f, 1.3, 0.1, 0));
    for (let n = 0; n < 8; n++) g.add(b(1.0, 0.06, 1.1, n % 2 ? 0x8a95a2 : 0x59636f, 1.16 + n * 0.035, 0.18 + n * 0.075, 0, shiny)); g.add(inst(new THREE.BoxGeometry(0.03, 0.03, 0.09), mat(GOLD, metal), Array.from({ length: 16 }, (_, i) => [-2.05, 0.1, -0.75 + i * 0.1])).rotateY(0));
  },
  nor(g) { g.add(board(), put(gull(1.5, 1.35, 0.42, 4, 2, 'NOR'), -0.7, 0.1, 0.1), put(gull(0.8, 0.7, 0.3, 4), 1.2, 0.1, -0.6), b(0.5, 0.18, 0.24, SILVER, 1.2, 0.1, 0.75, metal, 0.08), caps([[0.6, 0.13, 1.1], [0.85, 0.13, 1.1], [-1.7, 0.13, -1], [-1.45, 0.13, -1]])); },
  // 内存接口：蹲在内存条正中间的那一颗，两边是内存颗粒
  rcd(g) { g.add(b(4.4, 0.1, 2.3, PCB, 0, 0, 0, null, 0.03), b(1.25, 0.26, 0.95, 0x5b6470, 0, 0.1, -0.1, { roughness: 0.4 }, 0.04), text('接口', 0.8, 0.36, 0, 0.365, -0.1), ...[-1.85, -1.2, 1.2, 1.85].map((x) => b(0.5, 0.18, 1.05, EPOXY, x, 0.1, -0.1, null, 0.02)), inst(new THREE.BoxGeometry(0.06, 0.02, 0.26), mat(GOLD, metal), Array.from({ length: 44 }, (_, i) => [-2.05 + i * 0.0955, 0.1, 0.98]))); },
  ctrl(g) { g.add(board(PCB2, 4.1, 2.6), b(1.5, 0.26, 1.5, 0x565b52, -0.75, 0.1, 0, { roughness: 0.5 }, 0.04), text('主控', 0.95, 0.42, -0.75, 0.365, 0), ...[-0.62, 0.62].map((z) => b(0.95, 0.2, 0.95, EPOXY, 1.15, 0.1, z, null, 0.03)), caps(Array.from({ length: 9 }, (_, i) => [0.35, 0.13, -1 + i * 0.25]))); },
  // 电源管理：小方芯片、大电感、滤波电容，一起把电压变稳
  pmic(g) { g.add(board(), b(0.95, 0.22, 0.95, EPOXY, -0.9, 0.1, -0.35, null, 0.03), text('电源', 0.62, 0.3, -0.9, 0.325, -0.35), b(1.05, 0.62, 1.05, 0x6d7074, 0.45, 0.1, -0.4, { roughness: 0.6 }, 0.12), b(0.8, 0.5, 0.8, 0x6d7074, 1.5, 0.1, -0.5, { roughness: 0.6 }, 0.1), ...[-1.5, -0.75, 0, 0.75, 1.5].map((x) => cyl(0.26, 0.26, 0.6, 0xc3c7ca, x, 0.1, 0.95, { m: metal, seg: 20 })), ...[-1.5, -0.75, 0, 0.75, 1.5].map((x) => b(0.5, 0.012, 0.16, 0x5a6470, x, 0.7, 1.05))); },
  // 碳化硅器件：掀开盖的功率模块，陶瓷板上贴着淡青色的碳化硅芯片
  sic(g) {
    g.add(b(4, 0.18, 2.7, COPPER, 0, 0, 0, metal, 0.04), b(3.6, 0.62, 0.16, 0xe6e0d4, 0, 0.18, 1.2), b(3.6, 0.62, 0.16, 0xe6e0d4, 0, 0.18, -1.2), b(0.16, 0.62, 2.4, 0xe6e0d4, 1.8, 0.18, 0), b(0.16, 0.62, 2.4, 0xe6e0d4, -1.8, 0.18, 0));
    for (const x of [-0.85, 0.85]) { g.add(b(1.5, 0.06, 1.95, 0xf4f2ec, x, 0.18, 0), b(1.32, 0.04, 1.78, 0xc88a58, x, 0.24, 0, metal)); for (const z of [-0.5, 0.5]) for (const k of [-0.34, 0.34]) g.add(b(0.5, 0.06, 0.5, 0x8fb8b4, x + k, 0.28, z, { roughness: 0.12, metalness: 0.35 }), b(0.3, 0.02, 0.3, 0xd9dcdc, x + k, 0.34, z, metal)); }
    for (const x of [-1.1, 0, 1.1]) g.add(b(0.62, 0.08, 0.7, SILVER, x, 0.8, -1.35, metal), cyl(0.13, 0.13, 0.02, 0x6d7276, x, 0.88, -1.45, { seg: 14, cast: false }));
  },
  // 信号链：放大、转换，一前一后两颗
  signal(g) { g.add(board(), put(gull(1.2, 0.9, 0.34, 4, 2, '放大'), -1.05, 0.1, -0.05), put(gull(1.5, 1.5, 0.3, 9, 4, '转换'), 0.95, 0.1, 0), inst(new THREE.BoxGeometry(0.5, 0.012, 0.06), mat(GOLD, metal), [[-0.12, 0.108, -0.2], [-0.12, 0.108, 0], [-0.12, 0.108, 0.2]]), caps([[-1.7, 0.13, 1], [-1.45, 0.13, 1], [-1.2, 0.13, 1], [0, 0.13, 1.1], [0, 0.13, -1.1]])); },
};
const OLD = { cpu: 'cpu', gpu: 'gpu', soc: 'soc', mcu: 'mcu', igbt: 'power', rf: 'rf', cis: 'cis' };
export function chip(id) { if (OLD[id]) return product(OLD[id]); const g = new THREE.Group(); MAKE[id](g); return g; }
export { stack, gull, put, group };
