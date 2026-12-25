// 八座材料厂的细节模型：厂房掀开屋顶，看得见里面的设备。
// 坐标：正面朝 +z，占地约 13×11，地面 y = 0。每个 bXxx(M, pick) 返回一个组；
// pick.at = 看点位置，pick.update(t) = 厂里的动作（只在被点中时才动）。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const mesh = (geo, m, x, y, z, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
// 下面几个形状的 y 都是底面高度
const B = (w, h, d, m, x = 0, y = 0, z = 0, r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z);
const Cy = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y + h / 2, z);
const L = (pts, m, x = 0, y = 0, z = 0, seg = 28, a = 0, len = Math.PI * 2) => mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg, a, len), m, x, y, z);
const T = (pts, r, m, seg = 24) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.15), seg, r, 7), m, 0, 0, 0);
const ring = (R, r, m, x, y, z, flat = true) => { const o = mesh(new THREE.TorusGeometry(R, r, 7, 36), m, x, y, z); if (flat) o.rotation.x = Math.PI / 2; return o; };
const lay = (o, axis = 'z') => { o.rotation[axis] = Math.PI / 2; return o; }; // 横过来
const at = (x, y, z, ...kids) => { const g = new THREE.Group(); g.position.set(x, y, z); const k = kids.flat(); if (k.length) g.add(...k); return g; };

/* ---------- 材质和贴图 ---------- */
const cache = {};
const std = (color, o = {}) => (cache[color + JSON.stringify(o)] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...o }));
const X = {
  floor: std(0xdfe3e2, { roughness: 0.55 }), white: std(0xf5f4f0, { roughness: 0.42 }), shell: std(0xe4e1da, { roughness: 0.5 }),
  steel: std(0xbfc5ca, { roughness: 0.28, metalness: 0.75 }), dull: std(0x9aa1a6, { roughness: 0.42, metalness: 0.6 }), dark: std(0x3b3e42, { roughness: 0.55, metalness: 0.2 }),
  tan: std(0xb09673, { roughness: 0.5, metalness: 0.15 }), hot: std(0xffb066, { emissive: 0xff7a1c, emissiveIntensity: 1.1 }), warm: std(0xe8a869, { emissive: 0xd9702a, emissiveIntensity: 0.45 }),
  si: std(0xaab1ba, { roughness: 0.2, metalness: 0.55 }), copper: std(0xc27a4e, { roughness: 0.28, metalness: 0.85 }), gold: std(0xd8ae52, { roughness: 0.24, metalness: 0.9 }),
  rubber: std(0x2b2c2e, { roughness: 0.9 }), blue: std(0x5f7f97, { roughness: 0.55 }), wood: std(0xc7a77a, { roughness: 0.85 }), amberB: std(0x7a4218, { roughness: 0.18, metalness: 0.1 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xcfe0e6, roughness: 0.08, transparent: true, opacity: 0.26, depthWrite: false }),
  amberL: std(0xf3cf86, { emissive: 0xe9ad43, emissiveIntensity: 0.65 }), milk: std(0xefece4, { roughness: 0.3 }), green: std(0x7f9b6a), red: std(0xb22e29), light: std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }),
};
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const lazy = (f) => { let v; return () => (v ||= f()); };
let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
const maskMat = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.35, map: tex(512, 512, (g) => {
  g.fillStyle = '#cfd8dc'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#5c5047'; g.fillRect(56, 56, 400, 400);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = 66 + i * 98, y = 66 + j * 98; g.fillStyle = '#b99f78'; g.fillRect(x, y, 86, 86); g.fillStyle = '#4b423b';
    for (let k = 0; k < 13; k++) g.fillRect(x + 4 + rnd() * 20, y + 4 + k * 6.2, 20 + rnd() * 38, 2.6);
    g.fillRect(x + 56, y + 8, 24, 30); g.fillStyle = '#d8c6a6'; for (let k = 0; k < 6; k++) g.fillRect(x + 58, y + 11 + k * 4.4, 20, 1.8);
  }
  g.fillStyle = '#313131'; for (const [x, y] of [[26, 26], [486, 26], [26, 486], [486, 486]]) { g.fillRect(x - 9, y - 2, 18, 4); g.fillRect(x - 2, y - 9, 4, 18); }
}) }));
const padMat = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.85, map: tex(512, 512, (g) => {
  g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#a89f8e'; g.lineWidth = 2.4;
  for (let r = 14; r < 256; r += 11) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
  g.lineWidth = 3; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(256 + 30 * Math.cos(a), 256 + 30 * Math.sin(a)); g.lineTo(256 + 256 * Math.cos(a), 256 + 256 * Math.sin(a)); g.stroke(); }
}) }));
const boardMat = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.5, map: tex(512, 384, (g) => {
  g.fillStyle = '#c9b387'; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const x = 14 + i * 124, y = 14 + j * 122; g.fillStyle = '#6d7f5c'; g.fillRect(x, y, 112, 110); g.fillStyle = '#d9b05a';
    for (let a = 0; a < 11; a++) for (let b = 0; b < 11; b++) if (a < 3 || a > 7 || b < 3 || b > 7) { g.beginPath(); g.arc(x + 9 + a * 9.4, y + 9 + b * 9.2, 2.3, 0, 7); g.fill(); }
    g.strokeStyle = '#d9b05a'; g.lineWidth = 1; g.strokeRect(x + 38, y + 37, 36, 36);
  }
}) }));
const screenMat = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.35, emissiveMap: null, map: tex(128, 80, (g) => {
  g.fillStyle = '#1f2a2e'; g.fillRect(0, 0, 128, 80); g.strokeStyle = '#d9b05a'; g.lineWidth = 2; g.beginPath(); for (let x = 6; x < 80; x += 4) g.lineTo(x, 45 + 16 * Math.sin(x / 7)); g.stroke();
  g.fillStyle = '#9fc7bb'; for (let k = 0; k < 6; k++) g.fillRect(90, 12 + k * 10, 12 + rnd() * 20, 4);
}) }));

