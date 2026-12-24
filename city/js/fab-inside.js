// 晶圆厂内部：掀开屋顶能看到的三层结构（吊顶天车 / 无尘室设备 / 地下辅助层），以及“放大几十万倍”的器件模型。
// 每座厂的设备种类和多少按产品线区分，是示意，不是某座真实工厂的布置图。
import * as THREE from 'three';
import { C, box, cyl, mat, textPlane, person } from './kit.js';

const K = { litho: 0xe0b85c, etch: 0xb5644f, depo: 0x6f8fa8, clean: 0x8fb8c9, furnace: 0x9a7f63, implant: 0x8c6fa8, cmp: 0x7d9a76, metro: 0x8b8f95 };
export const BAY_NAME = { litho: '光刻', etch: '刻蚀', depo: '薄膜', clean: '清洗', furnace: '炉管', implant: '注入', cmp: '抛光', metro: '检测' };

// 小号设备：按真机的样子做，正面都有晶圆盒装卸口、屏幕和三色灯；顶上色带和地面区名同色
const SHELL = 0xece9e2, SEAM = 0xc4c0b7, BLACK = 0x2f3236, shiny = { roughness: 0.3, metalness: 0.65 };
const n = { cast: false };
const dome = (r, h, c, x, y, z) => { // 带法兰和圆顶的真空腔
  const pts = [[0, 0], [r, 0], [r, h * 0.62], [r * 1.12, h * 0.62], [r * 1.12, h * 0.7], [r * 0.96, h * 0.72], [r * 0.8, h * 0.9], [r * 0.4, h], [0, h]].map(([a, b]) => new THREE.Vector2(a, b));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), mat(c, { roughness: 0.42, metalness: 0.3 })); m.position.set(x, y, z); m.castShadow = true; return m;
};
const pipe = (pts, r, c) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 8, r, 5), mat(c, shiny));
function front(g, w, z, ports) { // 装卸口：一排晶圆盒 + 屏幕 + 三色灯
  for (let i = 0; i < ports; i++) {
    const x = (i - (ports - 1) / 2) * 0.4;
    g.add(box(0.32, 0.36, 0.16, SHELL, x, 0, z + 0.08), box(0.34, 0.03, 0.26, BLACK, x, 0.36, z + 0.13, n), box(0.25, 0.22, 0.21, 0x5b6c78, x, 0.39, z + 0.13, { r: 0.03 }), box(0.1, 0.025, 0.1, SHELL, x, 0.61, z + 0.13, n));
  }
  g.add(box(0.2, 0.15, 0.03, BLACK, w / 2 - 0.16, 0.62, z + 0.015, n), box(0.16, 0.11, 0.01, 0x7fb0a4, w / 2 - 0.16, 0.64, z + 0.032, n));
}
const beacon = (x, y, z) => [cyl(0.014, 0.014, 0.16, C.metal, x, y, z, { seg: 6, cast: false }), cyl(0.028, 0.028, 0.05, 0x7f9b6a, x, y + 0.16, z, { seg: 8, cast: false }), cyl(0.028, 0.028, 0.05, C.tan, x, y + 0.21, z, { seg: 8, cast: false }), cyl(0.028, 0.028, 0.05, C.red, x, y + 0.26, z, { seg: 8, cast: false })];
// 机身：底座、门缝、散热格
function body(w, h, d, x, z, doors = 2) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(box(w, h, d, C.white, 0, 0.05, 0, { r: 0.03 }), box(w - 0.06, 0.06, d - 0.06, BLACK, 0, 0, 0, n));
  for (const s of [-1, 1]) for (let k = 1; k < doors; k++) g.add(box(0.012, h * 0.8, 0.008, SEAM, -w / 2 + (w * k) / doors, 0.12, s * d / 2, n));
  for (let k = 0; k < doors; k++) for (let i = 0; i < 3; i++) g.add(box((w / doors) * 0.5, 0.014, 0.008, SEAM, -w / 2 + (w * (k + 0.5)) / doors, 0.14 + i * 0.04, d / 2, n));
  return g;
}
function tool(kind) {
  const g = new THREE.Group(), k = K[kind];
  const band = (w, d, y, x = 0, z = 0) => g.add(box(w + 0.02, 0.06, d + 0.02, k, x, y, z, { cast: false }));
  if (kind === 'litho') { // 光刻机：长机身，旁边连着涂胶显影机
    g.add(body(1.35, 1.0, 1.5, -0.35, 0, 3)); band(1.35, 1.5, 0.86, -0.35); g.add(box(1.0, 0.16, 1.1, SHELL, -0.4, 1.05, -0.1, { r: 0.03 }), box(0.34, 0.22, 0.5, SHELL, -0.65, 1.21, -0.2, { r: 0.03 }), cyl(0.11, 0.11, 0.3, C.metal, -0.1, 1.2, -0.25, { seg: 12, m: shiny }));
    g.add(box(0.5, 0.42, 0.012, 0xcfa04a, -0.5, 0.36, 0.756, n), pipe([[-0.1, 1.45, -0.25], [0.1, 1.62, -0.4], [0.1, 1.5, -0.72], [0.1, 1.0, -0.78]], 0.05, C.metal), ...beacon(0.2, 1.05, 0.6));
    g.add(body(0.62, 0.78, 1.5, 0.7, 0, 1)); band(0.62, 1.5, 0.66, 0.7); for (const z of [-0.45, 0, 0.45]) g.add(cyl(0.15, 0.17, 0.05, C.metal, 0.7, 0.83, z, { seg: 18, cast: false, m: shiny }), cyl(0.12, 0.12, 0.012, 0xd9b77e, 0.7, 0.88, z, { seg: 18, cast: false }));
    front(new Proxy(g, { get: (t, p) => (p === 'add' ? (...a) => a.forEach((o) => { o.position.x += 0.7; t.add(o); }) : t[p]) }), 0.62, 0.75, 1);
  } else if (kind === 'etch' || kind === 'depo') { // 集群设备：中间传送腔，四周挂工艺腔
    const D = kind === 'depo';
    g.add(cyl(0.44, 0.44, 0.34, C.metal, 0, 0.18, -0.15, { seg: 6, m: shiny }), cyl(0.38, 0.38, 0.03, SHELL, 0, 0.52, -0.15, { seg: 6, cast: false }), cyl(0.12, 0.12, 0.04, BLACK, 0, 0.55, -0.15, { seg: 14, cast: false }), box(0.7, 0.18, 0.6, BLACK, 0, 0, -0.15));
    g.add(body(1.3, 0.72, 0.34, 0, 0.62, 3)); band(1.3, 0.34, 0.6, 0, 0.62); front(g, 1.3, 0.79, 3); g.add(...beacon(0.56, 0.77, 0.55));
    for (const a of [0.12, 1.05, 2.09, 3.02]) {
      const x = Math.cos(a) * 0.68, z = -0.15 - Math.sin(a) * 0.62;
      g.add(box(0.34, 0.2, 0.34, C.steel, x, 0, z), dome(0.21, D ? 0.46 : 0.34, SHELL, x, 0.2, z), cyl(0.222, 0.222, 0.045, k, x, 0.32, z, { seg: 18, cast: false }));
      if (D) g.add(box(0.2, 0.13, 0.16, C.white, x, 0.64, z, { r: 0.02 }), pipe([[x, 0.76, z], [x * 1.05, 0.92, z - 0.05], [x * 0.7, 0.95, z - 0.2], [0, 0.95, -0.9]], 0.016, C.metal));
      else g.add(box(0.15, 0.13, 0.15, BLACK, x, 0.53, z), pipe([[x, 0.62, z], [x * 1.1, 0.74, z], [x * 1.35, 0.55, z], [x * 1.35, 0.1, z]], 0.018, C.copper));
    }
    g.add(box(1.0, 0.95, 0.18, C.white, 0, 0, -1.02, { r: 0.02 }), box(0.012, 0.8, 0.01, SEAM, 0, 0.08, -0.925, n));
  } else if (kind === 'furnace') { // 立式炉：高柜子，看得见里面一摞晶圆
    g.add(body(0.95, 1.6, 0.9, 0, -0.15, 2)); band(0.95, 0.9, 1.42, 0, -0.15); g.add(box(0.36, 0.95, 0.012, BLACK, -0.2, 0.5, 0.302, n)); for (let i = 0; i < 14; i++) g.add(cyl(0.13, 0.13, 0.012, i > 6 ? 0xe59a55 : C.wafer, -0.2, 0.56 + i * 0.06, 0.3, { seg: 14, cast: false }));
    g.add(cyl(0.16, 0.16, 0.16, C.metal, -0.2, 1.65, -0.2, { seg: 14, m: shiny }), pipe([[-0.2, 1.8, -0.2], [0.1, 1.95, -0.3], [0.3, 1.9, -0.55], [0.3, 1.2, -0.66]], 0.035, C.metal), ...beacon(0.36, 1.65, 0.2)); front(g, 0.95, 0.3, 2);
  } else if (kind === 'clean') { // 单片清洗机：一格格清洗槽，每格一片晶圆、一根药液臂
    g.add(body(1.65, 0.62, 0.95, 0, -0.08, 4)); band(1.65, 0.95, 0.5, 0, -0.08); for (const x of [-0.56, 0, 0.56]) g.add(cyl(0.22, 0.24, 0.09, SHELL, x, 0.67, -0.1, { seg: 18 }), cyl(0.17, 0.17, 0.012, C.wafer, x, 0.755, -0.1, { seg: 20, cast: false, m: shiny }), pipe([[x + 0.22, 0.67, -0.32], [x + 0.22, 0.9, -0.32], [x + 0.1, 0.92, -0.2], [x, 0.8, -0.1]], 0.012, C.metal), box(0.015, 0.5, 0.9, 0xd5e2e6, x + 0.28, 0.67, -0.08, n));
    g.add(box(1.65, 0.5, 0.05, C.white, 0, 0.67, -0.53), box(1.65, 0.05, 0.95, C.white, 0, 1.17, -0.08, { m: { transparent: true, opacity: 0.4, depthWrite: false }, cast: false }), pipe([[-0.7, 1.2, -0.5], [0, 1.28, -0.5], [0.7, 1.2, -0.5]], 0.03, 0x8fb8c9)); front(g, 1.65, 0.395, 3);
  } else if (kind === 'implant') { // 离子注入机：离子源 → 弯磁铁 → 直管 → 靶室
    g.add(body(0.6, 0.95, 0.7, -0.75, 0.35, 1), box(0.5, 0.1, 0.5, BLACK, -0.75, 0, -0.5)); const t = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 10, 14, Math.PI / 2), mat(0x8b9aa8, shiny)); t.rotation.x = -Math.PI / 2; t.rotation.z = Math.PI / 2; t.position.set(-0.33, 0.45, -0.1); t.castShadow = true; g.add(t);
    for (const a of [0.3, 0.8, 1.3]) { const c = box(0.09, 0.42, 0.42, k, -0.33 - Math.cos(a) * 0.42, 0.24, -0.1 - Math.sin(a) * 0.42); c.rotation.y = a; g.add(c); }
    const p = cyl(0.08, 0.08, 0.8, C.metal, 0, 0, 0, { seg: 12, m: shiny }); p.rotation.z = Math.PI / 2; p.position.set(0.05, 0.45, -0.52); g.add(p); for (const x of [-0.2, 0.05, 0.3]) { const f = cyl(0.13, 0.13, 0.04, C.steel, 0, 0, 0, { seg: 14 }); f.rotation.z = Math.PI / 2; f.position.set(x, 0.45, -0.52); g.add(f); }
    g.add(body(0.75, 0.85, 1.2, 0.72, 0, 2)); band(0.75, 1.2, 0.72, 0.72); g.add(...beacon(1.0, 0.9, 0.4), box(0.5, 0.2, 0.4, SHELL, 0.7, 0.9, -0.2, { r: 0.02 }));
  } else if (kind === 'cmp') { // 抛光机：三个转盘、抛光头和横梁
    g.add(body(1.65, 0.5, 1.15, 0, -0.05, 4)); band(1.65, 1.15, 0.38, 0, -0.05); for (const x of [-0.52, 0, 0.52]) g.add(cyl(0.24, 0.24, 0.05, 0xd9d2c4, x, 0.55, -0.12, { seg: 24, cast: false }), cyl(0.11, 0.11, 0.09, C.metal, x + 0.07, 0.6, -0.08, { seg: 16, m: shiny }), cyl(0.035, 0.035, 0.3, C.steel, x + 0.07, 0.69, -0.08, { seg: 8 }), cyl(0.045, 0.045, 0.03, C.gold, x - 0.13, 0.6, -0.2, { seg: 12, cast: false }));
    g.add(box(1.6, 0.13, 0.26, C.white, 0, 0.97, -0.1, { r: 0.03 }), box(0.1, 0.5, 0.2, C.white, -0.76, 0.52, -0.1), box(0.1, 0.5, 0.2, C.white, 0.76, 0.52, -0.1), ...beacon(0.7, 1.1, -0.1)); front(g, 1.65, 0.525, 2);
  } else { // 检测：石台、显微镜筒、屏幕
    g.add(body(0.95, 0.5, 0.85, 0, -0.05, 2)); band(0.95, 0.85, 0.4, 0, -0.05); g.add(box(0.8, 0.07, 0.7, BLACK, 0, 0.55, -0.05, n), cyl(0.2, 0.2, 0.015, C.wafer, -0.1, 0.62, 0, { seg: 22, cast: false, m: shiny }), box(0.14, 0.55, 0.14, C.white, -0.1, 0.62, -0.36), box(0.16, 0.14, 0.45, C.white, -0.1, 1.1, -0.2, { r: 0.02 }), cyl(0.07, 0.07, 0.2, BLACK, -0.1, 0.9, 0, { seg: 12 }), cyl(0.03, 0.05, 0.12, C.metal, -0.1, 0.78, 0, { seg: 12 }), ...beacon(0.36, 0.62, -0.35)); front(g, 0.95, 0.375, 1);
  }
  return g;
}

