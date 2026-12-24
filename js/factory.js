// 搭建工厂场景：洁净室参观通道、天车轨道，以及九台设备（清洗、沉积、涂胶显影、光刻、刻蚀、去胶、量检测、离子注入、CMP）
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const COLORS = {
  tan: 0xB09673,
  tanLight: 0xd9cbb5,
  red: 0xB22E29,
  dark: 0x313131,
  gray: 0xE0E0E0,
};

/* ---------- 材质 ---------- */
const M = {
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
function rbox(w, h, d, mat, x = 0, y = 0, z = 0, r) {
  const rad = r ?? Math.min(0.06, w / 4, h / 4, d / 4);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, rad), mat);
  m.position.set(x, y, z);
  return m;
}
function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
function cyl(rt, rb, h, mat, seg = 32, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  return m;
}
function tube(points, r, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 40, r, 10, false), mat);
}

// 设备上的小屏幕（操作界面）
let screenTex = null;
function screen(w, h) {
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
function lightTower(h = 0.45) {
  const g = new THREE.Group();
  g.add(cyl(0.018, 0.018, h, M.steel, 10, 0, h / 2, 0));
  const mats = [M.green, M.amber, M.red];
  mats.forEach((m, i) => g.add(cyl(0.04, 0.04, 0.07, i === 0 ? m : new THREE.MeshStandardMaterial({ color: m.color, roughness: 0.4, transparent: true, opacity: 0.55 }), 16, 0, h + 0.04 + i * 0.075, 0)));
  g.add(cyl(0.042, 0.042, 0.012, M.dark, 16, 0, h + 0.27, 0));
  return g;
}

// 一排散热格栅
function vents(w, h, n, mat = M.midGray) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) g.add(box(w, 0.012, 0.012, mat, 0, -h / 2 + (i + 0.5) * (h / n), 0));
  return g;
}

// 门板：在外壳上贴一块略凸出的板，造出“分缝”的效果
function doorPanel(w, h, x, y, z, mat = M.panel) {
  const g = new THREE.Group();
  g.add(rbox(w, h, 0.03, mat, x, y, z, 0.012));
  g.add(box(0.012, h * 0.35, 0.03, M.steel, x + w / 2 - 0.08, y, z + 0.02));
  return g;
}

function tag(obj, info) {
  obj.userData = { ...obj.userData, ...info };
  return obj;
}

function makeLabel(html, cls, onClick) {
  const div = document.createElement('div');
  div.className = cls;
  div.innerHTML = html;
  if (onClick) {
    div.addEventListener('pointerdown', (e) => e.stopPropagation());
    div.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
  }
  return new CSS2DObject(div);
}

// 设备脚下的一圈柔和暗影，让设备“站”在地上
let contactTex = null;
function contactShadow(group) {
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
function makeFoup() {
  const g = new THREE.Group();
  g.add(rbox(0.4, 0.33, 0.4, M.foup, 0, 0.17, 0, 0.05));
  g.add(rbox(0.36, 0.28, 0.02, M.tanMatte, 0, 0.17, 0.2, 0.01));
  g.add(rbox(0.26, 0.04, 0.16, M.dark, 0, 0.36, 0, 0.015));
  return g;
}

/* ---------- 洁净室车间 ---------- */
export const HALL = { x0: -36, x1: 42, back: -9, front: 4.5, ceil: 5.4 };

function floorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e4e5e6'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#c9cbce';
  for (let y = 12; y < 256; y += 16) for (let x = 12; x < 256; x += 16) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
  g.strokeStyle = '#c4c6c9'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 253, 253);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function buildHall(scene) {
  const W = HALL.x1 - HALL.x0, cx = (HALL.x0 + HALL.x1) / 2;
  const D = HALL.front - HALL.back, cz = (HALL.front + HALL.back) / 2;

  // 防静电高架地板（0.6 米一块的带孔地砖）
  const ft = floorTexture();
  ft.repeat.set(W / 0.6, D / 0.6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.7, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, cz);
  scene.add(floor);

  // 参观通道：浅色地面 + 金色边线
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(W, 3.2), new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.8 }));
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(cx, 0.016, 2.0); // 各层地面错开几厘米，远看不打架（不闪）
  scene.add(walk);
  for (const z of [0.38, 3.6]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.06), new THREE.MeshBasicMaterial({ color: COLORS.tan }));
    line.rotation.x = -Math.PI / 2;
    line.position.set(cx, 0.022, z);
    scene.add(line);
  }
  // 通道边的玻璃护栏
  scene.add(box(W, 0.9, 0.02, M.glass, cx, 0.55, 0.3));
  scene.add(box(W, 0.05, 0.07, M.tan, cx, 1.02, 0.3));
  scene.add(box(W, 0.1, 0.08, M.panel, cx, 0.05, 0.3));
  for (let x = HALL.x0; x <= HALL.x1; x += 3) scene.add(box(0.04, 0.95, 0.04, M.steel, x, 0.52, 0.3));

  // 后墙：浅色墙板 + 竖向分缝
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2ddd5, roughness: 0.9 });
  scene.add(box(W, HALL.ceil, 0.2, wallMat, cx, HALL.ceil / 2, HALL.back));
  const seamMat = new THREE.MeshStandardMaterial({ color: 0xd2ccc2 });
  for (let x = HALL.x0; x <= HALL.x1; x += 1.5) scene.add(box(0.015, HALL.ceil - 0.6, 0.02, seamMat, x, HALL.ceil / 2, HALL.back + 0.11));
  scene.add(box(W, 0.3, 0.06, M.tanMatte, cx, 0.15, HALL.back + 0.12));
  // 两端墙
  scene.add(box(0.2, HALL.ceil, D, wallMat, HALL.x0, HALL.ceil / 2, cz));
  scene.add(box(0.2, HALL.ceil, D, wallMat, HALL.x1, HALL.ceil / 2, cz));

  // 天花板：只从下面看得见（俯视时自动隐藏），带发光的过滤器灯板
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: 0xf2f0ec, roughness: 0.9, side: THREE.BackSide }));
  ceil.rotation.x = -Math.PI / 2;
  ceil.position.set(cx, HALL.ceil, cz);
  scene.add(ceil);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfffdf6, side: THREE.BackSide });
  const yLampMat = new THREE.MeshBasicMaterial({ color: 0xffbf47, side: THREE.BackSide }); // 光刻区黄光灯板
  for (let x = HALL.x0 + 1; x < HALL.x1; x += 2.4) {
    for (const z of [-7, -4.2, -1.4, 2]) {
      const inLitho = x > -16 && x < 4.5 && z < 0;
      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.35), inLitho ? yLampMat : lampMat);
      lamp.rotation.x = -Math.PI / 2;
      lamp.position.set(x, HALL.ceil - 0.01, z);
      scene.add(lamp);
    }
  }
}

// 每个展位：地面区域、两侧玻璃隔断、后墙编号牌
function buildBay(scene, x0, x1, num, title, zoneColor) {
  const cx = (x0 + x1) / 2;
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.3, 8.6), new THREE.MeshStandardMaterial({ color: zoneColor || 0xeeeae3, roughness: 0.85, transparent: true, opacity: 0.55 }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(cx, 0.008, -4.7);
  scene.add(pad);
  for (const x of [x0, x1]) {
    scene.add(box(0.03, 2.4, 3.2, M.glass, x, 1.25, -7.3));
    scene.add(box(0.06, 0.06, 3.2, M.tan, x, 2.47, -7.3));
    scene.add(box(0.06, 2.5, 0.06, M.steel, x, 1.25, -5.7));
  }
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf9f5'; g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#B09673'; g.fillRect(0, 0, 14, 128);
  g.font = 'bold 64px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
  g.fillStyle = '#B09673'; g.fillText(num, 36, 86);
  g.fillStyle = '#313131'; g.font = 'bold 50px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
  g.fillText(title, 130, 84);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  sign.position.set(cx, 4.2, HALL.back + 0.17);
  scene.add(sign);
}

/* ---------- 天车轨道（AMHS） ---------- */
export const RAIL = { y: 4.55, z: -1.0 };
function buildRail(scene) {
  const W = HALL.x1 - HALL.x0 - 1, cx = (HALL.x0 + HALL.x1) / 2;
  scene.add(rbox(W, 0.1, 0.16, M.steel, cx, RAIL.y, RAIL.z, 0.03));
  scene.add(box(W, 0.04, 0.3, M.panel, cx, RAIL.y + 0.08, RAIL.z));
  for (let x = HALL.x0 + 1; x <= HALL.x1 - 1; x += 3) scene.add(box(0.04, HALL.ceil - RAIL.y, 0.04, M.steel, x, (HALL.ceil + RAIL.y) / 2, RAIL.z));
  const carts = [];
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Group();
    c.add(rbox(0.55, 0.28, 0.42, M.body, 0, -0.12, 0, 0.05));
    c.add(box(0.57, 0.05, 0.44, M.tan, 0, 0.02, 0));
    const f = makeFoup(); f.position.y = -0.66; c.add(f);
    c.add(box(0.02, 0.38, 0.02, M.dark, 0.16, -0.36, 0));
    c.add(box(0.02, 0.38, 0.02, M.dark, -0.16, -0.36, 0));
    c.position.set(HALL.x0 + 4 + i * 26, RAIL.y - 0.06, RAIL.z);
    c.userData.speed = (i % 2 ? -1 : 1) * (1.3 + i * 0.3);
    scene.add(c);
    carts.push(c);
  }
  return carts;
}

