// 材料小区：一个可以独立挂载到“半导体城”里的场景模块。
// 用法：const d = createMaterialsDistrict({ onPick }); scene.add(d.group); 每帧调用 d.update(秒)。
// 坐标约定见 README：原点在小区中心（晶圆厂中心），y 轴向上，地面 y = 0，占地约 x、z 各 -46 到 46。
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const DISTRICT_INFO = {
  id: 'materials',
  name: '中游半导体材料小区',
  size: { x: 92, z: 92 },          // 占地（场景单位），中心在原点
  unit: '1 个单位约等于现实 5 米，示意比例，不是真实尺寸',
  entrance: { x: 0, z: 46 },       // 小区南侧主入口，主城道路可以从这里接入
};

const COLORS = { tan: 0xB09673, tanLight: 0xd9cbb5, tanPale: 0xece4d6, red: 0xB22E29, dark: 0x313131, gray: 0xE0E0E0 };

/* ---------- 材质 ---------- */
function makeMaterials() {
  return {
    ground: new THREE.MeshStandardMaterial({ color: 0xefebe4, roughness: 0.95 }),
    plaza: new THREE.MeshStandardMaterial({ color: COLORS.tanPale, roughness: 0.85 }),
    road: new THREE.MeshStandardMaterial({ color: 0xd6cfc3, roughness: 0.9 }),
    roadLine: new THREE.MeshStandardMaterial({ color: COLORS.tan, roughness: 0.7 }),
    body: new THREE.MeshStandardMaterial({ color: 0xf6f5f2, roughness: 0.4, metalness: 0.05 }),
    panel: new THREE.MeshStandardMaterial({ color: 0xe9e5de, roughness: 0.5, metalness: 0.05 }),
    tan: new THREE.MeshStandardMaterial({ color: COLORS.tan, roughness: 0.35, metalness: 0.35 }),
    tanMatte: new THREE.MeshStandardMaterial({ color: 0xc9b597, roughness: 0.6 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.55, metalness: 0.25 }),
    midGray: new THREE.MeshStandardMaterial({ color: 0x8d8f92, roughness: 0.45, metalness: 0.4 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.22, metalness: 0.85 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe8eaec, roughness: 0.12, metalness: 0.95 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc27a4e, roughness: 0.25, metalness: 0.9 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd8b25a, roughness: 0.2, metalness: 0.95 }),
    silicon: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.12, metalness: 0.85 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xdfe9ee, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 }),
    amberGlass: new THREE.MeshStandardMaterial({ color: 0xe6c072, roughness: 0.2, emissive: 0xe6b860, emissiveIntensity: 0.45 }),
    amber: new THREE.MeshStandardMaterial({ color: 0xc9944a, roughness: 0.3, metalness: 0.2 }),
    tankWhite: new THREE.MeshStandardMaterial({ color: 0xf2f0ec, roughness: 0.3, metalness: 0.3 }),
    pad: new THREE.MeshStandardMaterial({ color: 0x6d6a66, roughness: 0.8 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0xa9b39a, roughness: 0.9 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x9c8467, roughness: 0.9 }),
    flow: new THREE.MeshStandardMaterial({ color: COLORS.tan, emissive: COLORS.tan, emissiveIntensity: 0.5 }),
    flowActive: new THREE.MeshStandardMaterial({ color: COLORS.red, emissive: COLORS.red, emissiveIntensity: 0.8 }),
    pipe: new THREE.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 0.3, metalness: 0.6 }),
    pipeActive: new THREE.MeshStandardMaterial({ color: COLORS.tan, roughness: 0.3, metalness: 0.5, emissive: COLORS.tan, emissiveIntensity: 0.25 }),
    roadActive: new THREE.MeshStandardMaterial({ color: 0xe3d3bb, roughness: 0.85 }),
  };
}

