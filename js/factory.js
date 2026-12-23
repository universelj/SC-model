// 搭建工厂场景：车间、天车轨道、光刻机、涂胶显影机、刻蚀机，以及待建站点
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

export const COLORS = {
  tan: 0xB09673,
  tanLight: 0xd8c8b0,
  red: 0xB22E29,
  darkRed: 0x69201C,
  dark: 0x313131,
  gray: 0xE0E0E0,
  white: 0xf3f2ef,
  floor: 0xf1eee9,
};

const M = {
  body: new THREE.MeshStandardMaterial({ color: COLORS.white, roughness: 0.55, metalness: 0.05 }),
  bodyWarm: new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.6 }),
  tan: new THREE.MeshStandardMaterial({ color: COLORS.tan, roughness: 0.5, metalness: 0.15 }),
  tanLight: new THREE.MeshStandardMaterial({ color: COLORS.tanLight, roughness: 0.6 }),
  dark: new THREE.MeshStandardMaterial({ color: COLORS.dark, roughness: 0.6, metalness: 0.2 }),
  gray: new THREE.MeshStandardMaterial({ color: 0xcfcfcf, roughness: 0.5, metalness: 0.3 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.3, metalness: 0.7 }),
  granite: new THREE.MeshStandardMaterial({ color: 0x55575a, roughness: 0.8 }),
  red: new THREE.MeshStandardMaterial({ color: COLORS.red, roughness: 0.5, emissive: COLORS.red, emissiveIntensity: 0.35 }),
  green: new THREE.MeshStandardMaterial({ color: 0x5f9a6a, emissive: 0x5f9a6a, emissiveIntensity: 0.5 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xdfe8ec, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false }),
  lensGlass: new THREE.MeshPhysicalMaterial({ color: 0xcfe0ea, roughness: 0.05, transparent: true, opacity: 0.6 }),
  silicon: new THREE.MeshStandardMaterial({ color: 0x8e9196, roughness: 0.25, metalness: 0.6 }),
  resist: new THREE.MeshStandardMaterial({ color: 0xd9b77e, roughness: 0.3 }),
  foup: new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.4, transparent: true, opacity: 0.92 }),
};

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

// 柔和的地面阴影，代替实时阴影，手机上也流畅
let shadowTex = null;
function softShadow(w, d) {
  if (!shadowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 10, 64, 64, 64);
    grd.addColorStop(0, 'rgba(0,0,0,0.28)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  return m;
}

// 给物体打上“可点击”的标记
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
  g.add(box(0.42, 0.34, 0.4, M.foup, 0, 0.17, 0));
  g.add(box(0.44, 0.04, 0.42, M.tan, 0, 0.36, 0));
  g.add(box(0.2, 0.05, 0.08, M.dark, 0, 0.41, 0));
  return g;
}

/* ---------- 车间 ---------- */
function buildHall(scene) {
  // 地面
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), new THREE.MeshStandardMaterial({ color: COLORS.floor, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(2, 0, -2);
  scene.add(floor);

  // 防静电地板的格子
  const grid = new THREE.GridHelper(120, 200, 0xdcd6cc, 0xe6e1d9);
  grid.position.set(2, 0.003, -2);
  grid.material.transparent = true;
  grid.material.opacity = 0.7;
  scene.add(grid);

  // 晶圆走的路线：地面上的金色引导线
  const path = new THREE.Mesh(new THREE.PlaneGeometry(92, 0.08), new THREE.MeshBasicMaterial({ color: COLORS.tan }));
  path.rotation.x = -Math.PI / 2;
  path.position.set(2, 0.006, -0.6);
  scene.add(path);

  // 后墙
  const wall = box(120, 6, 0.3, new THREE.MeshStandardMaterial({ color: 0xebe8e3, roughness: 0.95 }), 2, 3, -10);
  scene.add(wall);
  const wallBand = box(120, 0.25, 0.32, M.tanLight, 2, 1.0, -10);
  scene.add(wallBand);

  // 柱子
  for (let x = -44; x <= 48; x += 11.5) {
    scene.add(box(0.6, 6, 0.6, new THREE.MeshStandardMaterial({ color: 0xe9e6e0 }), x, 3, -9.6));
  }
  // 屋顶桁架上的洁净室过滤器（FFU），只做后半边，不挡视线
  const ffuMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf7, emissive: 0xffffff, emissiveIntensity: 0.25 });
  for (let x = -44; x <= 48; x += 2.4) {
    for (let z = -9; z <= -5.5; z += 1.8) {
      scene.add(box(2.2, 0.06, 1.6, ffuMat, x, 5.6, z));
    }
  }
}

