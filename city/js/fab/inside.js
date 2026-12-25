// 晶圆厂内部：掀开屋顶能看到的三层结构（吊顶天车 / 无尘室设备 / 地下辅助层），以及“放大几十万倍”的器件模型。
// 每座厂的设备种类和多少按产品线区分，是示意，不是某座真实工厂的布置图。
import * as THREE from 'three';
import { C, box, cyl, mat, textPlane, person } from '../kit.js';

const K = { litho: 0xe0b85c, etch: 0xb5644f, depo: 0x6f8fa8, clean: 0x8fb8c9, furnace: 0x9a7f63, implant: 0x8c6fa8, cmp: 0x7d9a76, metro: 0x8b8f95, ald: 0x6f8fa8, deep: 0xb5644f };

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
const ball = (r, c, x, y, z, m = {}) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat(c, m)); b.position.set(x, y, z); return b; };
const beam = (a, b, r, c) => { // 两点之间一束光
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), mat(c, { emissive: c, emissiveIntensity: 0.8 }));
  m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return m;
};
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
  } else if (kind === 'euv') { // EUV 光刻机：侧面剖开，看得见光源、来回反射的光和下面的晶圆
    g.add(box(2.1, 0.5, 1.5, C.white, 0, 0.05, 0, { r: 0.04 }), box(2.1, 1.35, 0.5, C.white, 0, 0.55, -0.5, { r: 0.04 }), box(2.1, 0.12, 1.5, C.white, 0, 1.9, 0, { r: 0.04 }), box(2.12, 0.07, 1.52, 0xe0b85c, 0, 1.78, 0, n), box(0.12, 1.26, 1.4, SHELL, 0.98, 0.55, 0), box(1.7, 1.2, 0.02, BLACK, 0.05, 0.6, -0.24, n));
    g.add(ball(0.3, C.steel, -0.75, 0.95, 0.1, shiny), ball(0.12, 0xff7a4d, -0.62, 1.02, 0.36, { emissive: 0xff5a2a, emissiveIntensity: 1 }));
    const M = [[-0.6, 1.0], [-0.1, 1.62], [0.15, 0.85], [0.45, 1.66], [0.7, 0.98], [0.5, 0.66]];
    for (let i = 1; i < M.length; i++) g.add(beam([M[i - 1][0], M[i - 1][1], 0.3], [M[i][0], M[i][1], 0.3], 0.025, 0xb58be0));
    for (const [x, y, a] of [[-0.1, 1.68, 0.2], [0.15, 0.79, -0.1], [0.45, 1.72, 0.1], [0.75, 0.94, 0.5]]) { const m = box(0.34, 0.06, 0.5, 0xc9d3da, 0, 0, 0, { m: shiny }); m.position.set(x, y, 0.3); m.rotation.z = a; g.add(m); }
    g.add(cyl(0.3, 0.3, 0.04, C.wafer, 0.45, 0.58, 0.32, { seg: 28, m: shiny })); front(g, 2.1, 0.75, 2);
  } else if (kind === 'deep') { // 高深宽比刻蚀机：一个高腔体剖开，紫色等离子体打向晶圆
    g.add(body(1.5, 0.55, 1.3, 0, 0, 2)); band(1.5, 1.3, 0.44); front(g, 1.5, 0.65, 2);
    for (const [r, y, h] of [[0.52, 0.6, 0.1], [0.52, 1.5, 0.12]]) g.add(cyl(r, r, h, C.steel, 0, y, 0, { seg: 28, m: shiny }));
    g.add(cyl(0.44, 0.34, 0.72, 0xb58be0, 0, 0.78, 0, { seg: 24, cast: false, m: { transparent: true, opacity: 0.45, emissive: 0x7a4fb0, emissiveIntensity: 0.7, depthWrite: false } }), cyl(0.36, 0.36, 0.05, C.wafer, 0, 0.71, 0, { seg: 28, m: shiny }));
    for (const a of [0.8, 2.35, 3.9, 5.5]) g.add(cyl(0.035, 0.035, 0.85, C.metal, Math.cos(a) * 0.47, 0.68, Math.sin(a) * 0.47, { seg: 8 }));
    g.add(box(0.5, 0.35, 0.5, BLACK, 0, 1.62, 0, { r: 0.03 }), pipe([[0.2, 1.8, 0], [0.62, 1.85, -0.1], [0.68, 1.2, -0.4], [0.68, 0.5, -0.5]], 0.04, C.copper), ...beacon(-0.6, 0.6, -0.4));
  } else if (kind === 'ald') { // 原子层沉积：几根高反应管并排，每种气体一根管
    g.add(body(1.6, 0.6, 1.2, 0, 0, 3)); band(1.6, 1.2, 0.48); front(g, 1.6, 0.6, 3);
    for (const x of [-0.5, 0, 0.5]) { g.add(dome(0.22, 0.95, 0xcfd9de, x, 0.65, 0)); for (let i = 0; i < 4; i++) g.add(cyl(0.235, 0.235, 0.03, k ?? 0x6f8fa8, x, 0.74 + i * 0.13, 0, { seg: 18, cast: false })); }
    for (const [i, c] of [0x6f8fa8, 0x7d9a76, 0xe0b85c].entries()) g.add(pipe([[-0.78, 0.65, -0.5], [-0.78, 1.72 + i * 0.09, -0.35 + i * 0.12], [0.6, 1.72 + i * 0.09, -0.35 + i * 0.12]], 0.022, c));
  } else if (kind === 'bond') { // 键合机：两片晶圆面对面，上面那片翻过来压下去
    g.add(body(1.5, 0.6, 1.2, 0, 0, 2)); front(g, 1.5, 0.6, 2); g.add(box(0.16, 1.2, 0.3, SHELL, -0.66, 0.65, -0.3), box(1.1, 0.14, 0.3, SHELL, -0.2, 1.71, -0.3), cyl(0.07, 0.07, 0.4, C.metal, 0, 1.32, -0.02, { seg: 12, m: shiny }), box(0.2, 0.14, 0.6, SHELL, 0, 1.68, -0.1));
    g.add(cyl(0.46, 0.46, 0.08, C.steel, 0, 1.28, 0, { seg: 32, m: shiny }), cyl(0.44, 0.44, 0.03, 0x7d9a76, 0, 1.24, 0, { seg: 32 }), cyl(0.44, 0.44, 0.03, C.wafer, 0, 0.8, 0, { seg: 32, m: shiny }), cyl(0.5, 0.5, 0.12, C.steel, 0, 0.67, 0, { seg: 32, m: shiny }));
  } else if (kind === 'grind') { // 减薄机：砂轮压在晶圆背面磨
    g.add(body(1.5, 0.6, 1.2, 0, 0, 2)); front(g, 1.5, 0.6, 2); g.add(box(0.5, 1.3, 0.35, SHELL, 0, 0.65, -0.42, { r: 0.03 }), cyl(0.2, 0.2, 0.6, C.metal, 0.1, 1.2, 0, { seg: 20, m: shiny }), cyl(0.36, 0.36, 0.1, BLACK, 0.1, 1.02, 0, { seg: 30 }), cyl(0.38, 0.38, 0.06, 0xd0a04a, 0.1, 0.96, 0, { seg: 30 }), cyl(0.46, 0.46, 0.03, C.wafer, -0.1, 0.8, 0.05, { seg: 32, m: shiny }), cyl(0.52, 0.52, 0.12, C.steel, -0.1, 0.67, 0.05, { seg: 32 }));
    g.add(pipe([[-0.6, 0.65, -0.3], [-0.6, 1.3, -0.2], [-0.35, 1.05, 0.05]], 0.03, 0x8fb8c9));
  } else if (kind === 'color') { // 滤镜涂布：红绿蓝三瓶胶，各涂一遍
    g.add(body(1.7, 0.6, 1.2, 0, 0, 3)); front(g, 1.7, 0.6, 2);
    for (const [i, c] of [0xb5442f, 0x5f9150, 0x4a78a8].entries()) { const x = -0.54 + i * 0.54; g.add(cyl(0.24, 0.2, 0.12, SHELL, x, 0.65, 0.18, { seg: 24 }), cyl(0.19, 0.19, 0.03, c, x, 0.76, 0.18, { seg: 24 }), cyl(0.15, 0.15, 0.42, c, x, 0.65, -0.36, { seg: 18 }), cyl(0.06, 0.06, 0.12, BLACK, x, 1.07, -0.36, { seg: 12 }), pipe([[x, 1.18, -0.36], [x, 1.42, -0.15], [x, 1.3, 0.16], [x, 0.95, 0.18]], 0.022, c)); }
  } else if (kind === 'lens') { // 热板：胶块受热变圆，成为微透镜
    g.add(body(1.5, 0.6, 1.2, 0, 0, 2)); front(g, 1.5, 0.6, 2); g.add(box(1.3, 0.1, 1.0, 0xe08a4a, 0, 0.65, 0, { m: { emissive: 0xc05a1a, emissiveIntensity: 0.35 } }), cyl(0.46, 0.46, 0.04, C.wafer, 0, 0.76, 0, { seg: 32, m: shiny }));
    for (const x of [-0.24, 0, 0.24]) for (const z of [-0.24, 0, 0.24]) g.add(ball(0.11, 0xdfeaf0, x, 0.8, z, { roughness: 0.1 }));
    g.add(box(1.3, 0.12, 0.9, SHELL, 0, 1.45, -0.1, { r: 0.03 }), box(0.12, 0.85, 0.2, SHELL, -0.6, 0.65, -0.45), box(0.12, 0.85, 0.2, SHELL, 0.6, 0.65, -0.45));
  } else if (kind === 'epi') { // 碳化硅外延炉：石英管外绕铜线圈，中间烧得发亮
    g.add(body(1.7, 0.6, 1.0, 0, 0, 2)); front(g, 1.7, 0.5, 2); const lie = (r, l, c, x, o) => { const m = cyl(r, r, l, c, 0, 0, 0, o); m.rotation.z = Math.PI / 2; m.position.set(x, 1.08, 0); g.add(m); return m; };
    lie(0.17, 0.88, 0xffa04a, 0.46, { seg: 18, m: { emissive: 0xff7a1a, emissiveIntensity: 0.9 } }); lie(0.3, 1.5, 0xdfeaf0, 0.75, { seg: 24, cast: false, m: { transparent: true, opacity: 0.3, depthWrite: false } });
    for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 26), mat(C.copper, shiny)); t.rotation.y = Math.PI / 2; t.position.set(-0.48 + i * 0.16, 1.08, 0); g.add(t); }
    for (const x of [-0.78, 0.72]) g.add(box(0.12, 0.85, 0.7, C.steel, x, 0.65, 0, { r: 0.03, m: shiny }));
  } else if (kind === 'hot') { // 高温退火炉：圆筒开口，里面通红
    g.add(body(1.3, 0.45, 1.2, 0, 0, 2)); front(g, 1.3, 0.6, 2); g.add(cyl(0.56, 0.56, 1.35, 0xd8d2c6, 0, 0.5, -0.05, { seg: 32 }), cyl(0.6, 0.6, 0.1, C.steel, 0, 1.85, -0.05, { seg: 32, m: shiny }), cyl(0.6, 0.6, 0.1, C.steel, 0, 0.5, -0.05, { seg: 32, m: shiny }), box(0.6, 0.9, 0.12, 0xff8a3a, 0, 0.72, 0.47, { cast: false, m: { emissive: 0xff5a12, emissiveIntensity: 0.9 } }));
    for (let i = 0; i < 8; i++) g.add(box(0.46, 0.025, 0.1, 0x5a3a2a, 0, 0.8 + i * 0.1, 0.5, n));
  } else if (kind === 'laser') { // 激光退火：红光扫过晶圆背面的金属
    g.add(body(1.4, 0.6, 1.2, 0, 0, 2)); front(g, 1.4, 0.6, 2); g.add(cyl(0.44, 0.44, 0.05, C.gold, 0, 0.68, 0, { seg: 32, m: shiny }), box(0.12, 1.1, 0.16, SHELL, -0.6, 0.65, 0), box(0.12, 1.1, 0.16, SHELL, 0.6, 0.65, 0), box(1.32, 0.14, 0.2, SHELL, 0, 1.72, 0), box(0.3, 0.32, 0.3, BLACK, 0.1, 1.45, 0, { r: 0.03 }), beam([0.1, 1.45, 0], [0.1, 0.73, 0], 0.03, 0xe0402a));
  } else { // 检测：石台、显微镜筒、屏幕
    g.add(body(0.95, 0.5, 0.85, 0, -0.05, 2)); band(0.95, 0.85, 0.4, 0, -0.05); g.add(box(0.8, 0.07, 0.7, BLACK, 0, 0.55, -0.05, n), cyl(0.2, 0.2, 0.015, C.wafer, -0.1, 0.62, 0, { seg: 22, cast: false, m: shiny }), box(0.14, 0.55, 0.14, C.white, -0.1, 0.62, -0.36), box(0.16, 0.14, 0.45, C.white, -0.1, 1.1, -0.2, { r: 0.02 }), cyl(0.07, 0.07, 0.2, BLACK, -0.1, 0.9, 0, { seg: 12 }), cyl(0.03, 0.05, 0.12, C.metal, -0.1, 0.78, 0, { seg: 12 }), ...beacon(0.36, 0.62, -0.35)); front(g, 0.95, 0.375, 1);
  }
  return g;
}