/* ---------- 涂胶显影机 ---------- */
function buildTrack() {
  const g = new THREE.Group();
  tag(g, { machineId: 'track' });
  const L = 5.6, D = 2.2;

  // 底柜（化学品、泵），门板分缝
  g.add(rbox(L, 0.95, D, M.body, 0, 0.5, 0, 0.05));
  for (let i = 0; i < 6; i++) g.add(doorPanel(0.86, 0.72, -L / 2 + 0.52 + i * 0.913, 0.52, D / 2 + 0.005));
  g.add(box(L - 0.2, 0.06, 0.02, M.dark, 0, 0.06, D / 2 + 0.01)); // 踢脚

  // 后半段：热盘塔
  const hot = new THREE.Group();
  tag(hot, { partId: 'hotplate' });
  hot.add(rbox(L, 1.55, 0.95, M.body, 0, 1.78, -0.6, 0.05));
  for (let s = 0; s < 4; s++) {
    for (let i = 0; i < 4; i++) {
      const x = -2.0 + s * 1.33, y = 1.2 + i * 0.33;
      hot.add(rbox(1.15, 0.27, 0.05, M.panel, x, y, -0.11, 0.015));
      hot.add(box(0.5, 0.03, 0.01, (i === 1 && s === 2) ? M.red : M.tanMatte, x, y + 0.05, -0.08));
      hot.add(box(0.06, 0.06, 0.01, i % 2 ? M.green : M.midGray, x + 0.45, y + 0.05, -0.08));
    }
  }
  g.add(hot);
  // 顶部过滤器
  g.add(rbox(L + 0.04, 0.22, D + 0.04, M.panel, 0, 2.66, 0, 0.05));
  const v = vents(L - 1, 0.14, 3); v.position.set(0, 2.66, D / 2 + 0.03); g.add(v);
  g.add(box(L + 0.06, 0.05, D + 0.06, M.tan, 0, 2.54, 0));

  // 前面的工艺区：涂胶碗、显影碗
  function bowl(x, partId, waferMat) {
    const b = new THREE.Group();
    tag(b, { partId });
    b.add(cyl(0.34, 0.3, 0.24, M.steel, 48, 0, 1.1, 0));
    b.add(cyl(0.3, 0.3, 0.2, M.dark, 48, 0, 1.13, 0));
    const spin = new THREE.Group();
    spin.add(cyl(0.15, 0.15, 0.01, waferMat, 48, 0, 1.235, 0));
    spin.add(box(0.29, 0.012, 0.015, M.dark, 0, 1.243, 0));
    b.add(spin);
    b.userData.spinner = spin;
    b.add(cyl(0.02, 0.02, 0.4, M.steel, 12, 0.45, 1.3, -0.1));
    b.add(box(0.42, 0.03, 0.03, M.steel, 0.24, 1.5, -0.1));
    b.add(cyl(0.018, 0.008, 0.1, M.tan, 12, 0.04, 1.44, -0.1));
    b.position.set(x, 0, 0.45);
    return b;
  }
  const resistMat = new THREE.MeshStandardMaterial({ color: 0xd9b77e, roughness: 0.15, metalness: 0.3 });
  const coater = bowl(-1.65, 'coater', resistMat);
  const developer = bowl(1.65, 'developer', M.silicon);
  g.add(coater, developer);
  g.add(box(L - 0.1, 0.02, 1.0, M.panel, 0, 0.985, 0.55)); // 工作台面

  // 机械手
  const robot = new THREE.Group();
  tag(robot, { partId: 'trackRobot' });
  robot.add(cyl(0.15, 0.17, 0.24, M.dark, 24, 0, 1.12, 0));
  robot.add(cyl(0.12, 0.12, 0.1, M.tan, 24, 0, 1.29, 0));
  const arm = new THREE.Group();
  arm.position.y = 1.36;
  arm.add(rbox(0.5, 0.06, 0.13, M.body, 0.22, 0, 0, 0.025));
  arm.add(rbox(0.38, 0.05, 0.1, M.tanMatte, 0.58, 0.05, 0, 0.02));
  arm.add(cyl(0.15, 0.15, 0.01, M.silicon, 32, 0.78, 0.09, 0));
  robot.add(arm);
  robot.position.set(0, 0, 0.5);
  robot.userData.arm = arm;
  g.add(robot);
  g.add(box(L - 0.6, 0.03, 0.06, M.steel, 0, 1.0, 0.92));

  // 玻璃前窗和框架
  g.add(box(L - 0.1, 1.5, 0.02, M.glass, 0, 1.75, D / 2));
  for (const x of [-L / 2 + 0.04, -L / 6, L / 6, L / 2 - 0.04]) g.add(box(0.05, 1.5, 0.05, M.panel, x, 1.75, D / 2));
  g.add(box(L, 0.05, 0.05, M.tan, 0, 1.0, D / 2 + 0.02));

  // 左端：装载口
  const lp = new THREE.Group();
  lp.add(rbox(0.75, 1.65, D, M.body, 0, 0.85, 0, 0.05));
  lp.add(rbox(0.6, 0.06, 0.55, M.tan, 0, 0.95, 0.75, 0.02));
  const f1 = makeFoup(); f1.position.set(0, 0.98, 0.75); lp.add(f1);
  lp.add(doorPanel(0.6, 0.6, 0, 0.42, D / 2 + 0.005));
  lp.position.set(-L / 2 - 0.38, 0, 0);
  g.add(lp);
  const scr = screen(0.42, 0.28);
  scr.position.set(-L / 2 - 0.38, 1.45, D / 2 + 0.06);
  scr.rotation.x = -0.25;
  g.add(scr);
  const tower = lightTower();
  tower.position.set(-L / 2 - 0.6, 1.68, -0.6);
  g.add(tower);

  // 右端：接口模块，连向光刻机
  const ifc = new THREE.Group();
  ifc.add(rbox(0.9, 2.1, D - 0.3, M.body, 0, 1.05, -0.1, 0.05));
  ifc.add(box(0.92, 0.05, D - 0.28, M.tan, 0, 1.7, -0.1));
  ifc.add(doorPanel(0.7, 1.2, 0, 0.8, (D - 0.3) / 2 - 0.08));
  ifc.position.set(L / 2 + 0.45, 0, 0);
  g.add(ifc);

  const parts = {
    coater: { obj: coater, label: new THREE.Vector3(-1.65, 2.0, 0.9) },
    developer: { obj: developer, label: new THREE.Vector3(1.65, 2.0, 0.9) },
    hotplate: { obj: hot, label: new THREE.Vector3(-0.7, 2.3, -0.2) },
    trackRobot: { obj: robot, label: new THREE.Vector3(0, 1.62, 0.95) },
  };
  return { group: g, parts, anim: { coater, developer, robot } };
}

/* ---------- 光刻机 ---------- */
function buildScanner() {
  const g = new THREE.Group();
  tag(g, { machineId: 'scanner' });
  const W = 4.0, H = 2.6, D = 3.0;

  // 主机外壳（前面开大观察窗）
  g.add(rbox(W, 0.62, D, M.body, 0, 0.31, 0, 0.06));
  g.add(rbox(W, H, 0.12, M.body, 0, H / 2, -D / 2 + 0.06, 0.05));
  g.add(rbox(0.14, H, D, M.body, -W / 2 + 0.07, H / 2, 0, 0.05));
  g.add(rbox(0.14, H, D, M.body, W / 2 - 0.07, H / 2, 0, 0.05));
  g.add(rbox(W + 0.06, 0.3, D + 0.06, M.body, 0, H + 0.05, 0, 0.08));
  g.add(rbox(W, 0.5, 0.12, M.body, 0, 0.87, D / 2 - 0.06, 0.04));
  g.add(box(W - 0.2, H - 1.25, 0.02, M.glass, 0, 1.12 + (H - 1.12) / 2, D / 2 - 0.02));
  g.add(box(W + 0.08, 0.12, D + 0.08, M.tan, 0, H - 0.18, 0));
  g.add(box(W - 0.15, 0.03, 0.04, M.tan, 0, 1.13, D / 2 + 0.01));
  // 顶部“帽子”：掩膜装载区
  g.add(rbox(2.0, 0.55, 1.6, M.panel, -0.6, H + 0.45, -0.3, 0.08));
  const hv = vents(1.6, 0.3, 5); hv.position.set(-0.6, H + 0.45, 0.51); g.add(hv);
  // 侧面电控柜和操作台
  const cab = new THREE.Group();
  cab.add(rbox(1.0, H + 0.2, D, M.body, 0, (H + 0.2) / 2, 0, 0.05));
  for (let i = 0; i < 3; i++) cab.add(doorPanel(0.8, 0.78, 0, 0.5 + i * 0.86, D / 2 + 0.005));
  cab.add(box(1.02, 0.12, D + 0.02, M.tan, 0, H - 0.18, 0));
  cab.position.set(W / 2 + 0.52, 0, 0);
  g.add(cab);
  const console1 = screen(0.5, 0.32);
  console1.position.set(W / 2 + 0.52, 1.55, D / 2 + 0.08);
  console1.rotation.x = -0.15;
  g.add(console1);
  g.add(rbox(0.6, 0.06, 0.3, M.dark, W / 2 + 0.52, 1.1, D / 2 + 0.15, 0.02));
  g.add(box(0.07, 0.07, 0.03, M.red, W / 2 + 0.25, 0.95, D / 2 + 0.03));
  const tower = lightTower(0.5);
  tower.position.set(W / 2 + 0.8, H + 0.2, -0.9);
  g.add(tower);

  // 内部：花岗岩基座 + 双晶圆台
  const waferStage = new THREE.Group();
  tag(waferStage, { partId: 'waferStage' });
  waferStage.add(rbox(3.4, 0.22, 2.2, M.granite, 0, 0.72, 0.1, 0.04));
  const stageA = new THREE.Group();
  stageA.add(rbox(0.72, 0.16, 0.72, M.body, 0, 0, 0, 0.04));
  stageA.add(box(0.74, 0.025, 0.74, M.tan, 0, 0.09, 0));
  stageA.add(cyl(0.15, 0.15, 0.012, M.resist, 48, 0, 0.11, 0));
  stageA.position.set(-0.6, 0.91, 0.35);
  const stageB = stageA.clone();
  stageB.position.set(0.95, 0.91, 0.35);
  waferStage.add(stageA, stageB);
  waferStage.add(box(3.0, 0.03, 0.08, M.steel, 0, 0.845, -0.25));
  waferStage.add(box(3.0, 0.03, 0.08, M.steel, 0, 0.845, 0.9));
  waferStage.userData.stages = [stageA, stageB];
  g.add(waferStage);

  // 投影物镜
  const lens = new THREE.Group();
  tag(lens, { partId: 'lens' });
  const rings = [0.3, 0.38, 0.44, 0.46, 0.42, 0.36, 0.3];
  rings.forEach((r, i) => {
    const y = 1.18 + i * 0.15;
    lens.add(cyl(r, r, 0.13, i % 2 ? M.chrome : M.body, 48, 0, y, 0));
    lens.add(cyl(r + 0.01, r + 0.01, 0.015, M.tan, 48, 0, y + 0.07, 0));
  });
  lens.add(cyl(0.12, 0.12, 0.02, M.lensGlass, 32, 0, 1.11, 0));
  lens.add(cyl(0.52, 0.52, 0.05, M.tan, 48, 0, 1.68, 0));
  lens.position.set(-0.6, 0, 0.35);
  g.add(lens);

  // 掩膜台
  const reticleStage = new THREE.Group();
  tag(reticleStage, { partId: 'reticleStage' });
  reticleStage.add(rbox(1.6, 0.1, 1.0, M.granite, 0, 2.28, 0, 0.03));
  const reticle = new THREE.Group();
  reticle.add(rbox(0.5, 0.05, 0.5, M.body, 0, 0, 0, 0.015));
  const rc = document.createElement('canvas');
  rc.width = rc.height = 128;
  const rg = rc.getContext('2d');
  rg.fillStyle = '#efe7d8'; rg.fillRect(0, 0, 128, 128);
  rg.fillStyle = '#8a7356';
  for (let i = 0; i < 9; i++) rg.fillRect(14 + i * 11, 14, 5, 100);
  rg.fillRect(14, 60, 100, 6);
  const reticleTex = new THREE.CanvasTexture(rc);
  reticleTex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.34), new THREE.MeshStandardMaterial({ map: reticleTex, emissive: 0xffffff, emissiveMap: reticleTex, emissiveIntensity: 0.4 }));
  plate.position.y = 0.032;
  reticle.add(plate);
  reticle.position.set(0, 2.36, 0);
  reticleStage.add(reticle);
  reticleStage.userData.reticle = reticle;
  reticleStage.position.set(-0.6, 0, 0.35);
  g.add(reticleStage);

  // 曝光光束
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.1, 0.12, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x8fa7ff, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide })
  );
  beam.position.set(-0.6, 1.06, 0.35);
  g.add(beam);

  // 后方光源（激光器）和光路
  const light = new THREE.Group();
  tag(light, { partId: 'lightSource' });
  light.add(rbox(1.9, 2.1, 1.4, M.body, 0, 1.05, 0, 0.06));
  light.add(box(1.92, 0.1, 1.42, M.tan, 0, 1.75, 0));
  light.add(doorPanel(0.8, 1.2, -0.45, 0.85, 0.705));
  light.add(doorPanel(0.8, 1.2, 0.45, 0.85, 0.705));
  light.add(tube([[0, 2.1, 0.3], [0, 2.75, 0.5], [0, 2.75, 1.6], [0, H + 0.2, 2.2]], 0.1, M.steel));
  light.position.set(-0.6, 0, -D / 2 - 1.5);
  g.add(light);

  const parts = {
    lightSource: { obj: light, label: new THREE.Vector3(0.4, 2.6, -D / 2 - 1.5) },
    reticleStage: { obj: reticleStage, label: new THREE.Vector3(0.45, 2.45, 0.9) },
    lens: { obj: lens, label: new THREE.Vector3(-1.45, 1.75, 1.0) },
    waferStage: { obj: waferStage, label: new THREE.Vector3(1.1, 1.25, 1.1) },
  };
  return { group: g, parts, anim: { waferStage, reticleStage, beam } };
}

