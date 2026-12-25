// 设备园区的公用零件：材质、圆角盒子、管子、屏幕、灯塔、晶圆盒、装载口
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const COLORS = {
  tan: 0xB09673,
  tanLight: 0xd9cbb5,
  red: 0xB22E29,
  dark: 0x313131,
  gray: 0xE0E0E0,
};

/* ---------- 材质 ---------- */
export const M = {
  body: new THREE.MeshStandardMaterial({ color: 0xf4f3f0, roughness: 0.38, metalness: 0.05 }),
  panel: new THREE.MeshStandardMaterial({ color: 0xe3dfd8, roughness: 0.45, metalness: 0.05 }),
  tan: new THREE.MeshStandardMaterial({ color: COLORS.tan, roughness: 0.35, metalness: 0.35 }),
  tanMatte: new THREE.MeshStandardMaterial({ color: 0xc9b597, roughness: 0.6 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.5, metalness: 0.3 }),
  midGray: new THREE.MeshStandardMaterial({ color: 0x8d8f92, roughness: 0.45, metalness: 0.4 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xc4c8cc, roughness: 0.22, metalness: 0.85 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.12, metalness: 0.95 }),
  granite: new THREE.MeshStandardMaterial({ color: 0x4d4f52, roughness: 0.75, metalness: 0.1 }),
  red: new THREE.MeshStandardMaterial({ color: COLORS.red, roughness: 0.4, emissive: COLORS.red, emissiveIntensity: 0.6 }),
  green: new THREE.MeshStandardMaterial({ color: 0x6aa877, emissive: 0x6aa877, emissiveIntensity: 0.9 }),
  amber: new THREE.MeshStandardMaterial({ color: 0xe0b35c, emissive: 0xe0b35c, emissiveIntensity: 0.7 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xe8f0f3, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }),
  lensGlass: new THREE.MeshPhysicalMaterial({ color: 0xbfd8e6, roughness: 0.02, transparent: true, opacity: 0.55 }),
  silicon: new THREE.MeshStandardMaterial({ color: 0x9da2a8, roughness: 0.15, metalness: 0.8 }),
  resist: new THREE.MeshStandardMaterial({ color: 0xd9b77e, roughness: 0.25, metalness: 0.2 }),
  foup: new THREE.MeshPhysicalMaterial({ color: 0xece7de, roughness: 0.3, transparent: true, opacity: 0.94 }),
  glassPanel: new THREE.MeshPhysicalMaterial({ color: 0xeef2f3, roughness: 0.1, transparent: true, opacity: 0.32, depthWrite: false }),
};

/* ---------- 基础形状 ---------- */
export function rbox(w, h, d, mat, x = 0, y = 0, z = 0, r) {
  const rad = r ?? Math.min(0.06, w / 4, h / 4, d / 4);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, rad), mat);
  m.position.set(x, y, z);
  return m;
}
export function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
export function cyl(rt, rb, h, mat, seg = 32, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  return m;
}
export function tube(points, r, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 40, r, 10, false), mat);
}

// 设备上的小屏幕（操作界面）
let screenTex = null;
export function screen(w, h) {
  if (!screenTex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#2f3134'; g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#B09673'; g.fillRect(0, 0, 256, 22);
    g.fillStyle = '#e9e2d4';
    for (let i = 0; i < 5; i++) g.fillRect(14, 36 + i * 22, 70 + ((i * 37) % 90), 8);
    g.strokeStyle = '#B09673'; g.lineWidth = 3; g.beginPath();
    for (let x = 0; x < 90; x += 6) g.lineTo(150 + x, 120 - Math.sin(x / 12) * 30 - x * 0.3);
    g.stroke();
    g.fillStyle = '#6aa877'; g.beginPath(); g.arc(236, 11, 5, 0, 7); g.fill();
    screenTex = new THREE.CanvasTexture(c);
    screenTex.colorSpace = THREE.SRGBColorSpace;
  }
  const g = new THREE.Group();
  g.add(rbox(w + 0.05, h + 0.05, 0.04, M.dark, 0, 0, 0, 0.015));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  s.position.z = 0.021;
  g.add(s);
  return g;
}

// 状态灯塔：绿/黄/红
export function lightTower(h = 0.45) {
  const g = new THREE.Group();
  g.add(cyl(0.018, 0.018, h, M.steel, 10, 0, h / 2, 0));
  const mats = [M.green, M.amber, M.red];
  mats.forEach((m, i) => g.add(cyl(0.04, 0.04, 0.07, i === 0 ? m : new THREE.MeshStandardMaterial({ color: m.color, roughness: 0.4, transparent: true, opacity: 0.55 }), 16, 0, h + 0.04 + i * 0.075, 0)));
  g.add(cyl(0.042, 0.042, 0.012, M.dark, 16, 0, h + 0.27, 0));
  return g;
}

