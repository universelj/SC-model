// 搭建工厂场景：洁净室参观通道、天车轨道、涂胶显影机、光刻机、刻蚀机，以及待建站点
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
  panel: new THREE.MeshStandardMaterial({ color: 0xeae7e1, roughness: 0.45, metalness: 0.05 }),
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
  ghost: new THREE.MeshStandardMaterial({ color: 0xf1ebe1, roughness: 0.5, transparent: true, opacity: 0.55 }),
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
  g.fillStyle = '#eeebe6'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#e2ded7';
  for (let y = 12; y < 256; y += 16) for (let x = 12; x < 256; x += 16) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
  g.strokeStyle = '#d6d1c9'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 253, 253);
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
  walk.position.set(cx, 0.004, 2.0);
  scene.add(walk);
  for (const z of [0.38, 3.6]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.06), new THREE.MeshBasicMaterial({ color: COLORS.tan }));
    line.rotation.x = -Math.PI / 2;
    line.position.set(cx, 0.006, z);
    scene.add(line);
  }
  // 通道边的玻璃护栏
  scene.add(box(W, 0.9, 0.02, M.glass, cx, 0.55, 0.3));
  scene.add(box(W, 0.05, 0.07, M.tan, cx, 1.02, 0.3));
  scene.add(box(W, 0.1, 0.08, M.panel, cx, 0.05, 0.3));
  for (let x = HALL.x0; x <= HALL.x1; x += 3) scene.add(box(0.04, 0.95, 0.04, M.steel, x, 0.52, 0.3));

  // 后墙：浅色墙板 + 竖向分缝
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xefece7, roughness: 0.9 });
  scene.add(box(W, HALL.ceil, 0.2, wallMat, cx, HALL.ceil / 2, HALL.back));
  const seamMat = new THREE.MeshStandardMaterial({ color: 0xe2ddd5 });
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
  const yLampMat = new THREE.MeshBasicMaterial({ color: 0xffd36e, side: THREE.BackSide }); // 光刻区黄光灯板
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
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.3, 8.6), new THREE.MeshStandardMaterial({ color: zoneColor || 0xf3efe8, roughness: 0.85, transparent: true, opacity: 0.7 }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(cx, 0.003, -4.7);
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
  sign.position.set(cx, 4.2, HALL.back + 0.12);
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
  // 顶部“帽子”：掩模装载区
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

  // 掩模台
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

/* ---------- 待建站点：半透明的“预告”设备 ---------- */
function buildGhostTool(kind) {
  const g = new THREE.Group();
  const add = (m) => { g.add(m); return m; };
  const gm = M.ghost;
  if (kind === 'cluster') {
    add(rbox(2.6, 1.9, 1.0, gm, 0, 0.95, 0.9));
    const hex = add(cyl(0.9, 0.9, 0.9, gm, 6, 0, 0.45, -0.6)); hex.rotation.y = Math.PI / 6;
    for (const a of [0.9, 1.5, 2.1].map((t) => t * Math.PI)) add(cyl(0.45, 0.45, 1.3, gm, 32, Math.cos(a) * 1.5, 0.65, -0.6 + Math.sin(a) * 1.2));
  } else if (kind === 'bench') {
    add(rbox(3.4, 1.0, 1.6, gm, 0, 0.5, 0));
    add(rbox(3.4, 1.0, 0.9, gm, 0, 1.5, -0.35));
    for (let i = 0; i < 4; i++) add(cyl(0.25, 0.25, 0.1, gm, 24, -1.2 + i * 0.8, 1.05, 0.35));
  } else if (kind === 'tall') {
    add(rbox(2.4, 2.3, 1.8, gm, 0, 1.15, 0));
    add(rbox(1.0, 1.4, 1.2, gm, 1.8, 0.7, 0.2));
  } else if (kind === 'implant') {
    add(rbox(1.6, 2.0, 1.6, gm, -1.6, 1.0, -0.2));
    const beam = add(cyl(0.25, 0.25, 1.8, gm, 24, 0.1, 1.2, -0.2)); beam.rotation.z = Math.PI / 2;
    add(rbox(1.4, 1.8, 1.6, gm, 1.8, 0.9, -0.2));
  } else {
    add(rbox(2.8, 1.8, 1.8, gm, 0, 0.9, 0));
    for (const x of [-0.7, 0.7]) add(cyl(0.45, 0.45, 0.06, gm, 32, x, 1.84, 0));
  }
  g.add(rbox(4.2, 0.06, 3.0, M.tanMatte, 0, 0.03, 0, 0.02)); // 金色底座
  return g;
}

/* ---------- 布局 ---------- */
export const BAYS = {
  entry:   { x0: -36, x1: -28.5 },
  clean:   { x0: -28.5, x1: -22.5, num: '01', name: '清洗', ghost: 'bench' },
  depo:    { x0: -22.5, x1: -16, num: '02', name: '薄膜沉积', ghost: 'cluster' },
  track:   { x0: -16, x1: -5.5, num: '03', name: '涂胶显影' },
  scanner: { x0: -5.5, x1: 4.5, num: '04', name: '光刻' },
  etch:    { x0: 4.5, x1: 13.5, num: '05', name: '刻蚀' },
  strip:   { x0: 13.5, x1: 19.5, num: '06', name: '去胶', ghost: 'bench' },
  metro:   { x0: 19.5, x1: 26, num: '07', name: '量检测', ghost: 'tall' },
  implant: { x0: 26, x1: 34, num: '08', name: '离子注入', ghost: 'implant' },
  cmp:     { x0: 34, x1: 42, num: '09', name: 'CMP 抛光', ghost: 'box' },
};
export const STATION_ORDER = ['clean', 'depo', 'track', 'scanner', 'etch', 'strip', 'metro', 'implant', 'cmp'];
// 镜头从哪个方向看每台设备（x 向右、y 向上、z 朝参观通道）
export const VIEW_DIR = {
  entry: [0.3, 0.45, 1], track: [0.18, 0.34, 1], scanner: [0.4, 0.34, 1], etch: [0.45, 0.6, 1],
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
    buildBay(scene, b.x0, b.x1, b.num, b.name, yellow ? 0xf6e9c9 : null);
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

  for (const [id, st, labelPos] of [
    ['track', track, [0, 3.15, 0.6]],
    ['scanner', scanner, [0, 3.65, 0.8]],
    ['etch', etch, [-0.8, 2.85, 2.2]],
  ]) {
    scene.add(st.group);
    pickables.push(st.group);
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

  const zl = makeLabel('黄光区：光刻胶怕普通白光，所以这里用黄光照明', 'label3d zone');
  zl.position.set(-5.5, 4.95, HALL.back + 0.3);
  scene.add(zl);

  // 待建站点
  for (const id of ['clean', 'depo', 'strip', 'metro', 'implant', 'cmp']) {
    const b = BAYS[id];
    const g = buildGhostTool(b.ghost);
    g.position.set((b.x0 + b.x1) / 2, 0, -3.6);
    tag(g, { machineId: id });
    scene.add(g);
    pickables.push(g);
    const lbl = addStationLabel(id, new THREE.Vector3((b.x0 + b.x1) / 2, 2.9, -2.2), true);
    stations[id] = { group: g, label: lbl, partLabels: [], parts: {} };
  }

  // 入口：晶圆盒停靠台
  const dock = new THREE.Group();
  dock.add(rbox(1.3, 0.95, 1.0, M.body, 0, 0.48, 0, 0.05));
  dock.add(box(1.32, 0.05, 1.02, M.tan, 0, 0.93, 0));
  const df = makeFoup(); df.position.set(0, 0.96, 0); dock.add(df);
  const sc = screen(0.4, 0.26); sc.position.set(0.45, 1.25, 0.3); sc.rotation.x = -0.3; dock.add(sc);
  dock.position.set(-31.5, 0, -1.6);
  tag(dock, { machineId: 'entry' });
  scene.add(dock);
  pickables.push(dock);
  const entryLabel = makeLabel('<span class="no">00</span>入口 · 晶圆盒', 'label3d', () => onPickMachine('entry'));
  entryLabel.position.set(-31.5, 2.0, -1.6);
  scene.add(entryLabel);
  stations.entry = { group: dock, label: entryLabel, partLabels: [], parts: {} };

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
  const ghostPos = (id) => new THREE.Vector3((BAYS[id].x0 + BAYS[id].x1) / 2, 2.05, -2.0);
  const chamber0 = etch.parts.etchChamber.obj.children[0];
  const anchors = {
    start: { pos: wp(dock, 0, 1.42, 0) },
    clean: { pos: ghostPos('clean') },
    film: { pos: ghostPos('depo') },
    coat: { pos: wp(track.group, -1.65, 1.255, 0.45) },
    expose: {
      pos: wp(scanner.group, -0.6, 1.035, 0.35),
      approach: [wp(scanner.group, 0.95, 1.45, 2.2), wp(scanner.group, 0.95, 1.45, 0.35), wp(scanner.group, 0.95, 1.035, 0.35)],
      follow: scanner.anim.waferStage.userData.stages[0],
    },
    develop: { pos: wp(track.group, 1.65, 1.255, 0.45) },
    etch: { pos: chamber0.localToWorld(new THREE.Vector3(0, 0.96, 0)) },
    strip: { pos: ghostPos('strip') },
    inspect: { pos: ghostPos('metro') },
  };

  return { stations, pickables, carts, anchors, anim: { track: track.anim, scanner: scanner.anim, etch: etch.anim } };
}

const PART_NAMES = {
  coater: '涂胶单元', developer: '显影单元', hotplate: '热盘', trackRobot: '机械手',
  lightSource: '光源', reticleStage: '掩模台', lens: '投影物镜', waferStage: '晶圆台',
  etchChamber: '反应腔', transferRobot: '真空传输腔', efem: '装载口', rfGen: '射频电源',
};

/* ---------- 主角晶圆 ---------- */
export function makeHeroWafer() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.4 });
  const side = new THREE.MeshStandardMaterial({ color: 0x9a9da2, roughness: 0.3, metalness: 0.6 });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 64), [side, mat, side]);
  g.add(disk);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.215, 48), new THREE.MeshBasicMaterial({ color: COLORS.red, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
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
