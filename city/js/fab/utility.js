// 晶圆厂的后勤（厂务）：纯水、气体、废气处理、洁净空调、供电。五块地一字排开，在先进逻辑厂背后，正面朝北（从厂房背后看过来）
import * as THREE from 'three';
import { C, box, cyl, mat, tree, textPlane, person } from '../kit.js';

const metal = { metalness: 0.7, roughness: 0.3 }, BLUE = 0x6f9db8, GREEN = 0x8fa58a;
const clear = new THREE.MeshPhysicalMaterial({ color: 0xe4eff2, roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
const pipe = (g, pts, r = 0.09, color = BLUE) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.08); const m = new THREE.Mesh(new THREE.TubeGeometry(c, pts.length * 10, r, 9), mat(color, { roughness: 0.4, metalness: 0.2 })); m.castShadow = true; g.add(m); return m; };
const lying = (r, len, color, x, y, z, m = {}, axis = 'x') => { const c = cyl(r, r, len, color, 0, -len / 2, 0, { seg: 24, m }); const g = new THREE.Group(); g.add(c); g.rotation[axis === 'x' ? 'z' : 'x'] = Math.PI / 2; g.position.set(x, y, z); return g; };
const dome = (r, color, x, y, z, m = {}) => { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, m)); d.scale.y = 0.42; d.position.set(x, y, z); d.castShadow = true; return d; };
const tank = (g, r, h, color, x, z, band = C.tan) => { g.add(cyl(r, r, h, color, x, 0.12, z, { seg: 32 }), dome(r, color, x, 0.12 + h, z), cyl(r + 0.02, r + 0.02, 0.16, band, x, 0.12 + h * 0.72, z, { seg: 32, cast: false })); for (let i = 0; i < 9; i++) g.add(box(0.3, 0.025, 0.025, C.steel, x + r * 0.5, 0.5 + i * (h / 10), z + r * 0.9, { cast: false })); for (const s of [-1, 1]) g.add(box(0.03, h, 0.03, C.steel, x + r * 0.5 + s * 0.15, 0.2, z + r * 0.9, { cast: false })); };
// 地台前沿立一块斜放的小牌，写着这块地是干什么的
const slab = (g, name) => {
  g.add(box(5.1, 0.12, 7.4, C.tanPale, 0, 0, 0, { r: 0.04, cast: false }));
  const s = new THREE.Group(); s.position.set(0, 0.42, 3.42); s.rotation.x = -0.62; s.add(box(2.7, 0.66, 0.07, C.white, 0, -0.33, 0, { r: 0.03 }), box(2.7, 0.06, 0.09, C.tan, 0, -0.36, 0, { cast: false }));
  const t = textPlane(name, 2.4, 0.5, { color: '#5b4a30', size: 0.72 }); t.position.set(0, 0.02, 0.045); s.add(t); g.add(s); for (const k of [-1, 1]) g.add(box(0.06, 0.4, 0.06, C.steel, k * 1.1, 0.12, 3.36, { cast: false }));
};

