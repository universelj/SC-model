// 封装产线的机器（示意，不按真实比例）：每台都打开罩子，能看到里面在干什么
// machine(kind) → { g, update(t), at }；at 是部件位置（机器本地坐标），给“看点”引线用
import * as THREE from 'three';
import { C, box, cyl, mat, person } from '../kit.js';

const steelM = { metalness: 0.75, roughness: 0.28 }, goldM = { metalness: 0.85, roughness: 0.25 };
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe6eff2, roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
const glow = (c, i = 0.8) => mat(c, { emissive: c, emissiveIntensity: i });
const GREEN = 0x6aa877, AMBER = 0xe0b35c, PCB = 0x5f7f6c;

/* ---------- 贴图 ---------- */
const texCache = {};
function tex(key, w, h, draw) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (texCache[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.15 }));
}
const screenMat = () => tex('screen', 256, 160, (g) => {
  g.fillStyle = '#2f3134'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#B09673'; g.fillRect(0, 0, 256, 20);
  g.fillStyle = '#e9e2d4'; for (let i = 0; i < 5; i++) g.fillRect(12, 34 + i * 23, 60 + ((i * 37) % 60), 8);
  g.fillStyle = '#d7dcdf'; g.beginPath(); g.arc(196, 90, 48, 0, 7); g.fill();
  for (let i = -4; i < 5; i++) for (let k = -4; k < 5; k++) if (Math.hypot(i, k) < 4.4) { g.fillStyle = (i * 7 + k * 3 + 40) % 11 ? '#8fb79a' : '#B22E29'; g.fillRect(192 + i * 10, 86 + k * 10, 8, 8); }
});
// 晶圆面：一格格芯片，bad 时标出坏的
const waferMat = (cut, bad) => tex('wafer' + cut + bad, 512, 512, (g) => {
  g.fillStyle = cut ? '#5b5f66' : '#a9b3be'; g.fillRect(0, 0, 512, 512);
  const n = 13, s = 512 / n;
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    const x = i * s + 2, y = k * s + 2, w = s - (cut ? 7 : 3);
    if (Math.hypot(x + s / 2 - 256, y + s / 2 - 256) > 238) continue;
    g.fillStyle = bad && (i * 5 + k * 8) % 17 === 3 ? '#B22E29' : (i + k) % 2 ? '#8e99a8' : '#98a3b1'; g.fillRect(x, y, w, w);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 4, y + 4, w * 0.45, w * 0.3); g.fillStyle = 'rgba(176,150,115,.75)'; g.fillRect(x + w * 0.55, y + w * 0.45, w * 0.35, w * 0.42);
  }
});