/* ---------- 天车轨道（AMHS） ---------- */
export function buildRail(scene) {
  const rail = new THREE.Group();
  const y = 3.6, z = -1.4;
  rail.add(box(96, 0.08, 0.12, M.gray, 2, y, z));
  rail.add(box(96, 0.05, 0.3, M.steel, 2, y + 0.08, z));
  for (let x = -44; x <= 48; x += 4) {
    rail.add(box(0.05, 2.2, 0.05, M.gray, x, y + 1.15, z));
  }
  scene.add(rail);

  // 几辆来回跑的天车小车
  const carts = [];
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Group();
    c.add(box(0.5, 0.25, 0.4, M.body, 0, -0.1, 0));
    c.add(box(0.52, 0.06, 0.42, M.tan, 0, 0.03, 0));
    const f = makeFoup();
    f.position.y = -0.62;
    c.add(f);
    c.add(box(0.03, 0.4, 0.03, M.dark, 0.15, -0.35, 0));
    c.add(box(0.03, 0.4, 0.03, M.dark, -0.15, -0.35, 0));
    c.position.set(-40 + i * 24, y - 0.05, z);
    c.userData.speed = (i % 2 ? -1 : 1) * (1.4 + i * 0.25);
    scene.add(c);
    carts.push(c);
  }
  return carts;
}