export const FLOOR = 1.35; // 无尘室地面高度，下面是辅助层
// bays: [[设备种类, 列数], …]；返回打开屋顶后看到的内部，和两台来回跑的天车
export function fabInside({ w, d, bays, yellow = true }) {
  const g = new THREE.Group();
  g.add(box(w, 0.1, d, C.wallDark, 0, 0, 0, { cast: false }));
  // 辅助层：真空泵、管道、立柱
  for (let x = -w / 2 + 1; x < w / 2 - 0.4; x += 1.5) {
    g.add(box(0.7, 0.55, 0.6, C.steel, x, 0.1, d / 2 - 1.1, { r: 0.04 }));
    g.add(cyl(0.07, 0.07, 0.65, C.metal, x, 0.62, d / 2 - 1.1, { seg: 8, cast: false }));
  }
  for (const [y, c] of [[0.85, C.copper], [1.02, C.metal]]) { const p = cyl(0.07, 0.07, w - 0.6, c, 0, 0, 0, { seg: 8, cast: false }); p.rotation.z = Math.PI / 2; p.position.set(0, y, d / 2 - 0.55); g.add(p); }
  for (let x = -w / 2 + 0.2; x <= w / 2; x += (w - 0.4) / Math.round(w / 4)) g.add(box(0.2, FLOOR - 0.1, 0.2, C.white, x, 0.05, d / 2 - 0.15));
  // 无尘室地面、背墙、矮侧墙
  g.add(box(w, 0.12, d, C.walk, 0, FLOOR - 0.12, 0, { cast: false }));
  g.add(box(w, 4.6, 0.2, C.wall, 0, 0, -d / 2 + 0.1, { cast: false }));
  for (const s of [-1, 1]) g.add(box(0.2, FLOOR + 1.0, d, C.wall, s * (w / 2 - 0.1), 0, 0, { cast: false }));
  // 设备分区
  const total = bays.reduce((a, b) => a + b[1], 0), cw = (w - 0.8) / total, at = {};
  const rows = d > 13 ? [-4.4, -1.2, 2.2] : [-3.5, -0.6, 2.4];
  let x = -w / 2 + 0.4;
  for (const [kind, n] of bays) {
    const bw = n * cw, cx = x + bw / 2;
    g.add(box(bw - 0.12, 0.02, d - 1.0, kind === 'litho' && yellow ? 0xf0d48e : C.plot, cx, FLOOR, -0.1, { cast: false }));
    const name = textPlane(BAY_NAME[kind], Math.min(1.9, bw * 0.92), 0.72, { bg: '#' + new THREE.Color(K[kind]).getHexString(), color: '#ffffff', size: 0.66 });
    name.rotation.x = -Math.PI / 2 + 0.5; name.position.set(cx, FLOOR + 0.24, d / 2 - 0.75); g.add(name);
    const s = Math.min(1, (cw - 0.12) / 2.0);
    for (let i = 0; i < n; i++) for (const z of rows) { const t = tool(kind); t.scale.set(s, Math.max(0.8, s), Math.max(0.8, s)); t.position.set(x + cw * (i + 0.5), FLOOR + 0.02, z); g.add(t); }
    at[kind] = [cx, FLOOR + 1.1, rows[1]];
    x += bw;
  }
  for (let i = 0; i < Math.round(w / 5); i++) g.add(person(-w / 2 + 2.6 + i * 5, rows[2] + 1.65, 0.46, i * 1.7, FLOOR));
  // 天车轨道 + 晶圆盒小车
  const carts = [];
  for (const [i, z] of [rows[0] + 1.6, rows[1] + 1.7].entries()) {
    g.add(box(w - 0.6, 0.07, 0.14, C.steel, 0, FLOOR + 2.35, z, { cast: false }));
    for (let k = 0; k < Math.round(w / 7); k++) {
      const c = new THREE.Group(); c.userData.dynamic = true;
      c.add(box(0.4, 0.16, 0.3, C.white, 0, -0.18, 0)); c.add(box(0.28, 0.26, 0.28, C.tan, 0, -0.48, 0));
      c.position.set(0, FLOOR + 2.35, z); g.add(c);
      carts.push({ c, off: k * 6.5 + i * 3, v: i ? -0.7 : 0.7, L: w - 1.4 });
    }
  }
  // 吊顶送风格栅：只留后半边，免得挡住看设备
  for (let gx = -w / 2 + 1; gx < w / 2; gx += 1.6) g.add(box(1.2, 0.12, 1.4, C.white, gx, FLOOR + 3.0, -d / 2 + 0.95, { cast: false }));
  return { g, at, update(t) { for (const { c, off, v, L } of carts) c.position.x = -L / 2 + ((((t * v + off) % L) + L) % L); } };
}