/* ---------- 刻蚀机（集群式） ---------- */
function buildEtch() {
  const g = new THREE.Group();
  tag(g, { machineId: 'etch' });

  // 前端模块 EFEM + 三个装载口
  const efem = new THREE.Group();
  tag(efem, { partId: 'efem' });
  efem.add(rbox(3.1, 2.1, 1.0, M.body, 0, 1.05, 0, 0.05));
  efem.add(box(3.12, 0.08, 1.02, M.tan, 0, 1.8, 0));
  efem.add(box(2.6, 0.7, 0.02, M.glass, 0, 1.42, 0.51));
  efem.add(rbox(3.12, 0.18, 1.02, M.panel, 0, 2.16, 0, 0.04));
  for (let i = -1; i <= 1; i++) {
    efem.add(rbox(0.62, 0.9, 0.16, M.panel, i * 0.98, 0.45, 0.56, 0.03));
    efem.add(rbox(0.6, 0.05, 0.56, M.tan, i * 0.98, 0.92, 0.82, 0.02));
    const f = makeFoup(); f.position.set(i * 0.98, 0.95, 0.82); efem.add(f);
    efem.add(box(0.08, 0.04, 0.01, M.green, i * 0.98 + 0.2, 0.8, 0.645));
  }
  const scr = screen(0.4, 0.26);
  scr.position.set(1.62, 1.4, 0.3);
  scr.rotation.y = Math.PI / 2 - 0.4;
  efem.add(scr);
  efem.position.set(0, 0, 1.7);
  g.add(efem);

  // 过渡舱
  g.add(rbox(0.7, 0.6, 0.9, M.midGray, -0.5, 1.05, 0.75, 0.05));
  g.add(rbox(0.7, 0.6, 0.9, M.midGray, 0.5, 1.05, 0.75, 0.05));
  g.add(rbox(2.0, 0.75, 1.0, M.body, 0, 0.38, 0.75, 0.04));

  // 中央真空传输腔
  const transfer = new THREE.Group();
  tag(transfer, { partId: 'transferRobot' });
  const hexBase = cyl(1.22, 1.22, 0.75, M.body, 6, 0, 0.375, 0);
  hexBase.rotation.y = Math.PI / 6;
  transfer.add(hexBase);
  const hex = cyl(1.15, 1.15, 0.55, M.chrome, 6, 0, 1.03, 0);
  hex.rotation.y = Math.PI / 6;
  transfer.add(hex);
  const lidRing = cyl(1.18, 1.18, 0.05, M.tan, 6, 0, 1.32, 0);
  lidRing.rotation.y = Math.PI / 6;
  transfer.add(lidRing);
  const lid = cyl(1.05, 1.05, 0.02, M.glass, 6, 0, 1.33, 0);
  lid.rotation.y = Math.PI / 6;
  transfer.add(lid);
  const robot = new THREE.Group();
  robot.add(cyl(0.18, 0.18, 0.1, M.dark, 24, 0, 1.33, 0));
  const arm = new THREE.Group();
  arm.position.y = 1.4;
  arm.add(rbox(0.6, 0.05, 0.13, M.body, 0.3, 0, 0, 0.02));
  arm.add(rbox(0.45, 0.04, 0.1, M.tanMatte, 0.75, 0.04, 0, 0.015));
  arm.add(cyl(0.15, 0.15, 0.01, M.silicon, 32, 0.95, 0.07, 0));
  robot.add(arm);
  transfer.add(robot);
  transfer.position.set(0, 0, -1.2);
  g.add(transfer);

  // 四个反应腔（中间半透明，能看见晶圆和等离子体）
  const chambers = new THREE.Group();
  tag(chambers, { partId: 'etchChamber' });
  const plasmas = [];
  const angles = [Math.PI * 0.85, Math.PI * 1.25, Math.PI * 1.75, Math.PI * 0.15];
  angles.forEach((a, idx) => {
    const ch = new THREE.Group();
    const r = 1.95;
    ch.position.set(Math.cos(a) * r, 0, -1.2 + Math.sin(a) * r);
    ch.add(rbox(1.15, 0.78, 1.15, M.body, 0, 0.39, 0, 0.05));
    ch.add(cyl(0.58, 0.58, 0.12, M.chrome, 48, 0, 0.84, 0));
    ch.add(cyl(0.55, 0.55, 0.48, M.glass, 48, 0, 1.14, 0));
    ch.add(cyl(0.58, 0.58, 0.12, M.chrome, 48, 0, 1.44, 0));
    ch.add(cyl(0.6, 0.6, 0.04, M.tan, 48, 0, 1.52, 0));
    ch.add(rbox(0.52, 0.36, 0.52, M.body, 0, 1.73, 0, 0.04));
    ch.add(box(0.53, 0.04, 0.53, M.tan, 0, 1.9, 0));
    ch.add(cyl(0.06, 0.06, 0.3, M.steel, 12, 0.15, 2.05, 0.15));
    ch.add(cyl(0.22, 0.22, 0.05, M.dark, 32, 0, 0.92, 0));
    if (idx !== 0) ch.add(cyl(0.15, 0.15, 0.01, M.silicon, 40, 0, 0.95, 0));
    const plasma = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.3, 32),
      new THREE.MeshBasicMaterial({ color: 0xc89ad8, transparent: true, opacity: 0.45, depthWrite: false })
    );
    plasma.position.y = 1.12;
    plasma.userData.phase = idx * 1.3;
    ch.add(plasma);
    plasmas.push(plasma);
    const dx = -ch.position.x, dz = -1.2 - ch.position.z;
    const len = Math.hypot(dx, dz);
    const valve = rbox(0.5, 0.42, 0.35, M.midGray, (dx / len) * 0.72, 1.05, (dz / len) * 0.72, 0.04);
    valve.rotation.y = Math.atan2(dx, dz);
    ch.add(valve);
    chambers.add(ch);
  });
  g.add(chambers);

  // 后方：射频电源机柜、气柜、管线
  const rf = new THREE.Group();
  tag(rf, { partId: 'rfGen' });
  for (let i = 0; i < 3; i++) {
    const x = -1.0 + i * 0.95;
    rf.add(rbox(0.85, 1.9, 0.85, M.body, x, 0.95, 0, 0.04));
    for (let k = 0; k < 4; k++) {
      rf.add(rbox(0.72, 0.3, 0.03, k === 3 ? M.tanMatte : M.panel, x, 0.42 + k * 0.38, 0.43, 0.012));
      rf.add(box(0.05, 0.05, 0.01, k === 3 ? M.green : M.midGray, x + 0.27, 0.48 + k * 0.38, 0.45));
    }
  }
  rf.position.set(0, 0, -4.5);
  g.add(rf);
  const gas = new THREE.Group();
  gas.add(rbox(1.0, 2.0, 0.9, M.panel, 0, 1.0, 0, 0.04));
  gas.add(box(1.02, 0.08, 0.92, M.tan, 0, 1.92, 0));
  gas.add(box(0.06, 0.06, 0.02, M.red, 0.38, 1.75, 0.46)); // 小红灯：特气警示
  gas.add(box(0.7, 1.1, 0.02, M.glass, 0, 1.1, 0.46));
  for (let k = 0; k < 4; k++) gas.add(cyl(0.025, 0.025, 1.0, M.chrome, 10, -0.25 + k * 0.17, 1.1, 0.35));
  gas.position.set(2.35, 0, -4.5);
  g.add(gas);
  g.add(tube([[2.35, 2.0, -4.1], [2.35, 2.4, -3.3], [1.9, 2.3, -2.0], [1.65, 2.05, -1.9]], 0.04, M.chrome));
  g.add(tube([[-1.0, 1.9, -4.1], [-1.2, 2.3, -3.2], [-1.6, 2.2, -1.5], [-1.75, 2.05, -0.75]], 0.05, M.dark));
  g.add(tube([[0, 1.9, -4.1], [0, 2.35, -3.0], [0.3, 2.3, -2.8], [0.8, 2.05, -2.45]], 0.05, M.dark));
  const tower = lightTower(0.5);
  tower.position.set(-1.45, 2.2, 1.6);
  g.add(tower);

  const parts = {
    etchChamber: { obj: chambers, label: new THREE.Vector3(-2.2, 2.25, -0.4) },
    transferRobot: { obj: transfer, label: new THREE.Vector3(0.4, 1.7, -1.2) },
    efem: { obj: efem, label: new THREE.Vector3(1.2, 2.4, 1.9) },
    rfGen: { obj: rf, label: new THREE.Vector3(-0.5, 2.15, -4.5) },
  };
  return { group: g, parts, anim: { robotArm: robot, plasmas } };
}