/* ---------- 基础形状 ---------- */
function rbox(w, h, d, mat, x = 0, y = 0, z = 0, r) {
  const rad = r ?? Math.min(0.12, w / 4, h / 4, d / 4);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, rad), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 28) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function sphere(r, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// 墙上的中文招牌（画布贴图）
function sign(text, w, h, opts = {}) {
  const c = document.createElement('canvas');
  const px = 64;
  c.width = Math.round(w * px); c.height = Math.round(h * px);
  const g = c.getContext('2d');
  g.fillStyle = opts.bg || '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#B09673'; g.fillRect(0, 0, Math.round(c.height * 0.12), c.height);
  g.fillStyle = opts.color || '#101010';
  const fs = Math.round(c.height * (opts.size || 0.5));
  g.font = `700 ${fs}px "Microsoft YaHei","微软雅黑","PingFang SC","Noto Sans SC",sans-serif`;
  g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillText(text, c.width / 2 + c.height * 0.06, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  return m;
}

// 掩膜版上的电路图案
function circuitTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e9eef0'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#8f969c';
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x0 = 14 + i * 60, y0 = 14 + j * 60;
    g.strokeStyle = '#B09673'; g.lineWidth = 2; g.strokeRect(x0, y0, 52, 52);
    for (let k = 0; k < 7; k++) {
      g.fillRect(x0 + 4 + rnd() * 36, y0 + 4 + k * 7, 6 + rnd() * 12, 2.5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// 抛光垫上的沟槽
function padTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6d6a66'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#8a8681'; g.lineWidth = 2;
  for (let r = 12; r < 128; r += 10) { g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = '#B09673'; g.beginPath(); g.arc(128, 128, 10, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function tree(x, z, s = 1, M) {
  const g = new THREE.Group();
  g.add(cyl(0.12 * s, 0.16 * s, 1.2 * s, M.trunk, 0, 0.6 * s, 0, 8));
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 * s, 0), M.leaf);
  crown.position.y = 1.7 * s; crown.castShadow = true;
  g.add(crown);
  g.position.set(x, 0, z);
  return g;
}

function plaza(w, d, M) {
  const p = rbox(w, 0.16, d, M.plaza, 0, 0.08, 0, 0.08);
  p.castShadow = false;
  return p;
}

/* ---------- 中央晶圆厂（示意） ---------- */
function buildFab(M) {
  const g = new THREE.Group();
  g.add(plaza(28, 20, M));
  // 主厂房
  g.add(rbox(24, 5.2, 16, M.body, 0, 2.76, 0, 0.2));
  // 玻璃观察带
  const bandF = box(23.6, 0.9, 0.05, M.glass, 0, 3.4, 8.03);
  const bandB = bandF.clone(); bandB.position.z = -8.03;
  const bandL = box(0.05, 0.9, 15.6, M.glass, -12.03, 3.4, 0);
  const bandR = bandL.clone(); bandR.position.x = 12.03;
  g.add(bandF, bandB, bandL, bandR);
  // 屋顶的空调机组和排风
  for (let i = -3; i <= 3; i++) {
    g.add(rbox(2.2, 0.8, 3.0, M.panel, i * 3.2, 5.75, -3.2, 0.08));
    g.add(cyl(0.35, 0.35, 0.9, M.steel, i * 3.2, 5.9, 3.0, 16));
  }
  // 棕褐色腰线
  g.add(box(24.1, 0.18, 16.1, M.tan, 0, 1.25, 0));
  // 招牌
  const s = sign('晶圆制造厂（示意）', 7.5, 1.1, { size: 0.52 });
  s.position.set(0, 4.55, 8.05);
  g.add(s);
  const s2 = s.clone(); s2.rotation.y = Math.PI; s2.position.set(0, 4.55, -8.05);
  g.add(s2);
  return g;
}

/* ---------- 八个材料园区 ---------- */
// 每个园区在本地坐标里建，正面朝 +z（朝向晶圆厂），宽约 12、深约 10
function bWafer(M, pick) {
  const g = new THREE.Group();
  g.add(plaza(13, 11, M));
  g.add(rbox(9, 3.4, 6, M.body, 0, 1.86, -1.2));
  g.add(box(9.05, 0.16, 6.05, M.tan, 0, 0.9, -1.2));
  // 屋顶三台单晶炉（拉硅棒的炉子）
  for (let i = -1; i <= 1; i++) {
    g.add(cyl(0.7, 0.7, 2.6, M.steel, i * 2.6, 4.8, -1.6));
    g.add(sphere(0.7, M.chrome, i * 2.6, 6.1, -1.6));
    g.add(cyl(0.78, 0.78, 0.22, M.tan, i * 2.6, 3.65, -1.6));
  }
  // 门前：一根硅棒 + 一片放大的硅片
  const ingot = cyl(0.55, 0.55, 3.2, M.silicon, -3.2, 0.75, 3.2);
  ingot.rotation.z = Math.PI / 2;
  g.add(ingot);
  g.add(box(3.6, 0.2, 0.8, M.tanMatte, -3.2, 0.1, 3.2));
  const wafer = cyl(1.5, 1.5, 0.08, M.silicon, 2.6, 1.9, 3.3, 48);
  wafer.rotation.x = Math.PI / 2;
  g.add(wafer);
  g.add(cyl(0.08, 0.1, 1.9, M.dark, 2.6, 0.95, 3.25, 10));
  const notch = box(0.18, 0.18, 0.1, M.tan, 2.6, 0.45, 3.32);
  g.add(notch);
  const s = sign('01 硅片厂', 4.2, 0.8); s.position.set(0, 2.9, 1.81); g.add(s);
  pick.wafer = { spin: wafer };
  return g;
}

function bMask(M, pick) {
  const g = new THREE.Group();
  g.add(plaza(13, 11, M));
  g.add(rbox(8.5, 3.2, 6, M.body, 0, 1.76, -1.2));
  g.add(box(8.3, 1.0, 0.05, M.glass, 0, 2.1, 1.82));
  g.add(box(8.55, 0.16, 6.05, M.tan, 0, 0.9, -1.2));
  // 门前竖立的一块放大掩膜版（石英玻璃 + 电路图案）
  const plate = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.0, 0.12), [M.glass, M.glass, M.glass, M.glass,
    new THREE.MeshStandardMaterial({ map: circuitTexture(), roughness: 0.15, metalness: 0.4 }), M.glass]);
  plate.position.set(0, 2.3, 3.4); plate.rotation.x = -0.12; plate.castShadow = true;
  g.add(plate);
  g.add(box(3.3, 0.18, 0.3, M.tan, 0, 0.74, 3.5));
  g.add(box(0.14, 0.7, 0.14, M.dark, -1.2, 0.45, 3.5));
  g.add(box(0.14, 0.7, 0.14, M.dark, 1.2, 0.45, 3.5));
  // 屋顶：一排防尘的洁净风机
  for (let i = -2; i <= 2; i++) g.add(rbox(1.2, 0.4, 1.2, M.panel, i * 1.6, 3.55, -1.6, 0.06));
  const s = sign('02 掩膜版厂', 4.2, 0.8); s.position.set(0, 2.95, 1.83); g.add(s);
  return g;
}

function bResist(M, pick) {
  const g = new THREE.Group();
  g.add(plaza(13, 11, M));
  g.add(rbox(8, 3.2, 6, M.body, -1, 1.76, -1.2));
  // 黄光车间的琥珀色窗带（光刻胶怕普通光，车间用黄光照明）
  g.add(box(7.6, 0.9, 0.05, M.amberGlass, -1, 1.9, 1.82));
  g.add(box(8.05, 0.16, 6.05, M.tan, -1, 0.9, -1.2));
  // 右侧：四个琥珀色原料罐
  for (let i = 0; i < 4; i++) {
    const x = 4.3, z = -3 + i * 1.7;
    g.add(cyl(0.6, 0.6, 2.4, M.amber, x, 1.36, z));
    g.add(sphere(0.6, M.amber, x, 2.56, z));
  }
  // 门前：冷链小货柜 + 一排胶瓶
  g.add(rbox(1.8, 1.3, 1.2, M.tankWhite, -4, 0.81, 3.2, 0.1));
  g.add(box(1.85, 0.12, 1.25, M.tan, -4, 1.2, 3.2));
  for (let i = 0; i < 5; i++) {
    g.add(cyl(0.18, 0.18, 0.55, M.amber, -1.2 + i * 0.55, 0.44, 3.4, 12));
    g.add(cyl(0.1, 0.1, 0.12, M.dark, -1.2 + i * 0.55, 0.77, 3.4, 10));
  }
  const s = sign('03 光刻胶工厂', 4.4, 0.8); s.position.set(-1, 2.95, 1.83); g.add(s);
  return g;
}

function bGas(M, pick) {
  const g = new THREE.Group();
  g.add(plaza(13, 11, M));
  // 三个球罐
  for (let i = -1; i <= 1; i++) {
    g.add(sphere(1.35, M.tankWhite, i * 3.2, 2.2, -2.2));
    const belt = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.07, 8, 40), M.tan);
    belt.rotation.x = Math.PI / 2; belt.position.set(i * 3.2, 2.2, -2.2);
    g.add(belt);
    for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) g.add(cyl(0.07, 0.07, 1.6, M.dark, i * 3.2 + dx, 0.8, -2.2 + dz, 8));
  }
  // 两个卧式储罐
  for (let i = 0; i < 2; i++) {
    const t = cyl(0.55, 0.55, 3.6, M.steel, -2.4 + i * 4.8, 0.85, 1.6);
    t.rotation.z = Math.PI / 2;
    g.add(t);
    g.add(sphere(0.55, M.steel, -4.2 + i * 4.8, 0.85, 1.6));
    g.add(sphere(0.55, M.steel, -0.6 + i * 4.8, 0.85, 1.6));
  }
  // 管廊起点的控制小楼
  g.add(rbox(2.6, 2.2, 2.0, M.body, 4.4, 1.26, 3.4));
  g.add(box(2.65, 0.14, 2.05, M.tan, 4.4, 0.6, 3.4));
  // 一排钢瓶
  for (let i = 0; i < 6; i++) g.add(cyl(0.16, 0.16, 1.0, i % 2 ? M.tan : M.midGray, -4.8 + i * 0.45, 0.66, 3.8, 10));
  const s = sign('04 特气储罐区', 3.6, 0.65); s.position.set(-2.4, 0.4, 4.9); s.rotation.x = -0.5; g.add(s);
  return g;
}