/* ---------- 涂胶显影机 ---------- */
function buildTrack(onPick) {
  const g = new THREE.Group();
  tag(g, { machineId: 'track' });
  const L = 6;

  // 下柜（化学品、泵）
  g.add(box(L, 0.9, 2.0, M.body, 0, 0.45, 0));
  for (let i = 0; i < 6; i++) g.add(box(0.9, 0.7, 0.02, M.bodyWarm, -L / 2 + 0.55 + i * 0.98, 0.45, 1.01));
  g.add(box(L, 0.06, 2.02, M.tan, 0, 0.92, 0));

  // 后排：热盘塔
  const hot = new THREE.Group();
  tag(hot, { partId: 'hotplate' });
  for (let s = 0; s < 3; s++) {
    for (let i = 0; i < 4; i++) {
      const y = 1.15 + i * 0.32;
      hot.add(box(0.95, 0.28, 0.75, M.body, -1.9 + s * 1.9, y, -0.55));
      hot.add(box(0.85, 0.04, 0.02, i === 1 ? M.red : M.tan, -1.9 + s * 1.9, y, -0.16));
    }
  }
  g.add(hot);
  g.add(box(L, 0.1, 0.9, M.body, 0, 2.48, -0.55));

  // 前排：涂胶碗和显影碗（透明罩里能看见）
  function bowl(x, partId, color) {
    const b = new THREE.Group();
    tag(b, { partId });
    b.add(cyl(0.36, 0.3, 0.22, M.gray, 40, 0, 1.05, 0));
    b.add(cyl(0.3, 0.3, 0.2, M.dark, 40, 0, 1.08, 0));
    const chuck = new THREE.Group();
    const wafer = cyl(0.15, 0.15, 0.01, new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.3 }), 48, 0, 1.19, 0);
    chuck.add(wafer);
    chuck.add(box(0.3, 0.012, 0.02, M.dark, 0, 1.196, 0)); // 让旋转看得出来
    b.add(chuck);
    b.userData.spinner = chuck;
    // 喷嘴臂
    b.add(box(0.03, 0.35, 0.03, M.steel, 0.42, 1.25, 0));
    b.add(box(0.4, 0.03, 0.03, M.steel, 0.22, 1.42, 0));
    b.add(cyl(0.02, 0.01, 0.08, M.tan, 12, 0.03, 1.37, 0));
    b.position.set(x, 0, 0.45);
    return b;
  }
  const coater = bowl(-1.5, 'coater', 0xd9b77e);
  const developer = bowl(1.5, 'developer', 0xb9c4cc);
  g.add(coater, developer);

  // 前排中间：机械手
  const robot = new THREE.Group();
  tag(robot, { partId: 'trackRobot' });
  robot.add(cyl(0.16, 0.18, 0.25, M.dark, 24, 0, 1.08, 0));
  const arm = new THREE.Group();
  arm.position.y = 1.25;
  arm.add(box(0.5, 0.06, 0.12, M.tan, 0.2, 0, 0));
  arm.add(box(0.35, 0.05, 0.1, M.body, 0.55, 0.05, 0));
  arm.add(cyl(0.15, 0.15, 0.01, M.silicon, 32, 0.75, 0.09, 0));
  robot.add(arm);
  robot.position.set(0, 0, 0.45);
  robot.userData.arm = arm;
  g.add(robot);
  g.add(box(L - 0.4, 0.03, 0.05, M.steel, 0, 0.96, 0.85)); // 机械手导轨

  // 透明罩
  g.add(box(L, 0.9, 0.95, M.glass, 0, 1.38, 0.5));
  g.add(box(L, 0.05, 0.97, M.body, 0, 1.85, 0.5));
  // 罩子框架
  for (const x of [-L / 2, -L / 6, L / 6, L / 2]) g.add(box(0.05, 0.9, 0.05, M.body, x, 1.38, 0.97));

  // 左端装载口
  const lp = box(0.7, 1.6, 2.0, M.body, -L / 2 - 0.35, 0.8, 0);
  g.add(lp);
  g.add(box(0.6, 0.06, 0.6, M.tan, -L / 2 - 0.35, 0.9, 1.2));
  const f = makeFoup(); f.position.set(-L / 2 - 0.35, 0.93, 1.2); g.add(f);
  // 右端接口模块（连向光刻机）
  g.add(box(0.8, 1.9, 1.8, M.body, L / 2 + 0.4, 0.95, -0.1));
  g.add(box(0.82, 0.08, 1.82, M.tan, L / 2 + 0.4, 1.6, -0.1));

  // 状态灯塔
  g.add(cyl(0.04, 0.04, 0.35, M.gray, 12, -L / 2 - 0.55, 1.8, 0.8));
  g.add(cyl(0.05, 0.05, 0.08, M.green, 12, -L / 2 - 0.55, 2.0, 0.8));
  g.add(cyl(0.05, 0.05, 0.08, M.tanLight, 12, -L / 2 - 0.55, 2.09, 0.8));

  g.add(softShadow(L + 3, 3.5));

  const parts = {
    coater: { obj: coater, label: new THREE.Vector3(-1.5, 1.95, 0.6) },
    developer: { obj: developer, label: new THREE.Vector3(1.5, 1.95, 0.6) },
    hotplate: { obj: hot, label: new THREE.Vector3(-1.9, 2.7, -0.55) },
    trackRobot: { obj: robot, label: new THREE.Vector3(0, 1.7, 0.9) },
  };
  return { group: g, parts, anim: { coater, developer, robot } };
}