/* ---------- 铭牌：设备上的小金属牌 ---------- */
function nameplate(text, w = 0.5, h = 0.12) {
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
function waferMapScreen(w, h) {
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
function loadFront(n, width, partId) {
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

/* ---------- 清洗机（单片式） ---------- */
function buildCleaner() {
  const g = new THREE.Group();
  tag(g, { machineId: 'clean' });
  const front = loadFront(3, 2.4, 'cleanLoad');
  front.position.set(0, 0, 1.55);
  g.add(front);

  // 主体：中间一条搬运通道，两侧各叠两层清洗腔
  const L = 3.0, W = 2.4, H = 2.4;
  g.add(rbox(W, 0.8, L, M.body, 0, 0.4, -0.6, 0.05));
  g.add(rbox(W + 0.04, 0.22, L + 0.04, M.panel, 0, H + 0.1, -0.6, 0.05));
  g.add(box(W + 0.06, 0.05, L + 0.06, M.tan, 0, H - 0.04, -0.6));
  g.add(rbox(0.1, H - 0.8, L, M.body, -W / 2 + 0.05, 0.8 + (H - 0.8) / 2, -0.6, 0.03));
  g.add(rbox(0.1, H - 0.8, L, M.body, W / 2 - 0.05, 0.8 + (H - 0.8) / 2, -0.6, 0.03));
  g.add(rbox(W, H - 0.8, 0.1, M.body, 0, 0.8 + (H - 0.8) / 2, -2.05, 0.03));
  // 侧面大玻璃窗，看得到里面
  g.add(box(0.02, 1.3, L - 0.3, M.glass, W / 2 + 0.01, 1.55, -0.6));
  g.add(box(W - 0.2, 1.3, 0.02, M.glass, 0, 1.55, 0.9));

  const chambers = new THREE.Group();
  tag(chambers, { partId: 'cleanChamber' });
  const spinners = [];
  for (const side of [-1, 1]) {
    for (let lvl = 0; lvl < 2; lvl++) {
      for (let k = 0; k < 2; k++) {
        const ch = new THREE.Group();
        const y = 1.0 + lvl * 0.68;
        ch.add(rbox(0.75, 0.6, 0.95, M.glassPanel, 0, y + 0.3, 0, 0.03));
        ch.add(box(0.02, 0.42, 0.7, M.glass, -side * 0.38, y + 0.3, 0));
        ch.add(cyl(0.26, 0.22, 0.14, M.steel, 32, -side * 0.05, y + 0.16, 0));
        const spin = new THREE.Group();
        spin.add(cyl(0.15, 0.15, 0.01, M.silicon, 40, 0, 0, 0));
        spin.add(box(0.28, 0.012, 0.014, M.dark, 0, 0.007, 0));
        spin.position.set(-side * 0.05, y + 0.24, 0);
        ch.add(spin);
        spinners.push(spin);
        ch.add(box(0.02, 0.18, 0.02, M.chrome, -side * 0.05 + 0.18, y + 0.42, 0.2));
        ch.position.set(side * 0.78, 0, -1.25 + k * 1.05);
        chambers.add(ch);
      }
    }
  }
  g.add(chambers);

  // 中央搬运机械手（沿轨道前后走）
  const robot = new THREE.Group();
  tag(robot, { partId: 'cleanRobot' });
  g.add(box(0.12, 0.03, L - 0.3, M.steel, 0, 0.82, -0.6));
  const bot = new THREE.Group();
  bot.add(cyl(0.13, 0.15, 0.35, M.dark, 24, 0, 1.0, 0));
  const arm = new THREE.Group();
  arm.position.y = 1.2;
  arm.add(rbox(0.42, 0.05, 0.11, M.body, 0.18, 0, 0, 0.02));
  arm.add(cyl(0.15, 0.15, 0.01, M.silicon, 32, 0.42, 0.04, 0));
  bot.add(arm);
  bot.userData.arm = arm;
  robot.add(bot);
  robot.userData.bot = bot;
  bot.position.z = -0.6;
  g.add(robot);

  // 化学液供应柜：几只药液罐和管路
  const chem = new THREE.Group();
  tag(chem, { partId: 'chemSupply' });
  chem.add(rbox(1.1, 2.1, 1.6, M.panel, 0, 1.05, 0, 0.05));
  chem.add(box(0.02, 1.2, 1.2, M.glass, -0.56, 1.2, 0));
  const tankCols = [0xdfe8ee, 0xe9dfc9, 0xe6e6e6];
  tankCols.forEach((col, i) => {
    chem.add(cyl(0.16, 0.16, 0.75, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.2, transparent: true, opacity: 0.85 }), 24, -0.25, 0.95, -0.45 + i * 0.45));
  });
  chem.add(box(1.12, 0.06, 1.62, M.tan, 0, 1.85, 0));
  const plate = nameplate('药液供应', 0.42, 0.1); plate.rotation.y = -Math.PI / 2; plate.position.set(-0.565, 1.95, 0.4); chem.add(plate);
  chem.position.set(-W / 2 - 0.65, 0, -0.75);
  g.add(chem);
  g.add(tube([[-1.75, 1.9, -0.4], [-1.5, 2.55, -0.4], [-0.9, 2.6, -0.6], [-0.6, 2.5, -0.9]], 0.035, M.chrome));
  g.add(tube([[-1.75, 1.9, -1.1], [-1.5, 2.5, -1.1], [-0.8, 2.55, -1.3], [0.6, 2.5, -1.3]], 0.035, M.chrome));

  const tower = lightTower(0.45);
  tower.position.set(W / 2 - 0.15, H + 0.2, 0.7);
  g.add(tower);
  const scr = screen(0.42, 0.28); scr.position.set(0.95, 1.42, 2.03); scr.rotation.x = -0.2; g.add(scr);
  const np = nameplate('单片清洗', 0.5, 0.12); np.position.set(-0.7, 1.86, 2.01); g.add(np);

  const parts = {
    cleanChamber: { obj: chambers, label: new THREE.Vector3(1.0, 2.75, -0.4) },
    cleanRobot: { obj: robot, label: new THREE.Vector3(0, 1.55, 0.3) },
    chemSupply: { obj: chem, label: new THREE.Vector3(-1.85, 2.4, -0.2) },
    cleanLoad: { obj: front, label: new THREE.Vector3(0.6, 2.2, 1.7) },
  };
  return { group: g, parts, anim: { spinners, robot } };
}

/* ---------- 薄膜沉积设备（集群式：化学气相沉积 + 物理溅射） ---------- */
function buildDepo() {
  const g = new THREE.Group();
  tag(g, { machineId: 'depo' });
  const front = loadFront(3, 2.6, null);
  front.position.set(0, 0, 1.75);
  g.add(front);
  g.add(rbox(0.6, 0.55, 0.8, M.midGray, -0.45, 1.05, 0.85, 0.05));
  g.add(rbox(0.6, 0.55, 0.8, M.midGray, 0.45, 1.05, 0.85, 0.05));
  g.add(rbox(1.8, 0.75, 0.9, M.body, 0, 0.38, 0.85, 0.04));

  // 中央真空传输腔（八边形，和刻蚀机的六边形区分开）
  const transfer = new THREE.Group();
  tag(transfer, { partId: 'depoTransfer' });
  const base = cyl(1.25, 1.25, 0.75, M.body, 8, 0, 0.375, 0); base.rotation.y = Math.PI / 8; transfer.add(base);
  const oct = cyl(1.18, 1.18, 0.5, M.chrome, 8, 0, 1.0, 0); oct.rotation.y = Math.PI / 8; transfer.add(oct);
  const lid = cyl(1.2, 1.2, 0.05, M.tan, 8, 0, 1.27, 0); lid.rotation.y = Math.PI / 8; transfer.add(lid);
  const glassLid = cyl(1.05, 1.05, 0.02, M.glass, 8, 0, 1.29, 0); glassLid.rotation.y = Math.PI / 8; transfer.add(glassLid);
  const robot = new THREE.Group();
  robot.add(cyl(0.17, 0.17, 0.1, M.dark, 24, 0, 1.3, 0));
  const arm = new THREE.Group(); arm.position.y = 1.36;
  arm.add(rbox(0.55, 0.05, 0.12, M.body, 0.27, 0, 0, 0.02));
  arm.add(rbox(0.42, 0.04, 0.1, M.tanMatte, 0.7, 0.04, 0, 0.015));
  arm.add(cyl(0.15, 0.15, 0.01, M.silicon, 32, 0.9, 0.07, 0));
  robot.add(arm);
  transfer.add(robot);
  transfer.position.set(0, 0, -1.25);
  g.add(transfer);

  // 化学气相沉积腔：方形腔体 + 顶部喷淋头 + 加热盘发出暖光
  const cvd = new THREE.Group();
  tag(cvd, { partId: 'cvdChamber' });
  const heaters = [];
  [Math.PI * 0.82, Math.PI * 1.5].forEach((a) => {
    const ch = new THREE.Group();
    ch.position.set(Math.cos(a) * 2.0, 0, -1.25 + Math.sin(a) * 1.8);
    ch.rotation.y = -a + Math.PI / 2;
    ch.add(rbox(1.15, 0.8, 1.15, M.body, 0, 0.4, 0, 0.05));
    ch.add(rbox(1.0, 0.5, 1.0, M.chrome, 0, 1.05, 0, 0.06));
    ch.add(box(0.7, 0.3, 0.02, M.glass, 0, 1.05, 0.51));
    const heat = cyl(0.3, 0.3, 0.04, new THREE.MeshStandardMaterial({ color: 0xe9b36a, emissive: 0xe0a050, emissiveIntensity: 0.9 }), 32, 0, 0.92, 0);
    ch.add(heat); heaters.push(heat);
    ch.add(cyl(0.15, 0.15, 0.01, M.silicon, 32, 0, 0.95, 0));
    ch.add(cyl(0.42, 0.42, 0.12, M.tan, 32, 0, 1.36, 0)); // 喷淋头
    ch.add(cyl(0.06, 0.06, 0.5, M.chrome, 12, 0, 1.65, 0));
    ch.add(rbox(0.4, 0.3, 0.4, M.body, 0.25, 1.95, 0, 0.04));
    cvd.add(ch);
  });
  g.add(cvd);

  // 物理溅射腔：高高的圆柱靶材/磁控头
  const pvd = new THREE.Group();
  tag(pvd, { partId: 'pvdChamber' });
  const a2 = Math.PI * 0.18;
  pvd.position.set(Math.cos(a2) * 2.0, 0, -1.25 + Math.sin(a2) * 1.8);
  pvd.add(rbox(1.15, 0.8, 1.15, M.body, 0, 0.4, 0, 0.05));
  pvd.add(cyl(0.56, 0.56, 0.5, M.chrome, 48, 0, 1.05, 0));
  pvd.add(cyl(0.5, 0.5, 0.42, M.panel, 48, 0, 1.52, 0));
  pvd.add(cyl(0.4, 0.46, 0.38, M.tan, 48, 0, 1.92, 0));
  pvd.add(cyl(0.12, 0.12, 0.3, M.dark, 16, 0, 2.25, 0));
  g.add(pvd);

  // 特气柜和前驱体源柜
  const gas = new THREE.Group();
  tag(gas, { partId: 'gasBox' });
  gas.add(rbox(1.0, 2.1, 0.85, M.panel, 0, 1.05, 0, 0.04));
  gas.add(box(1.02, 0.07, 0.87, M.tan, 0, 1.9, 0));
  gas.add(box(0.7, 1.1, 0.02, M.glass, 0, 1.15, 0.43));
  for (let k = 0; k < 3; k++) gas.add(cyl(0.11, 0.11, 0.6, M.chrome, 20, -0.25 + k * 0.25, 0.9, 0.05));
  gas.add(box(0.06, 0.06, 0.02, M.red, 0.38, 1.75, 0.44));
  gas.position.set(-1.6, 0, -4.0);
  g.add(gas);
  g.add(tube([[-1.6, 2.1, -3.7], [-1.5, 2.5, -2.8], [-1.6, 2.35, -1.6], [-1.8, 2.05, -0.9]], 0.04, M.chrome));
  // 射频/直流电源柜
  for (let i = 0; i < 2; i++) {
    const cab = rbox(0.8, 1.9, 0.8, M.body, 0.1 + i * 0.9, 0.95, -4.0, 0.04);
    g.add(cab);
    g.add(rbox(0.68, 0.3, 0.03, M.tanMatte, 0.1 + i * 0.9, 1.55, -3.58, 0.012));
  }
  const tower = lightTower(0.45); tower.position.set(1.15, 2.1, 1.5); g.add(tower);
  const np = nameplate('薄膜沉积', 0.5, 0.12); np.position.set(-0.8, 1.84, 2.21); g.add(np);

  const parts = {
    cvdChamber: { obj: cvd, label: new THREE.Vector3(-1.9, 2.3, -0.4) },
    pvdChamber: { obj: pvd, label: new THREE.Vector3(1.9, 2.55, -0.65) },
    depoTransfer: { obj: transfer, label: new THREE.Vector3(0.3, 1.65, -1.25) },
    gasBox: { obj: gas, label: new THREE.Vector3(-1.6, 2.35, -4.0) },
  };
  return { group: g, parts, anim: { robotArm: robot, heaters } };
}

/* ---------- 去胶机（等离子体灰化） ---------- */
function buildStrip() {
  const g = new THREE.Group();
  tag(g, { machineId: 'strip' });
  const front = loadFront(2, 1.8, 'stripLoad');
  front.position.set(0, 0, 1.2);
  g.add(front);
  // 主体：两个并排的灰化腔
  g.add(rbox(2.6, 0.9, 1.6, M.body, 0, 0.45, -0.3, 0.05));
  g.add(box(2.62, 0.05, 1.62, M.tan, 0, 0.92, -0.3));
  const ash = new THREE.Group();
  tag(ash, { partId: 'ashChamber' });
  const glows = [];
  const coils = new THREE.Group();
  tag(coils, { partId: 'plasmaSource' });
  for (const x of [-0.65, 0.65]) {
    ash.add(cyl(0.48, 0.48, 0.12, M.chrome, 40, x, 1.0, -0.3));
    ash.add(cyl(0.44, 0.44, 0.42, M.glass, 40, x, 1.27, -0.3));
    ash.add(cyl(0.15, 0.15, 0.01, M.silicon, 32, x, 1.08, -0.3));
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 32), new THREE.MeshBasicMaterial({ color: 0xb9a6e8, transparent: true, opacity: 0.4, depthWrite: false }));
    glow.position.set(x, 1.28, -0.3);
    ash.add(glow); glows.push(glow);
    // 顶上的石英罩和射频线圈（等离子体源）
    coils.add(cyl(0.46, 0.46, 0.06, M.tan, 40, x, 1.51, -0.3));
    coils.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.glass).translateX(x).translateY(1.54).translateZ(-0.3));
    for (let k = 0; k < 3; k++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3 - k * 0.06, 0.018, 8, 40), M.tan);
      ring.rotation.x = Math.PI / 2; ring.position.set(x, 1.6 + k * 0.08, -0.3);
      coils.add(ring);
    }
    coils.add(rbox(0.36, 0.3, 0.36, M.body, x, 2.08, -0.3, 0.04));
  }
  g.add(ash, coils);
  // 后面的电源、真空泵
  g.add(rbox(2.0, 1.6, 0.8, M.body, 0, 0.8, -1.65, 0.04));
  for (let i = 0; i < 2; i++) g.add(rbox(0.8, 0.3, 0.03, M.panel, -0.5 + i * 1.0, 1.25, -1.24, 0.012));
  g.add(tube([[0.65, 2.2, -0.3], [0.6, 2.4, -0.9], [0.3, 2.0, -1.5], [0.3, 1.6, -1.6]], 0.04, M.chrome));
  g.add(tube([[-0.65, 2.2, -0.3], [-0.6, 2.4, -0.9], [-0.3, 2.0, -1.5], [-0.3, 1.6, -1.6]], 0.04, M.chrome));
  const tower = lightTower(0.45); tower.position.set(1.1, 0.95, 0.35); g.add(tower);
  const np = nameplate('等离子去胶', 0.5, 0.12); np.position.set(-0.45, 1.84, 1.66); g.add(np);
  const scr = screen(0.36, 0.24); scr.position.set(0.55, 1.36, 1.68); scr.rotation.x = -0.2; g.add(scr);

  const parts = {
    ashChamber: { obj: ash, label: new THREE.Vector3(-0.65, 1.5, 0.35) },
    plasmaSource: { obj: coils, label: new THREE.Vector3(0.65, 2.45, -0.3) },
    stripLoad: { obj: front, label: new THREE.Vector3(0.5, 2.15, 1.4) },
  };
  return { group: g, parts, anim: { glows } };
}