// 一排散热格栅
export function vents(w, h, n, mat = M.midGray) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) g.add(box(w, 0.012, 0.012, mat, 0, -h / 2 + (i + 0.5) * (h / n), 0));
  return g;
}

// 门板：在外壳上贴一块略凸出的板，造出“分缝”的效果
export function doorPanel(w, h, x, y, z, mat = M.panel) {
  const g = new THREE.Group();
  g.add(rbox(w, h, 0.03, mat, x, y, z, 0.012));
  g.add(box(0.012, h * 0.35, 0.03, M.steel, x + w / 2 - 0.08, y, z + 0.02));
  return g;
}

export function tag(obj, info) {
  obj.userData = { ...obj.userData, ...info };
  return obj;
}

// 设备脚下的一圈柔和暗影，让设备“站”在地上
let contactTex = null;
export function contactShadow(group) {
  if (!contactTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 18, 64, 64, 64);
    grd.addColorStop(0, 'rgba(40,36,30,0.32)');
    grd.addColorStop(0.6, 'rgba(40,36,30,0.16)');
    grd.addColorStop(1, 'rgba(40,36,30,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    contactTex = new THREE.CanvasTexture(c);
  }
  group.updateWorldMatrix(true, true);
  const b = new THREE.Box3();
  group.traverse((o) => { if (o.isMesh && o.geometry.type !== 'PlaneGeometry') b.expandByObject(o); });
  const size = b.getSize(new THREE.Vector3()), ctr = b.getCenter(new THREE.Vector3());
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 1.25, size.z * 1.25), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(ctr.x, 0.03, ctr.z);
  return m;
}

/* ---------- 晶圆盒 FOUP ---------- */
export function makeFoup() {
  const g = new THREE.Group();
  g.add(rbox(0.4, 0.33, 0.4, M.foup, 0, 0.17, 0, 0.05));
  g.add(rbox(0.36, 0.28, 0.02, M.tanMatte, 0, 0.17, 0.2, 0.01));
  g.add(rbox(0.26, 0.04, 0.16, M.dark, 0, 0.36, 0, 0.015));
  return g;
}

/* ---------- 铭牌：设备上的小金属牌 ---------- */
export function nameplate(text, w = 0.5, h = 0.12) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#B09673'; g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#fbf8f2'; g.font = 'bold 30px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
  g.textBaseline = 'middle'; g.fillText(text, 14, 33);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.4 }));
  return m;
}

// 晶圆缺陷图：量检测终端屏幕上的“晶圆地图”
let waferMapTex = null;
export function waferMapScreen(w, h) {
  if (!waferMapTex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#2f3134'; g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#B09673'; g.fillRect(0, 0, 256, 18);
    g.save(); g.beginPath(); g.arc(90, 90, 62, 0, 7); g.clip();
    g.fillStyle = '#5b5e63'; g.fillRect(20, 20, 140, 140);
    g.strokeStyle = '#7c8087';
    for (let x = 28; x < 160; x += 12) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x, 160); g.stroke(); }
    for (let y = 28; y < 160; y += 12) { g.beginPath(); g.moveTo(20, y); g.lineTo(160, y); g.stroke(); }
    g.fillStyle = '#e0544e';
    [[60, 70], [104, 52], [120, 110], [74, 118], [96, 88], [52, 98]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); });
    g.restore();
    g.fillStyle = '#e9e2d4';
    for (let i = 0; i < 5; i++) g.fillRect(170, 40 + i * 20, 60 - (i * 9) % 30, 7);
    waferMapTex = new THREE.CanvasTexture(c);
    waferMapTex.colorSpace = THREE.SRGBColorSpace;
  }
  const g = new THREE.Group();
  g.add(rbox(w + 0.05, h + 0.05, 0.04, M.dark, 0, 0, 0, 0.015));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: waferMapTex, toneMapped: false }));
  s.position.z = 0.021;
  g.add(s);
  return g;
}

// 前端装载模块（EFEM）：放晶圆盒的地方，几台设备通用
export function loadFront(n, width, partId) {
  const efem = new THREE.Group();
  if (partId) tag(efem, { partId });
  efem.add(rbox(width, 2.0, 0.9, M.body, 0, 1.0, 0, 0.05));
  efem.add(box(width + 0.02, 0.06, 0.92, M.tan, 0, 1.72, 0));
  efem.add(box(width - 0.4, 0.6, 0.02, M.glass, 0, 1.36, 0.46));
  const step = width / n;
  for (let i = 0; i < n; i++) {
    const x = -width / 2 + step * (i + 0.5);
    efem.add(rbox(0.58, 0.86, 0.14, M.panel, x, 0.43, 0.5, 0.03));
    efem.add(rbox(0.56, 0.05, 0.52, M.tan, x, 0.9, 0.74, 0.02));
    const f = makeFoup(); f.position.set(x, 0.93, 0.74); efem.add(f);
    efem.add(box(0.07, 0.035, 0.01, M.green, x + 0.18, 0.78, 0.575));
  }
  return efem;
}