function bWet(M, pick) {
  const g = new THREE.Group();
  g.add(plaza(13, 11, M));
  g.add(rbox(8, 3, 4.4, M.body, -1.5, 1.66, -2.6));
  g.add(box(8.05, 0.16, 4.45, M.tan, -1.5, 0.9, -2.6));
  // 围堰里的六个立式储罐
  g.add(box(9.2, 0.35, 0.15, M.panel, 0, 0.33, 3.9));
  g.add(box(9.2, 0.35, 0.15, M.panel, 0, 0.33, 0.2));
  for (let i = 0; i < 6; i++) {
    const x = -3.8 + (i % 3) * 3.8 * 0.66 + (i > 2 ? 1.25 : 0), z = i > 2 ? 2.9 : 1.2;
    g.add(cyl(0.65, 0.65, 2.6, M.tankWhite, x, 1.46, z));
    g.add(cyl(0.68, 0.68, 0.14, M.tan, x, 1.9, z));
    g.add(sphere(0.65, M.tankWhite, x, 2.76, z));
  }
  // 吨桶
  for (let i = 0; i < 3; i++) g.add(rbox(0.9, 0.9, 0.9, M.panel, 3.4, 0.61, -0.6 + i * 1.1, 0.05));
  const s = sign('05 化学品库', 4.0, 0.8); s.position.set(-1.5, 2.6, -0.38); g.add(s);
  return g;
}