/* ---------- 量检测设备 ---------- */
function buildMetro() {
  const g = new THREE.Group();
  tag(g, { machineId: 'metro' });
  const front = loadFront(2, 1.6, null);
  front.position.set(-1.0, 0, 1.1);
  g.add(front);
  // 主机：隔振底座 + 带大窗的机罩
  const W = 3.0, D = 2.4, H = 2.2;
  g.add(rbox(W, 0.7, D, M.body, 0.3, 0.35, -0.6, 0.05));
  g.add(rbox(W + 0.04, 0.2, D + 0.04, M.panel, 0.3, H + 0.1, -0.6, 0.06));
  g.add(box(W + 0.06, 0.05, D + 0.06, M.tan, 0.3, H - 0.05, -0.6));
  g.add(rbox(0.1, H - 0.7, D, M.body, 0.3 - W / 2 + 0.05, 0.7 + (H - 0.7) / 2, -0.6, 0.03));
  g.add(rbox(0.1, H - 0.7, D, M.body, 0.3 + W / 2 - 0.05, 0.7 + (H - 0.7) / 2, -0.6, 0.03));
  g.add(rbox(W, H - 0.7, 0.1, M.body, 0.3, 0.7 + (H - 0.7) / 2, -1.75, 0.03));
  g.add(box(W - 0.2, H - 0.85, 0.02, M.glass, 0.3, 0.75 + (H - 0.85) / 2, 0.6));

  // 精密载台：花岗岩 + XY 台
  const stage = new THREE.Group();
  tag(stage, { partId: 'inspStage' });
  stage.add(rbox(2.4, 0.18, 1.8, M.granite, 0, 0.79, 0, 0.03));
  stage.add(box(2.0, 0.03, 0.08, M.steel, 0, 0.895, -0.55));
  stage.add(box(2.0, 0.03, 0.08, M.steel, 0, 0.895, 0.55));
  const xy = new THREE.Group();
  xy.add(rbox(0.7, 0.12, 0.7, M.body, 0, 0, 0, 0.03));
  xy.add(box(0.72, 0.02, 0.72, M.tan, 0, 0.07, 0));
  xy.add(cyl(0.15, 0.15, 0.01, M.silicon, 40, 0, 0.085, 0));
  xy.position.set(0, 0.97, 0);
  stage.add(xy);
  stage.userData.xy = xy;
  stage.position.set(0.3, 0, -0.6);
  g.add(stage);

  // 镜筒：光学 / 电子束镜筒，从顶上伸下来
  const column = new THREE.Group();
  tag(column, { partId: 'inspColumn' });
  const rs = [0.14, 0.2, 0.26, 0.3, 0.3, 0.26];
  rs.forEach((r, i) => column.add(cyl(r, r, 0.16, i % 2 ? M.chrome : M.body, 32, 0, 1.2 + i * 0.17, 0)));
  column.add(cyl(0.34, 0.34, 0.05, M.tan, 32, 0, 2.05, 0));
  column.add(rbox(0.6, 0.5, 0.6, M.panel, 0, 2.5, 0, 0.05));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.05, 0.12, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.6, depthWrite: false }));
  beam.position.y = 1.06;
  column.add(beam);
  column.position.set(0.3, 0, -0.6);
  g.add(column);

  // 操作终端：两块屏，一块是晶圆缺陷地图
  const console1 = new THREE.Group();
  tag(console1, { partId: 'inspConsole' });
  console1.add(rbox(1.1, 0.85, 0.65, M.body, 0, 0.43, 0, 0.04));
  console1.add(rbox(1.15, 0.04, 0.7, M.tan, 0, 0.88, 0, 0.015));
  const m1 = waferMapScreen(0.5, 0.32); m1.position.set(-0.27, 1.25, -0.1); m1.rotation.x = -0.1; console1.add(m1);
  const m2 = screen(0.5, 0.32); m2.position.set(0.3, 1.25, -0.1); m2.rotation.x = -0.1; console1.add(m2);
  console1.add(cyl(0.03, 0.03, 0.3, M.steel, 10, 0, 1.0, -0.15));
  console1.add(rbox(0.5, 0.03, 0.2, M.dark, 0, 0.92, 0.12, 0.01));
  console1.position.set(2.45, 0, 0.6);
  console1.rotation.y = -0.5;
  g.add(console1);

  const tower = lightTower(0.45); tower.position.set(1.6, H + 0.2, -1.5); g.add(tower);
  const np = nameplate('缺陷检测', 0.5, 0.12); np.position.set(0.95, 0.5, 0.56); g.add(np);

  const parts = {
    inspStage: { obj: stage, label: new THREE.Vector3(-0.6, 1.25, 0.6) },
    inspColumn: { obj: column, label: new THREE.Vector3(0.3, 2.95, -0.2) },
    inspConsole: { obj: console1, label: new THREE.Vector3(2.45, 1.75, 0.6) },
  };
  return { group: g, parts, anim: { xy: stage.userData.xy, beam } };
}

/* ---------- 离子注入机：离子源 → 质量分析磁铁 → 加速管 → 扫描束流线 → 靶室 ---------- */
// 束流的发光材质（淡金色，小面积）
function beamMat(opacity = 0.7) {
  return new THREE.MeshBasicMaterial({ color: 0xe0b45e, transparent: true, opacity, depthWrite: false });
}
// 水平面里的一段圆弧（圆心 cx,cz，半径 r，角度 a0→a1，按 x=cx+r·cos a、z=cz+r·sin a）
function arcPoints(cx, y, cz, r, a0, a1, n = 12) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    pts.push([cx + r * Math.cos(a), y, cz + r * Math.sin(a)]);
  }
  return pts;
}
// 扇环形的实心块（质量分析磁铁的铁轭），在水平面里，从 yTop 往下厚 h
function sectorSlab(cx, yTop, cz, r0, r1, a0, a1, h, mat) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, a0, a1, false);
  s.lineTo(r0 * Math.cos(a1), r0 * Math.sin(a1));
  s.absarc(0, 0, r0, a1, a0, true);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 24 });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = Math.PI / 2; // 形状的 (x, y) → 世界的 (x, z)，向下挤出
  m.position.set(cx, yTop, cz);
  return m;
}