/* ---------- 放大的器件模型 ---------- */
const glass = (color, opacity) => ({ m: { transparent: true, opacity, roughness: 0.2, depthWrite: false }, cast: false });
const SI = 0x9fa9b5, OX = 0xe9dfcb, GATE = 0xb09673, METAL = 0xc07a4a, SD = 0x6f8fa8;
export function device(kind) {
  const g = new THREE.Group(), at = {};
  g.add(box(9, 0.3, 5.6, C.white, 0, -0.3, 0, { r: 0.1 })); g.add(box(9.04, 0.08, 5.64, C.tan, 0, -0.2, 0, { cast: false }));
  if (kind === 'adv') {
    // 左：鳍式；右：环绕栅极
    for (const [x, gaa] of [[-2.2, false], [2.2, true]]) {
      g.add(box(3.6, 0.5, 4.2, SI, x, 0, 0));
      g.add(box(3.6, 0.35, 4.2, OX, x, 0.5, 0, { cast: false }));
      // 正面那块源漏极削低，好看清穿过栅极的通道
      for (const [z, h] of [[-1.55, 1.7], [1.75, 0.35]]) g.add(box(1.5, h, 0.9, SD, x, 0.6, z));
      if (gaa) for (let i = 0; i < 3; i++) g.add(box(1.2, 0.2, 2.6, SI, x, 0.95 + i * 0.5, 0));
      else for (const k of [-0.4, 0.4]) g.add(box(0.24, 1.6, 2.6, SI, x + k, 0.6, 0));
      g.add(box(2.2, 2.0, 1.15, GATE, x, 0.6, 0, { ...glass(GATE, 0.5) }));
      const t = textPlane(gaa ? '环绕栅极 GAA' : '鳍式 FinFET', 3.4, 0.6, { color: '#8a7354' }); t.position.set(x, 0.25, 2.82); g.add(t);
    }
    at.fin = [-2.2, 2.6, 0]; at.gaa = [2.2, 2.6, 0];
  } else if (kind === 'mature') {
    g.add(box(8, 0.9, 4.4, SI, 0, 0, 0));
    for (const x of [-2.2, 2.2]) { g.add(box(2.2, 0.35, 3.4, SD, x, 0.57, 0, { cast: false })); g.add(cyl(0.3, 0.3, 1.5, METAL, x, 0.92, 0)); g.add(box(1.8, 0.3, 3.2, METAL, x, 2.4, 0)); }
    g.add(box(2.3, 0.14, 3.6, OX, 0, 0.9, 0)); g.add(box(2.1, 0.9, 3.4, GATE, 0, 1.04, 0)); 
    at.gate = [0, 2.0, 0.6]; at.sd = [2.2, 2.75, 0.6];
  } else if (kind === 'dram') {
    g.add(box(8, 0.6, 4.6, SI, 0, 0, 0));
    for (const z of [-1.4, 0, 1.4]) g.add(box(8, 0.28, 0.3, GATE, 0, 0.6, z - 0.35));
    for (let i = 0; i < 5; i++) for (const z of [-1.4, 0, 1.4]) {
      const x = -3 + i * 1.5; g.add(cyl(0.1, 0.1, 0.7, METAL, x, 0.6, z, { seg: 10 }));
      g.add(cyl(0.42, 0.36, 3.2, SD, x, 1.3, z, { seg: 20 })); g.add(cyl(0.3, 0.3, 0.05, C.gold, x, 4.5, z, { seg: 20, cast: false }));
    }
    at.cap = [0, 4.6, 0]; at.word = [3.6, 0.95, 1.05];
  } else if (kind === 'nand') {
    g.add(box(8, 0.4, 4.4, SI, 0, 0, 0));
    const n = 22;
    for (let i = 0; i < n; i++) { const w = 7.6 - i * 0.15; g.add(box(w, 0.13, 4, i % 2 ? GATE : OX, -4 + 0.2 + w / 2, 0.4 + i * 0.17, 0, { cast: i === n - 1 })); }
    for (let i = 0; i < 5; i++) for (const z of [-1.2, 0, 1.2]) g.add(cyl(0.2, 0.2, 0.5, SD, -3.1 + i * 0.85, 0.4 + n * 0.17 - 0.1, z, { seg: 16 }));
    // 正面剖开，露出从上到下的深孔
    for (let i = 0; i < 5; i++) g.add(box(0.3, n * 0.17, 0.12, SD, -3.1 + i * 0.85, 0.4, 2.02, { cast: false }));
    at.hole = [-1.4, 2.6, 2.1]; at.stair = [2.4, 2.6, 0.8];
  } else if (kind === 'special') {
    g.add(box(7.4, 0.7, 5, C.wallDark, 0, 0, 0)); g.add(box(7.4, 1.1, 5, SI, 0, 0.7, 0));
    const col = [0xb5644f, 0x7d9a76, 0x7d9a76, 0x6f8fa8];
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
      const x = -2.7 + i * 1.8, z = -1.6 + k * 1.6; g.add(box(1.55, 0.35, 1.4, col[(i % 2) + (k % 2) * 2], x, 1.8, z));
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffffff, { transparent: true, opacity: 0.55, roughness: 0.1 })); l.scale.y = 0.6; l.position.set(x, 2.15, z); g.add(l);
    }
    at.lens = [0.9, 2.6, 0]; at.pd = [2.7, 1.2, 2.55];
  } else {
    // 碳化硅垂直功率管：电流从上往下穿过整片芯片
    g.add(box(6.4, 0.35, 4.2, METAL, 0, 0, 0)); g.add(box(6.4, 0.7, 4.2, 0x8c98a6, 0, 0.35, 0)); g.add(box(6.4, 1.5, 4.2, 0xbcc6cf, 0, 1.05, 0));
    for (const x of [-2.1, 2.1]) g.add(box(1.7, 0.45, 4.2, SD, x, 2.12, 0, { cast: false }));
    g.add(box(1.9, 0.12, 4, OX, 0, 2.55, 0)); g.add(box(1.7, 0.55, 3.9, GATE, 0, 2.67, 0));
    for (const x of [-2.4, 2.4]) g.add(box(1.4, 0.5, 4.1, METAL, x, 2.57, 0));
    for (const x of [-1.05, 1.05]) { g.add(cyl(0.07, 0.07, 1.7, C.red, x, 0.85, 2.18, { seg: 8, cast: false })); g.add(cyl(0.22, 0.001, 0.4, C.red, x, 0.45, 2.18, { seg: 12, cast: false })); }
    at.drift = [1.05, 1.6, 2.25]; at.gate = [0, 3.25, 0.6];
  }
  return { g, at };
}