function bCmp(M, pick) {
  const g = new THREE.Group();
  g.add(plaza(13, 11, M));
  g.add(rbox(8.5, 3.0, 6, M.body, 0, 1.66, -1.2));
  g.add(box(8.55, 0.16, 6.05, M.tan, 0, 0.9, -1.2));
  // 屋顶一块会转的大抛光垫
  g.add(cyl(2.1, 2.1, 0.4, M.panel, 0, 3.4, -1.2));
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.12, 48),
    [M.pad, new THREE.MeshStandardMaterial({ map: padTexture(), roughness: 0.85 }), M.pad]);
  pad.position.set(0, 3.66, -1.2); pad.castShadow = true;
  g.add(pad);
  // 抛光头
  const head = cyl(0.6, 0.6, 0.4, M.steel, 1.1, 3.95, -1.2);
  g.add(head);
  // 门前的抛光液桶
  for (let i = 0; i < 6; i++) {
    const x = -3.8 + (i % 3) * 0.9, z = 2.8 + Math.floor(i / 3) * 0.9;
    g.add(cyl(0.36, 0.36, 0.95, M.tankWhite, x, 0.63, z, 16));
    g.add(cyl(0.37, 0.37, 0.08, M.tan, x, 1.1, z, 16));
  }
  const s = sign('06 抛光材料厂', 4.4, 0.8); s.position.set(0, 2.7, 1.83); g.add(s);
  pick.cmp = { spin: pad, head };
  return g;
}