function buildImplanter() {
  const g = new THREE.Group();
  tag(g, { machineId: 'implant' });
  const BY = 1.3; // 束流高度
  const beamM = beamMat(0.75);
  const glassPipe = new THREE.MeshPhysicalMaterial({ color: 0xe6eef2, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false });
  // 磁铁弧线：圆心 (-2.1, -1.1)，半径 0.9，从朝 +z 拐成朝 +x
  const MC = [-2.1, -1.1], MR = 0.9;

  // 整条束流线下面的机架
  g.add(rbox(4.6, 0.75, 1.0, M.body, -0.2, 0.375, -0.2, 0.05));
  g.add(box(4.62, 0.05, 1.02, M.tan, -0.2, 0.77, -0.2));
  for (const x of [-1.5, -0.6, 0.3]) g.add(cyl(0.05, 0.07, BY - 0.8, M.steel, 12, x, 0.8 + (BY - 0.8) / 2, -0.2));

  // 1 离子源：高压终端柜 + 伸出来的源头（里面电弧发光）
  const src = new THREE.Group();
  tag(src, { partId: 'ionSource' });
  src.add(rbox(1.3, 2.1, 1.1, M.body, -3.0, 1.05, -2.75, 0.05));
  src.add(box(1.32, 0.06, 1.12, M.tan, -3.0, 1.95, -2.75));
  src.add(doorPanel(0.5, 1.3, -3.28, 0.95, -2.19));
  const sv = vents(0.4, 0.5, 6); sv.position.set(-2.72, 1.3, -2.18); src.add(sv);
  // 掺杂气瓶（硼、磷、砷的气源）
  for (let i = 0; i < 3; i++) src.add(cyl(0.09, 0.09, 0.42, M.chrome, 16, -3.4 + i * 0.25, 2.31, -2.95));
  src.add(box(0.06, 0.06, 0.02, M.red, -2.48, 1.75, -2.19));
  // 源头：绝缘套管（棕金色环）+ 不锈钢源腔
  src.add(cyl(0.26, 0.26, 0.12, M.steel, 32, -3.0, BY, -2.14).rotateX(Math.PI / 2));
  for (let k = 0; k < 3; k++) src.add(cyl(0.2, 0.2, 0.05, M.tanMatte, 32, -3.0, BY, -2.02 + k * 0.07).rotateX(Math.PI / 2));
  src.add(cyl(0.17, 0.17, 0.24, M.chrome, 32, -3.0, BY, -1.72).rotateX(Math.PI / 2));
  const arc = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), beamMat(0.9));
  arc.position.set(-3.0, BY, -1.62);
  src.add(arc);
  g.add(src);
  // 源和磁铁之间的引出段
  g.add(tube([[-3.0, BY, -1.6], [-3.0, BY, -1.1]], 0.1, glassPipe));

  // 2 质量分析磁铁：上下两块扇形铁轭 + 铜色线圈，夹着弯管
  const mag = new THREE.Group();
  tag(mag, { partId: 'analyzerMagnet' });
  mag.add(sectorSlab(MC[0], BY + 0.42, MC[1], 0.55, 1.25, Math.PI / 2, Math.PI, 0.26, M.panel));
  mag.add(sectorSlab(MC[0], BY - 0.16, MC[1], 0.55, 1.25, Math.PI / 2, Math.PI, 0.26, M.panel));
  for (const yy of [BY + 0.12, BY - 0.12]) {
    for (const r of [0.6, 1.2]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 24, Math.PI / 2), M.tan);
      coil.rotation.z = Math.PI / 2;
      const wrap = new THREE.Group(); wrap.add(coil); wrap.rotation.x = Math.PI / 2; wrap.position.set(MC[0], yy, MC[1]);
      mag.add(wrap);
    }
  }
  const arcPts = arcPoints(MC[0], BY, MC[1], MR, Math.PI, Math.PI / 2);
  mag.add(tube(arcPts, 0.1, glassPipe));
  mag.add(rbox(0.9, BY - 0.42, 0.9, M.midGray, -2.55, (BY - 0.42) / 2, -0.65, 0.04)); // 磁铁底座
  const np2 = nameplate('质量分析', 0.36, 0.09); np2.position.set(-2.0, BY + 0.31, 0.18); mag.add(np2);
  g.add(mag);

  // 3 加速管：一节节绝缘环和电极交替叠起来
  const acc = new THREE.Group();
  tag(acc, { partId: 'accelTube' });
  for (let i = 0; i < 9; i++) {
    const x = -1.72 + i * 0.16;
    acc.add(cyl(i % 2 ? 0.3 : 0.27, i % 2 ? 0.3 : 0.27, 0.1, i % 2 ? M.steel : M.tanMatte, 32, x, BY, -0.2).rotateZ(Math.PI / 2));
  }
  acc.add(cyl(0.34, 0.34, 0.06, M.tan, 32, -1.8, BY, -0.2).rotateZ(Math.PI / 2));
  acc.add(cyl(0.34, 0.34, 0.06, M.tan, 32, -0.34, BY, -0.2).rotateZ(Math.PI / 2));
  acc.add(tube([[-2.1, BY, -0.2], [-1.76, BY, -0.2]], 0.1, glassPipe));
  acc.add(rbox(0.7, 0.45, 0.5, M.body, -1.05, BY + 0.6, -0.65, 0.04)); // 高压电源
  acc.add(cyl(0.05, 0.05, BY - 0.4, M.steel, 12, -1.05, 0.77 + (BY - 0.4) / 2, -0.8));
  acc.add(tube([[-1.05, BY + 0.4, -0.65], [-1.05, BY + 0.38, -0.35], [-1.05, BY + 0.3, -0.25]], 0.025, M.dark));
  g.add(acc);

  // 4 扫描与束流线：静电扫描板把细束来回扫开，平行磁铁再把它理成一条“带子”
  const line = new THREE.Group();
  tag(line, { partId: 'beamline' });
  line.add(tube([[-0.3, BY, -0.2], [0.05, BY, -0.2]], 0.09, glassPipe));
  line.add(rbox(0.45, 0.42, 0.55, M.glassPanel, 0.25, BY, -0.2, 0.03)); // 扫描盒（透明）
  for (const dz of [-0.17, 0.17]) line.add(box(0.32, 0.26, 0.02, M.chrome, 0.25, BY, -0.2 + dz)); // 扫描板
  line.add(box(0.47, 0.03, 0.57, M.tan, 0.25, BY + 0.22, -0.2));
  // 平行（准直）磁铁
  line.add(rbox(0.3, 0.6, 0.9, M.panel, 0.78, BY, -0.2, 0.04));
  line.add(box(0.32, 0.08, 0.92, M.tan, 0.78, BY + 0.2, -0.2));
  line.add(box(0.32, 0.08, 0.92, M.tan, 0.78, BY - 0.2, -0.2));
  // 扇形束：从扫描点散开，过了平行磁铁变成平行的带子
  const fanShape = new THREE.Shape();
  fanShape.moveTo(0, 0); fanShape.lineTo(0.55, -0.32); fanShape.lineTo(0.55, 0.32); fanShape.closePath();
  const fanMat = beamMat(0.18); fanMat.side = THREE.DoubleSide;
  const fan = new THREE.Mesh(new THREE.ShapeGeometry(fanShape), fanMat);
  fan.rotation.x = -Math.PI / 2; fan.position.set(0.25, BY, -0.2);
  line.add(fan);
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.64), fanMat);
  ribbon.rotation.x = -Math.PI / 2; ribbon.position.set(1.34, BY, -0.2);
  line.add(ribbon);
  // 扫动的细束（动画）
  const sweep = new THREE.Group(); sweep.position.set(0.25, BY, -0.2);
  const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 8), beamM);
  sw.rotation.z = Math.PI / 2; sw.position.x = 0.3; sweep.add(sw);
  line.add(sweep);
  const par = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.08, 8), beamM);
  par.rotation.z = Math.PI / 2; par.position.set(1.34, BY, -0.2);
  line.add(par);
  g.add(line);

  // 整条细束（离子源 → 磁铁 → 加速管 → 扫描点）
  const beamPath = [[-3.0, BY, -1.6], [-3.0, BY, -1.1], ...arcPts.slice(1), [0.25, BY, -0.2]];
  const mainBeam = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beamPath.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.05), 60, 0.022, 8, false), beamM);
  g.add(mainBeam);

  // 5 靶室：真空腔 + 晶圆竖着夹在台子上，上下移动穿过束流带
  const end = new THREE.Group();
  tag(end, { partId: 'endStation' });
  const EX = 2.15;
  end.add(rbox(1.5, 0.45, 1.9, M.body, EX, 0.225, -0.2, 0.04));
  end.add(rbox(0.12, 1.7, 1.9, M.body, EX + 0.69, 1.3, -0.2, 0.04)); // 后壁
  end.add(rbox(1.5, 1.7, 0.12, M.body, EX, 1.3, -1.09, 0.04));
  end.add(rbox(1.56, 0.16, 1.96, M.panel, EX, 2.2, -0.2, 0.05));
  end.add(box(1.58, 0.05, 1.98, M.tan, EX, 2.09, -0.2));
  end.add(box(0.02, 1.4, 1.6, glassPipe, EX - 0.74, 1.3, -0.2)); // 迎束一侧（透明）
  end.add(box(1.36, 1.4, 0.02, M.glass, EX, 1.3, 0.73)); // 前窗
  for (const x of [EX - 0.74, EX + 0.74]) end.add(box(0.05, 1.7, 0.05, M.steel, x, 1.3, 0.73));
  const platen = new THREE.Group();
  platen.add(rbox(0.1, 0.5, 0.5, M.dark, 0.06, 0, 0, 0.03));
  platen.add(cyl(0.16, 0.16, 0.012, M.silicon, 48, -0.005, 0, 0).rotateZ(Math.PI / 2));
  platen.add(cyl(0.17, 0.17, 0.02, M.tan, 48, 0.012, 0, 0).rotateZ(Math.PI / 2));
  platen.add(box(0.04, 0.9, 0.04, M.steel, 0.12, -0.45, 0));
  platen.position.set(EX - 0.25, BY, -0.2);
  end.add(platen);
  end.add(box(0.2, 0.1, 0.6, M.steel, EX - 0.13, 0.5, -0.2)); // 升降导轨底座
  const tower = lightTower(0.42); tower.position.set(EX + 0.55, 2.28, -0.95); end.add(tower);
  g.add(end);

  // 6 装载口 + 过渡舱
  const front = loadFront(2, 1.7, 'implantLoad');
  front.position.set(EX - 0.05, 0, 1.55);
  g.add(front);
  g.add(rbox(1.0, 1.0, 0.5, M.panel, EX - 0.05, 0.9, 0.95, 0.04));
  g.add(box(0.5, 0.3, 0.02, M.glass, EX - 0.05, 1.0, 1.21));

  g.add(cyl(0.025, 0.025, 0.4, M.steel, 10, 0.6, 0.97, 0.22));
  const scr = screen(0.42, 0.28); scr.position.set(0.6, 1.25, 0.26); scr.rotation.x = -0.25; g.add(scr);
  const np = nameplate('离子注入', 0.5, 0.12); np.position.set(-2.1, 0.55, 0.31); g.add(np);

  const parts = {
    ionSource: { obj: src, label: new THREE.Vector3(-3.0, 2.75, -2.6) },
    analyzerMagnet: { obj: mag, label: new THREE.Vector3(-2.5, 2.1, -0.9) },
    accelTube: { obj: acc, label: new THREE.Vector3(-1.05, 2.25, -0.4) },
    beamline: { obj: line, label: new THREE.Vector3(0.5, 1.85, 0.25) },
    endStation: { obj: end, label: new THREE.Vector3(EX, 2.75, -0.4) },
    implantLoad: { obj: front, label: new THREE.Vector3(EX + 0.4, 2.2, 1.75) },
  };
  return { group: g, parts, anim: { beamMat: beamM, fanMat, arc, sweep, par, platen } };
}