export const FLOOR = 1.35; // 无尘室地面高度，下面是辅助层

/* ---------- 每一步做完，芯片剖面长什么样（示意，不按比例） ---------- */
const Si = 0x9fa9b5, Ge = 0xd6b27a, Ox = 0xe9dfcb, Pr = 0xe0a13c, Gt = 0xb09673, Me = 0xc07a4a, Bl = 0x6f8fa8;
const bk = (w, h, d, c, x, y, z = 0, o = {}) => box(w, h, d, c, x, y, z, { cast: false, ...o });
const stack = (n0, h, c1, c2, w = 1.3, y = 0.2) => Array.from({ length: n0 }, (_, i) => bk(w, h, 1, i % 2 ? c1 : c2, 0, y + i * h));
const base = (c = Si) => bk(1.3, 0.2, 1, c, 0, 0);
const xs = (k, f) => Array.from({ length: k }, (_, i) => f(-0.65 + (1.3 * (i + 0.5)) / k, i)).flat();
const pillars = (h, c, r = 0.09) => xs(4, (x) => [-0.32, 0, 0.32].map((z) => cyl(r, r, h, c, x, 0.2, z, { seg: 12, cast: false })));
const nandStack = (hole, c = Gt, stair = true) => [base(), ...Array.from({ length: 12 }, (_, i) => { const w = stair ? 1.3 - i * 0.045 : 1.3; return bk(w, 0.075, 1, i % 2 ? c : Ox, -0.65 + w / 2, 0.2 + i * 0.075); }), ...(hole ? xs(4, (x) => bk(0.09, 0.9, 0.03, hole, x * 0.62 - 0.2, 0.2, 0.51)) : [])];
const pixel = (extra) => [bk(1.3, 0.12, 1, C.wallDark, 0, 0), bk(1.3, 0.4, 1, Si, 0, 0.12), ...xs(4, (x) => bk(0.2, 0.26, 0.03, Bl, x, 0.2, 0.51)), ...extra];
const RGB = [0xb5442f, 0x5f9150, 0x4a78a8, 0x5f9150];
const filt = () => xs(4, (x, i) => bk(0.3, 0.13, 1, RGB[i], x, 0.52));
const sic = (extra) => [bk(1.3, 0.25, 1, 0x7f8c9b, 0, 0), bk(1.3, 0.5, 1, 0xc3cdd6, 0, 0.25), ...extra];
const wells = () => [-0.42, 0.42].map((x) => bk(0.4, 0.2, 1.01, Bl, x, 0.56));
// 每座厂只有一条线。[设备, 这一步叫什么, 做完的样子]
const LINES = {
  adv: { title: '先进逻辑：把晶体管做到最小', color: 0xc9992f, steps: [
    ['depo', '叠薄层', () => [base(), ...stack(6, 0.1, Si, Ge)]],
    ['euv', 'EUV 光刻', () => [base(), ...stack(6, 0.1, Si, Ge), ...xs(3, (x) => bk(0.16, 0.22, 1, Pr, x, 0.8))]],
    ['etch', '刻成细条', () => [base(), ...xs(3, (x) => Array.from({ length: 6 }, (_, i) => bk(0.16, 0.1, 1, i % 2 ? Si : Ge, x, 0.2 + i * 0.1)))]],
    ['ald', '掏空、包栅极', () => [base(), ...xs(3, (x) => [0, 1, 2].map((i) => bk(0.16, 0.08, 1, Si, x, 0.32 + i * 0.2))), bk(1.3, 0.7, 0.4, Gt, 0, 0.2, 0, { m: { transparent: true, opacity: 0.6, depthWrite: false } })]],
    ['implant', '做源极漏极', () => [base(), bk(1.3, 0.7, 0.4, Gt, 0, 0.2), ...xs(3, (x) => [-0.36, 0.36].map((z) => bk(0.3, 0.55, 0.26, Bl, x, 0.2, z)))]],
    ['cmp', '磨平、接铜线', () => [base(), bk(1.3, 0.55, 1, Ox, 0, 0.2), ...xs(3, (x) => [bk(0.12, 0.3, 0.12, Me, x, 0.75), bk(0.2, 0.1, 1, Me, x, 1.05)])]],
    ['metro', '检测', () => [cyl(0.6, 0.6, 0.05, C.wafer, 0, 0.1, 0, { seg: 36, m: shiny, cast: false }), ...xs(4, (x) => [-0.3, 0, 0.3].map((z) => bk(0.2, 0.03, 0.2, C.tan, x * 0.72, 0.15, z)))]]] },
  mature: { title: '成熟逻辑：老设备，拼成本', color: 0x9a7f63, steps: [
    ['clean', '清洗', () => [base(), bk(1.3, 0.1, 1, Si, 0, 0.2)]],
    ['furnace', '炉管长氧化层', () => [base(), bk(1.3, 0.1, 1, Si, 0, 0.2), bk(1.3, 0.12, 1, Ox, 0, 0.3)]],
    ['litho', 'DUV 光刻', () => [base(), bk(1.3, 0.12, 1, Ox, 0, 0.2), bk(1.3, 0.2, 1, Gt, 0, 0.32), bk(0.45, 0.25, 1, Pr, 0, 0.52)]],
    ['etch', '刻出栅极', () => [base(), bk(0.45, 0.08, 1, Ox, 0, 0.2), bk(0.45, 0.35, 1, Gt, 0, 0.28)]],
    ['implant', '注入源极漏极', () => [base(), ...[-0.43, 0.43].map((x) => bk(0.4, 0.1, 1.01, Bl, x, 0.11)), bk(0.45, 0.08, 1, Ox, 0, 0.2), bk(0.45, 0.35, 1, Gt, 0, 0.28)]],
    ['depo', '镀铝导线', () => [base(), bk(1.3, 0.5, 1, Ox, 0, 0.2), ...[-0.43, 0.43].map((x) => bk(0.36, 0.16, 1, 0xc8ccd0, x, 0.7))]],
    ['metro', '检测', () => [cyl(0.6, 0.6, 0.05, C.wafer, 0, 0.1, 0, { seg: 36, m: shiny, cast: false }), ...xs(3, (x) => [-0.25, 0.25].map((z) => bk(0.3, 0.03, 0.36, C.tan, x * 0.72, 0.15, z)))]]] },
  dram: { title: 'DRAM：挖深坑，存电荷', color: 0x5f86a6, steps: [
    ['litho', '印出圆孔位置', () => [base(), bk(1.3, 0.8, 1, Ox, 0, 0.2), ...xs(4, (x) => [-0.32, 0, 0.32].map((z) => cyl(0.09, 0.09, 0.02, 0x3a3f45, x, 1.0, z, { seg: 12, cast: false })))]],
    ['deep', '刻又深又细的孔', () => [base(), bk(1.3, 0.8, 0.94, Ox, 0, 0.2, -0.03), ...xs(4, (x) => bk(0.14, 0.78, 0.04, 0x3a3f45, x, 0.22, 0.45))]],
    ['ald', '孔壁镀出电容', () => [base(), ...pillars(0.95, Bl)]],
    ['etch', '做字线、位线', () => [base(), ...pillars(0.95, Bl), ...[-0.48, -0.16, 0.16].map((z) => bk(1.4, 0.1, 0.07, Gt, 0, 0.22, z))]],
    ['metro', '检测', () => [base(), ...pillars(0.95, Bl), ...xs(4, (x) => [-0.32, 0, 0.32].map((z) => cyl(0.1, 0.1, 0.05, C.gold, x, 1.15, z, { seg: 12, cast: false })))]]] },
  nand: { title: '3D NAND：叠几百层，一口气打穿', color: 0xb5644f, steps: [
    ['depo', '叠几百层膜', () => nandStack(0, 0xe8c9a0, false)],
    ['etch', '边缘刻成台阶', () => nandStack(0, 0xe8c9a0)],
    ['deep', '打穿深孔', () => nandStack(0x3a3f45, 0xe8c9a0)],
    ['ald', '孔里做存储层', () => nandStack(Bl, 0xe8c9a0)],
    ['clean', '掏空、换成金属', () => nandStack(Bl, Me)]] },
  special: { title: '特色工艺：做出会“看”的芯片', color: 0x6f9168, steps: [
    ['implant', '注入感光区', () => pixel([])],
    ['bond', '翻面、贴合', () => [bk(1.3, 0.3, 1, C.wallDark, 0, 0), bk(1.3, 0.05, 1, Gt, 0, 0.3), bk(1.3, 0.6, 1, Si, 0, 0.35), ...xs(4, (x) => bk(0.2, 0.2, 0.03, Bl, x, 0.38, 0.51))]],
    ['grind', '背面磨薄', () => pixel([])],
    ['color', '涂红绿蓝滤镜', () => pixel(filt())],
    ['lens', '做微透镜', () => pixel([...filt(), ...xs(4, (x) => [-0.33, 0, 0.33].map((z) => { const b = ball(0.15, 0xe6eef2, x, 0.64, z, { roughness: 0.1 }); b.scale.y = 0.7; return b; }))])]] },
  compound: { title: '碳化硅：耐高压', color: 0x8c6fa8, steps: [
    ['epi', '长外延层', () => sic([])],
    ['implant', '高温注入', () => sic(wells())],
    ['hot', '高温退火', () => sic([...wells(), bk(0.5, 0.06, 1, Ox, 0, 0.76), bk(0.44, 0.2, 1, Gt, 0, 0.82)])],
    ['laser', '激光做背面电极', () => [...sic([...wells(), bk(0.5, 0.06, 1, Ox, 0, 0.76), bk(0.44, 0.2, 1, Gt, 0, 0.82)]), bk(1.32, 0.1, 1.02, C.gold, 0, -0.02)]]] },
};
export const lineColor = (id) => LINES[id].color;
// 打开屋顶后看到的内部：前面一条产线，后墙前摆着放大的器件模型。at 里是可以指给人看的位置
export function fabInside(id, { w, d }) {
  const g = new THREE.Group(), L = LINES[id], N = L.steps.length, at = {};
  const hex = '#' + new THREE.Color(L.color).getHexString(), pale = new THREE.Color(L.color).lerp(new THREE.Color(0xffffff), 0.72).getHex();
  g.add(box(w - 0.04, 0.1, d - 0.04, C.wallDark, 0, 0, 0, n)); // 比墙缩进 2 厘米：两张面贴在同一平面，镜头一动就闪
  // 辅助层：真空泵、管道、立柱
  for (let x = -w / 2 + 1; x < w / 2 - 0.4; x += 1.5) g.add(box(0.7, 0.55, 0.6, C.steel, x, 0.1, d / 2 - 1.1, { r: 0.04 }), cyl(0.07, 0.07, 0.65, C.metal, x, 0.62, d / 2 - 1.1, { seg: 8, cast: false }));
  for (const [y, c] of [[0.85, C.copper], [1.02, C.metal]]) { const p = cyl(0.07, 0.07, w - 0.6, c, 0, 0, 0, { seg: 8, cast: false }); p.rotation.z = Math.PI / 2; p.position.set(0, y, d / 2 - 0.55); g.add(p); }
  for (let x = -w / 2 + 0.2; x <= w / 2; x += (w - 0.4) / Math.round(w / 4)) g.add(box(0.2, FLOOR - 0.1, 0.2, C.white, x, 0.05, d / 2 - 0.15));
  // 地面、后墙（写着这座厂做什么）、矮侧墙
  g.add(box(w - 0.04, 0.12, d - 0.04, C.walk, 0, FLOOR - 0.12, 0, n), box(w, 5, 0.2, C.wall, 0, 0, -d / 2 + 0.1, n), box(w + 0.02, 0.35, 0.24, L.color, 0, 4.75, -d / 2 + 0.1, n));
  for (const s of [-1, 1]) g.add(box(0.2, FLOOR + 0.5, d, C.wall, s * (w / 2 - 0.1), 0, 0, n));
  const [t1, t2] = L.title.split('：'), tw = w * 0.42;
  for (const [t, y, h, o] of [[t1, 3.85, 0.95, { color: hex, size: 0.8 }], [t2, 2.95, 0.7, { color: '#5b564e', size: 0.72 }]]) { const m = textPlane(t, tw, h, o); m.position.set(-w * 0.25, y, -d / 2 + 0.22); g.add(m); }
  // 产线：一条色带串起所有机器
  const cw = (w - 0.7) / N, s = Math.min(1.5, (cw - 0.25) / 2.05), rz = d * 0.09, pz = rz + s * 1.05 + 0.95, X = (i) => -w / 2 + 0.35 + cw * (i + 0.5);
  g.add(box(w - 0.5, 0.02, s * 2.5, pale, 0, FLOOR, rz, n), box(X(N - 1) - X(0), 0.03, 0.16, L.color, 0, FLOOR, pz, n));
  L.steps.forEach(([kind, name, after], i) => {
    const x = X(i);
    if (kind === 'litho' || kind === 'euv') g.add(box(cw - 0.08, 0.03, s * 2.5 + 0.02, 0xf0d48e, x, FLOOR, rz, n)); // 光刻区打黄光
    const t = tool(kind); t.scale.setScalar(kind === 'furnace' ? s * 1.2 : s); t.position.set(x, FLOOR + 0.03, rz); g.add(t);
    const q = Math.min(1, cw * 0.36), p = new THREE.Group(); p.scale.setScalar(q); p.position.set(x, FLOOR + 0.4, pz); p.add(...after()); g.add(p);
    g.add(box(1.5 * q, 0.4, 1.2 * q, C.white, x, FLOOR, pz, { r: 0.04 }));
    if (i) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 3), mat(L.color)); a.rotation.set(Math.PI / 2, 0, -Math.PI / 2); a.scale.z = 0.2; a.position.set(x - cw / 2, FLOOR + 0.06, pz); g.add(a); }
    const lw = Math.min(cw * 0.96, 0.62 * (name.length + 1.6)), lab = textPlane(`${i + 1} ${name}`, lw, 0.62, { bg: hex, color: '#ffffff', size: Math.min(0.68, (lw * 0.94) / (0.62 * (name.length + 0.9))) });
    lab.rotation.x = -Math.PI / 2 + 0.6; lab.position.set(x, FLOOR + 0.28, d / 2 - 0.45); g.add(lab);
    at[kind] ??= [x, FLOOR + 1.1 * s, rz + 0.3]; at['after' + i] = [x, FLOOR + 1.0, pz];
  });
  at.litho ??= at.euv; at.furnace ??= at.hot; at.line = at['after' + Math.floor(N / 2)];
  for (const k of ['litho', 'furnace']) if (!at[k]) delete at[k];
  g.add(person(-w / 2 + 0.8, pz + 0.1, 0.46, 0.6, FLOOR), person(X(N - 1) + cw * 0.42, pz + 0.3, 0.46, -0.8, FLOOR));
  // 一条天车轨道，两台小车
  const carts = [], cz = rz - s * 1.25, cy = FLOOR + 2.35 * Math.max(1, s * 0.95), len = w - 1.4;
  g.add(box(w - 0.6, 0.07, 0.14, C.steel, 0, cy, cz, n));
  for (let k = 0; k < 2; k++) {
    const c = new THREE.Group(); c.userData.dynamic = true;
    c.add(box(0.4, 0.16, 0.3, C.white, 0, -0.18, 0), box(0.28, 0.26, 0.28, C.tan, 0, -0.48, 0)); c.position.set(0, cy, cz); g.add(c); carts.push({ c, off: k * len / 2 });
  }
  at.cart = [0, cy - 0.3, cz];
  return { g, at, update(t) { for (const { c, off } of carts) c.position.x = -len / 2 + ((t * 0.7 + off) % len); } };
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
    for (const x of [-2.1, 2.1]) g.add(box(1.7, 0.45, 4.22, SD, x, 2.12, 0, { cast: false }));
    g.add(box(1.9, 0.12, 4, OX, 0, 2.55, 0)); g.add(box(1.7, 0.55, 3.9, GATE, 0, 2.67, 0));
    for (const x of [-2.4, 2.4]) g.add(box(1.4, 0.5, 4.1, METAL, x, 2.57, 0));
    for (const x of [-1.05, 1.05]) { g.add(cyl(0.07, 0.07, 1.7, C.red, x, 0.85, 2.18, { seg: 8, cast: false })); g.add(cyl(0.22, 0.001, 0.4, C.red, x, 0.45, 2.18, { seg: 12, cast: false })); }
    at.drift = [1.05, 1.6, 2.25]; at.gate = [0, 3.25, 0.6];
  }
  return { g, at };
}