/* ---------- 通用部件 ---------- */
// 掀开屋顶的厂房：后墙和两侧是矮墙加玻璃，前面敞开，梁上挂灯
function hall(name, o = {}) {
  const g = new THREE.Group(), w = o.w || 11.6, z0 = -5, z1 = 2, d = z1 - z0, zc = (z0 + z1) / 2, h = o.h || 3.7;
  g.add(B(13, 0.16, 11, std(0xe9e2d5, { roughness: 0.9 }), 0, 0, 0, 0.06));
  g.add(B(w, 0.1, d, X.floor, 0, 0.16, zc)); g.add(B(w, 0.012, 0.1, X.tan, 0, 0.26, z1 - 0.35)); // 地面上的黄线：参观别越过
  g.add(B(w, 1, 0.14, X.white, 0, 0.26, z0), B(w + 0.06, 0.12, 0.2, X.tan, 0, 1.26, z0), B(w, h - 1.38, 0.05, X.glass, 0, 1.38, z0));
  for (const s of [-1, 1]) {
    g.add(B(0.14, 1, d * 0.72, X.white, s * w / 2, 0.26, z0 + d * 0.36), B(0.2, 0.12, d * 0.72, X.tan, s * w / 2, 1.26, z0 + d * 0.36), B(0.05, h - 1.38, d * 0.72, X.glass, s * w / 2, 1.38, z0 + d * 0.36));
    g.add(B(0.2, h, 0.2, X.shell, s * w / 2, 0.16, z0), B(0.2, h, 0.2, X.shell, s * w / 2, 0.16, z0 + d * 0.72), B(0.16, 0.24, d * 0.72, X.shell, s * w / 2, h, z0 + d * 0.36));
  }
  for (let k = 1; k < 5; k++) g.add(B(0.07, h - 1.3, 0.09, X.shell, -w / 2 + (w * k) / 5, 1.38, z0));
  g.add(B(w + 0.2, 0.26, 0.24, X.shell, 0, h, z0));
  const s = sign(name, 4.6, 0.72); s.position.set(0, h + 0.62, z0 + 0.13); g.add(s, B(4.75, 0.84, 0.1, X.white, 0, h + 0.2, z0 + 0.05));
  const s2 = sign(name, 4.6, 0.72); s2.position.set(0, h + 0.62, z0 - 0.02); s2.rotation.y = Math.PI; g.add(s2);
  return g;
}
export function sign(text, w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ toneMapped: false, map: tex(w * 64, h * 64, (g, W, H) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#B09673'; g.fillRect(0, 0, H * 0.12, H); g.fillStyle = '#101010';
    g.font = `700 ${Math.round(H * 0.56)}px "Microsoft YaHei","微软雅黑","PingFang SC","Noto Sans SC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2 + H * 0.06, H / 2 + 2);
  }) }));
  return m;
}
const lamp = (x, y, z, s = 1) => at(x, y, z, Cy(0.035 * s, 0.035 * s, 0.3 * s, X.dull, 0, 0, 0, 8), Cy(0.06 * s, 0.06 * s, 0.11 * s, X.green, 0, 0.3 * s, 0, 10), Cy(0.06 * s, 0.06 * s, 0.11 * s, X.tan, 0, 0.41 * s, 0, 10), Cy(0.06 * s, 0.06 * s, 0.11 * s, X.red, 0, 0.52 * s, 0, 10));
// 控制柜：门缝、散热格、屏幕、按钮
function cabinet(w, h, d, x, y, z, screen = true) {
  const g = at(x, y, z, B(w, h, d, X.white, 0, 0, 0, 0.04), B(w + 0.02, 0.08, d + 0.02, X.dark, 0, 0, 0)), n = Math.max(1, Math.round(w / 0.7));
  for (let k = 1; k < n; k++) g.add(B(0.015, h * 0.86, 0.012, X.dull, -w / 2 + (w * k) / n, h * 0.1, d / 2));
  for (let k = 0; k < n; k++) { const cx = -w / 2 + (w * (k + 0.5)) / n; g.add(B(0.03, 0.18, 0.04, X.dark, cx + w / n * 0.36, h * 0.45, d / 2 + 0.01)); for (let i = 0; i < 4; i++) g.add(B((w / n) * 0.5, 0.022, 0.012, X.dull, cx, h * 0.14 + i * 0.05, d / 2)); }
  if (screen) { const s = mesh(new THREE.PlaneGeometry(Math.min(0.55, w * 0.7), 0.32), screenMat(), 0, h * 0.8, d / 2 + 0.03, false); g.add(B(Math.min(0.62, w * 0.8), 0.4, 0.03, X.dark, 0, h * 0.8 - 0.2, d / 2), s); }
  return g;
}
const flange = (r, m, x, y, z) => { const g = at(x, y, z, Cy(r, r, 0.05, m), Cy(r, r, 0.05, m, 0, 0.065)); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; g.add(Cy(0.022, 0.022, 0.15, X.dull, Math.cos(a) * r * 0.9, -0.015, Math.sin(a) * r * 0.9, 6)); } return g; };
const gauge = (x, y, z) => at(x, y, z, Cy(0.018, 0.018, 0.14, X.dull, 0, -0.14, 0, 6), lay(Cy(0.08, 0.08, 0.04, X.steel, 0, 0, 0, 16), 'x'), lay(Cy(0.066, 0.066, 0.045, X.white, 0, 0, 0.005, 16), 'x'));
const valve = (x, y, z) => at(x, y, z, B(0.14, 0.14, 0.14, X.dull, 0, -0.07, 0, 0.03), Cy(0.02, 0.02, 0.14, X.steel, 0, 0.05, 0, 6), ring(0.08, 0.015, X.red, 0, 0.19, 0));
// 立式储罐：碟形封头、支腿、箍带、人孔、液位计
function tank(r, h, m, x, z, o = {}) {
  const y = o.y ?? 0.26, leg = o.leg ?? 0.35, k = r * 0.28, g = at(x, y, z);
  g.add(L([[0, 0], [r * 0.5, 0.03], [r * 0.85, k * 0.55], [r, k], [r, h - k], [r * 0.85, h - k * 0.45], [r * 0.5, h - 0.03], [0, h]], m, 0, leg, 0));
  for (const f of [0.28, 0.72]) g.add(ring(r + 0.005, 0.022, o.band || X.tan, 0, leg + h * f, 0));
  if (leg) for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; g.add(Cy(0.045, 0.045, leg + k, X.dull, Math.cos(a) * r * 0.78, 0, Math.sin(a) * r * 0.78, 8), Cy(0.09, 0.09, 0.03, X.dull, Math.cos(a) * r * 0.78, 0, Math.sin(a) * r * 0.78, 8)); }
  g.add(Cy(r * 0.26, r * 0.26, 0.1, X.steel, 0, leg + h - 0.02, 0), Cy(r * 0.32, r * 0.32, 0.04, X.steel, 0, leg + h + 0.08, 0));
  g.add(Cy(0.022, 0.022, h * 0.6, X.glass, 0, leg + h * 0.2, r + 0.06, 8), B(0.05, 0.05, 0.1, X.dull, 0, leg + h * 0.18, r + 0.03), B(0.05, 0.05, 0.1, X.dull, 0, leg + h * 0.8, r + 0.03));
  return g;
}
// 搅拌釜：储罐上面加电机和减速机
const mixer = (r, h, m, x, z, o = {}) => { const g = tank(r, h, m, x, z, o), t = (o.leg ?? 0.35) + h + 0.1; g.add(Cy(r * 0.2, r * 0.24, 0.16, X.tan, 0, t, 0), Cy(r * 0.17, r * 0.17, 0.34, X.blue, 0, t + 0.16, 0), Cy(r * 0.19, r * 0.19, 0.04, X.dark, 0, t + 0.5, 0)); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.add(B(0.015, 0.26, 0.03, X.blue, Math.cos(a) * r * 0.18, t + 0.2, Math.sin(a) * r * 0.18)); } return g; };
function ladder(h, x, y, z, ry = 0) {
  const g = at(x, y, z); g.rotation.y = ry;
  for (const s of [-0.13, 0.13]) g.add(B(0.03, h, 0.03, X.tan, s)); for (let k = 0.18; k < h; k += 0.22) g.add(B(0.26, 0.02, 0.02, X.tan, 0, k)); return g;
}
function rail(w, d, x, y, z) { // 平台和栏杆
  const g = at(x, y, z, B(w, 0.05, d, X.dull));
  for (const f of [0.22, 0.44]) g.add(B(w, 0.02, 0.02, X.tan, 0, f, d / 2), B(0.02, 0.02, d, X.tan, w / 2, f, 0), B(0.02, 0.02, d, X.tan, -w / 2, f, 0));
  for (const s of [-1, 0, 1]) g.add(B(0.025, 0.46, 0.025, X.tan, s * w / 2, 0, d / 2)); return g;
}
function conveyor(w, d, x, y, z) {
  const g = at(x, 0.26, z, B(w, 0.06, 0.05, X.steel, 0, y, d / 2), B(w, 0.06, 0.05, X.steel, 0, y, -d / 2), B(w - 0.08, 0.02, d - 0.05, X.rubber, 0, y + 0.02, 0));
  for (const s of [-1, 1]) { g.add(lay(Cy(0.05, 0.05, d, X.dull, s * (w / 2 - 0.05), y - d / 2 + 0.01, 0, 12), 'x')); for (const t of [-1, 1]) g.add(B(0.06, y, 0.06, X.steel, s * (w / 2 - 0.3), 0, t * d / 2)); }
  return g;
}
const bottle = (x, y, z, s = 1, m = X.amberB) => { const g = at(x, y, z, L([[0, 0], [0.13, 0], [0.14, 0.03], [0.14, 0.27], [0.11, 0.34], [0.05, 0.38], [0.05, 0.45], [0, 0.45]], m, 0, 0, 0, 16), Cy(0.065, 0.065, 0.08, X.dark, 0, 0.42, 0, 12), Cy(0.142, 0.142, 0.13, X.white, 0, 0.08, 0, 16)); g.scale.setScalar(s); return g; };
const gasCyl = (x, z, m, y = 0.26) => at(x, y, z, L([[0, 0], [0.13, 0], [0.145, 0.03], [0.145, 0.95], [0.12, 1.06], [0.05, 1.13], [0.05, 1.18], [0, 1.18]], m, 0, 0, 0, 16), Cy(0.03, 0.03, 0.1, X.gold, 0, 1.17, 0, 8), lay(Cy(0.02, 0.02, 0.14, X.gold, 0, 1.18, 0, 6), 'x'), ring(0.05, 0.012, X.red, 0, 1.29, 0));
const waferDisc = (r, x, y, z, m = X.si) => Cy(r, r, 0.012, m, x, y, z, 40);
function cassette(x, y, z, r = 0.34) { const g = at(x, y, z, B(r * 2.3, 0.05, 0.62, X.white), B(0.05, r * 1.5, 0.62, X.white, -r * 1.12), B(0.05, r * 1.5, 0.62, X.white, r * 1.12)); for (let k = 0; k < 9; k++) { const w = waferDisc(r, 0, r + 0.05, -0.25 + k * 0.0625); w.position.y = r + 0.06; g.add(lay(w, 'x')); } return g; }
function person(x, z, ry = 0) { // 穿洁净服的人，给个大小参照
  const g = at(x, 0.26, z, L([[0, 0], [0.13, 0], [0.15, 0.3], [0.13, 0.62], [0.07, 0.72], [0, 0.72]], X.white, 0, 0.05, 0, 14), mesh(new THREE.SphereGeometry(0.095, 14, 10), X.white, 0, 0.86, 0), B(0.11, 0.045, 0.03, X.dark, 0, 0.85, 0.085)); g.rotation.y = ry; return g;
}
const add = (g, pick, A, update) => { pick.at = A; pick.update = update; return g; };

/* ---------- 01 硅片：拉单晶 → 切片 → 抛光 ---------- */
export function bWafer(M, pick) {
  const g = hall('01 硅片厂', { h: 4.4 }), spin = [];
  for (let i = 0; i < 2; i++) {
    const x = -4.3 + i * 2.7, z = -3.1, f = at(x, 0.26, z), cut = [Math.PI * 0.32, Math.PI * 1.36]; // 剖开正面，看里面
    f.add(B(1.9, 0.3, 1.8, X.shell, 0, 0, 0, 0.05));
    f.add(L([[0.86, 0], [0.86, 1.0], [0.8, 1.16], [0.45, 1.36], [0.34, 1.42]], X.steel, 0, 0.3, 0, 30, ...cut), L([[0.8, 0], [0.8, 1.0], [0.74, 1.12]], X.dark, 0, 0.3, 0, 30, ...cut));
    f.add(ring(0.86, 0.035, X.steel, 0, 0.34, 0), L([[0.62, 0.12], [0.66, 0.3], [0.66, 0.8]], X.dark, 0, 0.3, 0, 26, ...cut)); // 加热筒
    f.add(L([[0, 0], [0.3, 0.04], [0.46, 0.18], [0.5, 0.3], [0.5, 0.52], [0.46, 0.52], [0.46, 0.3]], X.milk, 0, 0.52, 0), Cy(0.46, 0.46, 0.03, X.hot, 0, 0.86, 0, 30)); // 石英坩埚 + 熔融的硅
    const rod = at(0, 0, 0, L([[0, 0], [0.2, 0.02], [0.2, 0.55 + i * 0.2], [0.12, 0.66 + i * 0.2], [0.025, 0.76 + i * 0.2], [0.02, 0.86 + i * 0.2]], X.si, 0, 0.89, 0), Cy(0.012, 0.012, 1.5, X.steel, 0, 1.75 + i * 0.2, 0, 6), Cy(0.205, 0.205, 0.05, X.warm, 0, 0.885, 0)); // 硅棒
    f.add(rod); spin.push(rod);
    f.add(L([[0.34, 0], [0.34, 1.25], [0.3, 1.32]], X.steel, 0, 1.72, 0, 24, ...cut), flange(0.42, X.steel, 0, 1.7, 0), Cy(0.4, 0.4, 0.12, X.steel, 0, 3.02, 0), B(0.62, 0.34, 0.5, X.white, 0, 3.14, 0, 0.05), Cy(0.13, 0.13, 0.26, X.blue, 0.1, 3.48, 0)); // 上炉室 + 提拉头
    f.add(T([[0.86, 0.6, -0.3], [1.1, 0.7, -0.4], [1.1, 0.1, -0.7]], 0.06, X.steel), T([[-0.84, 0.9, -0.3], [-1.05, 1.1, -0.5], [-1.0, 2.4, -0.7], [-0.36, 2.6, -0.2]], 0.04, X.copper), gauge(0.62, 1.55, 0.42));
    f.add(B(0.12, 3.1, 0.16, X.shell, -0.55, 0.3, -0.75), B(0.12, 3.1, 0.16, X.shell, 0.55, 0.3, -0.75));
    g.add(f);
  }
  g.add(cabinet(0.9, 1.5, 0.5, -0.2, 0.26, -4.3), lamp(-0.2, 1.76, -4.3));
  // 切片：几百根细钢丝同时锯
  const s = at(2.4, 0.26, -3.3, B(2.5, 0.6, 1.7, X.white, 0, 0, 0, 0.05), B(2.52, 0.06, 1.72, X.tan, 0, 0.5, 0), B(2.5, 1.9, 0.12, X.white, 0, 0.6, -0.8), B(0.12, 1.5, 1.5, X.glass, -1.18, 0.6, 0), B(0.12, 1.5, 1.5, X.glass, 1.18, 0.6, 0), B(2.5, 0.16, 1.7, X.white, 0, 2.1, 0, 0.04), lamp(1, 2.26, -0.5));
  const rolls = [-0.6, 0.6].map((x) => { const r = at(x, 0.95, 0, lay(Cy(0.19, 0.19, 1.3, X.dull, 0, -0.65, 0), 'x'), lay(Cy(0.24, 0.24, 0.05, X.dark, 0, -0.02, 0.68), 'x')); s.add(r); return r; });
  for (let k = 0; k < 24; k++) s.add(B(1.2, 0.008, 0.008, X.steel, 0, 1.14, -0.58 + k * 0.05));
  const block = at(0, 1.05, 0); for (let k = 0; k < 20; k++) { const w = Cy(0.32, 0.32, 0.036, X.si, 0, 0, 0, 32); w.position.set(0, 0.36, -0.5 + k * 0.052); block.add(lay(w, 'x')); }
  block.add(B(0.3, 0.12, 1.1, X.wood, 0, 0.66, 0), B(0.4, 0.3, 1.0, X.dull, 0, 0.78, 0)); s.add(block); g.add(s);
  // 抛光 + 成品
  const p = at(4.6, 0.26, -0.6, Cy(0.95, 1.0, 0.7, X.white, 0, 0, 0, 36), Cy(0.9, 0.9, 0.06, X.dark, 0, 0.7, 0, 36)), plate = at(0, 0.77, 0);
  for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4; plate.add(waferDisc(0.27, Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55), ring(0.29, 0.02, X.tan, Math.cos(a) * 0.55, 0.012, Math.sin(a) * 0.55)); }
  p.add(plate, Cy(0.86, 0.86, 0.16, X.steel, 0, 1.35, 0, 36), Cy(0.12, 0.12, 0.5, X.steel, 0, 1.51, 0), B(0.3, 1.9, 0.3, X.white, 0, 0, -1.05), B(0.3, 0.26, 1.2, X.white, 0, 1.9, -0.5)); g.add(p);
  // 门前：一根真样子的硅棒（两头带尖）、一盒硅片、一片放大的硅片
  const ingot = L([[0, -1.95], [0.05, -1.9], [0.5, -1.45], [0.55, -1.38], [0.55, 1.2], [0.5, 1.32], [0.06, 1.85], [0.04, 2.05], [0, 2.05]], X.si, -3.2, 1.0, 3.5, 40); ingot.rotation.z = Math.PI / 2; g.add(ingot);
  for (const x of [-4.2, -2.4]) g.add(B(0.22, 0.42, 0.9, X.wood, x, 0.16, 3.5), B(0.22, 0.2, 0.2, X.wood, x, 0.58, 3.12), B(0.22, 0.2, 0.2, X.wood, x, 0.58, 3.88));
  const big = Cy(1.35, 1.35, 0.05, X.si, 2.9, 0, 3.6, 72); big.position.y = 1.72; big.rotation.x = Math.PI / 2 - 0.12; g.add(big, B(0.9, 0.16, 0.6, X.tan, 2.9, 0.16, 3.6), B(0.5, 0.16, 0.2, X.dark, 2.9, 0.32, 3.62), cassette(0.4, 0.62, 3.6, 0.42), B(1.4, 0.46, 0.8, X.white, 0.4, 0.16, 3.6, 0.04), person(-0.6, -1.2), person(1.0, 0.4, 2.4));
  return add(g, pick, { grow: [-4.3, 1.7, -2.7], saw: [2.4, 1.5, -2.8], polish: [4.6, 1.2, -0.3], show: [-3.2, 1.4, 3.5] }, (t) => { spin.forEach((r, i) => { r.rotation.y = (i ? 1 : -1) * t * 0.3; }); rolls.forEach((r) => { r.rotation.z = t * 0.8; }); plate.rotation.y = t * 0.25; block.position.y = 1.03 + 0.05 * Math.sin(t * 0.3); });
}

/* ---------- 02 掩膜版：电子束写图 → 显影清洗 → 检查 ---------- */
export function bMask(M, pick) {
  const g = hall('02 掩膜版厂');
  const plateM = (s, x, y, z) => { const o = mesh(new THREE.BoxGeometry(s, s * 0.05, s), [X.glass, X.glass, maskMat(), X.shell, X.glass, X.glass], x, y, z); return o; };
  // 电子束写图机：厚石台 + 真空腔 + 高高的镜筒
  const w = at(-3.2, 0.26, -2.9, B(3, 0.35, 2.4, X.dull, 0, 0, 0, 0.04), B(2.3, 0.12, 0.05, X.dark, 0, 1.12, 1.0), B(2.4, 0.2, 2, X.steel, 0, 0.45, 0, 0.04), B(0.2, 0.8, 2, X.steel, -1.1, 0.65), B(0.2, 0.8, 2, X.steel, 1.1, 0.65), B(2.4, 0.8, 0.2, X.steel, 0, 0.65, -0.9), B(2.4, 0.2, 2, X.steel, 0, 1.45, 0, 0.04));
  for (const [x, z] of [[-1.2, -0.9], [1.2, -0.9], [-1.2, 0.9], [1.2, 0.9]]) w.add(Cy(0.14, 0.14, 0.12, X.rubber, x, 0.34, z));
  const stage = at(0, 0.7, 0.1, B(1.5, 0.1, 0.9, X.dark), B(1.0, 0.1, 0.8, X.dull, 0, 0.1), plateM(0.7, 0, 0.23, 0)); w.add(stage);
  w.add(L([[0.55, 0], [0.55, 0.12], [0.36, 0.16], [0.36, 0.5], [0.44, 0.52], [0.44, 0.62], [0.3, 0.66], [0.3, 1.0], [0.38, 1.02], [0.38, 1.12], [0.24, 1.18], [0.24, 1.5], [0.3, 1.52], [0.3, 1.8], [0.2, 1.9], [0, 1.9]], X.steel, 0, 1.65, 0), Cy(0.012, 0.05, 0.62, X.hot, 0, 0.98, 0.1, 10));
  w.add(T([[0.24, 3.4, 0], [0.8, 3.6, -0.3], [1.3, 2.6, -0.8], [1.35, 1.2, -1.0]], 0.05, X.rubber), T([[-0.3, 2.9, 0], [-0.9, 3.1, -0.4], [-1.3, 2.0, -0.9]], 0.05, X.rubber), lay(Cy(0.17, 0.17, 0.5, X.blue, 1.45, 0.75, 0)), gauge(0.7, 1.95, 0.7)); g.add(w);
  g.add(cabinet(1.5, 1.9, 0.6, -0.4, 0.26, -4.2), lamp(0, 2.16, -4.2));
  // 涂胶显影清洗台
  const c = at(2.2, 0.26, -3.2, B(2.2, 0.85, 1.5, X.white, 0, 0, 0, 0.05), B(2.22, 0.06, 1.52, X.tan, 0, 0.76, 0), L([[0.62, 0.32], [0.62, 0.06], [0.5, 0], [0, 0]], X.steel, -0.4, 0.85, 0), B(0.05, 1, 1.5, X.glass, -1.08, 0.85), B(0.05, 1, 1.5, X.glass, 1.08, 0.85), B(2.2, 1, 0.05, X.glass, 0, 0.85, -0.73), B(2.2, 0.12, 1.5, X.white, 0, 1.85, 0)), sp = at(-0.4, 1.1, 0, plateM(0.66, 0, 0, 0), Cy(0.08, 0.08, 0.2, X.dull, 0, -0.22, 0));
  c.add(sp, T([[0.6, 0.85, -0.3], [0.6, 1.55, -0.3], [0.1, 1.6, -0.1], [-0.3, 1.4, 0]], 0.03, X.steel)); for (let k = 0; k < 3; k++) c.add(Cy(0.09, 0.09, 0.34, [X.amberB, X.milk, X.blue][k], 0.45 + k * 0.22, 0.85, 0.4, 14)); g.add(c);
  // 检查机：显微镜头 + 大理石台
  const m = at(4.6, 0.26, -0.9, B(1.7, 0.75, 1.7, X.white, 0, 0, 0, 0.05), B(1.5, 0.16, 1.5, X.dark, 0, 0.75, 0), plateM(0.8, 0, 0.98, 0.1), B(0.3, 1.5, 0.3, X.white, 0, 0.9, -0.65, 0.04), B(0.34, 0.3, 1, X.white, 0, 1.9, -0.25, 0.05)), scope = at(0, 1.2, 0.12, Cy(0.13, 0.13, 0.4, X.dark, 0, 0.3), Cy(0.06, 0.09, 0.2, X.steel, 0, 0.1), Cy(0.03, 0.05, 0.1, X.steel, 0, 0)); m.add(scope); g.add(m, cabinet(0.6, 1.5, 0.5, 4.9, 0.26, -2.6));
  // 装版盒架
  const r = at(0.2, 0.26, -0.7, B(2.2, 0.06, 0.8, X.steel, 0, 0.5), B(2.2, 0.06, 0.8, X.steel, 0, 1.05)); for (const x of [-1.05, 1.05]) for (const z of [-0.35, 0.35]) r.add(B(0.05, 1.1, 0.05, X.steel, x, 0, z)); for (let k = 0; k < 6; k++) r.add(B(0.56, 0.16, 0.56, k % 2 ? X.glass : X.shell, -0.72 + (k % 3) * 0.72, k < 3 ? 0.56 : 1.11, 0, 0.04), plateM(0.42, -0.72 + (k % 3) * 0.72, k < 3 ? 0.76 : 1.31, 0)); g.add(r);
  // 门前：放大的掩膜版，外面一圈是保护膜框
  const big = at(0, 0.16, 3.7, B(3.2, 0.24, 0.9, X.tan, 0, 0, 0, 0.04), B(0.16, 0.5, 0.3, X.dark, -1.1, 0.24), B(0.16, 0.5, 0.3, X.dark, 1.1, 0.24)), pl = at(0, 2.05, 0, mesh(new THREE.BoxGeometry(3, 3, 0.16), [X.glass, X.glass, X.glass, X.glass, maskMat(), X.shell], 0, 0, 0)); for (const [a, b, x, y] of [[2.62, 0.07, 0, 1.28], [2.62, 0.07, 0, -1.28], [0.07, 2.62, 1.28, 0], [0.07, 2.62, -1.28, 0]]) pl.add(mesh(new THREE.BoxGeometry(a, b, 0.2), X.dull, x, y, 0.16));
  pl.rotation.x = -0.12; big.add(pl); g.add(big, person(-0.9, -1.5, 0.4), person(3.0, 0.3, 1.2));
  return add(g, pick, { write: [-3.2, 2.6, -2.6], develop: [1.8, 1.7, -2.9], check: [4.6, 1.7, -0.7], show: [0, 2.6, 3.9] }, (t) => { stage.position.x = 0.22 * Math.sin(t * 0.5); sp.rotation.y = t * 0.8; scope.position.x = 0.2 * Math.sin(t * 0.4); });
}

/* ---------- 03 光刻胶：黄光下配料 → 过滤灌装 → 冷库 ---------- */
export function bResist(M, pick) {
  const g = hall('03 光刻胶工厂');
  for (let k = 0; k < 4; k++) g.add(B(1.8, 0.05, 0.16, X.amberL, -4.2 + k * 2.4, 3.3, -3.2), B(0.02, 0.4, 0.02, X.dull, -4.2 + k * 2.4, 3.35, -3.2)); // 黄光灯
  g.add(B(11.6, 0.2, 0.2, X.shell, 0, 3.7, -3.2), B(11.3, 0.012, 6.6, std(0xf0dcb0), 0, 0.262, -1.55));
  // 配料釜
  for (let i = 0; i < 3; i++) { const x = -4.7 + i * 1.65; g.add(mixer(0.62, 1.35, X.steel, x, -3.5, { leg: 0.5 }), B(0.2, 0.3, 0.04, X.amberL, x, 1.35, -2.88), gauge(x + 0.25, 2.35, -3.1), T([[x, 0.78, -3.5], [x, 0.5, -3.0], [x, 0.5, -2.6]], 0.04, X.steel), valve(x, 0.55, -2.6)); }
  g.add(T([[-4.9, 0.5, -2.6], [-1.2, 0.5, -2.6], [-0.4, 0.5, -2.5], [-0.3, 1.2, -2.5]], 0.045, X.steel), rail(5, 0.6, -3.05, 1.5, -4.55), ladder(1.3, -0.45, 0.26, -4.4));
  // 过滤：比头发细几万倍的孔
  for (let k = 0; k < 3; k++) g.add(at(-0.3 + k * 0.55, 0.26, -2.5, Cy(0.17, 0.17, 0.95, X.steel, 0, 0.55), flange(0.2, X.steel, 0, 1.5, 0), Cy(0.03, 0.03, 0.56, X.dull, 0, 0, 0), T([[0, 1.62, 0], [0.1, 1.85, 0], [0.45, 1.85, 0], [0.55, 1.62, 0]], 0.03, X.steel)));
  // 灌装线
  g.add(conveyor(5.4, 0.5, -1.7, 0.7, -0.4), at(-1.2, 0.26, -0.75, B(0.3, 1.9, 0.3, X.white, 0, 0, -0.3, 0.03), B(1.5, 0.35, 0.5, X.white, 0, 1.55, 0.2, 0.04), Cy(0.03, 0.02, 0.28, X.steel, -0.45, 1.28, 0.35, 8), Cy(0.03, 0.02, 0.28, X.steel, 0, 1.28, 0.35, 8), Cy(0.03, 0.02, 0.28, X.steel, 0.45, 1.28, 0.35, 8)), T([[1.35, 2.1, -2.5], [1.3, 2.3, -1.6], [-0.4, 2.3, -0.8], [-0.8, 2.15, -0.6]], 0.03, X.steel), lamp(-0.5, 2.16, -0.8));
  const row = new THREE.Group(); for (let k = 0; k < 11; k++) row.add(bottle(-4.15 + k * 0.45, 1.0, -0.4, 0.95)); g.add(row);
  // 冷库
  const f = at(4.3, 0.26, -3.2, B(2.5, 0.12, 2.4, X.white), B(2.5, 2.4, 0.12, X.white, 0, 0.1, -1.15), B(0.12, 2.4, 2.4, X.white, -1.2, 0.1), B(0.12, 2.4, 2.4, X.white, 1.2, 0.1), B(2.6, 0.16, 2.5, X.white, 0, 2.5, 0, 0.03), B(1.12, 2.3, 0.05, X.glass, 0.6, 0.12, 1.15), B(0.05, 0.5, 0.08, X.dark, 0.12, 1, 1.2), B(1.6, 0.5, 0.8, X.shell, 0, 2.66, -0.4, 0.04), lay(Cy(0.2, 0.2, 0.03, X.dark, 0.35, 2.8, 0.02), 'x'), lay(Cy(0.2, 0.2, 0.03, X.dark, -0.35, 2.8, 0.02), 'x'));
  for (const y of [0.35, 0.95, 1.55]) { f.add(B(2.1, 0.04, 0.7, X.steel, 0, y, -0.6)); for (let k = 0; k < 6; k++) f.add(bottle(-0.85 + k * 0.34, y + 0.04, -0.6)); } g.add(f);
  // 门前：放大的避光瓶
  const big = bottle(3.3, 0.36, 3.5, 4.6); g.add(big, Cy(0.95, 1, 0.2, X.tan, 3.3, 0.16, 3.5, 36)); const lab = sign('光刻胶 · 避光冷藏', 1.05, 0.3); lab.position.set(3.3, 1.02, 4.175); g.add(lab);
  g.add(at(-3.4, 0.16, 3.6, B(1.5, 0.14, 1.1, X.wood), ...[0, 1, 2, 3, 4, 5].map((k) => B(0.45, 0.45, 0.48, X.white, -0.48 + (k % 3) * 0.48, 0.14, k < 3 ? -0.26 : 0.26, 0.03)), ...[0, 1, 2].map((k) => bottle(-0.48 + k * 0.48, 0.59, 0.26, 0.9))), person(1.7, -0.6, 3), person(-3.4, -1.7, 3));
  return add(g, pick, { mix: [-3.0, 1.9, -2.9], filter: [0.3, 1.6, -2.3], fill: [-1.2, 1.6, -0.3], cold: [4.4, 1.7, -2.4], show: [3.3, 1.9, 3.9] }, (t) => { row.position.x = ((t * 0.22) % 1) * 0.45; });
}

/* ---------- 04 特气：精馏塔 → 储罐 → 钢瓶和管道 ---------- */
export function bGas(M, pick) {
  const g = new THREE.Group(); g.add(B(13, 0.16, 11, std(0xe9e2d5, { roughness: 0.9 }), 0, 0, 0, 0.06), B(12.2, 0.1, 9.6, X.floor, 0, 0.16, -0.2));
  // 精馏塔：越往上越纯
  [[-5, 5.4, 0.42], [-3.7, 6.4, 0.5], [-2.4, 4.8, 0.4]].forEach(([x, h, r], i) => {
    const z = -3.6; g.add(at(x, 0.26, z, L([[r * 1.3, 0], [r * 1.3, 0.1], [r, 0.5], [r, h - 0.3], [r * 0.7, h - 0.06], [0, h]], X.white, 0, 0, 0), ...[0.28, 0.5, 0.72].map((f) => flange(r * 1.16, X.steel, 0, h * f, 0)), T([[0, h, 0], [0.1, h + 0.35, 0], [r + 0.25, h + 0.3, 0.1], [r + 0.28, h * 0.6, 0.12], [r + 0.28, 0.5, 0.15]], 0.06, X.steel), gauge(0, h * 0.4, r + 0.06), ladder(h * 0.92, 0, 0, r + 0.16)));
    for (const f of [0.42, 0.8]) { const p = at(x, 0.26 + h * f, z, Cy(r + 0.42, r + 0.42, 0.05, X.dull, 0, 0, 0, 28), ring(r + 0.4, 0.014, X.tan, 0, 0.24, 0), ring(r + 0.4, 0.014, X.tan, 0, 0.46, 0)); for (let k = 0; k < 10; k++) p.add(B(0.02, 0.46, 0.02, X.tan, Math.cos(k * 0.628) * (r + 0.4), 0, Math.sin(k * 0.628) * (r + 0.4))); g.add(p); }
  });
  // 球罐
  for (const x of [0.6, 3.9]) { const s = at(x, 0.26, -3.3, mesh(new THREE.SphereGeometry(1.25, 36, 24), X.white, 0, 1.95, 0), ring(1.26, 0.04, X.tan, 0, 1.95, 0), Cy(0.3, 0.3, 0.08, X.steel, 0, 3.17, 0), rail(0.9, 0.7, 0, 3.2, 0), T([[0, 0.72, 0], [0, 0.4, 0], [0, 0.35, 0.8], [0, 0.35, 1.5]], 0.07, X.steel), valve(0, 0.42, 1.2)); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2; s.add(Cy(0.055, 0.055, 1.85, X.dull, Math.cos(a) * 1.18, 0, Math.sin(a) * 1.18, 8), Cy(0.12, 0.12, 0.04, X.dull, Math.cos(a) * 1.18, 0, Math.sin(a) * 1.18, 8)); }
    for (let k = 0; k < 13; k++) { const a = 0.5 + k * 0.12; s.add(B(0.36, 0.03, 0.14, X.tan, Math.cos(a) * 1.5, k * 0.24, Math.sin(a) * 1.5)); } g.add(s); }
  // 卧式液体储罐
  const horiz = L([[0, -1.7], [0.3, -1.66], [0.5, -1.5], [0.55, -1.35], [0.55, 1.35], [0.5, 1.5], [0.3, 1.66], [0, 1.7]], X.steel, -3.3, 1.25, 0.2); horiz.rotation.z = Math.PI / 2; g.add(horiz); for (const x of [-4.3, -2.3]) g.add(B(0.2, 0.55, 0.95, X.shell, x, 0.26, 0.2)); g.add(gauge(-3.3, 2.05, 0.2), valve(-2.7, 1.9, 0.2), T([[-1.7, 1.25, 0.2], [-1.2, 1.25, 0.2], [-1.2, 0.5, 0.6]], 0.06, X.steel));
  // 充瓶间：一排钢瓶接在汇流排上
  const r = at(1.6, 0.26, 1.7, B(4.4, 0.1, 1.2, X.shell), B(4.4, 2.0, 0.08, X.white, 0, 0, -0.55), B(4.6, 0.1, 1.5, X.tan, 0, 2.2, 0), ...[-2.2, 2.2].map((x) => B(0.1, 2.2, 0.1, X.shell, x, 0, 0.55)), lay(Cy(0.045, 0.045, 4, X.steel, 0, -0.4, -0.42, 10)));
  r.children[r.children.length - 1].position.y = 1.72; for (let k = 0; k < 9; k++) { const x = -1.8 + k * 0.45; r.add(gasCyl(x, -0.1, [X.tan, X.blue, X.green][k % 3], 0.1), T([[x, 1.4, -0.1], [x + 0.08, 1.6, -0.2], [x, 1.72, -0.42]], 0.015, X.copper, 10)); } r.add(B(4.2, 0.05, 0.03, X.steel, 0, 0.8, 0.08)); g.add(r);
  g.add(at(5.1, 0.26, 0.2, cabinet(0.9, 1.7, 0.7, 0, 0, 0)), lamp(5.1, 1.96, 0.2), T([[-2.4, 0.6, -2.6], [0.6, 0.62, -1.9], [3.9, 0.62, -1.9], [5.6, 0.62, -1.6]], 0.07, X.steel), T([[-2.4, 0.8, -2.5], [0.6, 0.8, -1.75], [3.9, 0.8, -1.75], [5.6, 0.8, -1.4]], 0.05, X.copper));
  // 门前：三种钢瓶放大
  [[-4.6, X.tan], [-3.7, X.blue], [-2.8, X.green]].forEach(([x, m]) => { const c = gasCyl(0, 0, m, 0); c.scale.setScalar(2); c.position.set(x, 0.3, 3.6); g.add(c); }); g.add(B(3.4, 0.14, 1.1, X.shell, -3.7, 0.16, 3.6, 0.04)); const s = sign('04 特气储罐区', 3.4, 0.6); s.position.set(1.6, 2.95, 1.75); g.add(s, B(3.5, 0.7, 0.06, X.white, 1.6, 2.6, 1.7), person(-0.8, 2.3), person(3.9, 3.2, 0.4));
  return add(g, pick, { tower: [-3.7, 4.2, -3.0], sphere: [0.6, 2.6, -2.1], bottle: [1.6, 1.4, 2.1], show: [-3.7, 1.8, 3.8] }, null);
}

/* ---------- 05 湿化学品：提纯 → 灌装 → 罐区 ---------- */
export function bWet(M, pick) {
  const g = hall('05 湿化学品厂');
  // 提纯：玻璃精馏塔 + 离子交换柱
  for (let i = 0; i < 2; i++) { const x = -4.7 + i * 1.5; g.add(at(x, 0.26, -3.8, B(1.1, 0.12, 1, X.dull), Cy(0.3, 0.3, 0.6, X.white, 0, 0.12), Cy(0.24, 0.24, 2.3, X.glass, 0, 0.75), ...[0, 1, 2, 3, 4, 5, 6].map((k) => Cy(0.22, 0.22, 0.05, X.milk, 0, 0.95 + k * 0.3)), flange(0.3, X.white, 0, 0.7, 0), flange(0.3, X.white, 0, 3.05, 0), T([[0, 3.2, 0], [0.1, 3.45, 0], [0.55, 3.4, 0], [0.55, 0.5, 0]], 0.04, X.glass), B(0.05, 3.1, 0.05, X.steel, -0.5, 0.12, -0.45), B(0.05, 3.1, 0.05, X.steel, 0.5, 0.12, -0.45), B(1, 0.05, 0.05, X.steel, 0, 2, -0.45))); }
  for (let i = 0; i < 3; i++) g.add(tank(0.36, 1.6, X.milk, -1.7 + i * 0.95, -3.8, { leg: 0.4, band: X.blue }), T([[-1.7 + i * 0.95, 2.45, -3.8], [-1.5 + i * 0.95, 2.7, -3.8], [-0.95 + i * 0.95, 2.7, -3.8], [-0.75 + i * 0.95, 2.45, -3.8]], 0.035, X.milk)); g.add(cabinet(0.9, 1.6, 0.5, 1.7, 0.26, -4.3), lamp(1.7, 1.86, -4.3));
  // 灌装线：蓝桶 + 机械臂
  g.add(conveyor(6, 0.75, -2.3, 0.35, -1.0)); const drums = new THREE.Group(); const drum = (x, y, z, m = X.blue) => at(x, y, z, L([[0, 0], [0.25, 0], [0.26, 0.03], [0.26, 0.24], [0.275, 0.26], [0.26, 0.28], [0.26, 0.48], [0.275, 0.5], [0.26, 0.52], [0.26, 0.74], [0.24, 0.77], [0, 0.77]], m, 0, 0, 0, 24), Cy(0.04, 0.04, 0.05, X.white, 0.12, 0.76, 0, 10), Cy(0.03, 0.03, 0.04, X.white, -0.12, 0.76, 0, 10)); for (let k = 0; k < 7; k++) drums.add(drum(-5.0 + k * 0.8, 0.64, -1.0)); g.add(drums);
  g.add(at(-2.2, 0.26, -1.8, B(0.35, 2.2, 0.35, X.white, 0, 0, 0, 0.04), B(0.3, 0.26, 1.15, X.white, 0, 2, 0.45, 0.05), Cy(0.04, 0.03, 0.55, X.steel, 0.1, 1.45, 0.8, 10), T([[0.1, 2.2, 0.8], [0.2, 2.6, 0.4], [0.3, 2.5, -0.4], [0.3, 1.0, -0.6]], 0.035, X.milk)));
  // 罐区：围堰里六个大罐
  const bund = at(4.0, 0.26, -2.1); for (const [w, d, x, z] of [[3.3, 0.12, 0, 2.3], [3.3, 0.12, 0, -2.3], [0.12, 4.6, -1.62, 0], [0.12, 4.6, 1.62, 0]]) bund.add(B(w, 0.4, d, X.shell, x, 0, z), B(w + 0.04, 0.05, d + 0.04, X.tan, x, 0.4, z)); for (let i = 0; i < 6; i++) bund.add(tank(0.6, 2.1, X.milk, i % 2 ? 0.75 : -0.75, -1.5 + Math.floor(i / 2) * 1.5, { y: 0, leg: 0.2 })); bund.add(rail(0.4, 4.2, 0, 2.35, 0), T([[-1.7, 0.7, 1.9], [0, 0.65, 2.0], [1.4, 0.65, 2.0]], 0.06, X.milk)); g.add(bund);
  // 门前：吨桶（白色塑料桶套着铁笼）
  for (let i = 0; i < 3; i++) { const x = -4.4 + i * 1.6, c = at(x, 0.16, 3.6, B(1.2, 0.16, 1.2, X.wood), B(1.08, 1.05, 1.08, new THREE.MeshStandardMaterial({ color: 0xf2f3ef, roughness: 0.3, transparent: true, opacity: 0.72 }), 0, 0.18, 0, 0.1), B(0.98, 0.7, 0.98, std(0xdfe8ea), 0, 0.22, 0), Cy(0.13, 0.13, 0.07, X.red, 0, 1.22, 0), B(0.42, 0.3, 0.02, X.white, 0, 0.65, 0.6)); for (let k = 0; k < 6; k++) { const o = -0.57 + k * 0.228; c.add(B(0.025, 1.08, 0.025, X.dull, o, 0.16, 0.58), B(0.025, 1.08, 0.025, X.dull, o, 0.16, -0.58), B(0.025, 1.08, 0.025, X.dull, 0.58, 0.16, o), B(0.025, 1.08, 0.025, X.dull, -0.58, 0.16, o)); } for (const y of [0.45, 0.85, 1.22]) c.add(B(1.18, 0.025, 0.025, X.dull, 0, y, 0.58), B(1.18, 0.025, 0.025, X.dull, 0, y, -0.58), B(0.025, 0.025, 1.18, X.dull, 0.58, y, 0), B(0.025, 0.025, 1.18, X.dull, -0.58, y, 0)); g.add(c); }
  g.add(...[0, 1, 2, 3, 4].map((k) => drum(1.4 + (k % 3) * 0.62, 0.16, k < 3 ? 3.4 : 4.0)), person(0.8, 0.2, 2.6), person(-4.6, 0.6));
  return add(g, pick, { pure: [-4.0, 2.3, -3.4], fill: [-2.2, 1.6, -0.8], tank: [3.6, 2.2, -1.2], show: [-2.8, 1.2, 3.9] }, (t) => { drums.position.x = ((t * 0.16) % 1) * 0.8; });
}

/* ---------- 06 抛光材料：配抛光液 → 做抛光垫 → 演示怎么磨 ---------- */
export function bCmp(M, pick) {
  const g = hall('06 抛光材料厂');
  for (let i = 0; i < 3; i++) g.add(mixer(0.6, 1.4, i === 1 ? X.steel : X.milk, -4.8 + i * 1.55, -3.8, { leg: 0.45 }));
  g.add(at(-3.2, 0.26, -2.5, L([[0.09, 0], [0.09, 0.2], [0.5, 0.75], [0.5, 1.15]], X.steel, 0, 0.7, 0), B(0.05, 0.9, 0.05, X.dull, -0.4, 0, 0), B(0.05, 0.9, 0.05, X.dull, 0.4, 0, 0), Cy(0.46, 0.46, 0.08, X.white, 0, 1.68, 0)), T([[-4.8, 0.68, -3.8], [-4.8, 0.45, -3.0], [-1.6, 0.45, -3.0], [-0.9, 0.45, -3.2]], 0.05, X.milk), cabinet(0.8, 1.6, 0.5, -0.6, 0.26, -4.3));
  // 给抛光垫刻沟槽
  const pad = (r, h, x, y, z) => mesh(new THREE.CylinderGeometry(r, r, h, 56), [X.shell, padMat(), X.dark], x, y, z);
  const m = at(2.0, 0.26, -3.2, B(2.7, 0.7, 2.2, X.white, 0, 0, 0, 0.05), B(2.72, 0.06, 2.22, X.tan, 0, 0.6, 0), Cy(1.0, 1.0, 0.1, X.dull, 0, 0.7, 0, 40), pad(0.95, 0.06, 0, 0.84, 0), B(0.18, 1.3, 0.3, X.white, -1.22, 0.7), B(0.18, 1.3, 0.3, X.white, 1.22, 0.7), B(2.7, 0.3, 0.34, X.white, 0, 1.9, 0, 0.04), lamp(1.2, 2.2, 0)), tool = at(0.4, 1.0, 0.05, B(0.34, 0.5, 0.42, X.dull, 0, 0.7), Cy(0.09, 0.09, 0.4, X.steel, 0, 0.35), Cy(0.05, 0.01, 0.42, X.gold, 0, -0.08, 0, 10)); m.add(tool); g.add(m);
  for (let k = 0; k < 7; k++) g.add(pad(0.72, 0.07, 4.8, 0.5 + k * 0.11, -3.6)); g.add(B(1.6, 0.2, 1.6, X.wood, 4.8, 0.26, -3.6));
  // 抛光液桶
  for (let i = 0; i < 6; i++) g.add(at(3.6 + (i % 3) * 0.7, 0.26, -1.3 + Math.floor(i / 3) * 0.7, L([[0, 0], [0.27, 0], [0.28, 0.04], [0.28, 0.7], [0.24, 0.78], [0, 0.78]], X.milk, 0, 0, 0), ring(0.285, 0.018, X.tan, 0, 0.55, 0), Cy(0.07, 0.07, 0.06, X.red, 0.1, 0.77, 0, 12)));
  // 演示：垫子转、晶圆压上去转、抛光液滴下来
  const d = at(-1.3, 0.16, 2.5, Cy(1.75, 1.85, 0.55, X.white, 0, 0, 0, 48), Cy(1.7, 1.7, 0.08, X.dull, 0, 0.55, 0, 48)), turn = at(0, 0.66, 0, pad(1.62, 0.08, 0, 0, 0)), head = at(0.72, 0.72, 0.25, Cy(0.56, 0.56, 0.05, X.si, 0, 0, 0, 36), L([[0.6, 0], [0.6, 0.2], [0.5, 0.3], [0.2, 0.34], [0.2, 0.5], [0, 0.5]], X.steel, 0, 0.03, 0), Cy(0.09, 0.09, 0.8, X.steel, 0, 0.5, 0)); for (let k = 0; k < 6; k++) head.add(Cy(0.035, 0.035, 0.05, X.dark, Math.cos(k * 1.047) * 0.45, 0.32, Math.sin(k * 1.047) * 0.45, 8));
  const cond = at(-0.85, 0.72, 0.5, Cy(0.24, 0.24, 0.07, X.gold, 0, 0, 0), Cy(0.16, 0.16, 0.16, X.dull, 0, 0.07, 0)); d.add(turn, head, cond, B(0.4, 1.9, 0.4, X.white, 2.05, 0, -0.6, 0.04), B(1.75, 0.3, 0.4, X.white, 1.35, 1.75, -0.2, 0.05), B(0.3, 0.24, 0.8, X.white, 0.72, 1.76, 0.1, 0.04), T([[-0.2, 0, -1.9], [-0.2, 1.05, -1.7], [-0.15, 1.1, -0.7], [-0.1, 0.98, -0.2]], 0.045, X.milk), Cy(0.018, 0.018, 0.24, X.milk, -0.1, 0.72, -0.18, 6), T([[-0.85, 0.95, 0.5], [-1.3, 1.05, 0.8], [-1.75, 0.95, 1.0], [-1.85, 0.2, 1.05]], 0.06, X.steel)); g.add(d, person(-4.4, 0.9, 1.4), person(0.6, -1.2, 2.8));
  return add(g, pick, { slurry: [-3.2, 1.9, -3.2], groove: [2.0, 1.5, -2.8], polish: [-0.6, 1.5, 2.8], show: [4.2, 1.1, -1.0] }, (t) => { turn.rotation.y = t * 0.35; head.rotation.y = t * 0.45; tool.position.x = 0.45 + 0.4 * Math.sin(t * 0.3); });
}

/* ---------- 07 靶材：熔炼 → 压实 → 车削 → 贴背板 ---------- */
export function bTarget(M, pick) {
  const g = hall('07 靶材厂');
  // 真空熔炼炉，倾倒金属液
  const f = at(-4.2, 0.26, -3.3, B(2.6, 0.2, 2.2, X.dull), L([[1.05, 0], [1.05, 1.5], [0.95, 1.75], [0.5, 2.0], [0, 2.05]], X.steel, 0, 0.2, 0, 32, Math.PI * 0.32, Math.PI * 1.36), L([[0.98, 0], [0.98, 1.5], [0.88, 1.7]], X.dark, 0, 0.2, 0, 32, Math.PI * 0.32, Math.PI * 1.36), ring(1.05, 0.04, X.steel, 0, 0.24, 0), lay(Cy(0.2, 0.2, 0.5, X.blue, -1.2, 0.7, 0)), T([[-1.0, 1.4, -0.3], [-1.5, 1.6, -0.5], [-1.5, 0.3, -0.7]], 0.09, X.steel), gauge(0.5, 2.2, 0.3));
  const pot = at(-0.1, 1.35, 0.1, L([[0, 0], [0.32, 0.02], [0.4, 0.1], [0.42, 0.6], [0.34, 0.6], [0.32, 0.14], [0, 0.1]], X.milk, 0, -0.3, 0), Cy(0.35, 0.35, 0.04, X.hot, 0, 0.12, 0), ...[0, 1, 2, 3].map((k) => ring(0.47, 0.028, X.copper, 0, -0.18 + k * 0.13, 0))); pot.rotation.z = -0.45; f.add(pot, T([[0.36, 1.35, 0.1], [0.5, 1.2, 0.1], [0.53, 0.8, 0.1], [0.53, 0.5, 0.1]], 0.03, X.hot, 14), L([[0.3, 0], [0.32, 0.4], [0.26, 0.4], [0.25, 0.1], [0, 0.1]], X.dark, 0.53, 0.22, 0.1), Cy(0.25, 0.25, 0.05, X.warm, 0.53, 0.45, 0.1)); g.add(f);
  // 热压机
  const p = at(-1.0, 0.26, -3.4, B(1.9, 0.5, 1.5, X.white, 0, 0, 0, 0.05), B(1.9, 0.5, 1.5, X.white, 0, 2.5, 0, 0.05), Cy(0.36, 0.36, 0.35, X.warm, 0, 0.75, 0), Cy(0.5, 0.5, 0.25, X.dull, 0, 0.5, 0), Cy(0.24, 0.24, 1.1, X.steel, 0, 1.4, 0), Cy(0.44, 0.44, 0.24, X.dull, 0, 1.12, 0)); for (const [x, z] of [[-0.75, -0.55], [0.75, -0.55], [-0.75, 0.55], [0.75, 0.55]]) p.add(Cy(0.09, 0.09, 2.1, X.steel, x, 0.45, z, 14), Cy(0.15, 0.15, 0.1, X.dark, x, 3.0, z, 6)); g.add(p, cabinet(0.7, 1.6, 0.5, 0.6, 0.26, -4.2));
  // 车床：把靶面车到像镜子
  const l = at(3.3, 0.26, -3.0, B(3.4, 0.7, 1.3, X.white, 0, 0, 0, 0.05), B(3.42, 0.06, 1.32, X.tan, 0, 0.6, 0), B(0.8, 1.0, 1.1, X.white, -1.2, 0.7, 0, 0.06), B(2.4, 0.08, 0.12, X.steel, 0.4, 0.72, 0.3), B(2.4, 0.08, 0.12, X.steel, 0.4, 0.72, -0.3), B(3.4, 1.1, 0.05, X.glass, 0, 0.7, -0.62), lamp(-1.2, 1.7, -0.3)), work = at(-0.72, 1.35, 0, lay(Cy(0.3, 0.3, 0.16, X.dull, 0, -0.08, 0)), at(0.14, 0, 0, lay(Cy(0.52, 0.52, 0.12, X.copper, 0, -0.06, 0, 48)), ...[0.14, 0.26, 0.38, 0.48].map((r) => { const o = ring(r, 0.005, X.gold, 0.062, 0, 0, false); o.rotation.y = Math.PI / 2; return o; }))), knife = at(-0.1, 0.8, 0.25, B(0.5, 0.2, 0.6, X.dull), B(0.3, 0.3, 0.3, X.dull, 0, 0.2), B(0.5, 0.06, 0.06, X.gold, -0.2, 0.52, -0.1)); l.add(work, knife); g.add(l);
  // 贴背板 + 成品架
  const target = (m, x, y, z, s = 1) => { const o = at(x, y, z, lay(Cy(1.0, 1.0, 0.12, X.dull, 0, -0.06, 0, 48), 'x'), lay(Cy(0.84, 0.84, 0.12, m, 0, 0, 0, 48), 'x')); o.children[1].position.set(0, 0, 0.12); o.children[0].position.set(0, 0, 0); for (let k = 0; k < 12; k++) o.add(lay(Cy(0.035, 0.035, 0.14, X.dark, Math.cos(k * 0.5236) * 0.92, Math.sin(k * 0.5236) * 0.92, 0, 8), 'x')); for (let k = 0; k < 12; k++) { const c = o.children[2 + k]; c.position.set(Math.cos(k * 0.5236) * 0.92, Math.sin(k * 0.5236) * 0.92, 0); } for (const r of [0.3, 0.58]) o.add(ring(r, 0.006, X.shell, 0, 0, 0.182, false)); o.scale.setScalar(s); return o; };
  g.add(B(3, 0.5, 0.9, X.white, -3.2, 0.26, -0.4, 0.04)); [X.copper, X.steel, X.gold].forEach((m, i) => { const t = target(m, -4.2 + i, 0.86, -0.4, 0.42); t.rotation.x = -Math.PI / 2; g.add(t); });
  // 门前：铝、铜、钽三块放大的靶
  [[X.steel, '铝 Al'], [X.copper, '铜 Cu'], [X.dull, '钽 Ta']].forEach(([m, n], i) => { const x = -2.9 + i * 2.9, t = target(m, x, 1.55, 3.6, 1.12); t.rotation.x = -0.14; const s = sign(n, 0.9, 0.3); s.position.set(x, 0.38, 4.16); g.add(t, B(1.5, 0.34, 0.9, X.wood, x, 0.16, 3.7, 0.03), s); }); g.add(person(1.4, -0.9, 0.5), person(-1.4, -1.5, 3));
  return add(g, pick, { melt: [-4.0, 1.9, -2.8], press: [-1.0, 1.7, -2.8], lathe: [2.9, 1.8, -2.7], show: [0, 2.0, 3.9] }, (t) => { work.rotation.x = t * 0.9; knife.position.z = 0.35 + 0.18 * Math.sin(t * 0.3); });
}

/* ---------- 08 封装材料：拉金线、做基板、压塑封料 ---------- */
export function bPack(M, pick) {
  const g = hall('08 封装材料园');
  const spool = (r, w, m, x, y, z) => at(x, y, z, lay(Cy(r * 0.72, r * 0.72, w, m, 0, 0, 0, 32), 'x'), ...[-1, 1].map((s) => { const o = lay(Cy(r, r, w * 0.12, X.shell, 0, 0, 0, 36), 'x'); o.position.z = s * w * 0.55; return o; }), (() => { const o = lay(Cy(r * 0.26, r * 0.26, w * 1.4, X.dark, 0, 0, 0, 16), 'x'); o.position.y = 0; return o; })());
  // 拉丝机：一级级拉细
  const d = at(-3.6, 0.26, -3.5, B(4, 0.65, 1.3, X.white, 0, 0, 0, 0.05), B(4.02, 0.06, 1.32, X.tan, 0, 0.55, 0), B(4, 1.4, 0.1, X.white, 0, 0.65, -0.58), lamp(1.7, 2.05, -0.5)), reels = [];
  [0.42, 0.34, 0.28, 0.22].forEach((r, i) => { const s = spool(r, 0.3, X.gold, -1.5 + i, 1.15, -0.2); [0, 1].forEach((k) => s.add(B(r * 1.2, 0.03, 0.02, X.dull, 0, -0.015, 0.2).rotateZ(k * Math.PI / 2))); d.add(s); reels.push(s); if (i < 3) d.add(at(-1 + i, 1.05, -0.2, B(0.16, 0.24, 0.24, X.dark), Cy(0.02, 0.02, 0.02, X.gold, 0, 0.12, 0.13)), T([[-1.5 + i + r * 0.6, 1.3, -0.2], [-1 + i, 1.16, -0.2], [-0.5 + i - 0.2, 1.25, -0.2]], 0.022 - i * 0.005, X.gold, 8)); }); g.add(d);
  // 基板线：一层层压、镀、打孔
  const plate = (w, d2, x, y, z) => mesh(new THREE.BoxGeometry(w, 0.035, d2), [X.gold, X.gold, boardMat(), X.shell, X.gold, X.gold], x, y, z);
  g.add(conveyor(6.2, 1.0, 1.9, 0.7, -2.9)); const boards = new THREE.Group(); for (let k = 0; k < 5; k++) boards.add(plate(0.95, 0.76, -0.9 + k * 1.3, 1.02, -2.9)); g.add(boards);
  for (const [x, m] of [[1.0, 0], [3.4, 1]]) g.add(at(x, 0.26, -2.9, B(0.24, 1.9, 1.5, X.white, -0.6, 0, 0, 0.03), B(0.24, 1.9, 1.5, X.white, 0.6, 0, 0, 0.03), B(1.45, 0.4, 1.5, X.white, 0, 1.7, 0, 0.05), B(0.95, 0.7, 0.03, X.glass, 0, 1.0, 0.72), ...(m ? [0, 1, 2, 3, 4].map((k) => Cy(0.03, 0.012, 0.5, X.steel, -0.3 + k * 0.15, 1.2, 0, 8)) : [B(0.9, 0.3, 1.1, X.warm, 0, 1.4, 0)]), lamp(0.4, 2.1, 0)));
  // 塑封料：料斗 + 饼料
  g.add(at(-3.9, 0.26, -0.7, B(1.2, 0.7, 1.0, X.white, 0, 0, 0, 0.04), L([[0.1, 0], [0.12, 0.2], [0.5, 0.7], [0.5, 0.95]], X.steel, 0, 0.7, 0), Cy(0.44, 0.44, 0.06, X.dark, 0, 1.55, 0)), B(1.7, 0.5, 0.9, X.white, -2.0, 0.26, -0.7, 0.04), B(1.5, 0.05, 0.7, X.steel, -2.0, 0.76, -0.7)); for (let k = 0; k < 18; k++) g.add(Cy(0.085, 0.085, 0.13, X.dark, -2.6 + (k % 6) * 0.24, 0.81, -0.94 + Math.floor(k / 6) * 0.24, 14));
  // 引线框架卷
  g.add(at(4.6, 0.26, -0.4, B(1.4, 0.2, 0.9, X.wood), spool(0.62, 0.4, X.copper, 0, 0.85, 0)));
  // 门前：放大的金线轴、基板、塑封料饼
  const s = spool(1.0, 1.1, X.gold, -3.4, 1.42, 3.6); s.rotation.y = 0.5; g.add(s, B(1.9, 0.3, 1.5, X.wood, -3.4, 0.16, 3.6, 0.03)); for (let k = 0; k < 14; k++) { const r = ring(0.735, 0.03, X.gold, 0, 0, -0.45 + k * 0.069, false); s.add(r); }
  const b = at(0.4, 0.16, 3.7, B(2.7, 0.34, 1.1, X.tan, 0, 0, 0, 0.04), mesh(new THREE.BoxGeometry(2.5, 1.9, 0.09), [X.gold, X.gold, X.gold, X.gold, boardMat(), X.shell], 0, 1.3, 0)); b.children[1].rotation.x = -0.2; g.add(b); for (let k = 0; k < 3; k++) g.add(Cy(0.34, 0.34, 0.5, X.dark, 3.2 + (k % 2) * 0.75, 0.16, 3.4 + (k > 1 ? 0.75 : 0), 28)); g.add(person(0.4, -0.8, 0.6), person(-4.7, 0.9, 2.5));
  return add(g, pick, { wire: [-3.6, 1.6, -3.4], board: [2.2, 1.3, -2.7], emc: [-2.2, 1.1, -0.6], show: [-1.4, 1.7, 3.9] }, (t) => { reels.forEach((r, i) => { r.rotation.z = -t * (0.3 + i * 0.12); }); boards.position.x = ((t * 0.16) % 1) * 1.3; });
}