/* ---------- CMP 化学机械抛光机 ---------- */
let padTex = null;
function padTexture() {
  if (padTex) return padTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e9dfc6'; g.fillRect(0, 0, 256, 256);
  // 同心沟槽：让抛光液均匀铺开
  g.strokeStyle = 'rgba(150,128,96,0.45)'; g.lineWidth = 1.5;
  for (let r = 10; r < 128; r += 9) { g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke(); }
  // 一块抛光液湿痕
  const grd = g.createRadialGradient(150, 110, 4, 150, 110, 60);
  grd.addColorStop(0, 'rgba(255,255,255,0.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(176,150,115,0.9)'; g.fillRect(124, 4, 8, 20); // 一道记号，转动时看得出来
  padTex = new THREE.CanvasTexture(c);
  padTex.colorSpace = THREE.SRGBColorSpace;
  return padTex;
}

function buildCMP() {
  const g = new THREE.Group();
  tag(g, { machineId: 'cmp' });
  const PX = -1.15, PZ = -0.95, TY = 0.95; // 抛光台中心、台面高度

  // 抛光主机：下柜 + 玻璃罩 + 顶棚
  g.add(rbox(3.0, TY, 2.5, M.body, -1.05, TY / 2, -1.0, 0.05));
  g.add(box(3.02, 0.05, 2.52, M.tan, -1.05, TY - 0.02, -1.0));
  for (let i = 0; i < 3; i++) g.add(doorPanel(0.8, 0.6, -2.0 + i * 0.95, 0.45, 0.26));
  g.add(rbox(3.0, 1.55, 0.1, M.body, -1.05, TY + 0.78, -2.2, 0.03)); // 后壁
  g.add(box(0.02, 1.4, 2.3, M.glass, -2.54, TY + 0.72, -1.0));
  g.add(box(2.8, 1.4, 0.02, M.glass, -1.05, TY + 0.72, 0.24));
  for (const [x, z] of [[-2.52, 0.22], [0.42, 0.22], [-2.52, -2.2], [0.42, -2.2]]) g.add(box(0.06, 1.55, 0.06, M.steel, x, TY + 0.78, z));
  g.add(rbox(3.06, 0.18, 2.56, M.panel, -1.05, TY + 1.62, -1.0, 0.05));
  g.add(box(3.08, 0.05, 2.58, M.tan, -1.05, TY + 1.52, -1.0));

  // 1 抛光台 + 抛光垫（转动）
  const platen = new THREE.Group();
  tag(platen, { partId: 'cmpPlaten' });
  const turn = new THREE.Group();
  turn.add(cyl(0.86, 0.86, 0.1, M.steel, 64, 0, 0.05, 0));
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.02, 64), [M.tanMatte, new THREE.MeshStandardMaterial({ map: padTexture(), roughness: 0.85 }), M.tanMatte]);
  pad.position.y = 0.11;
  turn.add(pad);
  turn.position.set(PX, TY, PZ);
  platen.add(turn);
  platen.add(cyl(0.95, 0.95, 0.03, M.midGray, 64, PX, TY + 0.005, PZ)); // 接液槽
  g.add(platen);

  // 2 抛光头：从后方立柱伸出的摆臂，头压着晶圆自转，同时来回摆
  const headG = new THREE.Group();
  tag(headG, { partId: 'cmpHead' });
  headG.add(cyl(0.16, 0.2, TY + 0.95, M.body, 24, -2.2, (TY + 0.95) / 2, -1.95));
  headG.add(cyl(0.22, 0.22, 0.06, M.tan, 24, -2.2, TY + 0.95, -1.95));
  const swing = new THREE.Group();
  swing.position.set(-2.2, TY + 0.85, -1.95);
  const armLen = Math.hypot(PX + 0.25 - -2.2, PZ + 0.15 - -1.95);
  const armDir = Math.atan2(-(PZ + 0.15 - -1.95), PX + 0.25 - -2.2);
  const arm = new THREE.Group();
  arm.rotation.y = armDir;
  arm.add(rbox(armLen + 0.2, 0.14, 0.2, M.body, armLen / 2, 0, 0, 0.04));
  arm.add(box(armLen, 0.03, 0.21, M.tan, armLen / 2, 0.075, 0));
  const head = new THREE.Group();
  head.position.set(armLen, 0, 0);
  head.add(cyl(0.06, 0.06, 0.62, M.chrome, 16, 0, -0.33, 0));
  const spin = new THREE.Group();
  spin.position.y = -0.7; // 晶圆刚好压在抛光垫上
  spin.add(cyl(0.2, 0.2, 0.1, M.chrome, 40, 0, 0.05, 0));
  spin.add(cyl(0.205, 0.205, 0.03, M.tan, 40, 0, -0.005, 0)); // 保持环
  spin.add(box(0.03, 0.02, 0.36, M.dark, 0, 0.11, 0)); // 看得出在转的记号
  spin.add(cyl(0.15, 0.15, 0.008, M.silicon, 40, 0, -0.024, 0)); // 被压着的晶圆
  head.add(spin);
  head.add(rbox(0.26, 0.2, 0.26, M.panel, 0, 0.12, 0, 0.04)); // 主轴电机
  arm.add(head);
  swing.add(arm);
  headG.add(swing);
  g.add(headG);

  // 3 研磨液滴管：细管弯到抛光垫上方，一滴滴落下
  const slurry = new THREE.Group();
  tag(slurry, { partId: 'slurryArm' });
  slurry.add(cyl(0.05, 0.05, 0.75, M.steel, 12, 0.15, TY + 0.38, -1.75));
  const nozzle = [PX + 0.05, TY + 0.42, PZ - 0.3];
  slurry.add(tube([[0.15, TY + 0.75, -1.75], [-0.2, TY + 0.62, -1.6], [-0.7, TY + 0.5, -1.4], [nozzle[0] + 0.08, nozzle[1] + 0.02, nozzle[2]], nozzle], 0.018, M.chrome));
  slurry.add(cyl(0.025, 0.012, 0.06, M.tan, 12, nozzle[0], nozzle[1] - 0.03, nozzle[2]));
  const slurryMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.15, transparent: true, opacity: 0.92 });
  const drops = [];
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), slurryMat);
    d.position.set(nozzle[0], nozzle[1] - 0.06, nozzle[2]);
    d.userData = { phase: i / 3, top: nozzle[1] - 0.06, bottom: TY + 0.13 };
    slurry.add(d); drops.push(d);
  }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.5, depthWrite: false }));
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(nozzle[0], TY + 0.123, nozzle[2]);
  slurry.add(puddle);
  // 研磨液供应柜（在机器后面）
  slurry.add(rbox(0.9, 1.5, 0.7, M.panel, -0.1, 0.75, -2.75, 0.04));
  slurry.add(box(0.92, 0.05, 0.72, M.tan, -0.1, 1.35, -2.75));
  slurry.add(box(0.6, 0.7, 0.02, M.glass, -0.1, 0.85, -2.39));
  for (let k = 0; k < 2; k++) slurry.add(cyl(0.12, 0.12, 0.5, slurryMat, 20, -0.25 + k * 0.3, 0.75, -2.7));
  slurry.add(tube([[-0.1, 1.5, -2.75], [0.05, 1.9, -2.5], [0.15, TY + 0.78, -1.9]], 0.025, M.chrome));
  g.add(slurry);

  // 4 修整器：金刚石盘的小臂，在抛光垫上来回扫，把垫子“打毛”保持粗糙
  const cond = new THREE.Group();
  tag(cond, { partId: 'conditioner' });
  const CP = [-2.25, TY, 0.0];
  cond.add(cyl(0.09, 0.11, 0.55, M.body, 20, CP[0], TY + 0.27, CP[2]));
  const cArm = new THREE.Group();
  cArm.position.set(CP[0], TY + 0.5, CP[2]);
  const CT = [PX - 0.35, PZ + 0.5]; // 修整盘落在抛光垫前侧，和抛光头错开
  const cLen = Math.hypot(CT[0] - CP[0], CT[1] - CP[2]);
  cArm.rotation.y = Math.atan2(-(CT[1] - CP[2]), CT[0] - CP[0]);
  cArm.add(rbox(cLen, 0.08, 0.1, M.panel, cLen / 2, 0, 0, 0.03));
  const disk = new THREE.Group();
  disk.position.set(cLen, -0.37, 0);
  disk.add(cyl(0.025, 0.025, 0.34, M.chrome, 10, 0, 0.19, 0));
  disk.add(cyl(0.1, 0.1, 0.04, M.tan, 32, 0, 0.02, 0));
  disk.add(cyl(0.095, 0.095, 0.012, M.granite, 32, 0, -0.005, 0)); // 金刚石面
  disk.add(box(0.02, 0.012, 0.17, M.chrome, 0, 0.045, 0));
  cArm.add(disk);
  cond.add(cArm);
  g.add(cond);

  // 5 清洗干燥模块：刷洗滚刷 + 兆声槽 + 甩干
  const cleaner = new THREE.Group();
  tag(cleaner, { partId: 'cmpClean' });
  const CX = 1.95;
  cleaner.add(rbox(2.0, 0.7, 2.0, M.body, CX, 0.35, -1.0, 0.05));
  cleaner.add(rbox(0.1, 1.5, 2.0, M.body, CX + 0.95, 1.45, -1.0, 0.03));
  cleaner.add(rbox(2.0, 1.5, 0.1, M.body, CX, 1.45, -1.95, 0.03));
  cleaner.add(rbox(2.04, 0.18, 2.04, M.panel, CX, 2.28, -1.0, 0.05));
  cleaner.add(box(2.06, 0.05, 2.06, M.tan, CX, 2.17, -1.0));
  cleaner.add(box(1.8, 1.3, 0.02, M.glass, CX, 1.42, -0.01));
  cleaner.add(box(0.02, 1.3, 1.8, M.glass, CX - 0.99, 1.42, -1.0));
  const rollers = [];
  // 兆声清洗槽
  cleaner.add(rbox(0.5, 0.35, 0.6, M.glassPanel, CX - 0.6, 0.9, -0.6, 0.03));
  cleaner.add(box(0.46, 0.2, 0.56, new THREE.MeshStandardMaterial({ color: 0xcfe0ea, transparent: true, opacity: 0.55, depthWrite: false }), CX - 0.6, 0.85, -0.6));
  // 刷洗：两根海绵滚刷夹着竖起来的晶圆
  for (const dz of [-0.09, 0.09]) {
    const r = cyl(0.07, 0.07, 0.45, new THREE.MeshStandardMaterial({ color: 0xf1e9d8, roughness: 0.95 }), 16, 0, 0, 0);
    const holder = new THREE.Group(); holder.add(r); r.rotation.z = Math.PI / 2;
    holder.position.set(CX, 1.05, -0.6 + dz);
    cleaner.add(holder); rollers.push(holder);
  }
  cleaner.add(cyl(0.15, 0.15, 0.008, M.silicon, 40, CX, 1.05, -0.6).rotateX(Math.PI / 2));
  // 甩干
  cleaner.add(cyl(0.24, 0.24, 0.16, M.steel, 32, CX + 0.6, 0.78, -0.6));
  const dryer = new THREE.Group();
  dryer.add(cyl(0.15, 0.15, 0.01, M.silicon, 40, 0, 0, 0));
  dryer.add(box(0.28, 0.012, 0.03, M.dark, 0, 0.008, 0));
  dryer.position.set(CX + 0.6, 0.88, -0.6);
  cleaner.add(dryer);
  const np2 = nameplate('清洗 · 甩干', 0.42, 0.1); np2.position.set(CX - 0.45, 2.0, 0.0); cleaner.add(np2);
  g.add(cleaner);

  // 6 装载口
  const front = loadFront(3, 2.4, 'cmpLoad');
  front.position.set(0.95, 0, 1.55);
  g.add(front);
  g.add(rbox(2.2, 0.9, 0.85, M.panel, 0.95, 0.45, 0.67, 0.03)); // 和主机之间的过渡段

  const tower = lightTower(0.45); tower.position.set(CX + 0.75, 2.37, -1.7); g.add(tower);
  const scr = screen(0.42, 0.28); scr.position.set(-0.25, 0.62, 0.3); scr.rotation.x = -0.2; g.add(scr);
  const np = nameplate('CMP 抛光', 0.5, 0.12); np.position.set(-1.8, 2.47, 0.24); g.add(np);

  const parts = {
    cmpPlaten: { obj: platen, label: new THREE.Vector3(PX - 0.55, TY + 0.5, PZ + 0.85) },
    cmpHead: { obj: headG, label: new THREE.Vector3(-2.2, TY + 1.25, -1.6) },
    slurryArm: { obj: slurry, label: new THREE.Vector3(-0.1, 1.9, -2.6) },
    conditioner: { obj: cond, label: new THREE.Vector3(-2.2, TY + 0.85, 0.25) },
    cmpClean: { obj: cleaner, label: new THREE.Vector3(CX, 2.6, -0.8) },
    cmpLoad: { obj: front, label: new THREE.Vector3(1.5, 2.2, 1.75) },
  };
  return { group: g, parts, anim: { turn, swing, spin, cArm, disk, drops, rollers, dryer } };
}