/* ---------- 光刻机 ---------- */
function buildScanner() {
  const g = new THREE.Group();
  tag(g, { machineId: 'scanner' });
  const W = 4.2, H = 2.7, D = 3.0;

  // 外壳：留出前面的观察窗，能看到内部
  g.add(box(W, 0.5, D, M.body, 0, 0.25, 0));          // 底座
  g.add(box(W, H, 0.1, M.body, 0, H / 2, -D / 2));    // 后板
  g.add(box(0.1, H, D, M.body, -W / 2, H / 2, 0));    // 左板
  g.add(box(0.1, H, D, M.body, W / 2, H / 2, 0));     // 右板
  g.add(box(W, 0.12, D, M.body, 0, H, 0));            // 顶板
  g.add(box(W, 0.7, 0.1, M.body, 0, 0.85, D / 2));    // 前下板
  g.add(box(W, H - 1.2, 0.04, M.glass, 0, 1.2 + (H - 1.2) / 2, D / 2)); // 观察窗
  g.add(box(W + 0.02, 0.14, D + 0.02, M.tan, 0, H - 0.25, 0));          // 金色腰线
  g.add(box(W + 0.02, 0.05, 0.12, M.tan, 0, 1.2, D / 2));
  // 侧面的电控柜
  g.add(box(0.9, H, D, M.bodyWarm, W / 2 + 0.45, H / 2, 0));
  for (let i = 0; i < 3; i++) g.add(box(0.02, 0.6, 0.7, M.tanLight, W / 2 + 0.91, 0.6 + i * 0.75, 0.6));
  g.add(box(0.06, 0.06, 0.02, M.red, W / 2 + 0.6, 2.2, D / 2 + 0.01)); // 急停按钮

  // 内部：花岗岩基座 + 晶圆台
  const waferStage = new THREE.Group();
  tag(waferStage, { partId: 'waferStage' });
  waferStage.add(box(3.2, 0.25, 2.0, M.granite, 0, 0.62, 0.1));
  const stageA = new THREE.Group();
  stageA.add(box(0.7, 0.18, 0.7, M.body, 0, 0, 0));
  stageA.add(box(0.72, 0.03, 0.72, M.tan, 0, 0.1, 0));
  stageA.add(cyl(0.15, 0.15, 0.012, M.resist, 48, 0, 0.12, 0));
  stageA.position.set(-0.55, 0.84, 0.3);
  const stageB = stageA.clone();
  stageB.position.set(0.95, 0.84, 0.3);
  waferStage.add(stageA, stageB);
  waferStage.userData.stages = [stageA, stageB];
  g.add(waferStage);

  // 投影物镜：一摞镜片筒
  const lens = new THREE.Group();
  tag(lens, { partId: 'lens' });
  const rings = [0.34, 0.4, 0.44, 0.42, 0.36, 0.3, 0.26];
  rings.forEach((r, i) => {
    lens.add(cyl(r, r, 0.14, i % 2 ? M.steel : M.body, 40, 0, 1.12 + i * 0.15, 0));
    if (i % 2 === 0) lens.add(cyl(r * 0.6, r * 0.6, 0.02, M.lensGlass, 32, 0, 1.12 + i * 0.15 + 0.08, 0));
  });
  lens.add(cyl(0.48, 0.48, 0.05, M.tan, 40, 0, 1.6, 0));
  lens.position.set(-0.55, 0, 0.3);
  g.add(lens);

  // 掩模台
  const reticleStage = new THREE.Group();
  tag(reticleStage, { partId: 'reticleStage' });
  reticleStage.add(box(1.5, 0.08, 0.9, M.granite, 0, 2.3, 0));
  const reticle = new THREE.Group();
  reticle.add(box(0.5, 0.05, 0.5, M.body, 0, 0, 0));
  // 掩模版：带电路图案的“底片”
  const rc = document.createElement('canvas');
  rc.width = rc.height = 128;
  const rg = rc.getContext('2d');
  rg.fillStyle = '#e9e2d4'; rg.fillRect(0, 0, 128, 128);
  rg.fillStyle = '#8a7356';
  for (let i = 0; i < 9; i++) rg.fillRect(14 + i * 11, 14, 5, 100);
  rg.fillRect(14, 60, 100, 6);
  const reticleTex = new THREE.CanvasTexture(rc);
  reticle.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.34), new THREE.MeshStandardMaterial({ map: reticleTex, emissive: 0xffffff, emissiveMap: reticleTex, emissiveIntensity: 0.35 })));
  reticle.children[1].position.y = 0.035;
  reticle.position.set(0, 2.38, 0);
  reticleStage.add(reticle);
  reticleStage.userData.reticle = reticle;
  reticleStage.position.set(-0.55, 0, 0.3);
  g.add(reticleStage);

  // 曝光的光束（从掩模到晶圆）
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.12, 1.4, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x9fb6ff, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide })
  );
  beam.position.set(-0.55, 1.58, 0.3);
  g.add(beam);

  // 后方的光源（激光器）和光路管道
  const light = new THREE.Group();
  tag(light, { partId: 'lightSource' });
  light.add(box(1.8, 2.0, 1.4, M.body, 0, 1.0, 0));
  light.add(box(1.82, 0.12, 1.42, M.tan, 0, 1.7, 0));
  light.add(box(0.5, 0.5, 0.02, M.dark, -0.4, 1.1, 0.71));
  light.add(cyl(0.05, 0.05, 0.08, M.green, 12, 0.5, 1.2, 0.72));
  light.children[light.children.length - 1].rotation.x = Math.PI / 2;
  // 光路管
  const pipe = cyl(0.12, 0.12, 2.1, M.steel, 20, 0, 2.15, 1.45);
  pipe.rotation.x = Math.PI / 2;
  light.add(pipe);
  light.add(cyl(0.12, 0.12, 0.3, M.steel, 20, 0, 2.0, 0.6));
  light.position.set(-0.55, 0, -D / 2 - 1.6);
  g.add(light);
  g.add(softShadow(W + 2.5, D + 4));

  const parts = {
    lightSource: { obj: light, label: new THREE.Vector3(-0.55, 2.35, -D / 2 - 1.6) },
    reticleStage: { obj: reticleStage, label: new THREE.Vector3(0.4, 2.55, 0.6) },
    lens: { obj: lens, label: new THREE.Vector3(-1.4, 1.65, 0.8) },
    waferStage: { obj: waferStage, label: new THREE.Vector3(1.2, 1.15, 0.9) },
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
  efem.add(box(3.0, 2.0, 1.0, M.body, 0, 1.0, 0));
  efem.add(box(3.02, 0.1, 1.02, M.tan, 0, 1.75, 0));
  for (let i = -1; i <= 1; i++) {
    efem.add(box(0.6, 0.05, 0.55, M.tan, i * 0.95, 0.9, 0.78));
    efem.add(box(0.6, 0.85, 0.1, M.bodyWarm, i * 0.95, 0.45, 0.6));
    const f = makeFoup(); f.position.set(i * 0.95, 0.93, 0.78); efem.add(f);
  }
  efem.position.set(0, 0, 1.6);
  g.add(efem);

  // 两个过渡舱（Load Lock）
  g.add(box(0.7, 0.6, 0.8, M.gray, -0.55, 1.0, 0.7));
  g.add(box(0.7, 0.6, 0.8, M.gray, 0.55, 1.0, 0.7));
  g.add(box(2.2, 0.75, 0.9, M.body, 0, 0.35, 0.7));

  // 中央真空传输腔（六边形）
  const transfer = new THREE.Group();
  tag(transfer, { partId: 'transferRobot' });
  const hex = cyl(1.15, 1.15, 0.6, M.steel, 6, 0, 1.0, 0);
  hex.rotation.y = Math.PI / 6;
  transfer.add(hex);
  const lid = cyl(1.1, 1.1, 0.02, M.glass, 6, 0, 1.31, 0);
  lid.rotation.y = Math.PI / 6;
  transfer.add(lid);
  const hexBase = cyl(1.2, 1.2, 0.7, M.body, 6, 0, 0.35, 0);
  hexBase.rotation.y = Math.PI / 6;
  transfer.add(hexBase);
  // 机械手
  const robot = new THREE.Group();
  robot.add(cyl(0.18, 0.18, 0.1, M.dark, 24, 0, 1.33, 0));
  const arm = new THREE.Group();
  arm.position.y = 1.4;
  arm.add(box(0.6, 0.05, 0.12, M.tan, 0.3, 0, 0));
  arm.add(box(0.45, 0.04, 0.1, M.body, 0.75, 0.04, 0));
  arm.add(cyl(0.15, 0.15, 0.01, M.silicon, 32, 0.95, 0.07, 0));
  robot.add(arm);
  transfer.add(robot);
  transfer.position.set(0, 0, -1.2);
  g.add(transfer);

  // 四个反应腔
  const chambers = new THREE.Group();
  tag(chambers, { partId: 'etchChamber' });
  const plasmas = [];
  const angles = [Math.PI * 0.85, Math.PI * 1.25, Math.PI * 1.75, Math.PI * 0.15];
  angles.forEach((a, idx) => {
    const ch = new THREE.Group();
    const r = 1.95;
    ch.position.set(Math.cos(a) * r, 0, -1.2 + Math.sin(a) * r);
    ch.add(box(1.1, 0.75, 1.1, M.body, 0, 0.375, 0));         // 底柜
    // 腔体：上下是金属环，中间做成半透明，能看见里面的晶圆和等离子体
    ch.add(cyl(0.56, 0.56, 0.12, M.steel, 40, 0, 0.81, 0));
    ch.add(cyl(0.55, 0.55, 0.5, M.glass, 40, 0, 1.12, 0));
    ch.add(cyl(0.56, 0.56, 0.12, M.steel, 40, 0, 1.43, 0));
    ch.add(cyl(0.57, 0.57, 0.05, M.tan, 40, 0, 1.51, 0));
    ch.add(box(0.5, 0.35, 0.5, M.body, 0, 1.71, 0));          // 顶上的射频匹配器
    ch.add(box(0.52, 0.04, 0.52, M.tan, 0, 1.89, 0));
    ch.add(cyl(0.22, 0.22, 0.05, M.dark, 32, 0, 0.9, 0));     // 静电卡盘
    if (idx !== 0) ch.add(cyl(0.15, 0.15, 0.01, M.silicon, 40, 0, 0.93, 0));
    const plasma = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 0.3, 32),
      new THREE.MeshBasicMaterial({ color: 0xc89ad8, transparent: true, opacity: 0.45, depthWrite: false })
    );
    plasma.position.y = 1.1;
    plasma.userData.phase = idx * 1.3;
    ch.add(plasma);
    plasmas.push(plasma);
    // 连到传输腔的阀门
    const dx = -ch.position.x, dz = -1.2 - ch.position.z;
    const len = Math.hypot(dx, dz);
    const valve = box(0.5, 0.45, 0.35, M.gray, (dx / len) * 0.7, 1.05, (dz / len) * 0.7);
    valve.rotation.y = Math.atan2(dx, dz);
    ch.add(valve);
    chambers.add(ch);
  });
  // 让腔体半透明一点，看得见里面的等离子体
  g.add(chambers);

  // 后方：射频电源机柜 + 气柜
  const rf = new THREE.Group();
  tag(rf, { partId: 'rfGen' });
  for (let i = 0; i < 3; i++) {
    rf.add(box(0.8, 1.8, 0.8, M.body, -1.0 + i * 0.95, 0.9, 0));
    for (let k = 0; k < 4; k++) rf.add(box(0.7, 0.3, 0.02, k === 0 ? M.tan : M.bodyWarm, -1.0 + i * 0.95, 0.4 + k * 0.38, 0.41));
    rf.add(box(0.05, 0.05, 0.02, M.green, -0.75 + i * 0.95, 1.65, 0.42));
  }
  rf.position.set(0, 0, -4.4);
  g.add(rf);
  g.add(box(1.0, 2.0, 0.9, M.bodyWarm, 2.3, 1.0, -4.4)); // 气柜
  g.add(box(1.02, 0.1, 0.92, M.red, 2.3, 1.85, -4.4));
  // 管线
  const cable = cyl(0.06, 0.06, 2.2, M.dark, 10, 0, 1.9, -3.3);
  cable.rotation.x = Math.PI / 2;
  g.add(cable);

  g.add(softShadow(6.5, 8));

  const parts = {
    etchChamber: { obj: chambers, label: new THREE.Vector3(-2.2, 2.1, -0.6) },
    transferRobot: { obj: transfer, label: new THREE.Vector3(0.6, 1.75, -1.2) },
    efem: { obj: efem, label: new THREE.Vector3(1.3, 2.1, 1.6) },
    rfGen: { obj: rf, label: new THREE.Vector3(0, 2.1, -4.4) },
  };
  return { group: g, parts, anim: { robotArm: robot, plasmas } };
}