const UNIT = {
  upw(g) { // 纯水站：储罐、反渗透膜壳、离子交换柱、紫外灯
    slab(g, '超纯水站'); tank(g, 0.95, 2.7, C.white, -1.35, -2.3, BLUE); tank(g, 0.95, 2.7, C.white, 1.0, -2.3, BLUE);
    for (const x of [-2.05, 0.75]) g.add(box(0.07, 2.0, 0.07, C.steel, x, 0.12, 0.95), box(0.07, 2.0, 0.07, C.steel, x, 0.12, 0.35));
    for (let r = 0; r < 4; r++) for (const z of [0.4, 0.86]) { const y = 0.5 + r * 0.46; g.add(lying(0.17, 2.9, C.white, -0.65, y, z)); for (const s of [-1, 1]) g.add(lying(0.19, 0.12, BLUE, -0.65 + s * 1.45, y, z)); }
    pipe(g, [[-2.25, 0.35, 0.6], [-2.25, 2.1, 0.6], [-2.2, 2.4, -0.6], [-1.6, 2.4, -1.4]], 0.08); pipe(g, [[0.98, 0.35, 0.6], [0.98, 2.15, 0.6], [1.5, 2.3, 0.4]], 0.08);
    for (let i = 0; i < 3; i++) { const x = 1.3 + i * 0.52; g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 1.5, 24), clear).translateX(x).translateY(1.2).translateZ(0.5), cyl(0.18, 0.18, 1.05, 0xd99a4e, x, 0.5, 0.5, { seg: 24 }), cyl(0.23, 0.23, 0.12, C.steel, x, 0.38, 0.5, { seg: 24, m: metal }), cyl(0.23, 0.23, 0.12, C.steel, x, 1.94, 0.5, { seg: 24, m: metal })); }
    g.add(lying(0.16, 1.7, C.steel, 1.35, 0.55, 1.7, metal)); const uv = lying(0.09, 1.3, 0xb79be0, 1.35, 0.9, 1.7, { emissive: 0x9a6fe0, emissiveIntensity: 1 }); g.add(uv); g.add(box(0.8, 1.3, 0.5, C.white, -1.7, 0.12, 2.05, { r: 0.04 }), box(0.5, 0.34, 0.02, 0x2f3134, -1.7, 0.9, 2.31, { cast: false }));
    pipe(g, [[2.3, 0.5, 0.5], [2.35, 0.5, 1.6], [2.3, 0.5, 2.6], [0.4, 0.45, 2.7]], 0.09); return { p: [-0.4, 1.9, 0.9] };
  },
  gas(g) { // 气站：低温储罐、气化器、特气柜
    slab(g, '气站'); [[-1.5, C.white], [0.2, C.white]].forEach(([x, c]) => { g.add(cyl(0.8, 0.8, 3.7, c, x, 0.55, -2.2, { seg: 36 }), dome(0.8, c, x, 4.25, -2.2)); const b = new THREE.Mesh(new THREE.SphereGeometry(0.8, 28, 10), mat(c)); b.scale.y = 0.4; b.position.set(x, 0.56, -2.2); g.add(b); for (let i = 0; i < 3; i++) g.add(cyl(0.05, 0.05, 0.7, C.steel, x + Math.cos(i * 2.1) * 0.6, 0.1, -2.2 + Math.sin(i * 2.1) * 0.6, { seg: 8 })); });
    for (const [t, x] of [['氮气', -1.5], ['氧气', 0.2]]) { const p = textPlane(t, 0.9, 0.44, { color: '#41657f', size: 0.7 }); p.position.set(x, 3.0, -1.38); g.add(p); }
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const x = 1.45 + i * 0.42, z = -2.7 + k * 0.62; for (let a = 0; a < 3; a++) { const f = box(0.3, 2.3, 0.018, 0xc5d2d6, 0, 0, 0, { m: metal }); f.rotation.y = a * 1.047; f.position.set(x, 0.3, z); g.add(f); } }
    pipe(g, [[0.2, 0.55, -1.5], [0.9, 0.5, -1.1], [1.5, 0.5, -1.3], [2.2, 0.6, -1.6]], 0.06, C.metal);
    [0xc9a05a, 0x7d9a76, 0xb5564f, 0x6f8fa8].forEach((c, i) => { const x = -1.8 + i * 1.2; g.add(box(1.08, 2.1, 0.8, C.white, x, 0.12, 0.7, { r: 0.04 }), box(0.86, 1.5, 0.02, 0x39424a, x, 0.52, 1.105, { cast: false }), box(1.1, 0.08, 0.82, C.tan, x, 2.12, 0.7, { cast: false })); for (const s of [-1, 1]) g.add(cyl(0.15, 0.15, 1.05, c, x + s * 0.2, 0.55, 1.2, { seg: 20 }), dome(0.15, c, x + s * 0.2, 1.6, 1.2), cyl(0.05, 0.05, 0.14, C.gold, x + s * 0.2, 1.64, 1.2, { seg: 10 })); pipe(g, [[x, 2.2, 0.7], [x, 2.7, 0.7], [x + 0.1, 2.75, 0.2]], 0.05, C.metal); });
    g.add(lying(0.06, 5.0, C.metal, 0, 2.78, 0.1, metal)); return { p: [0, 1.6, 1.3] };
  },
  scrub(g) { // 废气处理：洗涤塔、风机、烟囱
    slab(g, '废气处理'); for (const x of [-1.45, 0.55]) { g.add(cyl(0.88, 0.88, 3.1, GREEN, x, 0.12, -1.1, { seg: 36 }), cyl(0.4, 0.88, 0.6, GREEN, x, 3.22, -1.1, { seg: 36 }), cyl(0.92, 0.92, 0.1, C.white, x, 1.1, -1.1, { seg: 36, cast: false }), cyl(0.92, 0.92, 0.1, C.white, x, 2.2, -1.1, { seg: 36, cast: false })); const w = new THREE.Group(); w.position.set(x, 0, -1.1); w.add(box(0.6, 0.7, 0.1, 0xd8e6ea, 0, 1.35, 0.85, { r: 0.04, m: { roughness: 0.1 } })); for (let i = 0; i < 15; i++) w.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat(C.tanLight)).translateX(-0.22 + (i % 5) * 0.11).translateY(1.45 + Math.floor(i / 5) * 0.11).translateZ(0.91)); g.add(w); pipe(g, [[x, 3.75, -1.1], [x, 4.3, -1.1], [x + 0.4, 4.5, -1.6], [1.9, 4.5, -2.4]], 0.24, C.metal); g.add(box(1.5, 0.5, 0.9, BLUE, x, 0.12, 0.6, { r: 0.05 })); }
    g.add(cyl(0.34, 0.42, 6.2, C.white, 2.0, 0.12, -2.6, { seg: 28 }), cyl(0.38, 0.38, 0.2, C.red, 2.0, 5.7, -2.6, { seg: 28, cast: false }));
    g.add(box(0.95, 0.9, 0.95, C.white, 1.95, 0.12, 0.2, { r: 0.05 })); const fan = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 12, 28), mat(C.steel, metal)); fan.position.set(1.95, 1.4, 0.2); g.add(fan); g.add(lying(0.2, 0.5, C.dark, 1.95, 1.4, 0.55, {}, 'z'));
    pipe(g, [[-2.4, 0.5, 2.2], [-1.4, 0.7, 2.2], [0.6, 0.7, 2.2], [1.95, 0.9, 1.6], [1.95, 1.3, 0.9]], 0.22, C.metal); return { p: [-0.4, 2.7, -0.1] };
  },
  air(g) { // 洁净室剖面 + 冷却塔
    slab(g, '洁净空调'); const R = 4.4, fans = []; g.add(box(R, 0.08, 2.4, C.wallDark, 0, 0.62, 1.1), box(R, 0.08, 2.4, C.wallDark, 0, 3.05, 1.1), box(R, 2.4, 0.06, C.wall, 0, 0.62, -0.1)); for (const s of [-1, 1]) g.add(box(0.06, 2.45, 2.4, clear.color.getHex(), s * R / 2, 0.62, 1.1, { material: clear }), box(0.08, 2.9, 0.08, C.steel, s * R / 2, 0.12, 2.25));
    for (let i = 0; i < 16; i++) for (let k = 0; k < 7; k++) g.add(box(0.1, 0.01, 0.1, C.dark, -2.0 + i * 0.266, 0.705, 0.1 + k * 0.32, { cast: false }));
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const x = -1.62 + i * 1.08, z = 0.55 + k * 1.1; g.add(box(0.98, 0.26, 1.0, C.white, x, 2.62, z, { r: 0.02 }), box(0.9, 0.02, 0.92, 0xcfe2ea, x, 2.605, z, { cast: false }), cyl(0.28, 0.28, 0.06, C.dark, x, 2.9, z, { seg: 24, cast: false })); for (let a = 0; a < 3; a++) { const y = 1.75 + a * 0.28; const c = cyl(0.045, 0, 0.12, BLUE, x, y - 0.1, z, { seg: 8, cast: false }); g.add(c); } g.add(cyl(0.012, 0.012, 0.8, BLUE, x, 1.72, z, { seg: 6, cast: false })); }
    g.add(box(1.0, 0.95, 0.8, C.white, -0.9, 0.7, 0.8, { r: 0.05 }), box(1.02, 0.06, 0.82, C.tan, -0.9, 1.45, 0.8, { cast: false }), box(1.2, 0.8, 0.8, C.white, 0.75, 0.7, 0.8, { r: 0.05 }), box(0.4, 0.26, 0.03, 0x2f3134, 0.75, 1.16, 1.21, { cast: false }));
    for (const x of [-1.25, 1.25]) { g.add(box(2.1, 1.9, 1.9, C.wallDark, x, 0.12, -2.35, { r: 0.05 })); for (let i = 0; i < 7; i++) g.add(box(1.9, 0.08, 0.06, C.metal, x, 0.5 + i * 0.2, -1.37, { cast: false })); g.add(cyl(0.82, 0.9, 0.4, C.white, x, 2.0, -2.35, { seg: 36 }), cyl(0.74, 0.74, 0.02, C.dark, x, 2.39, -2.35, { seg: 36, cast: false })); const f = new THREE.Group(); f.position.set(x, 2.44, -2.35); for (let i = 0; i < 5; i++) { const b = box(0.62, 0.02, 0.2, C.metal, 0.36, 0, 0, { cast: false }); const h = new THREE.Group(); h.rotation.y = i * 1.2566; b.rotation.x = 0.4; h.add(b); f.add(h); } f.add(cyl(0.12, 0.12, 0.08, C.tan, 0, 0, 0, { seg: 16, cast: false })); f.userData.dynamic = true; g.add(f); fans.push(f); }
    return { p: [0, 2.75, 2.2], fans };
  },
  power(g) { // 变电站：变压器、开关柜、柴油发电机
    slab(g, '供电站'); for (const x of [-1.2, 1.2]) { g.add(box(1.5, 1.5, 1.3, GREEN, x, 0.32, -1.9, { r: 0.05 }), box(1.7, 0.2, 1.5, C.dark, x, 0.12, -1.9)); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) g.add(box(0.03, 1.25, 0.36, GREEN, x - 0.6 + i * 0.2, 0.42, -1.9 + s * 0.86)); g.add(lying(0.2, 1.3, GREEN, x, 2.15, -2.1)); for (let i = 0; i < 3; i++) { const px = x - 0.45 + i * 0.45; for (let k = 0; k < 5; k++) g.add(cyl(k % 2 ? 0.05 : 0.1, k % 2 ? 0.05 : 0.1, 0.09, 0x8a5a3c, px, 1.82 + k * 0.09, -1.55, { seg: 16, cast: false })); g.add(cyl(0.02, 0.02, 1.5, C.steel, px, 2.25, -1.55, { seg: 6, cast: false })); } }
    for (const x of [-2.3, 2.3]) g.add(box(0.14, 3.9, 0.14, C.steel, x, 0.12, -1.55)); g.add(box(4.8, 0.14, 0.16, C.steel, 0, 3.85, -1.55)); for (let i = 0; i < 3; i++) g.add(box(4.6, 0.025, 0.025, C.dark, 0, 3.72, -1.7 + i * 0.15, { cast: false }));
    for (let i = 0; i < 4; i++) { const x = -1.8 + i * 0.86; g.add(box(0.82, 1.9, 0.7, C.white, x, 0.12, 0.55, { r: 0.03 }), box(0.5, 0.3, 0.02, 0x39424a, x, 1.45, 0.91, { cast: false }), box(0.08, 0.08, 0.02, i % 2 ? 0x6aa877 : C.red, x - 0.2, 1.3, 0.915, { cast: false }), box(0.03, 0.3, 0.04, C.steel, x + 0.28, 0.9, 0.93, { cast: false })); }
    g.add(box(1.0, 1.35, 1.9, C.tan, 1.95, 0.12, 1.0, { r: 0.04 })); for (let i = 0; i < 6; i++) g.add(box(0.02, 0.9, 0.12, C.dark, 1.44, 0.35, 0.35 + i * 0.24, { cast: false })); g.add(cyl(0.08, 0.08, 0.7, C.dark, 2.1, 1.45, 0.4, { seg: 12 })); return { p: [-0.5, 1.7, 0.95] };
  },
};
export function utility() {
  const g = new THREE.Group(), at = {}, fans = [], Z = -26, X0 = -6.6;
  // 从北边看，第一块地在最左边，也就是东头；每块地转 180 度朝北
  Object.entries(UNIT).forEach(([k, make], i) => { const u = new THREE.Group(), x = X0 - i * 5.45; u.position.set(x, 0.16, Z); u.rotation.y = Math.PI; g.add(u); const r = make(u); at[k] = [x - r.p[0], r.p[1] + 0.16, Z - r.p[2]]; if (r.fans) fans.push(...r.fans); });
  // 管廊：把水、气送进厂房
  const rack = new THREE.Group(); for (let i = 0; i < 6; i++) rack.add(box(0.12, 3.6, 0.12, C.steel, -29.6 + i * 4.9, 0.16, -21.4), box(0.12, 0.1, 1.1, C.steel, -29.6 + i * 4.9, 3.5, -21)); [BLUE, C.metal, 0xc9a05a].forEach((c, i) => rack.add(lying(0.1, 26, c, -17.3, 3.75, -21.4 + i * 0.34))); g.add(rack);
  g.add(person(-9.4, -29.6, 1, 0.6 + Math.PI, 0.28), person(-25.6, -29.7, 1, Math.PI - 0.8, 0.28));
  const trees = [[9, -26], [14, -28.5], [19, -26], [24, -28.5], [29, -26]].map(([x, z]) => tree(x, z, 1.2));
  return { g, at, trees, fit: { mid: [X0 - 10.9, 2.6, Z], half: [13.7, 2.9, 3.7] }, update(t) { fans.forEach((f, i) => { f.rotation.y = t * (i ? 1 : 1.2); }); } };
}
