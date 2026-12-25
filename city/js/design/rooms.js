// 设计小区六个工作间：楼一掀开就看到。每间一张工作台（benches.js）加一样只有这类公司才有的东西
// room(kind) → { g, at }；g 的原点在地面中心，正面朝 +z
import { C, box, cyl, person, textPlane } from '../kit.js';
import { product } from '../products.js';
import { bench } from './benches.js';
import * as THREE from 'three';

const metal = { metalness: 0.65, roughness: 0.32 };
const lamp = (c) => ({ emissive: c, emissiveIntensity: 1.1 });
// 机柜：一排排服务器，前面有指示灯
function rack(x, z, n = 9) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(box(0.72, 2.2, 0.8, C.dark, 0, 0, 0, { r: 0.03 }), box(0.76, 0.06, 0.84, C.tan, 0, 2.2, 0, { cast: false }));
  for (let i = 0; i < n; i++) {
    const y = 0.14 + i * (1.98 / n); g.add(box(0.62, 1.7 / n, 0.03, i % 3 ? C.steel : C.wallDark, 0, y, 0.405, { cast: false, m: metal }));
    for (let k = 0; k < 3; k++) g.add(box(0.03, 0.025, 0.01, k === i % 3 ? 0xe0a13c : 0x63b07c, 0.14 + k * 0.06, y + 0.07, 0.425, { cast: false, m: lamp(k === i % 3 ? 0xe0a13c : 0x63b07c) }));
    for (let k = 0; k < 5; k++) g.add(box(0.045, 0.012, 0.01, C.dark, -0.24 + k * 0.06, y + 0.08, 0.424, { cast: false }));
  }
  return g;
}
const plinth = (g, x, z, h = 0.95, w = 1.25) => g.add(box(w, h, w * 0.8, C.white, x, 0, z, { r: 0.05 }), box(w + 0.05, 0.05, w * 0.8 + 0.05, C.tan, x, h, z, { cast: false }));