function bTarget(M, pick) {
  const g = new THREE.Group();
  g.add(plaza(13, 11, M));
  g.add(rbox(8.5, 3.4, 6, M.body, 0, 1.86, -1.2));
  g.add(box(8.55, 0.16, 6.05, M.tan, 0, 0.9, -1.2));
  // 熔炼提纯车间的烟囱
  g.add(cyl(0.45, 0.6, 4.5, M.panel, 3.2, 5.6, -3.0));
  g.add(cyl(0.5, 0.5, 0.25, M.tan, 3.2, 7.8, -3.0));
  // 门前三块金属靶：铝、铜、钽
  const mats = [M.chrome, M.copper, M.midGray];
  for (let i = 0; i < 3; i++) {
    const d = cyl(0.95, 0.95, 0.22, mats[i], -2.4 + i * 2.4, 1.45, 3.2, 40);
    d.rotation.x = Math.PI / 2;
    g.add(d);
    g.add(box(1.4, 0.3, 0.5, M.tanMatte, -2.4 + i * 2.4, 0.3, 3.2));
  }
  const s = sign('07 靶材厂', 3.6, 0.8); s.position.set(-0.6, 3.0, 1.83); g.add(s);
  return g;
}

function bPack(M, pick) {
  const g = new THREE.Group();
  g.add(plaza(13, 11, M));
  g.add(rbox(8.5, 2.8, 6, M.body, 0, 1.56, -1.2));
  g.add(box(8.55, 0.16, 6.05, M.tan, 0, 0.9, -1.2));
  // 键合丝金线卷
  const spool = new THREE.Group();
  spool.add(cyl(0.7, 0.7, 1.1, M.gold, 0, 0, 0, 32));
  spool.add(cyl(1.0, 1.0, 0.12, M.dark, 0, 0.6, 0, 32));
  spool.add(cyl(1.0, 1.0, 0.12, M.dark, 0, -0.6, 0, 32));
  spool.rotation.z = Math.PI / 2;
  spool.position.set(-2.6, 1.3, 3.2);
  g.add(spool);
  g.add(box(1.8, 0.3, 1.0, M.tanMatte, -2.6, 0.3, 3.2));
  // 一摞封装基板
  for (let i = 0; i < 6; i++) g.add(box(2.0, 0.1, 1.4, i % 2 ? M.tan : M.panel, 2.4, 0.35 + i * 0.13, 3.2));
  // 小芯片
  for (let i = 0; i < 3; i++) g.add(rbox(0.5, 0.18, 0.5, M.dark, 1.8 + i * 0.6, 1.2, 3.2, 0.03));
  const s = sign('08 封装材料园', 4.4, 0.8); s.position.set(0, 2.5, 1.83); g.add(s);
  return g;
}

/* ---------- 布局：每个园区的位置、接入晶圆厂的哪个口、用管道还是货车 ---------- */
const LAYOUT = [
  { id: 'wafer', build: bWafer, pos: [-31, -4], port: [-12.2, 0, -2], kind: 'road', zone: '进料口' },
  { id: 'mask', build: bMask, pos: [-21, -27], port: [-7, 0, -8.2], kind: 'road', zone: '光刻区' },
  { id: 'resist', build: bResist, pos: [0, -31], port: [-1.5, 0, -8.2], kind: 'road', zone: '光刻区' },
  { id: 'gas', build: bGas, pos: [22, -26], port: [7, 3.8, -8.1], kind: 'pipe', zone: '刻蚀/薄膜区' },
  { id: 'wet', build: bWet, pos: [32, 2], port: [12.1, 3.8, 1], kind: 'pipe', zone: '清洗区' },
  { id: 'cmp', build: bCmp, pos: [22, 27], port: [7, 0, 8.2], kind: 'road', zone: 'CMP 区' },
  { id: 'target', build: bTarget, pos: [0, 31], port: [0, 0, 8.2], kind: 'road', zone: '薄膜区' },
  { id: 'pack', build: bPack, pos: [-22, 26], port: [-8, 0, 8.2], kind: 'road', zone: '出货口', outbound: true },
];