/* ---------- 通用零件 ---------- */
function wafer(r, o = {}) {
  const g = new THREE.Group();
  g.add(cyl(r, r, 0.035, C.wafer, 0, 0, 0, { seg: 48, m: { metalness: 0.6, roughness: 0.25 } }));
  const f = new THREE.Mesh(new THREE.CircleGeometry(r * 0.985, 48), waferMat(!!o.cut, !!o.bad)); f.rotation.x = -Math.PI / 2; f.position.y = 0.038; f.receiveShadow = true; g.add(f);
  return g;
}
// 切割用的铁圈 + 蓝膜，上面贴着晶圆
function frameRing(r, o) {
  const g = new THREE.Group();
  g.add(cyl(r * 1.22, r * 1.22, 0.012, 0xb9cbd6, 0, 0, 0, { seg: 40, cast: false }));
  const t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.24, 0.045, 8, 48), mat(C.steel, steelM)); t.rotation.x = Math.PI / 2; t.position.y = 0.02; g.add(t);
  const w = wafer(r, o); w.position.y = 0.012; g.add(w); return g;
}
function tower(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  g.add(cyl(0.025, 0.025, 0.4, C.steel, 0, 0, 0, { seg: 8, cast: false }));
  [[GREEN, 0.9], [AMBER, 0.15], [C.red, 0.15]].forEach(([c, i], k) => g.add(cyl(0.055, 0.055, 0.09, c, 0, 0.4 + k * 0.1, 0, { seg: 12, cast: false, material: glow(c, i) })));
  return g;
}
function monitor(x, y, z, rot = -0.25) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot;
  g.add(box(0.07, 0.42, 0.07, C.steel, 0, 0, -0.06, { cast: false }));
  g.add(box(0.72, 0.46, 0.05, C.dark, 0, 0.36, 0, { r: 0.02 }));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.4), screenMat()); s.position.set(0, 0.59, 0.028); g.add(s);
  g.add(box(0.6, 0.03, 0.24, C.wallDark, 0, 0.12, 0.16, { r: 0.01, cast: false }));
  return g;
}
// 底柜：踢脚、门缝、把手、散热条、腰线、急停按钮
function cabinet(g, w, d, h = 1.05, x = 0, z = 0) {
  g.add(box(w - 0.16, 0.12, d - 0.16, C.dark, x, 0, z, { cast: false }));
  g.add(box(w, h - 0.12, d, C.white, x, 0.12, z, { r: 0.05 }));
  g.add(box(w + 0.03, 0.07, d + 0.03, C.tan, x, h - 0.17, z, { cast: false }));
  g.add(box(w - 0.1, 0.02, d - 0.1, C.metal, x, h, z, { cast: false, m: { metalness: 0.5, roughness: 0.4 } }));
  const n = Math.max(2, Math.round(w / 1.05)), pw = (w - 0.16) / n;
  for (let i = 0; i < n; i++) {
    const px = x - w / 2 + 0.08 + pw * (i + 0.5);
    g.add(box(pw - 0.05, h - 0.42, 0.02, C.wall, px, 0.19, z + d / 2 + 0.005, { cast: false }));
    if (i % 2) for (let k = 0; k < 4; k++) g.add(box(pw * 0.55, 0.018, 0.012, C.steel, px, 0.3 + k * 0.06, z + d / 2 + 0.02, { cast: false }));
    g.add(box(0.025, 0.18, 0.03, C.steel, px + pw / 2 - 0.1, 0.52, z + d / 2 + 0.03, { cast: false }));
  }
  g.add(cyl(0.05, 0.05, 0.05, C.red, x + w / 2 - 0.16, h + 0.01, z + d / 2 - 0.12, { seg: 12, cast: false }));
}
// 透明罩：四根立柱、顶框、照明条；正面敞开，方便看
function hood(g, w, d, y, h, x = 0, z = 0) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(box(0.07, h, 0.07, C.wallDark, x + a * (w / 2 - 0.05), y, z + b * (d / 2 - 0.05), { cast: false }));
  for (const b of [-1, 1]) g.add(box(w, 0.08, 0.08, C.wallDark, x, y + h, z + b * (d / 2 - 0.05), { cast: false }));
  for (const a of [-1, 1]) g.add(box(0.08, 0.08, d, C.wallDark, x + a * (w / 2 - 0.05), y + h, z, { cast: false }));
  g.add(box(w * 0.6, 0.03, 0.06, 0xfff6e2, x, y + h - 0.05, z - d / 2 + 0.12, { cast: false, material: glow(0xfff1d2, 0.9) }));
  const pane = (pw, ph, px, pz, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), glassMat); m.position.set(px, y + ph / 2, pz); m.rotation.y = ry; g.add(m); };
  pane(w - 0.1, h, x, z - d / 2 + 0.05, 0); pane(d - 0.1, h, x - w / 2 + 0.05, z, Math.PI / 2); pane(d - 0.1, h, x + w / 2 - 0.05, z, Math.PI / 2);
}
// 料盒：一层层插着片子
function magazine(g, x, y, z, n = 6, color = C.tan) {
  g.add(box(0.5, 0.04, 0.62, C.wallDark, x, y, z, { cast: false })); g.add(box(0.5, 0.04, 0.62, C.wallDark, x, y + 0.7, z));
  for (const s of [-1, 1]) g.add(box(0.03, 0.7, 0.62, C.metal, x + s * 0.24, y, z));
  for (let i = 0; i < n; i++) g.add(box(0.44, 0.02, 0.58, color, x, y + 0.08 + i * (0.58 / n), z, { cast: false }));
}
// 细管：气管、水管、电缆
function hose(g, pts, r = 0.03, color = C.steel) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, 24, r, 7), mat(color, { roughness: 0.45 })); m.castShadow = true; g.add(m);
}
// 引线框架条：一排底座，pads 上可以放芯片 / 金线 / 黑壳
function strip(n, step, o = {}) {
  const g = new THREE.Group();
  g.add(box(n * step + 0.1, 0.025, 0.62, C.copper, 0, 0, 0, { cast: false, m: { metalness: 0.65, roughness: 0.35 } }));
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * step;
    g.add(box(step * 0.6, 0.02, 0.36, 0xd99a6c, x, 0.02, 0, { cast: false }));
    for (let k = -2; k <= 2; k++) for (const s of [-1, 1]) g.add(box(0.03, 0.02, 0.1, C.gold, x + k * step * 0.12, 0.022, s * 0.24, { cast: false }));
    if (o.die && i < o.die) g.add(box(step * 0.4, 0.045, 0.24, C.die, x, 0.035, 0));
    if (o.mold && i < o.mold) g.add(box(step * 0.72, 0.1, 0.42, C.mold, x, 0.025, 0, { r: 0.02 }));
  }
  return g;
}
const saw = (t) => t - Math.floor(t);
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