const SIDE = {
  fabless(g) { // 展台上放着他们的产品：一颗带内存的 AI 芯片
    plinth(g, 2.55, -0.05); const p = product('gpu'); p.scale.setScalar(0.34); p.rotation.x = 0.42; p.position.set(2.55, 1.28, -0.05); g.add(p); return { side: [2.55, 1.5, 0.1] };
  },
  ip(g) { // 货架：一格一种现成的电路模块
    const s = new THREE.Group(); s.position.set(2.55, 0, -0.25); g.add(s); for (const x of [-0.72, 0.72]) s.add(box(0.05, 2.1, 0.5, C.steel, x, 0, 0, { m: metal }));
    for (let r = 0; r < 4; r++) { s.add(box(1.48, 0.045, 0.52, C.tanLight, 0, 0.3 + r * 0.5, 0)); for (let i = 0; i < 4; i++) { const c = [C.tan, 0x9db8c6, 0xa9b99b, C.tanLight, 0xc9b8d6][(i + r * 2) % 5], x = -0.52 + i * 0.35; s.add(box(0.27, 0.22, 0.27, c, x, 0.345 + r * 0.5, 0.02, { r: 0.02 })); for (const a of [-1, 1]) for (const b of [-1, 1]) s.add(cyl(0.036, 0.036, 0.03, c, x + a * 0.065, 0.565 + r * 0.5, 0.02 + b * 0.065, { seg: 12, cast: false })); } }
    return { side: [2.55, 1.65, 0.1] };
  },
  rnd(g) { g.add(rack(3.05, -0.35, 6)); const b = box(0.9, 0.05, 0.62, 0x4f7a62, 3.05, 2.32, -0.3, { r: 0.01 }); g.add(b); for (let i = 0; i < 6; i++) g.add(box(0.2, 0.05, 0.2, C.dark, 2.77 + (i % 3) * 0.28, 2.37, -0.44 + Math.floor(i / 3) * 0.28)); return { side: [3.05, 1.9, 0.1] }; },
  eda(g) { for (let i = 0; i < 2; i++) g.add(rack(2.95 + i * 0.78, -0.45, 10)); return { side: [3.3, 1.9, 0] }; },
  asic(g) { // 样品台：工程样片、测试板、晶圆盒
    g.add(box(1.7, 0.07, 0.95, C.tanLight, 2.6, 0.79, 0.05, { r: 0.02 })); for (const x of [1.86, 3.34]) g.add(box(0.07, 0.79, 0.8, C.steel, x, 0, 0.05));
    g.add(box(0.8, 0.05, 0.6, C.dark, 2.25, 0.86, 0.08, { r: 0.02 })); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) g.add(box(0.13, 0.035, 0.13, C.die, 1.98 + i * 0.18, 0.905, -0.1 + r * 0.18, { cast: false }), box(0.07, 0.01, 0.07, C.tanLight, 1.98 + i * 0.18, 0.94, -0.1 + r * 0.18, { cast: false }));
    g.add(box(0.52, 0.5, 0.5, 0xd9cbb5, 3.0, 0.86, 0, { r: 0.06, m: { transparent: true, opacity: 0.72, roughness: 0.2 } })); for (let i = 0; i < 6; i++) g.add(cyl(0.2, 0.2, 0.012, C.wafer, 3.0, 0.93 + i * 0.065, 0, { seg: 28, cast: false, m: metal })); return { side: [2.6, 1.45, 0.2] };
  },
  tapeout(g) { // 立着的掩膜版样板：工厂照图纸做的第一样东西
    plinth(g, 2.6, 0, 0.9); const f = new THREE.Group(); f.position.set(2.6, 1.6, 0); f.rotation.x = -0.14; f.add(box(1.02, 1.02, 0.05, 0xc9dbe0, 0, -0.51, 0, { r: 0.01, m: { roughness: 0.06, metalness: 0.2 } }), box(0.8, 0.8, 0.01, 0x4a545d, 0, -0.4, 0.028, { cast: false }));
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { f.add(box(0.22, 0.22, 0.008, 0xc9dbe0, -0.26 + i * 0.26, -0.37 + k * 0.26, 0.034, { cast: false })); for (let n = 0; n < 4; n++) f.add(box(0.18 - (n % 2) * 0.06, 0.016, 0.006, 0x4a545d, -0.26 + i * 0.26, -0.33 + k * 0.26 + n * 0.045, 0.04, { cast: false })); } g.add(f); return { side: [2.6, 2.0, 0.1] };
  },
};
export function room(kind, open = false) {
  const g = new THREE.Group(), W = 7.4, Dp = 4.6, two = kind === 'rnd' || kind === 'eda', bx = two ? -0.85 : -0.9;
  g.add(box(W, 0.1, Dp, C.tanPale, 0, 0, 0, { r: 0.03, cast: false })); const in_ = new THREE.Group(); in_.position.y = 0.1; g.add(in_);
  if (open) { for (const x of [-1, 1]) for (const z of [-2.1, -0.75]) in_.add(box(0.14, 3.25, 0.14, C.white, x * (W / 2 - 0.2), 0, z)); in_.add(box(W + 0.2, 0.12, 2.0, C.white, 0, 3.25, -1.4), box(W + 0.26, 0.1, 0.1, C.red, 0, 3.26, -0.4, { cast: false })); } else {
    in_.add(box(W, 2.7, 0.14, C.wall, 0, 0, -Dp / 2 + 0.07), box(W + 0.04, 0.1, 0.2, C.tan, 0, 2.7, -Dp / 2 + 0.07, { cast: false })); for (const s of [-1, 1]) in_.add(box(0.12, 1.0, Dp * 0.6, C.wall, s * (W / 2 - 0.06), 0, -Dp * 0.2)); }
  const b = bench(kind); b.g.position.set(bx, 0, 0.05); in_.add(b.g);
  const more = new THREE.Group(); in_.add(more); const side = SIDE[kind](more).side;
  in_.add(person(bx + (two ? 1.0 : 1.35), 1.25, 1, Math.PI + 0.35), person(side[0] - 0.9, 1.05, 1, two ? 2.6 : 2.3));
  const at = { side: [side[0], side[1] + 0.1, side[2]] }; for (const [k, v] of Object.entries(b.at)) at[k] = [v[0] + bx, v[1] + 0.1, v[2] + 0.05];
  return { g, at, W, Dp };
}