/* ---------- 待建站点 ---------- */
function buildPlaceholder(w, h, d) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  const b = box(w, h, d, mat, 0, h / 2, 0);
  g.add(b);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
    new THREE.LineDashedMaterial({ color: COLORS.tan, dashSize: 0.2, gapSize: 0.12 })
  );
  edges.position.y = h / 2;
  edges.computeLineDistances();
  g.add(edges);
  g.add(softShadow(w + 1.5, d + 1.5));
  return g;
}

/* ---------- 组装 ---------- */
// 每个站点的位置、相机视角、晶圆停靠点
export const LAYOUT = {
  entry:   { x: -46, wafer: [-46, 1.0, -1.4], view: { pos: [-41, 3.2, 6], target: [-46, 1.4, -2] } },
  clean:   { x: -38, wafer: [-38, 1.25, -2.4], view: { pos: [-35, 4, 6.5], target: [-38, 1.2, -3] } },
  depo:    { x: -29, wafer: [-29, 1.25, -2.4], view: { pos: [-26, 4, 6.5], target: [-29, 1.2, -3] } },
  track:   { x: -17, wafer: [-18.5, 1.2, -3.35], view: { pos: [-15.5, 3.6, 4.2], target: [-17, 1.3, -3.8] } },
  scanner: { x: -8.5, wafer: [-9.05, 0.97, -3.6], view: { pos: [-6, 3.3, 3.6], target: [-8.8, 1.4, -4.2] } },
  etch:    { x: 4, wafer: [4, 1.3, -5.2], view: { pos: [8.5, 5.8, 4.2], target: [4, 1.0, -4.3] } },
  strip:   { x: 15, wafer: [15, 1.25, -2.4], view: { pos: [18, 4, 6.5], target: [15, 1.2, -3] } },
  metro:   { x: 24, wafer: [24, 1.25, -2.4], view: { pos: [27, 4, 6.5], target: [24, 1.2, -3] } },
  implant: { x: 33, view: { pos: [36, 4, 6.5], target: [33, 1.2, -3] } },
  cmp:     { x: 42, view: { pos: [45, 4, 6.5], target: [42, 1.2, -3] } },
};