// 平铺在地上的一条路
function ribbon(curve, width, y, mat) {
  const n = 60, pos = [], idx = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const side = new THREE.Vector3().crossVectors(up, tan).normalize().multiplyScalar(width / 2);
    pos.push(p.x + side.x, y, p.z + side.z, p.x - side.x, y, p.z - side.z);
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  return m;
}

function truck(M) {
  const g = new THREE.Group();
  g.add(rbox(0.9, 0.75, 1.5, M.body, 0, 0.62, -0.25, 0.08));
  g.add(rbox(0.9, 0.6, 0.6, M.tan, 0, 0.55, 0.85, 0.08));
  g.add(box(0.8, 0.22, 0.05, M.glass, 0, 0.7, 1.16));
  for (const [x, z] of [[-0.42, -0.6], [0.42, -0.6], [-0.42, 0.75], [0.42, 0.75]]) {
    const w = cyl(0.18, 0.18, 0.12, M.dark, x, 0.18, z, 12);
    w.rotation.z = Math.PI / 2;
    g.add(w);
  }
  return g;
}

/* ---------- 主函数 ---------- */
export function createMaterialsDistrict(opts = {}) {
  const { showFab = true, onPick = null, labels = true, materials = [] } = opts;
  const M = makeMaterials();
  const group = new THREE.Group();
  group.name = 'district-materials';
  const pickables = [];
  const anim = { trucks: [], flows: [], spins: {} };
  const routeParts = {};   // 每个站点的路线部件，用来高亮
  const labelEls = {};

  // 地面
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(DISTRICT_INFO.size.x, DISTRICT_INFO.size.z), M.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  // 外圈环路
  const ring = new THREE.Mesh(new THREE.RingGeometry(40.5, 42, 96), M.road);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; ring.receiveShadow = true;
  group.add(ring);
  // 南侧主入口道路
  group.add(Object.assign(box(4, 0.04, 6, M.road, 0, 0.02, 43.5), { castShadow: false }));

  function addLabel(obj, html, cls, y, stationId) {
    if (!labels) return null;
    const div = document.createElement('div');
    div.className = cls;
    div.innerHTML = html;
    if (stationId && onPick) {
      div.addEventListener('pointerdown', (e) => e.stopPropagation());
      div.addEventListener('click', (e) => { e.stopPropagation(); onPick(stationId); });
    }
    const l = new CSS2DObject(div);
    l.position.set(0, y, 0);
    obj.add(l);
    return div;
  }

  function markPick(obj, id) {
    obj.traverse((o) => { if (o.isMesh) { o.userData.stationId = id; pickables.push(o); } });
  }

  // 中央晶圆厂
  if (showFab) {
    const fab = buildFab(M);
    markPick(fab, 'overview');
    group.add(fab);
    const anchor = new THREE.Object3D(); anchor.position.set(0, 7.2, 0); group.add(anchor);
    labelEls.overview = addLabel(anchor, '<span class="no">00</span>晶圆制造厂', 'mlabel fab', 0, 'overview');
  }

  const stations = [];
  const nameOf = (id) => (materials.find((m) => m.id === id) || {}).building || id;
  const noOf = (id) => (materials.find((m) => m.id === id) || {}).no || '';

  for (const L of LAYOUT) {
    const pick = {};
    const b = L.build(M, pick);
    const [x, z] = L.pos;
    b.position.set(x, 0, z);
    b.rotation.y = Math.atan2(-x, -z);   // 正面朝向晶圆厂
    markPick(b, L.id);
    group.add(b);
    if (pick.wafer) anim.spins.wafer = pick.wafer.spin;
    if (pick.cmp) { anim.spins.pad = pick.cmp.spin; anim.spins.head = pick.cmp.head; }

    // 园区内的几棵树
    const sideways = new THREE.Vector3(Math.cos(b.rotation.y), 0, -Math.sin(b.rotation.y));
    const back = new THREE.Vector3(Math.sin(b.rotation.y), 0, Math.cos(b.rotation.y)).multiplyScalar(-1);
    for (const [s, k, sc] of [[-7.2, 2, 1.1], [7.2, 1, 0.9], [-7, -4, 0.8], [7.4, -4.5, 1.0]]) {
      group.add(tree(x + sideways.x * s + back.x * k, z + sideways.z * s + back.z * k, sc, M));
    }

    // 标签
    const la = new THREE.Object3D();
    la.position.set(x, L.kind === 'pipe' && L.id === 'gas' ? 5.2 : 7.4, z);
    group.add(la);
    labelEls[L.id] = addLabel(la, `<span class="no">${noOf(L.id)}</span>${nameOf(L.id)}`, 'mlabel', 0, L.id);

    // 园区门口（朝晶圆厂方向 6.5 个单位）
    const front = new THREE.Vector3(x, 0, z).add(new THREE.Vector3(Math.sin(b.rotation.y), 0, Math.cos(b.rotation.y)).multiplyScalar(6.2));
    const port = new THREE.Vector3(...L.port);
    const parts = { kind: L.kind, meshes: [], flowMeshes: [] };

    if (L.kind === 'road') {
      const p0 = front.clone(), p2 = new THREE.Vector3(port.x, 0, port.z);
      // 路在晶圆厂外 2 个单位处转进门口
      const outward = new THREE.Vector3(port.x, 0, port.z).sub(new THREE.Vector3(0, 0, 0));
      const pIn = p2.clone().add(Math.abs(port.x) > 12 ? new THREE.Vector3(Math.sign(port.x) * 3, 0, 0) : new THREE.Vector3(0, 0, Math.sign(port.z) * 3));
      const mid = p0.clone().lerp(pIn, 0.5);
      const curve = new THREE.CatmullRomCurve3([p0, mid, pIn, p2]);
      const road = ribbon(curve, 1.6, 0.17, M.road);
      group.add(road);
      parts.meshes.push(road);
      // 路中间的虚线
      for (let i = 1; i < 14; i++) {
        const t = i / 14, p = curve.getPointAt(t), tg = curve.getTangentAt(t);
        const dash = box(0.12, 0.02, 0.6, M.roadLine, p.x, 0.19, p.z);
        dash.castShadow = false;
        dash.rotation.y = Math.atan2(tg.x, tg.z);
        group.add(dash);
      }
      // 两辆货车来回跑
      const dir = L.outbound ? -1 : 1;
      for (let k = 0; k < 2; k++) {
        const tk = truck(M);
        tk.scale.setScalar(1.1);
        group.add(tk);
        anim.trucks.push({ mesh: tk, curve, offset: k * 0.5, speed: 0.07, dir });
        parts.flowMeshes.push(tk);
      }
      // 门口小门框
      const door = new THREE.Group();
      door.add(box(2.4, 0.25, 0.25, M.tan, 0, 2.0, 0));
      door.add(box(0.2, 2.0, 0.2, M.tan, -1.1, 1.0, 0));
      door.add(box(0.2, 2.0, 0.2, M.tan, 1.1, 1.0, 0));
      door.position.copy(p2);
      if (Math.abs(port.x) > 12) door.rotation.y = Math.PI / 2;
      group.add(door);
    } else {
      // 管廊：抬高的几根管子 + 立柱
      const h = 3.8;
      const startTop = front.clone().setY(h);
      const pIn = port.clone().add(Math.abs(port.x) > 12 ? new THREE.Vector3(Math.sign(port.x) * 4, 0, 0) : new THREE.Vector3(0, 0, Math.sign(port.z) * 4));
      const pts = [front.clone().setY(0.6), front.clone().setY(h), startTop.clone().lerp(pIn, 0.5), pIn, port.clone()];
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
      for (const off of [-0.32, 0, 0.32]) {
        const offPts = pts.map((p) => p.clone().add(new THREE.Vector3(0, off * 0.9, 0)));
        const c2 = new THREE.CatmullRomCurve3(offPts, false, 'catmullrom', 0.2);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(c2, 80, 0.13, 10, false), M.pipe);
        tube.castShadow = true;
        group.add(tube);
        parts.meshes.push(tube);
      }
      // 立柱
      const len = curve.getLength();
      for (let d = 3; d < len - 2; d += 4) {
        const p = curve.getPointAt(d / len);
        if (p.y < 3) continue;
        group.add(box(0.25, p.y - 0.3, 0.25, M.tanMatte, p.x, (p.y - 0.3) / 2, p.z));
        group.add(box(1.0, 0.12, 0.3, M.tan, p.x, p.y - 0.45, p.z));
      }
      // 管道里流动的小光点
      for (let k = 0; k < 10; k++) {
        const dot = sphere(0.2, M.flow);
        dot.castShadow = false;
        group.add(dot);
        anim.flows.push({ mesh: dot, curve, offset: k / 10, speed: 0.09 });
        parts.flowMeshes.push(dot);
      }
    }
    routeParts[L.id] = parts;

    // 晶圆厂墙上的工序区名牌
    const za = new THREE.Object3D();
    za.position.set(port.x, Math.max(port.y, 0) + (L.kind === 'pipe' ? 1.0 : 2.8), port.z);
    group.add(za);
    if (L.id !== 'resist') addLabel(za, L.zone, 'mlabel zone', 0, null);

    // 相机机位：从园区外侧斜上方看，能同时看到园区和通往晶圆厂的路线
    const out = new THREE.Vector3(x, 0, z).normalize();
    const rot = out.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.6);
    const target = new THREE.Vector3(x, 1.5, z).lerp(new THREE.Vector3(port.x, 1.5, port.z), 0.28);
    stations.push({ pos: new THREE.Vector3(x, 0, z), port: port.clone(), pipe: L.kind === 'pipe', id: L.id, no: noOf(L.id), name: nameOf(L.id), target, view: rot.multiplyScalar(17).add(new THREE.Vector3(0, 13, 0)) });
  }
  stations.unshift({ id: 'overview', no: '00', name: '材料小区总览', target: new THREE.Vector3(0, 0, 3), view: new THREE.Vector3(0, 60, 62) });

  // 外圈的行道树
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    if (Math.abs(Math.sin(a) - 1) < 0.02) continue;
    const r = 43.6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 40 && Math.abs(x) < 4) continue;
    group.add(tree(x, z, 0.85, M));
  }

  let activeId = null;
  function setActive(id) {
    activeId = id;
    for (const [sid, parts] of Object.entries(routeParts)) {
      const on = sid === id;
      for (const m of parts.meshes) m.material = parts.kind === 'pipe' ? (on ? M.pipeActive : M.pipe) : (on ? M.roadActive : M.road);
      if (parts.kind === 'pipe') for (const d of parts.flowMeshes) { d.material = on ? M.flowActive : M.flow; d.scale.setScalar(on ? 1.35 : 1); }
    }
    for (const [sid, el] of Object.entries(labelEls)) if (el) el.classList.toggle('active', sid === id);
  }

  function update(t) {
    for (const tk of anim.trucks) {
      let u = (t * tk.speed + tk.offset) % 1;
      if (tk.dir < 0) u = 1 - u;
      const p = tk.curve.getPointAt(u), tg = tk.curve.getTangentAt(u).multiplyScalar(tk.dir);
      tk.mesh.position.set(p.x, 0.17, p.z);
      tk.mesh.rotation.y = Math.atan2(tg.x, tg.z);
      // 两端淡入淡出：在起点和终点附近缩小
      const edge = Math.min(u, 1 - u);
      tk.mesh.scale.setScalar(edge < 0.04 ? 1.1 * edge / 0.04 : 1.1);
    }
    for (const f of anim.flows) {
      const u = (t * f.speed + f.offset) % 1;
      f.mesh.position.copy(f.curve.getPointAt(u));
    }
    if (anim.spins.pad) anim.spins.pad.rotation.y = t * 0.8;
    if (anim.spins.head) { anim.spins.head.position.x = 1.1 * Math.cos(t * 0.5); anim.spins.head.position.z = -1.2 + 1.1 * Math.sin(t * 0.5); anim.spins.head.rotation.y = -t * 2; }
    if (anim.spins.wafer) anim.spins.wafer.rotation.z = Math.sin(t * 0.6) * 0.25;
  }

  return { group, stations, pickables, update, setActive, info: DISTRICT_INFO, get activeId() { return activeId; } };
}