/* ---------- 布局 ---------- */
export const BAYS = {
  entry:   { x0: -36, x1: -28.5 },
  clean:   { x0: -28.5, x1: -22.5, num: '01', name: '清洗' },
  depo:    { x0: -22.5, x1: -16, num: '02', name: '薄膜沉积' },
  track:   { x0: -16, x1: -5.5, num: '03', name: '涂胶显影' },
  scanner: { x0: -5.5, x1: 4.5, num: '04', name: '光刻' },
  etch:    { x0: 4.5, x1: 13.5, num: '05', name: '刻蚀' },
  strip:   { x0: 13.5, x1: 19.5, num: '06', name: '去胶' },
  metro:   { x0: 19.5, x1: 26, num: '07', name: '量检测' },
  implant: { x0: 26, x1: 34, num: '08', name: '离子注入' },
  cmp:     { x0: 34, x1: 42, num: '09', name: 'CMP 抛光' },
};
export const STATION_ORDER = ['clean', 'depo', 'track', 'scanner', 'etch', 'strip', 'metro', 'implant', 'cmp'];
// 镜头从哪个方向看每台设备（x 向右、y 向上、z 朝参观通道）
export const VIEW_DIR = {
  entry: [0.3, 0.45, 1], track: [0.18, 0.34, 1], scanner: [0.4, 0.34, 1], etch: [0.45, 0.6, 1],
  clean: [0.4, 0.8, 1], depo: [0.4, 0.66, 1], strip: [0.3, 0.85, 1], metro: [0.3, 0.55, 1],
  implant: [0.2, 0.55, 1], cmp: [-0.25, 0.8, 1],
};
const NUMS = { clean: '01', depo: '02', track: '03', scanner: '04', etch: '05', strip: '06', metro: '07', implant: '08', cmp: '09' };

export function buildFactory(scene, { machines, onPickMachine, onPickPart }) {
  buildHall(scene);
  const carts = buildRail(scene);
  const stations = {};
  const pickables = [];

  for (const [id, b] of Object.entries(BAYS)) {
    if (!b.num) continue;
    const yellow = id === 'track' || id === 'scanner';
    buildBay(scene, b.x0, b.x1, b.num, b.name, yellow ? 0xf0d08a : null);
  }

  function addStationLabel(id, pos, wip) {
    const name = machines[id].title.replace(/（.*）/, '');
    const lbl = makeLabel(`<span class="no">${NUMS[id] || ''}</span>${name}`, 'label3d' + (wip ? ' wip' : ''), () => onPickMachine(id));
    lbl.position.copy(pos);
    scene.add(lbl);
    return lbl;
  }

  const track = buildTrack();
  track.group.position.set(-10.6, 0, -2.75);
  const scanner = buildScanner();
  scanner.group.position.set(-1.3, 0, -3.1);
  const etch = buildEtch();
  etch.group.position.set(9, 0, -3.5);
  const clean = buildCleaner();
  clean.group.position.set(-25.0, 0, -3.2);
  const depo = buildDepo();
  depo.group.position.set(-19.2, 0, -3.6);
  const strip = buildStrip();
  strip.group.position.set(16.5, 0, -2.9);
  const metro = buildMetro();
  metro.group.position.set(22.3, 0, -2.6);
  const implant = buildImplanter();
  implant.group.position.set(30.3, 0, -3.3);
  const cmp = buildCMP();
  cmp.group.position.set(37.7, 0, -3.3);

  for (const [id, st, labelPos] of [
    ['clean', clean, [0, 3.1, 1.6]],
    ['depo', depo, [0, 2.95, 1.9]],
    ['track', track, [0, 3.15, 0.6]],
    ['scanner', scanner, [0, 3.65, 0.8]],
    ['etch', etch, [-0.8, 2.85, 2.2]],
    ['strip', strip, [0, 2.75, 1.3]],
    ['metro', metro, [0, 3.0, 0.8]],
    ['implant', implant, [-0.4, 3.0, 1.2]],
    ['cmp', cmp, [0.2, 3.05, 1.2]],
  ]) {
    scene.add(st.group);
    pickables.push(st.group);
    scene.add(contactShadow(st.group));
    st.label = addStationLabel(id, st.group.position.clone().add(new THREE.Vector3(...labelPos)), false);
    st.partLabels = [];
    for (const [pid, info] of Object.entries(st.parts)) {
      const pl = makeLabel(PART_NAMES[pid] || pid, 'partlabel', () => onPickPart(pid));
      pl.position.copy(info.label);
      st.group.add(pl);
      pl.visible = false;
      st.partLabels.push(pl);
    }
    stations[id] = st;
  }

  // 光刻区的黄光：两盏暖黄灯 + 黄色灯板 + 黄色地面
  for (const x of [-10.5, -1]) {
    const yl = new THREE.PointLight(0xffc860, 40, 13, 1.3);
    yl.position.set(x, 4.9, -2.2);
    scene.add(yl);
  }

  // 黄光区的墙面也染成琥珀色
  const amberWall = new THREE.Mesh(new THREE.PlaneGeometry(20.5, HALL.ceil - 0.4), new THREE.MeshBasicMaterial({ color: 0xf3d79a, transparent: true, opacity: 0.55, depthWrite: false }));
  amberWall.position.set(-5.75, HALL.ceil / 2 + 0.1, HALL.back + 0.16);
  scene.add(amberWall);
  const zl = makeLabel('黄光区', 'label3d zone');
  zl.position.set(-5.5, 4.95, HALL.back + 0.3);
  scene.add(zl);

  // 入口：晶圆盒停靠台
  const dock = new THREE.Group();
  dock.add(rbox(1.3, 0.95, 1.0, M.body, 0, 0.48, 0, 0.05));
  dock.add(box(1.32, 0.05, 1.02, M.tan, 0, 0.93, 0));
  const df = makeFoup(); df.position.set(0, 0.96, 0); dock.add(df);
  const sc = screen(0.4, 0.26); sc.position.set(0.45, 1.25, 0.3); sc.rotation.x = -0.3; dock.add(sc);
  // 晶圆盒货架（自动仓库）和天车放货口
  const stock = new THREE.Group();
  stock.add(rbox(3.2, 2.6, 1.2, M.body, 0, 1.3, 0, 0.05));
  stock.add(box(3.0, 2.2, 0.02, M.glass, 0, 1.35, 0.61));
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
    stock.add(box(0.7, 0.03, 0.9, M.tanMatte, -1.1 + k * 0.73, 0.55 + r * 0.72, 0));
    if ((r + k) % 3 !== 1) { const f = makeFoup(); f.position.set(-1.1 + k * 0.73, 0.57 + r * 0.72, 0); stock.add(f); }
  }
  stock.add(box(3.22, 0.08, 1.22, M.tan, 0, 2.5, 0));
  const pl = nameplate('晶圆盒仓库', 0.6, 0.14); pl.position.set(-0.9, 2.3, 0.62); stock.add(pl);
  stock.position.set(-31.5, 0, -4.2);
  scene.add(stock);
  dock.add(box(0.05, RAIL.y - 1.4, 0.05, M.steel, -0.45, (RAIL.y + 1.4) / 2, 0.3)); // 天车放货的吊带示意
  dock.position.set(-31.5, 0, -1.6);
  tag(dock, { machineId: 'entry' });
  tag(stock, { machineId: 'entry' });
  pickables.push(stock);
  scene.add(dock);
  pickables.push(dock);
  const entryLabel = makeLabel('<span class="no">00</span>入口 · 晶圆盒', 'label3d', () => onPickMachine('entry'));
  entryLabel.position.set(-31.5, 2.0, -1.6);
  scene.add(entryLabel);
  const entryG = new THREE.Group();
  entryG.add(dock, stock);
  scene.add(entryG);
  stations.entry = { group: entryG, label: entryLabel, partLabels: [], parts: {} };

  // 阴影：实体投影，透明的玻璃不投影
  scene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = !o.material?.transparent;
      o.receiveShadow = true;
    }
  });

  // 主角晶圆在每一步的停靠点（世界坐标），以及进出设备的路线
  scene.updateMatrixWorld(true);
  const wp = (grp, x, y, z) => grp.localToWorld(new THREE.Vector3(x, y, z));
  const cleanCh = clean.parts.cleanChamber.obj.children[5]; // 右侧下层后排的清洗腔
  const chamber0 = etch.parts.etchChamber.obj.children[0];
  const anchors = {
    start: { pos: wp(dock, 0, 1.42, 0) },
    clean: { pos: cleanCh.localToWorld(new THREE.Vector3(-0.05, 1.25, 0)) },
    film: { pos: depo.parts.cvdChamber.obj.children[0].localToWorld(new THREE.Vector3(0, 0.97, 0)) },
    coat: { pos: wp(track.group, -1.65, 1.255, 0.45) },
    expose: {
      pos: wp(scanner.group, -0.6, 1.035, 0.35),
      approach: [wp(scanner.group, 0.95, 1.45, 2.2), wp(scanner.group, 0.95, 1.45, 0.35), wp(scanner.group, 0.95, 1.035, 0.35)],
      follow: scanner.anim.waferStage.userData.stages[0],
    },
    develop: { pos: wp(track.group, 1.65, 1.255, 0.45) },
    etch: { pos: chamber0.localToWorld(new THREE.Vector3(0, 0.96, 0)) },
    strip: { pos: wp(strip.group, -0.65, 1.1, -0.3) },
    inspect: {
      pos: wp(metro.group, 0.3, 1.075, -0.6),
      approach: [wp(metro.group, -0.6, 1.6, 1.4), wp(metro.group, -0.6, 1.6, -0.6), wp(metro.group, 0.3, 1.6, -0.6)],
      follow: metro.anim.xy, followDy: 0.095,
    },
  };

  return { stations, pickables, carts, anchors, anim: { track: track.anim, scanner: scanner.anim, etch: etch.anim, clean: clean.anim, depo: depo.anim, strip: strip.anim, metro: metro.anim, implant: implant.anim, cmp: cmp.anim } };
}

const PART_NAMES = {
  coater: '涂胶单元', developer: '显影单元', hotplate: '热盘', trackRobot: '机械手',
  lightSource: '光源', reticleStage: '掩膜台', lens: '投影物镜', waferStage: '晶圆台',
  etchChamber: '反应腔', transferRobot: '真空传输腔', efem: '装载口', rfGen: '射频电源',
  cleanChamber: '清洗腔', cleanRobot: '机械手', chemSupply: '药液供应柜', cleanLoad: '装载口',
  cvdChamber: '化学气相沉积腔', pvdChamber: '溅射腔', depoTransfer: '真空传输腔', gasBox: '特气柜',
  ashChamber: '灰化腔', plasmaSource: '等离子体源', stripLoad: '装载口',
  inspStage: '精密载台', inspColumn: '镜筒', inspConsole: '分析终端',
  ionSource: '离子源', analyzerMagnet: '质量分析磁铁', accelTube: '加速管', beamline: '扫描与束流线', endStation: '靶室（晶圆台）', implantLoad: '装载口',
  cmpPlaten: '抛光台和抛光垫', cmpHead: '抛光头', slurryArm: '研磨液滴管', conditioner: '修整器', cmpClean: '清洗干燥模块', cmpLoad: '装载口',
};

/* ---------- 主角晶圆 ---------- */
export function makeHeroWafer() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.4 });
  const side = new THREE.MeshStandardMaterial({ color: 0x9a9da2, roughness: 0.3, metalness: 0.6 });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 64), [side, mat, side]);
  g.add(disk);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.2, 48), new THREE.MeshBasicMaterial({ color: COLORS.tan, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  g.add(ring);
  // 发光的金边
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.009, 10, 64), new THREE.MeshBasicMaterial({ color: 0xf0d6a8 }));
  edge.rotation.x = Math.PI / 2;
  g.add(edge);
  g.userData.topMat = mat;
  g.userData.ring = ring;
  return g;
}