export const STATION_ORDER = ['clean', 'depo', 'track', 'scanner', 'etch', 'strip', 'metro', 'implant', 'cmp'];
const NUMS = { clean: '①', depo: '②', track: '③', scanner: '④', etch: '⑤', strip: '⑥', metro: '⑦', implant: '⑧', cmp: '⑨' };

export function buildFactory(scene, { machines, onPickMachine, onPickPart }) {
  buildHall(scene);
  const carts = buildRail(scene);

  const stations = {};   // id -> { group, parts, anim, label, partLabels }
  const pickables = [];

  function addStationLabel(id, pos, wip) {
    const name = machines[id].title.replace(/（.*）/, '');
    const lbl = makeLabel(`<span class="no">${NUMS[id] || ''}</span>${name}${wip ? ' · 建设中' : ''}`, 'label3d' + (wip ? ' wip' : ''), () => onPickMachine(id));
    lbl.position.copy(pos);
    scene.add(lbl);
    return lbl;
  }

  // 已建成的三台设备
  const track = buildTrack();
  track.group.position.set(-17, 0, -4.3);
  const scanner = buildScanner();
  scanner.group.position.set(-8.5, 0, -4.5);
  const etch = buildEtch();
  etch.group.position.set(4, 0, -3.8);

  for (const [id, st, labelY] of [['track', track, 3.1], ['scanner', scanner, 3.3], ['etch', etch, 2.9]]) {
    scene.add(st.group);
    pickables.push(st.group);
    const p = st.group.position.clone();
    st.label = addStationLabel(id, new THREE.Vector3(p.x, labelY, p.z + (id === 'etch' ? 2.2 : 1.2)), false);
    st.partLabels = [];
    for (const [pid, info] of Object.entries(st.parts)) {
      const pl = makeLabel(machinesParts[pid] || pid, 'partlabel', () => onPickPart(pid));
      pl.position.copy(info.label);
      st.group.add(pl);
      pl.visible = false;
      st.partLabels.push(pl);
    }
    stations[id] = st;
  }

  // 黄光区：光刻区的标识和暖色地面
  const yellowZone = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.MeshBasicMaterial({ color: 0xf5e7c4, transparent: true, opacity: 0.55, depthWrite: false }));
  yellowZone.rotation.x = -Math.PI / 2;
  yellowZone.position.set(-12.5, 0.008, -4.6);
  scene.add(yellowZone);
  const zoneLight = new THREE.PointLight(0xffd98a, 6, 16, 1.6);
  zoneLight.position.set(-12.5, 5, -3.5);
  scene.add(zoneLight);
  const zl = makeLabel('光刻区 · 黄光照明（光刻胶怕普通白光，所以这里用黄光）', 'label3d zone');
  zl.position.set(-12.5, 4.6, -9.6);
  scene.add(zl);
  const el = makeLabel('刻蚀区', 'label3d zone');
  el.position.set(4, 4.6, -9.6);
  scene.add(el);

  // 待建站点
  const ph = { clean: [3, 2.2, 2.4], depo: [4, 2.4, 3], strip: [3, 2.2, 2.4], metro: [3.2, 2.2, 2.6], implant: [5, 2.4, 3], cmp: [3.6, 2.2, 3] };
  for (const [id, [w, h, d]] of Object.entries(ph)) {
    const g = buildPlaceholder(w, h, d);
    g.position.set(LAYOUT[id].x, 0, -4);
    tag(g, { machineId: id });
    scene.add(g);
    pickables.push(g);
    const lbl = addStationLabel(id, new THREE.Vector3(LAYOUT[id].x, h + 0.5, -2.7), true);
    stations[id] = { group: g, label: lbl, partLabels: [], parts: {} };
  }

  // 入口：晶圆盒停在这里
  const dock = new THREE.Group();
  dock.add(box(1.2, 0.9, 1.0, M.body, 0, 0.45, 0));
  dock.add(box(1.22, 0.06, 1.02, M.tan, 0, 0.9, 0));
  const df = makeFoup(); df.position.set(0, 0.93, 0); dock.add(df);
  dock.position.set(-46, 0, -1.4);
  tag(dock, { machineId: 'entry' });
  scene.add(dock);
  pickables.push(dock);
  const entryLabel = makeLabel('入口 · 晶圆盒', 'label3d', () => onPickMachine('entry'));
  entryLabel.position.set(-46, 2.0, -1.4);
  scene.add(entryLabel);
  stations.entry = { group: dock, label: entryLabel, partLabels: [], parts: {} };

  return { stations, pickables, carts, anim: { track: track.anim, scanner: scanner.anim, etch: etch.anim } };
}

// 部件中文名（标签用）
const machinesParts = {
  coater: '涂胶单元', developer: '显影单元', hotplate: '热盘', trackRobot: '机械手',
  lightSource: '光源', reticleStage: '掩模台', lens: '投影物镜', waferStage: '晶圆台',
  etchChamber: '反应腔', transferRobot: '真空传输腔', efem: '装载口', rfGen: '射频电源',
};

/* ---------- 主角晶圆 ---------- */
export function makeHeroWafer() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.35 });
  const side = new THREE.MeshStandardMaterial({ color: 0x9a9da2, roughness: 0.3, metalness: 0.6 });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 64), [side, mat, side]);
  g.add(disk);
  // 一圈光环，方便在场景里找到它
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.24, 48), new THREE.MeshBasicMaterial({ color: COLORS.red, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  g.add(ring);
  g.userData.topMat = mat;
  g.userData.ring = ring;
  return g;
}