const KIND = {
  // 探针台 + 测试机：晶圆一格一格挪，针卡往下扎
  prober() {
    const g = new THREE.Group();
    cabinet(g, 2.7, 2.1, 1.05, -0.45); hood(g, 2.7, 2.1, 1.07, 1.25, -0.45);
    g.add(box(1.9, 0.06, 1.5, 0x5a5d60, -0.35, 1.07, 0.1, { cast: false }));
    for (const z of [-0.45, 0.65]) g.add(box(1.8, 0.07, 0.08, C.steel, -0.35, 1.13, z, { cast: false, m: steelM }));
    const stage = new THREE.Group(); stage.position.set(-0.35, 1.2, 0.1); g.add(stage);
    stage.add(box(0.7, 0.1, 1.1, C.metal, 0, 0, 0, { m: steelM })); stage.add(cyl(0.66, 0.66, 0.08, C.gold, 0, 0.1, 0, { seg: 40, m: goldM }));
    const w = wafer(0.62, { bad: true }); w.position.y = 0.185; stage.add(w);
    // 针卡：圆电路板 + 一圈细针，被上方测试头压着
    const head = new THREE.Group(); head.position.set(-0.35, 1.62, 0.1); g.add(head);
    head.add(cyl(0.5, 0.5, 0.04, PCB, 0, 0.1, 0, { seg: 40 })); head.add(cyl(0.24, 0.24, 0.06, C.metal, 0, 0.13, 0, { seg: 24, m: steelM }));
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, n = cyl(0.006, 0.003, 0.14, C.gold, Math.cos(a) * 0.11, -0.03, Math.sin(a) * 0.11, { seg: 5, cast: false, m: goldM }); n.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); head.add(n); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; head.add(box(0.05, 0.04, 0.05, C.dark, Math.cos(a) * 0.4, 0.14, Math.sin(a) * 0.4, { cast: false })); }
    // 测试机柜和悬臂
    g.add(box(1.0, 2.5, 1.7, C.wallDark, 1.6, 0, -0.1, { r: 0.05 }));
    for (let i = 0; i < 7; i++) { g.add(box(0.82, 0.2, 0.03, 0x54585c, 1.6, 0.25 + i * 0.29, 0.76, { cast: false })); for (let k = 0; k < 4; k++) g.add(box(0.04, 0.04, 0.02, k ? AMBER : GREEN, 1.3 + k * 0.1, 0.33 + i * 0.29, 0.785, { cast: false, material: glow(k ? AMBER : GREEN, 0.7) })); }
    g.add(box(1.75, 0.26, 0.42, C.white, 0.75, 2.52, -0.35, { r: 0.05 })); g.add(box(0.72, 0.36, 0.72, C.white, -0.35, 2.36, 0.0, { r: 0.06 })); g.add(box(0.74, 0.06, 0.74, C.tan, -0.35, 2.36, 0, { cast: false }));
    hose(g, [[1.3, 2.5, 0.3], [0.8, 2.95, 0.2], [0.1, 2.9, 0.15], [-0.25, 2.7, 0.1]], 0.06, 0x54585c); hose(g, [[1.35, 2.5, 0.15], [0.8, 3.05, 0.0], [0.1, 3.0, -0.1], [-0.4, 2.7, -0.1]], 0.05, C.tan);
    // 晶圆盒
    g.add(box(0.7, 0.06, 0.8, C.tan, -2.1, 1.0, 0.2, { cast: false })); g.add(box(0.5, 1.0, 0.6, C.white, -2.1, 0, 0.2, { r: 0.04 })); magazine(g, -2.1, 1.06, 0.2, 9, C.wafer);
    g.add(monitor(0.55, 1.07, 0.75, 0)); g.add(tower(-1.65, 2.4, -0.9));
    return { g, at: { head: [-0.35, 1.72, 0.1], rack: [1.6, 1.9, 0.76], chuck: [-0.75, 1.42, 0.4] }, update(t) {
      const k = Math.floor(t * 0.5), f = saw(t * 0.5), px = ((k * 3) % 5) - 2, pz = ((k * 2) % 5) - 2, qx = (((k + 1) * 3) % 5) - 2, qz = (((k + 1) * 2) % 5) - 2, m = smooth(0.6, 0.95, f);
      stage.position.x = -0.35 + (px + (qx - px) * m) * 0.09; stage.position.z = 0.1 + (pz + (qz - pz) * m) * 0.09;
      stage.position.y = 1.2 + 0.075 * (smooth(0, 0.12, f) - smooth(0.48, 0.6, f));
    } };
  },
  // 减薄机：转台上三片晶圆背面朝上，两个砂轮头磨
  grinder() {
    const g = new THREE.Group();
    cabinet(g, 3.1, 2.3, 1.05); hood(g, 3.1, 2.3, 1.07, 1.75);
    const table = new THREE.Group(); table.position.set(-0.25, 1.08, 0.15); g.add(table);
    table.add(cyl(0.98, 0.98, 0.1, 0x6b6f73, 0, 0, 0, { seg: 56 }));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.52; table.add(cyl(0.43, 0.43, 0.07, 0xd8cdbb, Math.cos(a) * 0.52, 0.1, Math.sin(a) * 0.52, { seg: 32, cast: false })); table.add(cyl(0.39, 0.39, 0.03, C.wafer, Math.cos(a) * 0.52, 0.17, Math.sin(a) * 0.52, { seg: 40, m: { metalness: 0.85, roughness: 0.12 } })); }
    const wheels = [];
    for (const [x, z] of [[-0.77, -0.32], [0.27, -0.32]]) {
      g.add(box(0.5, 1.45, 0.34, C.white, x, 1.08, -0.92, { r: 0.05 })); g.add(box(0.1, 1.2, 0.04, C.steel, x, 1.2, -0.73, { cast: false, m: steelM }));
      const h = new THREE.Group(); h.position.set(x, 1.32, z + 0.05); g.add(h);
      h.add(box(0.42, 0.34, 0.5, C.wallDark, 0, 0.5, -0.2, { r: 0.04 })); h.add(cyl(0.17, 0.17, 0.75, C.metal, 0, 0.18, 0, { seg: 20, m: steelM })); h.add(cyl(0.2, 0.2, 0.05, C.tan, 0, 0.78, 0, { seg: 20 }));
      const wl = new THREE.Group(); h.add(wl); wl.add(cyl(0.34, 0.34, 0.1, C.steel, 0, 0.08, 0, { seg: 32, m: steelM }));
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, b = box(0.09, 0.07, 0.045, 0x54483a, Math.cos(a) * 0.3, 0.01, Math.sin(a) * 0.3, { cast: false }); b.rotation.y = -a + Math.PI / 2; wl.add(b); }
      wheels.push([h, wl]);
      hose(g, [[x + 0.3, 2.3, -0.75], [x + 0.42, 1.9, -0.45], [x + 0.36, 1.45, -0.1]], 0.022, C.copper);
    }
    const arm = new THREE.Group(); arm.position.set(1.05, 1.08, 0.5); g.add(arm);
    arm.add(cyl(0.12, 0.14, 0.34, C.white, 0, 0, 0, { seg: 18 })); arm.add(box(0.72, 0.05, 0.12, C.tan, -0.32, 0.34, 0, { r: 0.02 })); arm.add(cyl(0.2, 0.2, 0.03, C.dark, -0.68, 0.31, 0, { seg: 20 }));
    g.add(box(0.5, 1.0, 0.6, C.white, 1.95, 0, 0.3, { r: 0.04 })); magazine(g, 1.95, 1.0, 0.3, 9, C.wafer);
    g.add(monitor(1.15, 1.07, 0.95, 0)); g.add(tower(-1.35, 2.9, -0.95));
    return { g, at: { wheel: [-0.77, 1.42, -0.05], thin: [0.0, 1.3, 0.7] }, update(t) {
      for (const [h, wl] of wheels) { wl.rotation.y = t * 1.6; h.position.y = 1.3 + 0.06 * Math.max(0, Math.sin(t * 0.7)); }
      const k = Math.floor(t / 9), f = saw(t / 9); table.rotation.y = -((k + smooth(0.82, 1, f)) * Math.PI * 2) / 3; arm.rotation.y = Math.sin(t * 0.5) * 0.7 - 0.3;
    } };
  },
  // 切割机：蓝膜上的晶圆来回走，刀片高速转，两边喷水
  dicer() {
    const g = new THREE.Group();
    cabinet(g, 3.1, 2.2, 1.05); hood(g, 3.1, 2.2, 1.07, 1.35);
    g.add(box(2.3, 0.05, 1.5, 0x6b7075, -0.2, 1.07, 0.15, { cast: false }));
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.add(box(0.05, 0.08, 0.95, 0x4b4e52, -0.25 + s * (0.92 + i * 0.03), 1.1, 0.2, { cast: false }));
    const st = new THREE.Group(); st.position.set(-0.25, 1.13, 0.2); g.add(st);
    st.add(cyl(0.72, 0.72, 0.07, C.metal, 0, 0, 0, { seg: 40, m: steelM })); const fr = frameRing(0.56, { cut: true }); fr.position.y = 0.08; st.add(fr);
    g.add(box(2.5, 0.3, 0.3, C.wallDark, -0.2, 1.95, -0.62, { r: 0.04 })); g.add(box(2.4, 0.05, 0.05, C.steel, -0.2, 2.0, -0.45, { cast: false, m: steelM }));
    const sp = new THREE.Group(); sp.position.set(-0.25, 1.52, 0.2); g.add(sp);
    sp.add(box(0.34, 0.5, 0.3, C.white, 0, 0.18, -0.62, { r: 0.04 }));
    const tube = cyl(0.13, 0.13, 0.62, C.metal, 0, 0, 0, { seg: 22, m: steelM }); tube.rotation.x = Math.PI / 2; tube.position.set(0, 0.08, -0.4); sp.add(tube);
    const blade = new THREE.Group(); blade.position.set(0, 0.08, -0.03); sp.add(blade);
    const disc = cyl(0.27, 0.27, 0.018, 0x8a8f94, 0, 0, 0, { seg: 48, m: { metalness: 0.9, roughness: 0.18 } }); disc.rotation.x = Math.PI / 2; disc.position.set(0, 0, 0); blade.add(disc);
    const hub = cyl(0.11, 0.11, 0.05, C.gold, 0, 0, 0, { seg: 20, m: goldM }); hub.rotation.x = Math.PI / 2; hub.position.set(0, 0, 0.02); blade.add(hub); blade.add(box(0.03, 0.09, 0.02, C.dark, 0, 0.13, 0.015, { cast: false }));
    sp.add(box(0.62, 0.09, 0.14, C.tan, 0, 0.33, -0.03, { r: 0.03 }));
    for (const s of [-1, 1]) { hose(sp, [[s * 0.28, 0.4, -0.1], [s * 0.42, 0.22, -0.02], [s * 0.3, -0.12, -0.02]], 0.02, C.copper); const jet = cyl(0.008, 0.03, 0.2, 0xbfd8e6, s * 0.22, -0.22, -0.02, { seg: 6, cast: false, m: { transparent: true, opacity: 0.6 } }); jet.rotation.z = s * 0.9; sp.add(jet); }
    sp.add(cyl(0.07, 0.07, 0.34, C.dark, 0.42, 0.02, -0.42, { seg: 16 })); sp.add(cyl(0.05, 0.05, 0.04, 0x8fb0c4, 0.42, -0.02, -0.42, { seg: 16, cast: false }));
    g.add(box(0.55, 1.0, 1.1, C.white, 1.95, 0, 0.2, { r: 0.04 })); for (let i = 0; i < 6; i++) { const f = frameRing(0.2, { cut: true }); f.position.set(1.95, 1.05 + i * 0.09, 0.2); g.add(f); } for (const s of [-1, 1]) g.add(box(0.05, 0.7, 0.4, C.metal, 1.95 + s * 0.29, 1.0, 0.2));
    g.add(monitor(1.1, 1.07, 0.85, 0)); g.add(tower(-1.35, 2.5, -0.9));
    return { g, at: { blade: [-0.25, 1.78, 0.2], tape: [-0.83, 1.24, 0.5] }, update(t) {
      blade.rotation.z = t * 2; st.position.x = -0.25 + Math.sin(t * 0.45) * 0.5; const k = Math.floor(t * 0.45 / Math.PI) % 7; sp.position.z = 0.2 + (k - 3) * 0.08;
    } };
  },
  // 贴片机：从蓝膜上吸一颗，放到底座上
  attacher() {
    const g = new THREE.Group();
    cabinet(g, 3.4, 2.3, 1.05); hood(g, 3.4, 2.3, 1.07, 1.4);
    for (const z of [0.02, 0.76]) g.add(box(3.3, 0.09, 0.05, C.steel, 0, 1.07, z, { cast: false, m: steelM }));
    const s1 = strip(8, 0.34, { die: 5 }); s1.position.set(-0.15, 1.13, 0.39); g.add(s1);
    g.add(cyl(0.62, 0.62, 0.1, C.metal, 0.72, 1.07, -0.5, { seg: 36, m: steelM })); const fr = frameRing(0.44, { cut: true }); fr.position.set(0.72, 1.18, -0.5); g.add(fr);
    // 顶针和龙门
    for (const x of [-1.45, 1.45]) { g.add(box(0.2, 1.0, 0.24, C.white, x, 1.07, -0.95, { r: 0.03 })); } g.add(box(3.1, 0.24, 0.24, C.white, 0, 2.02, -0.95, { r: 0.04 })); g.add(box(2.9, 0.05, 0.04, C.steel, 0, 2.1, -0.81, { cast: false, m: steelM }));
    const car = new THREE.Group(); car.position.set(0, 2.0, -0.7); g.add(car);
    car.add(box(0.36, 0.36, 0.24, C.tan, 0, -0.05, 0, { r: 0.04 })); car.add(box(0.16, 0.14, 1.3, C.white, 0, 0.12, 0.55, { r: 0.03 }));
    const head = new THREE.Group(); car.add(head); head.add(box(0.2, 0.34, 0.2, C.wallDark, 0, -0.18, 0, { r: 0.03 })); head.add(cyl(0.035, 0.02, 0.3, C.steel, 0, -0.46, 0, { seg: 12, m: steelM })); const chip = box(0.14, 0.04, 0.2, C.die, 0, -0.5, 0); head.add(chip);
    hose(g, [[-1.4, 2.25, -0.95], [-0.9, 2.6, -0.8], [-0.3, 2.45, -0.75], [0, 2.3, -0.7]], 0.035, 0x54585c);
    // 点胶
    g.add(box(0.12, 0.7, 0.12, C.white, -1.05, 1.07, -0.25)); g.add(box(0.12, 0.1, 0.6, C.white, -1.05, 1.7, 0.05)); g.add(cyl(0.055, 0.055, 0.32, AMBER, -1.05, 1.42, 0.36, { seg: 14, m: { transparent: true, opacity: 0.8 } })); g.add(cyl(0.02, 0.005, 0.14, C.steel, -1.05, 1.28, 0.36, { seg: 8 }));
    for (const x of [-2.05, 2.05]) { g.add(box(0.5, 0.95, 0.66, C.white, x, 0, 0.39, { r: 0.04 })); magazine(g, x, 0.95, 0.39, 7, C.copper); }
    g.add(monitor(1.2, 1.07, 1.0, 0)); g.add(tower(1.5, 2.5, -0.95));
    return { g, at: { head: [0.72, 1.75, -0.45], base: [-0.5, 1.22, 0.5], film: [0.95, 1.22, -0.3] }, update(t) {
      const f = saw(t / 5), go = smooth(0.2, 0.45, f) - smooth(0.7, 0.98, f); car.position.x = 0.72 + (0.37 - 0.72) * go; head.position.z = 0.2 + 0.89 * go;
      const dip = Math.max(0, Math.sin(Math.min(1, f / 0.18) * Math.PI)) + Math.max(0, Math.sin(Math.max(0, Math.min(1, (f - 0.48) / 0.2)) * Math.PI)); head.position.y = -0.3 * dip; chip.visible = f > 0.09 && f < 0.58;
    } };
  },
  // 键合机：放大的底座和芯片，四边金线，打线头一上一下
  bonder() {
    const g = new THREE.Group();
    cabinet(g, 3.0, 2.2, 1.05); hood(g, 3.0, 2.2, 1.07, 1.75);
    g.add(box(1.7, 0.1, 1.15, 0x5a5d60, 0, 1.07, 0.3, { cast: false })); g.add(box(1.5, 0.03, 1.0, C.copper, 0, 1.17, 0.3, { cast: false, m: { metalness: 0.6, roughness: 0.35 } }));
    for (const x of [-1.15, 1.15]) { const s = strip(2, 0.34, { die: 2 }); s.position.set(x, 1.15, 0.3); g.add(s); }
    g.add(box(0.52, 0.07, 0.52, C.die, 0, 1.2, 0.3)); g.add(box(0.44, 0.008, 0.44, 0x6b7280, 0, 1.27, 0.3, { cast: false }));
    const pads = [];
    for (let e = 0; e < 4; e++) for (let i = -4; i <= 4; i++) {
      const a = (e * Math.PI) / 2, rot = (x, z) => [x * Math.cos(a) - z * Math.sin(a), 0.3 + x * Math.sin(a) + z * Math.cos(a)];
      const [ax, az] = rot(i * 0.052, 0.235), [bx, bz] = rot(i * 0.085, 0.44);
      const p = box(0.045, 0.02, 0.12, C.gold, bx, 1.2, bz, { cast: false, m: goldM }); p.rotation.y = -a; g.add(p); pads.push([bx, bz]);
      const A = new THREE.Vector3(ax, 1.28, az), B = new THREE.Vector3(bx, 1.22, bz), m = A.clone().lerp(B, 0.35); m.y += 0.2;
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, m, B), 9, 0.009, 5), mat(C.gold, goldM)));
    }
    g.add(box(0.7, 1.35, 0.55, C.white, 0, 1.07, -0.78, { r: 0.05 }));
    const head = new THREE.Group(); head.position.set(0, 1.6, 0.3); g.add(head);
    head.add(box(0.36, 0.42, 0.85, C.white, 0, 0.34, -0.42, { r: 0.05 })); head.add(box(0.37, 0.05, 0.86, C.tan, 0, 0.36, -0.42, { cast: false }));
    const horn = cyl(0.05, 0.025, 0.55, C.metal, 0, 0, 0, { seg: 14, m: steelM }); horn.rotation.x = Math.PI / 2; horn.position.set(0, 0.2, -0.05); head.add(horn);
    head.add(cyl(0.028, 0.008, 0.3, 0xf2efe9, 0, -0.08, 0.2, { seg: 12 })); head.add(cyl(0.006, 0.006, 0.75, C.gold, 0, 0.2, 0.2, { seg: 5, cast: false, m: goldM }));
    const spool = new THREE.Group(); spool.position.set(0, 2.62, 0.3); g.add(spool); { const a = cyl(0.17, 0.17, 0.2, C.gold, 0, 0, 0, { seg: 28, m: goldM }); a.rotation.z = Math.PI / 2; a.position.set(0, 0, 0); spool.add(a); for (const s of [-1, 1]) { const f = cyl(0.25, 0.25, 0.03, C.dark, 0, 0, 0, { seg: 28 }); f.rotation.z = Math.PI / 2; f.position.set(s * 0.12, 0, 0); spool.add(f); } spool.add(box(0.04, 0.04, 0.42, C.steel, 0.16, 0.1, 0, { cast: false })); }
    g.add(box(0.06, 0.06, 1.1, C.steel, 0, 2.6, -0.25, { cast: false, m: steelM }));
    g.add(cyl(0.1, 0.08, 0.42, C.dark, 0.5, 1.95, 0.05, { seg: 18 })); g.add(box(0.5, 0.08, 0.1, C.white, 0.3, 2.2, -0.35));
    for (const x of [-1.85, 1.85]) { g.add(box(0.5, 0.95, 0.66, C.white, x, 0, 0.3, { r: 0.04 })); magazine(g, x, 0.95, 0.3, 7, C.copper); }
    g.add(monitor(1.05, 1.07, 0.92, 0)); g.add(tower(-1.3, 2.9, -0.9));
    return { g, at: { wire: [0.22, 1.36, 0.62], head: [0, 1.72, 0.5], spool: [0, 2.75, 0.3] }, update(t) {
      const k = Math.floor(t * 0.7), f = saw(t * 0.7), p = pads[(k * 5) % pads.length]; spool.rotation.x = t * 0.8;
      head.position.x = p[0] * 0.55 + p[0] * 0.45 * smooth(0.35, 0.6, f); head.position.z = 0.1 + (p[1] - 0.3) * (0.55 + 0.45 * smooth(0.35, 0.6, f)); head.position.y = 1.38 + 0.14 * Math.sin(f * Math.PI);
    } };
  },
  // 塑封机：四根导柱、上模压下来，模腔里一排黑壳
  molder() {
    const g = new THREE.Group();
    cabinet(g, 3.4, 2.3, 0.95);
    for (const x of [-1.15, 1.15]) for (const z of [-0.75, 0.75]) { g.add(cyl(0.1, 0.1, 1.95, C.metal, x, 0.95, z, { seg: 18, m: steelM })); g.add(cyl(0.17, 0.17, 0.12, C.steel, x, 2.98, z, { seg: 6, m: steelM })); }
    g.add(box(2.8, 0.32, 2.0, C.white, 0, 2.68, 0, { r: 0.06 })); g.add(box(2.84, 0.07, 2.04, C.tan, 0, 2.74, 0, { cast: false }));
    g.add(cyl(0.34, 0.34, 0.4, C.wallDark, 0, 3.0, 0, { seg: 28 })); g.add(cyl(0.2, 0.2, 0.7, C.metal, 0, 2.35, 0, { seg: 24, m: steelM }));
    g.add(box(2.1, 0.26, 1.35, 0x777b7f, 0, 0.97, 0, { r: 0.03, m: { metalness: 0.5, roughness: 0.4 } }));
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) g.add(box(0.27, 0.02, 0.4, C.dark, (i - 2.5) * 0.33, 1.23, s * 0.33, { cast: false }));
    for (const s of [-1, 1]) { const st = strip(6, 0.33, { mold: 6 }); st.position.set(0, 1.245, s * 0.33); g.add(st); }
    for (let i = 0; i < 6; i++) g.add(cyl(0.05, 0.05, 0.05, C.mold, (i - 2.5) * 0.33, 1.24, 0, { seg: 12, cast: false }));
    const top = new THREE.Group(); top.position.y = 1.9; g.add(top);
    top.add(box(2.7, 0.22, 1.85, C.wallDark, 0, 0.26, 0, { r: 0.04 })); top.add(box(2.1, 0.26, 1.35, 0x8b8f93, 0, 0, 0, { r: 0.03, m: { metalness: 0.5, roughness: 0.4 } }));
    for (const x of [-1.15, 1.15]) for (const z of [-0.75, 0.75]) top.add(cyl(0.16, 0.16, 0.3, C.tan, x, 0.22, z, { seg: 18 }));
    for (let i = 0; i < 5; i++) top.add(cyl(0.02, 0.02, 0.1, C.copper, -0.8 + i * 0.4, 0.06, 0.7, { seg: 8, cast: false }));
    // 树脂饼料斗
    g.add(box(0.75, 0.95, 0.8, C.white, -2.15, 0, 0.1, { r: 0.04 })); const hop = cyl(0.42, 0.16, 0.55, C.metal, -2.15, 1.1, 0.1, { seg: 4, m: steelM }); hop.rotation.y = Math.PI / 4; g.add(hop); g.add(box(0.12, 0.16, 0.12, C.steel, -2.15, 0.95, 0.1));
    for (let i = 0; i < 16; i++) { const p = cyl(0.06, 0.06, 0.08, C.mold, -2.15 + (((i * 7) % 5) - 2) * 0.1, 1.6 + (i % 3) * 0.05, 0.1 + (((i * 3) % 5) - 2) * 0.1, { seg: 12, cast: false }); p.rotation.set(i, 0, i * 2); g.add(p); }
    g.add(box(0.7, 0.95, 1.2, C.white, 2.15, 0, 0.1, { r: 0.04 })); for (let i = 0; i < 4; i++) { const s = strip(2, 0.28, { mold: 2 }); s.position.set(2.15, 0.97, -0.3 + i * 0.27); s.scale.z = 0.4; g.add(s); }
    hose(g, [[1.3, 2.85, -0.8], [1.7, 2.6, -0.9], [1.75, 1.4, -0.95], [1.5, 0.8, -1.0]], 0.05, 0x54585c); hose(g, [[1.3, 2.75, -0.6], [1.85, 2.4, -0.75], [1.9, 1.4, -0.8], [1.6, 0.8, -0.95]], 0.04, C.copper);
    g.add(monitor(1.4, 0.95, 1.0, 0)); g.add(tower(-1.25, 3.0, -0.85));
    return { g, at: { mold: [0.85, 1.36, 0.45], press: [0, 2.1, 0.92], resin: [-2.15, 1.7, 0.1] }, update(t) { const f = saw(t / 9); top.position.y = 1.54 + 0.5 * (1 - smooth(0.1, 0.3, f) + smooth(0.62, 0.85, f)); } };
  },
  // 成品测试：左边测试机，右边分选机（料盘进，按好坏分盘出）
  tester() {
    const g = new THREE.Group();
    g.add(box(1.35, 0.1, 1.75, C.dark, -1.35, 0, -0.05)); g.add(box(1.4, 2.5, 1.8, C.wallDark, -1.35, 0.1, -0.05, { r: 0.06 })); g.add(box(1.42, 0.07, 1.82, C.tan, -1.35, 2.35, -0.05, { cast: false }));
    for (let i = 0; i < 8; i++) { g.add(box(1.16, 0.2, 0.03, 0x4c5054, -1.35, 0.28 + i * 0.25, 0.86, { cast: false })); for (let k = 0; k < 7; k++) g.add(box(0.035, 0.12, 0.02, k % 3 ? C.steel : C.tan, -1.8 + k * 0.15, 0.32 + i * 0.25, 0.885, { cast: false })); g.add(box(0.05, 0.05, 0.02, GREEN, -0.86, 0.35 + i * 0.25, 0.885, { cast: false, material: glow(GREEN, 0.9) })); }
    cabinet(g, 2.7, 2.2, 1.05, 0.85); hood(g, 2.7, 2.2, 1.07, 1.35, 0.85);
    // 测试座
    g.add(box(0.78, 0.12, 0.78, PCB, 0.1, 1.07, -0.15)); for (let i = 0; i < 4; i++) { const x = -0.08 + (i % 2) * 0.36, z = -0.33 + Math.floor(i / 2) * 0.36; g.add(box(0.27, 0.09, 0.27, C.tan, x, 1.19, z)); g.add(box(0.19, 0.05, 0.19, C.mold, x, 1.27, z)); }
    hose(g, [[-0.7, 2.2, 0.3], [-0.35, 2.35, 0.1], [-0.2, 1.8, -0.35], [-0.12, 1.2, -0.45]], 0.07, 0x54585c); hose(g, [[-0.7, 2.05, 0.1], [-0.4, 2.15, -0.1], [-0.28, 1.7, -0.5], [-0.2, 1.2, -0.55]], 0.05, C.tan);
    const tray = (x, z, c, n) => { g.add(box(0.72, 0.05, 0.5, 0x53575b, x, 1.07, z)); g.add(box(0.74, 0.03, 0.06, c, x, 1.12, z + 0.25, { cast: false })); for (let i = 0; i < n; i++) g.add(box(0.12, 0.02, 0.12, C.mold, x - 0.25 + (i % 4) * 0.165, 1.12, z - 0.14 + Math.floor(i / 4) * 0.16, { cast: false })); };
    tray(1.05, -0.62, C.steel, 12); tray(1.05, 0.0, GREEN, 9); tray(1.05, 0.62, C.red, 2); tray(1.8, 0.0, GREEN, 6); tray(1.8, -0.62, C.steel, 12);
    g.add(box(2.4, 0.14, 0.18, C.white, 0.85, 2.05, -0.8, { r: 0.03 })); g.add(box(2.3, 0.04, 0.04, C.steel, 0.85, 2.1, -0.69, { cast: false, m: steelM }));
    const car = new THREE.Group(); car.position.set(0.1, 1.95, -0.6); g.add(car); car.add(box(0.26, 0.26, 0.2, C.tan, 0, 0, 0, { r: 0.03 })); car.add(box(0.13, 0.11, 1.4, C.white, 0, 0.12, 0.62, { r: 0.02 }));
    const head = new THREE.Group(); car.add(head); head.add(box(0.22, 0.28, 0.22, C.wallDark, 0, -0.12, 0, { r: 0.03 })); head.add(cyl(0.03, 0.03, 0.24, C.steel, 0, -0.34, 0, { seg: 10 })); const chip = box(0.14, 0.04, 0.14, C.mold, 0, -0.38, 0); head.add(chip);
    g.add(monitor(1.85, 1.07, 0.75, 0)); g.add(tower(2.05, 2.45, -0.9));
    return { g, at: { socket: [0.1, 1.38, 0.0], rack: [-1.35, 1.8, 0.88], bins: [1.05, 1.2, 0.62] }, update(t) {
      const k = Math.floor(t / 6), f = saw(t / 6), good = k % 5 !== 3, go = smooth(0.2, 0.5, f) - smooth(0.75, 1, f); car.position.x = 0.1 + 0.95 * go; head.position.z = 0.45 + ((good ? 0.6 : 1.22) - 0.45) * go;
      head.position.y = -0.28 * (Math.max(0, Math.sin(Math.min(1, f / 0.2) * Math.PI)) + Math.max(0, Math.sin(Math.max(0, Math.min(1, (f - 0.5) / 0.22)) * Math.PI))); chip.visible = f > 0.1 && f < 0.61;
    } };
  },
  // 出货：敞开的仓库，编带机、货架、托盘，货车停在月台
  shipping() {
    const g = new THREE.Group();
    g.add(box(6.4, 0.3, 5, C.wall, 0, 0, 0, { cast: false })); g.add(box(6.4, 3.0, 0.2, C.white, 0, 0.3, -2.4)); for (const s of [-1, 1]) g.add(box(0.2, 3.0, 5, C.white, s * 3.1, 0.3, 0));
    g.add(box(6.6, 0.16, 1.7, C.white, 0, 3.3, -1.7)); g.add(box(6.62, 0.1, 1.72, C.tan, 0, 3.24, -1.7, { cast: false })); for (const x of [-3.1, -1.05, 1.05, 3.1]) g.add(box(0.12, 0.14, 5, C.steel, x, 3.3, 0));
    // 货架和纸箱
    for (const x of [-2.1, 0, 2.1]) { for (const s of [-0.85, 0.85]) g.add(box(0.07, 2.5, 0.7, C.tan, x + s, 0.3, -1.85, { cast: false })); for (let l = 0; l < 3; l++) { g.add(box(1.75, 0.05, 0.75, C.metal, x, 0.75 + l * 0.8, -1.85, { cast: false })); for (let i = 0; i < 3; i++) if ((i + l + x * 10) % 4 !== 1) { g.add(box(0.46, 0.42, 0.5, i % 2 ? 0xd3b78c : 0xc7a878, x - 0.55 + i * 0.55, 0.8 + l * 0.8, -1.85, { r: 0.02 })); g.add(box(0.08, 0.426, 0.512, C.tanPale, x - 0.55 + i * 0.55, 0.8 + l * 0.8, -1.85, { cast: false })); } } }
    // 编带机：左边大卷盘放带，中间压膜，右边收盘
    g.add(box(3.0, 0.8, 0.9, C.white, -0.9, 0.3, 0.6, { r: 0.05 })); g.add(box(3.02, 0.06, 0.92, C.tan, -0.9, 0.95, 0.6, { cast: false }));
    const reels = [];
    for (const x of [-2.1, 0.3]) { const r = new THREE.Group(); r.position.set(x, 1.62, 0.6); for (const s of [-1, 1]) { const d = cyl(0.52, 0.52, 0.03, 0x4a5a66, 0, 0, 0, { seg: 40, m: { transparent: true, opacity: 0.92 } }); d.rotation.x = Math.PI / 2; d.position.set(0, 0, s * 0.11); r.add(d); for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283; r.add(box(0.12, 0.3, 0.032, C.tanPale, Math.cos(a) * 0.3, Math.sin(a) * 0.3 - 0.15, s * 0.112, { cast: false })); } } const c = cyl(0.4, 0.4, 0.18, C.dark, 0, 0, 0, { seg: 32 }); c.rotation.x = Math.PI / 2; c.position.set(0, 0, 0); r.add(c); g.add(r); reels.push(r); g.add(box(0.08, 0.6, 0.08, C.steel, x, 1.1, 0.25)); }
    const tape = new THREE.Group(); tape.position.set(-0.9, 1.14, 0.6); g.add(tape); g.add(box(2.0, 0.025, 0.3, 0x3f4347, -0.9, 1.13, 0.6)); for (let i = 0; i < 9; i++) tape.add(box(0.11, 0.035, 0.15, i % 4 === 3 ? 0x6b7280 : C.mold, -0.88 + i * 0.22, 0.015, 0, { cast: false }));
    g.add(box(0.4, 0.5, 0.5, C.wallDark, -0.9, 1.3, 0.45, { r: 0.04 }));
    // 托盘
    for (const [x, z, n] of [[2.1, 0.2, 3], [2.1, 1.6, 2]]) { g.add(box(1.1, 0.12, 1.0, C.trunk, x, 0.3, z)); for (let l = 0; l < n; l++) for (let i = 0; i < 4; i++) g.add(box(0.5, 0.36, 0.45, (i + l) % 2 ? 0xd3b78c : 0xc7a878, x - 0.26 + (i % 2) * 0.52, 0.42 + l * 0.37, z - 0.23 + Math.floor(i / 2) * 0.46, { r: 0.02 })); }
    g.add(person(1.0, 1.5, 0.95, -0.6, 0.3));
    const truck = new THREE.Group(); truck.position.set(-0.6, 0, 4.9);
    truck.add(box(2.9, 1.75, 1.5, C.white, -0.5, 0.45, 0, { r: 0.05 })); truck.add(box(2.92, 0.14, 1.52, C.tan, -0.5, 1.1, 0, { cast: false })); for (let i = 0; i < 6; i++) truck.add(box(0.03, 1.5, 1.512, C.wallDark, -1.75 + i * 0.5, 0.58, 0, { cast: false }));
    truck.add(box(0.95, 1.25, 1.45, C.tan, 1.5, 0.45, 0, { r: 0.12 })); truck.add(box(0.06, 0.45, 1.2, 0x59666d, 1.96, 1.05, 0, { cast: false })); truck.add(box(0.5, 0.4, 1.47, 0x59666d, 1.6, 1.08, 0, { cast: false })); for (const z of [-0.5, 0.5]) truck.add(box(0.04, 0.12, 0.22, 0xfff1d2, 1.985, 0.68, z, { cast: false, material: glow(0xfff1d2, 0.5) })); truck.add(box(4.1, 0.14, 1.2, C.dark, 0, 0.36, 0));
    for (const x of [-1.5, -0.8, 1.45]) for (const z of [-0.68, 0.68]) { const w = cyl(0.34, 0.34, 0.2, 0x2e2e2e, 0, 0, 0, { seg: 22 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, z); truck.add(w); const h = cyl(0.15, 0.15, 0.21, C.metal, 0, 0, 0, { seg: 12, cast: false }); h.rotation.x = Math.PI / 2; h.position.set(x, 0.34, z); truck.add(h); }
    g.add(truck);
    return { g, at: { reel: [-2.1, 1.75, 0.75], tape: [-0.5, 1.25, 0.65], boxes: [2.1, 1.5, 0.4] }, update(t) { for (const r of reels) r.rotation.z = -t * 0.3; tape.position.x = -0.9 + saw(t * 0.5) * 0.22; } };
  },
};
export const machine = (kind) => KIND[kind]();
