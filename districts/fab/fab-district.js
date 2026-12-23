// 晶圆制造小区 · 3D 场景模块
// 用法：import { initFabDistrict } from './fab-district.js';
//       const fab = initFabDistrict(document.getElementById('fab-root'), { onExit: () => {...} });
// 宿主页面需要提供 importmap：'three' 和 'three/addons/'（见 README）。
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DISTRICT, STATIONS, SOURCES, DISCLAIMER } from './fab-data.js';

const C = {
  bg: 0xf4f2ee, ground: 0xebe7e0, road: 0xdcd8d0, grass: 0xd6dccb, tree: 0xb3c0a2, trunk: 0x9c8a74,
  wall: 0xf8f7f4, wallDark: 0xe4e0d9, tan: 0xb09673, tanLight: 0xd9cbb5, red: 0xb22e29, dark: 0x313131,
  floor: 0xf2f0ec, glass: 0xdfe6e8, tool: 0xf7f6f3, toolDark: 0x3a3a3a, yellow: 0xf3dc8c,
};
const FONT = '"Microsoft YaHei","微软雅黑","PingFang SC","Hiragino Sans GB","Noto Sans SC",sans-serif';

/* ---------- 车间布局（园区坐标，单位：米） ---------- */
const BAYS = {
  film: { x: -11, z: -6, w: 10, d: 7.6 },
  litho: { x: 0, z: -6, w: 10, d: 7.6 },
  etch: { x: 11, z: -6, w: 10, d: 7.6 },
  implant: { x: 11, z: 6, w: 10, d: 7.6 },
  cmp: { x: 0, z: 6, w: 10, d: 7.6 },
  metro: { x: -11, z: 6, w: 10, d: 7.6 },
};
const FAB = { x0: -17, x1: 17, z0: -10.6, z1: 10.6, h: 4.6 };
const STOCK = { x0: -24.5, x1: -17, z0: -7, z1: 7 };
const RAIL_Y = 4.0;
const FLOW = ['stocker', 'film', 'litho', 'etch', 'implant', 'cmp', 'metro']; // 晶圆一圈经过的顺序

export function initFabDistrict(container, opts = {}) {
  const stations = opts.stations || STATIONS;
  const byId = Object.fromEntries(stations.map((s, i) => [s.id, { ...s, index: i }]));
  const prevPos = container.style.position;
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  container.classList.add('fabd');
  const isMobile = () => container.clientWidth <= 760;
  const disposers = [];

  /* ---------- 界面骨架 ---------- */
  container.innerHTML = `
    <canvas class="fabd-canvas"></canvas>
    <header class="fabd-top">
      <div class="fabd-brand"><span class="fabd-dot"></span><div>
        <div class="fabd-title">${DISTRICT.title}</div><div class="fabd-sub">${DISTRICT.subtitle}</div></div></div>
      <div class="fabd-actions">
        ${opts.exitHref ? `<a class="fabd-btn ghost" href="${opts.exitHref}" title="返回半导体城总地图">${opts.exitLabel || '‹ 返回城市'}</a>`
          : opts.onExit ? `<button class="fabd-btn ghost" data-act="exit">${opts.exitLabel || '‹ 返回城市'}</button>` : ''}
        <button class="fabd-btn ghost" data-act="menu">站点</button>
      </div>
    </header>
    <div class="fabd-hud" aria-live="polite"><div class="k">你的晶圆</div><div class="v"><b data-hud="layer">第 1 层</b><span data-hud="bay">晶圆仓库</span></div><div class="fabd-hud-bar"><i data-hud="bar"></i></div></div>
    <nav class="fabd-menu hidden" aria-label="站点列表"></nav>
    <aside class="fabd-panel hidden" aria-live="polite">
      <div class="fabd-grab"><div></div></div>
      <button class="fabd-close" aria-label="关闭">×</button>
      <div class="fabd-body"></div>
    </aside>
    <footer class="fabd-step">
      <button class="fabd-btn round" data-act="prev" aria-label="上一站">‹</button>
      <div class="fabd-stepinfo"><div class="c"></div><div class="n"></div></div>
      <button class="fabd-btn round primary" data-act="next" aria-label="下一站">›</button>
    </footer>
    <div class="fabd-hint">${isMobile() ? DISTRICT.hint : DISTRICT.hint.replace('双指缩放', '滚轮缩放')}</div>
    <div class="fabd-loading"><div class="fabd-spin"></div><div>正在搭建晶圆厂……</div></div>`;
  const q = (s) => container.querySelector(s);
  const canvas = q('.fabd-canvas');

  /* ---------- 渲染器、场景、相机 ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const labels = new CSS2DRenderer();
  Object.assign(labels.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: 5 });
  canvas.after(labels.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.bg);
  scene.fog = new THREE.Fog(C.bg, 80, 170);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(isMobile() ? 58 : 45, 1, 0.1, 400);
  camera.position.set(60, 70, 80);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.09, rotateSpeed: 0.6, zoomSpeed: 0.8, minDistance: 4, maxDistance: 110, maxPolarAngle: Math.PI * 0.46, screenSpacePanning: true });

  scene.add(new THREE.HemisphereLight(0xffffff, 0xe4ddd1, 1.0));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(30, 50, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile() ? 1024 : 2048, isMobile() ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 40, bottom: -40, near: 5, far: 130 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xfff3e2, 0.45);
  fill.position.set(-30, 20, -20);
  scene.add(fill);

  /* ---------- 小工具 ---------- */
  const mats = {};
  const mat = (color, o = {}) => {
    const key = color + JSON.stringify(o);
    return mats[key] || (mats[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.02, ...o }));
  };
  const pick = []; // 可点击的物体
  function box(w, h, d, color, x, y, z, o = {}, parent = scene) {
    const g = o.round ? new RoundedBoxGeometry(w, h, d, 2, Math.min(o.round, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, o.material || mat(color, o.m));
    m.position.set(x, y, z);
    m.castShadow = o.cast !== false; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function cyl(r, h, color, x, y, z, o = {}, parent = scene) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(o.rt ?? r, r, h, o.seg || 32), o.material || mat(color, o.m));
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function tagPick(obj, id) { obj.traverse((o) => { if (o.isMesh) { o.userData.station = id; pick.push(o); } }); }
  const zoneLabels = [];
  function label(html, cls, pos, onClick) {
    const div = document.createElement('div');
    div.className = cls;
    div.innerHTML = html;
    if (onClick) div.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    const o = new CSS2DObject(div);
    o.position.copy(pos);
    scene.add(o);
    if (/zone|link/.test(cls)) zoneLabels.push(o);
    return o;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  /* ---------- 地面、道路、绿化 ---------- */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), mat(C.ground));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  const flat = (w, d, color, x, z, y = 0.01) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
    scene.add(m); return m;
  };
  flat(110, 5, C.road, 0, 17.5);            // 南侧主路
  flat(5, 50, C.road, -32, -6);             // 西侧路
  flat(5, 50, C.road, 24, -6);              // 东侧路（通厂务区）
  flat(5, 14, C.road, -12, 26);             // 进厂支路
  // 路中线
  for (let x = -52; x < 55; x += 4) flat(1.8, 0.16, 0xffffff, x, 17.5, 0.02);
  // 草地
  [[-44, -16, 18, 26], [-44, 30, 18, 14], [6, 30, 26, 12], [44, 30, 18, 14], [-4, -20, 30, 5]].forEach(([x, z, w, d]) => flat(w, d, C.grass, x, z, 0.015));
  // 树
  const treeGeo = new THREE.SphereGeometry(1, 14, 10), trunkGeo = new THREE.CylinderGeometry(0.12, 0.16, 1.2, 8);
  const treeSpots = [];
  for (let x = -50; x <= 50; x += 6) { if (Math.abs(x + 12) > 4 && (x < 18 || x > 30)) treeSpots.push([x, 21.2]); }
  for (let z = -26; z <= 12; z += 6) { treeSpots.push([-36, z]); treeSpots.push([20.2, z]); }
  [[-47, -20], [-41, -12], [-47, -6], [-42, 28], [-48, 33], [4, 31], [10, 33], [44, 31], [49, 27]].forEach((p) => treeSpots.push(p));
  const trees = new THREE.InstancedMesh(treeGeo, mat(C.tree), treeSpots.length);
  const trunks = new THREE.InstancedMesh(trunkGeo, mat(C.trunk), treeSpots.length);
  const m4 = new THREE.Matrix4();
  treeSpots.forEach(([x, z], i) => {
    const s = 1.0 + ((i * 37) % 7) / 14;
    m4.compose(new THREE.Vector3(x, 1.2 + s, z), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.15, s)); trees.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(x, 0.6, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)); trunks.setMatrixAt(i, m4);
  });
  trees.castShadow = true; trunks.castShadow = true;
  scene.add(trees, trunks);

  /* ---------- 主厂房（洁净室，掀掉屋顶） ---------- */
  const fabG = new THREE.Group(); scene.add(fabG);
  box(FAB.x1 - FAB.x0, 0.3, FAB.z1 - FAB.z0, C.wallDark, 0, 0.15, 0, {}, fabG);     // 底座
  // 洁净室地板（带网格，像架空地板）
  const floorTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f3f1ed'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(176,150,115,0.18)'; g.lineWidth = 2;
    for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(10, 6);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(FAB.x1 - FAB.x0 - 0.4, FAB.z1 - FAB.z0 - 0.4), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = 0.31; fl.receiveShadow = true; fabG.add(fl);
  // 外墙：北、东为实墙，南墙为玻璃幕墙（方便从南侧看进去），顶部一圈茶色腰线
  const wallT = 0.35;
  box(FAB.x1 - FAB.x0, FAB.h, wallT, C.wall, 0, FAB.h / 2 + 0.3, FAB.z0, {}, fabG);
  box(wallT, FAB.h, FAB.z1 - FAB.z0, C.wall, FAB.x1, FAB.h / 2 + 0.3, 0, {}, fabG);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: C.glass, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0, depthWrite: false });
  box(FAB.x1 - FAB.x0, FAB.h * 0.62, 0.12, 0, 0, FAB.h * 0.31 + 0.3, FAB.z1, { material: glassMat, cast: false }, fabG);
  box(FAB.x1 - FAB.x0, 0.5, wallT, C.wall, 0, 0.55, FAB.z1, {}, fabG);
  for (let x = FAB.x0; x <= FAB.x1 + 0.01; x += 4.25) box(0.18, FAB.h * 0.62, 0.22, C.wallDark, x, FAB.h * 0.31 + 0.3, FAB.z1, {}, fabG); // 幕墙竖框
  box(FAB.x1 - FAB.x0 + 0.4, 0.35, 0.5, C.tan, 0, FAB.h + 0.3, FAB.z0, { m: { roughness: 0.5 } }, fabG);
  box(0.5, 0.35, FAB.z1 - FAB.z0 + 0.4, C.tan, FAB.x1, FAB.h + 0.3, 0, { m: { roughness: 0.5 } }, fabG);
  box(FAB.x1 - FAB.x0 + 0.4, 0.25, 0.4, C.tan, 0, FAB.h * 0.62 + 0.35, FAB.z1, { m: { roughness: 0.5 } }, fabG);
  // 中间走廊（通道）
  const corridor = new THREE.Mesh(new THREE.PlaneGeometry(FAB.x1 - FAB.x0 - 1, 3.2), mat(0xe9e3d8));
  corridor.rotation.x = -Math.PI / 2; corridor.position.set(0, 0.32, 0); fabG.add(corridor);
  // 厂房铭牌
  const signTex = canvasTex(1024, 160, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#B09673'; g.fillRect(0, 0, 18, h);
    g.fillStyle = '#101010'; g.font = `bold 64px ${FONT}`; g.textBaseline = 'middle';
    g.fillText('洁净室主厂房  FAB', 54, h / 2 - 6);
    g.fillStyle = '#8a7458'; g.font = `32px ${FONT}`; g.fillText('无尘 · 恒温恒湿 · 24 小时运转', 620, h / 2 + 4);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 2), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
  sign.position.set(0, FAB.h + 1.6, FAB.z0 + 0.25); fabG.add(sign);
  for (const x of [-5.6, 5.6]) box(0.18, 1.4, 0.18, C.wallDark, x, FAB.h + 0.75, FAB.z0 + 0.1, {}, fabG);
  const sign2 = sign.clone(); sign2.position.set(-8, 0.9, FAB.z1 + 0.25); sign2.rotation.y = 0; sign2.scale.set(0.55, 0.55, 1); fabG.add(sign2);

  /* ---------- 六个车间 ---------- */
  const bayGroups = {};
  const toolG = new RoundedBoxGeometry(1.3, 1.7, 1.0, 2, 0.12);
  const toolMat = mat(C.tool, { roughness: 0.45 });
  const panelMat = mat(C.toolDark, { roughness: 0.35 });
  const lampOn = new THREE.MeshBasicMaterial({ color: 0x7fb07a });
  function tool(parent, x, z, sx = 1, sy = 1, sz = 1, rot = 0) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(toolG, toolMat); b.scale.set(sx, sy, sz); b.position.y = 0.85 * sy; b.castShadow = true; b.receiveShadow = true; g.add(b);
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.0 * sx, 0.5 * sy, 0.04), panelMat); p.position.set(0, 1.05 * sy, 0.51 * sz); g.add(p);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.16), lampOn); l.position.set(0.45 * sx, 1.85 * sy, 0.3 * sz); g.add(l);
    g.position.set(x, 0.3, z); g.rotation.y = rot;
    parent.add(g);
    return g;
  }
  function bay(id, tint) {
    const b = BAYS[id];
    const g = new THREE.Group(); g.position.set(b.x, 0, b.z); fabG.add(g);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(b.w - 0.4, b.d - 0.4), mat(tint, { roughness: 0.6 }));
    f.rotation.x = -Math.PI / 2; f.position.y = 0.33; f.receiveShadow = true; g.add(f);
    // 车间隔断：三面矮玻璃 + 框，朝走廊一侧敞开
    const gw = new THREE.MeshPhysicalMaterial({ color: 0xe8ecee, transparent: true, opacity: 0.28, roughness: 0.15, depthWrite: false });
    const side = b.z < 0 ? -1 : 1; // 远离走廊的一侧
    const hh = 2.3;
    box(b.w - 0.3, hh, 0.06, 0, 0, hh / 2 + 0.3, side * (b.d / 2 - 0.15), { material: gw, cast: false }, g);
    box(0.06, hh, b.d - 0.3, 0, -b.w / 2 + 0.15, hh / 2 + 0.3, 0, { material: gw, cast: false }, g);
    box(0.06, hh, b.d - 0.3, 0, b.w / 2 - 0.15, hh / 2 + 0.3, 0, { material: gw, cast: false }, g);
    box(b.w - 0.3, 0.08, 0.1, C.tanLight, 0, hh + 0.3, side * (b.d / 2 - 0.15), {}, g);
    box(0.1, 0.08, b.d - 0.3, C.tanLight, -b.w / 2 + 0.15, hh + 0.3, 0, {}, g);
    box(0.1, 0.08, b.d - 0.3, C.tanLight, b.w / 2 - 0.15, hh + 0.3, 0, {}, g);
    bayGroups[id] = g;
    return g;
  }
  // 薄膜：两排机台
  { const g = bay('film', 0xeef0f1); for (const x of [-3.2, -1.1, 1.1, 3.2]) { tool(g, x, -1.8); tool(g, x, 1.0, 1, 0.9, 1); } }
  // 光刻：黄光区，大机台 + 涂胶显影
  { const g = bay('litho', C.yellow);
    for (const x of [-2.6, 2.6]) { const t = tool(g, x, -1.4, 2.4, 1.25, 1.9); t.children[0].material = mat(0xf5f3ee, { roughness: 0.4 }); }
    for (const x of [-3.2, -1.1, 1.1, 3.2]) tool(g, x, 1.9, 1, 0.75, 0.8);
    const amber = new THREE.PointLight(0xffc75a, 18, 14, 1.6); amber.position.set(0, 3.4, 0); g.add(amber);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 6.8), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.12, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 3.2; g.add(glow); }
  // 刻蚀：多腔体机台（中间一个圆形传输腔）
  { const g = bay('etch', 0xeef0f1);
    for (const x of [-2.4, 2.4]) {
      const hub = cyl(0.75, 0.9, C.tool, x, 0.75, -0.6, { m: { roughness: 0.4 } }, g);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; cyl(0.45, 1.1, 0xe9e7e2, x + Math.cos(a) * 1.25, 0.85, -0.6 + Math.sin(a) * 1.25, {}, g); }
      hub.castShadow = true;
    }
    for (const x of [-3, 0, 3]) tool(g, x, 2.2, 1, 0.8, 0.8); }
  // 离子注入：长条机台
  { const g = bay('implant', 0xeef0f1);
    for (const z of [-1.6, 1.4]) { const t = tool(g, -0.6, z, 4.6, 1.0, 1.2); t.children[0].material = mat(0xf1efea, { roughness: 0.45 }); cyl(0.35, 2.2, 0xdcd6cc, 3.3, 1.4, z, {}, g); } }
  // CMP：机台顶部有圆形抛光盘
  { const g = bay('cmp', 0xeef0f1);
    for (const x of [-2.8, 0, 2.8]) { tool(g, x, -1.4, 1.7, 0.6, 1.7); cyl(0.6, 0.06, 0x8f8a82, x, 1.36, -1.4, {}, g); cyl(0.18, 0.4, C.tan, x + 0.4, 1.55, -1.1, {}, g); }
    for (const x of [-2.8, 0, 2.8]) tool(g, x, 1.8, 1, 0.8, 0.8); }
  // 量测：小机台成排
  { const g = bay('metro', 0xeef0f1); for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) { tool(g, x, -1.6, 0.9, 0.85, 0.9); tool(g, x, 1.4, 0.9, 0.7, 0.9); } }

  /* ---------- 晶圆仓库（西侧附楼） ---------- */
  const stockG = new THREE.Group(); scene.add(stockG);
  {
    const w = STOCK.x1 - STOCK.x0, d = STOCK.z1 - STOCK.z0, cx = (STOCK.x0 + STOCK.x1) / 2;
    box(w, 0.3, d, C.wallDark, cx, 0.15, 0, {}, stockG);
    box(w, 3.6, 0.3, C.wall, cx, 2.1, STOCK.z0, {}, stockG);
    box(0.3, 3.6, d, C.wall, STOCK.x0, 2.1, 0, {}, stockG);
    box(w + 0.3, 0.3, 0.45, C.tan, cx, 3.9, STOCK.z0, {}, stockG);
    box(0.45, 0.3, d + 0.3, C.tan, STOCK.x0, 3.9, 0, {}, stockG);
    // 货架 + 晶圆盒
    const foupG = new RoundedBoxGeometry(0.42, 0.36, 0.42, 2, 0.06);
    const foupMat = mat(0xece7df, { roughness: 0.5 });
    for (const z of [-4.5, -1.5, 1.5]) {
      box(5, 3.0, 0.9, 0xd9d4cb, cx, 1.8, z, { m: { roughness: 0.6, transparent: true, opacity: 0.55 } }, stockG);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
        const f = new THREE.Mesh(foupG, foupMat); f.position.set(cx - 2.1 + c * 0.52, 0.75 + r * 0.7, z); f.castShadow = true; stockG.add(f);
      }
    }
  }
  // 两种尺寸的晶圆圆盘（仓库门口）
  function waferDiscTex(dies, yieldMap) {
    return canvasTex(512, 512, (g, w) => {
      const r = w / 2 - 6;
      const grd = g.createRadialGradient(w / 2 - 60, w / 2 - 80, 20, w / 2, w / 2, r);
      grd.addColorStop(0, '#c8ccd2'); grd.addColorStop(1, '#8f949b');
      g.fillStyle = grd; g.beginPath(); g.arc(w / 2, w / 2, r, 0, Math.PI * 2); g.fill();
      const n = dies, step = (2 * r) / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = w / 2 - r + i * step, y = w / 2 - r + j * step;
        const cxd = x + step / 2 - w / 2, cyd = y + step / 2 - w / 2;
        const dist = Math.hypot(cxd, cyd);
        if (dist + step * 0.72 > r) continue;
        let col = 'rgba(176,150,115,0.85)';
        if (yieldMap) {
          const edge = dist / r;
          const hash = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1;
          if (hash < 0.04 + Math.pow(edge, 5) * 0.55) col = '#B22E29';
        }
        g.fillStyle = col; g.fillRect(x + 1.5, y + 1.5, step - 3, step - 3);
      }
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, w / 2, r, 0, Math.PI * 2); g.stroke();
      // 定位缺口
      g.fillStyle = '#ebe7e0'; g.beginPath(); g.arc(w / 2, w - 6, 9, 0, Math.PI * 2); g.fill();
    });
  }
  function standingDisc(radius, tex, x, z, rotY, parent = scene) {
    const g = new THREE.Group();
    const d = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.25 }));
    d.position.y = radius + 0.7;
    const back = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.06, 64), mat(0x9aa0a6, { metalness: 0.4, roughness: 0.3 }));
    back.rotation.x = Math.PI / 2; back.position.set(0, radius + 0.7, -0.04);
    d.castShadow = true; back.castShadow = true;
    g.add(d, back);
    box(0.5, 0.7, 0.5, C.wallDark, 0, 0.35, -0.05, {}, g);
    g.position.set(x, 0, z); g.rotation.y = rotY;
    parent.add(g);
    return g;
  }
  const discsG = new THREE.Group(); scene.add(discsG);
  standingDisc(1.0, waferDiscTex(14, false), -23.4, 12.2, -0.12, discsG);
  standingDisc(1.5, waferDiscTex(21, false), -19.6, 12.2, -0.12, discsG);

  /* ---------- 良率地图（量测车间外） ---------- */
  const yieldG = new THREE.Group(); scene.add(yieldG);
  standingDisc(2.0, waferDiscTex(26, true), -11, 13.8, 0, yieldG);

  /* ---------- 天车轨道（AMHS）与“你的晶圆” ---------- */
  const railPts = [
    [-20.5, -2.4], [-16, -6], [-11, -6], [0, -6], [11, -6], [15, -5], [15.6, 0], [15, 5], [11, 6], [0, 6], [-11, 6], [-16, 6], [-20.5, 2.4],
  ].map(([x, z]) => new THREE.Vector3(x, RAIL_Y, z));
  const rail = new THREE.CatmullRomCurve3(railPts, true, 'catmullrom', 0.3);
  const railMesh = new THREE.Mesh(new THREE.TubeGeometry(rail, 220, 0.07, 8, true), mat(C.tan, { roughness: 0.4, metalness: 0.3 }));
  railMesh.castShadow = true; scene.add(railMesh);
  for (let i = 0; i < 24; i++) { const p = rail.getPointAt(i / 24); const post = cyl(0.04, RAIL_Y - 0.3, 0xd2c9bb, p.x, (RAIL_Y - 0.3) / 2 + 0.3, p.z, { seg: 6 }); post.castShadow = false; } // 轨道立柱
  const ohtG = new RoundedBoxGeometry(0.55, 0.34, 0.4, 2, 0.06);
  const ohtMat = mat(0xffffff, { roughness: 0.35 });
  const foupMat2 = mat(0xe8e2d8, { roughness: 0.45 });
  const ohts = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group();
    const v = new THREE.Mesh(ohtG, ohtMat); v.castShadow = true; g.add(v);
    const f = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.38, 0.4, 2, 0.06), foupMat2); f.position.y = -0.42; f.castShadow = true; g.add(f);
    scene.add(g); ohts.push({ g, u: i / 7 + 0.04 });
  }
  // 主角：带红色名牌的晶圆盒
  const hero = new THREE.Group();
  { const v = new THREE.Mesh(ohtG, mat(C.red, { roughness: 0.4 })); hero.add(v);
    const f = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.4, 0.44, 2, 0.06), mat(0xf6efe4, { roughness: 0.4 })); f.position.y = -0.44; hero.add(f);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 40), new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -0.7; hero.add(ring); hero.userData.ring = ring;
    hero.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
  scene.add(hero);
  const heroTagDiv = document.createElement('div'); heroTagDiv.className = 'fabd-herotag'; heroTagDiv.textContent = '你的晶圆';
  const heroTag = new CSS2DObject(heroTagDiv); heroTag.position.set(0, 0.45, 0); hero.add(heroTag);
  // 每个车间在轨道上的“停靠点”
  const stopU = {};
  { const N = 600; for (const id of FLOW) {
      const target = id === 'stocker' ? new THREE.Vector3(-20.5, RAIL_Y, 0) : new THREE.Vector3(BAYS[id].x, RAIL_Y, BAYS[id].z);
      let best = 0, bd = 1e9; for (let i = 0; i < N; i++) { const p = rail.getPointAt(i / N); const d = p.distanceToSquared(target); if (d < bd) { bd = d; best = i / N; } }
      stopU[id] = best; } }

  /* ---------- 产能看板 ---------- */
  const capG = new THREE.Group(); capG.position.set(-25.5, 0, -15); capG.rotation.y = Math.PI / 5; scene.add(capG);
  {
    const tex = canvasTex(1024, 560, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#B09673'; g.fillRect(0, 0, w, 14);
      g.fillStyle = '#101010'; g.font = `bold 58px ${FONT}`; g.fillText('产能看板', 48, 98);
      g.fillStyle = '#313131'; g.font = `34px ${FONT}`;
      g.fillText('月产能 = 每月能投入加工的晶圆片数（片/月）', 48, 166);
      g.fillStyle = '#8a7458'; g.font = `bold 40px ${FONT}`; g.fillText('1 片 12 英寸 ≈ 2.25 片 8 英寸（按面积）', 48, 244);
      g.fillStyle = '#f6f1ea'; g.fillRect(48, 290, w - 96, 200);
      g.fillStyle = '#313131'; g.font = `30px ${FONT}`; g.fillText('例：中芯国际 2026 年三季度末', 76, 344);
      g.fillStyle = '#101010'; g.font = `bold 66px ${FONT}`; g.fillText('约 111.7 万片/月', 76, 424);
      g.fillStyle = '#8a7458'; g.font = `28px ${FONT}`; g.fillText('折合 8 英寸 · 约合 12 英寸 49.6 万片（估算）', 76, 470);
    });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.9), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    board.position.set(0, 4.0, 0); capG.add(board);
    box(9.3, 5.2, 0.25, C.wallDark, 0, 4.0, -0.15, {}, capG);
    box(0.3, 1.6, 0.3, C.dark, -3.2, 0.8, -0.15, {}, capG); box(0.3, 1.6, 0.3, C.dark, 3.2, 0.8, -0.15, {}, capG);
    // 一摞晶圆：随时间“长高”，表示一个月投片
    const waferMat = mat(0xa4a9b0, { metalness: 0.5, roughness: 0.25 });
    const stack = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 40), waferMat, 30);
    stack.position.set(5.9, 0, 1.2); stack.castShadow = true; capG.add(stack); capG.userData.stack = stack;
  }

  /* ---------- 厂务动力区（东侧） ---------- */
  const utilG = new THREE.Group(); scene.add(utilG);
  {
    box(9, 6, 11, C.wall, 31, 3, -6, { round: 0.2 }, utilG);            // 动力站
    box(9.2, 0.35, 11.2, C.tan, 31, 6.1, -6, {}, utilG);
    for (const [x, z] of [[29, -9], [33, -9], [29, -3], [33, -3]]) box(2.2, 0.8, 2.2, 0xd8d3ca, x, 6.6, z, {}, utilG); // 屋顶冷机
    for (const x of [38.5, 42]) {                                               // 冷却塔
      cyl(1.5, 5, 0xeeebe5, x, 2.5, -12, { rt: 1.15 }, utilG);
      cyl(1.2, 0.3, C.tan, x, 5.1, -12, {}, utilG);
    }
    for (const [x, z] of [[37, -2], [39.4, -2], [41.8, -2]]) { cyl(0.9, 3.4, 0xf4f4f2, x, 1.7, z, {}, utilG); cyl(0.92, 0.2, C.tanLight, x, 3.3, z, {}, utilG); } // 超纯水罐
    for (const [x, z] of [[37.5, 4], [39.5, 4], [41.5, 4]]) { const t = cyl(0.45, 2.2, 0xdedad3, x, 1.1, z, { seg: 20 }, utilG); t.rotation.z = 0; } // 特气
    box(5, 2.4, 3, 0xe9e5de, 39.5, 1.2, 8.5, {}, utilG); box(5.2, 0.2, 3.2, C.dark, 39.5, 2.5, 8.5, {}, utilG); // 变电站
    // 连到主厂房的管廊
    box(9.5, 0.6, 1.2, 0xd8d2c7, 21.75, 3.6, -6, {}, utilG);
    for (const x of [18.5, 25]) box(0.3, 3.3, 0.3, 0xcfc8bc, x, 1.65, -6, {}, utilG);
  }

  /* ---------- 进厂大门、出货码头、投资人观景台、配套园区路牌 ---------- */
  const gateG = new THREE.Group(); scene.add(gateG);
  {
    box(0.6, 4.6, 0.6, C.wall, -15.5, 2.3, 23, {}, gateG); box(0.6, 4.6, 0.6, C.wall, -8.5, 2.3, 23, {}, gateG);
    box(7.6, 0.9, 0.8, C.tan, -12, 4.6, 23, {}, gateG);
    const t = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#B09673'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `bold 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('图纸进厂 · 投片', w / 2, h / 2 + 2); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); p.position.set(-12, 4.6, 23.42); gateG.add(p);
    // 一辆送光罩的小车
    box(2.6, 1.3, 1.4, 0xffffff, -12, 0.9, 27, { round: 0.2 }, gateG); box(1.0, 1.0, 1.36, C.dark, -10.9, 1.1, 27, { round: 0.1 }, gateG);
  }
  const shipG = new THREE.Group(); scene.add(shipG);
  {
    box(6, 2.4, 3, C.wall, 8, 1.2, 12.2, {}, shipG); box(6.2, 0.3, 3.2, C.tan, 8, 2.45, 12.2, {}, shipG);
    box(4.2, 1.8, 0.1, 0xd0cbc2, 8, 1.1, 13.75, {}, shipG);
    // 货车
    box(5.2, 2.2, 2.1, 0xffffff, 8, 1.45, 18.2, { round: 0.15 }, shipG);
    box(1.6, 1.7, 2.0, C.dark, 11.4, 1.2, 18.2, { round: 0.15 }, shipG);
    box(5.22, 0.35, 2.12, C.tan, 8, 1.0, 18.2, {}, shipG);
    for (const x of [6.2, 9.8, 11.4]) for (const z of [17.15, 19.25]) { const wl = cyl(0.38, 0.3, 0x2a2a2a, x, 0.38, z, { seg: 18 }, shipG); wl.rotation.x = Math.PI / 2; }
  }
  const invG = new THREE.Group(); scene.add(invG);
  {
    box(7, 0.3, 6, C.wallDark, 24, 0.15, 25, {}, invG);
    for (const [x, z] of [[21, 22.5], [27, 22.5], [21, 27.5], [27, 27.5]]) cyl(0.14, 3, 0xffffff, x, 1.8, z, { seg: 12 }, invG);
    box(7.6, 0.3, 6.6, C.tan, 24, 3.4, 25, { round: 0.1 }, invG);
    box(3, 1.1, 0.8, 0xffffff, 24, 0.85, 25.5, { round: 0.1 }, invG);
    // 屏幕上的小柱状图（示意毛利率高低）
    [[22.9, 66], [23.6, 30], [24.3, 25], [25.0, 25]].forEach(([x, v], i) => box(0.35, v / 45, 0.1, i === 0 ? C.tan : C.tanLight, x, 1.4 + v / 90, 25.95, {}, invG));
  }
  // 研发办公楼（装饰）
  box(10, 7, 6, C.wall, -42, 3.5, 8, { round: 0.2 }); box(10.2, 0.3, 6.2, C.tan, -42, 7.1, 8);
  for (let y = 1.5; y < 7; y += 1.6) box(10.05, 0.5, 6.05, 0xdfe5e8, -42, y, 8, { cast: false, m: { roughness: 0.2 } });

  /* ---------- 文字标签 ---------- */
  const NO = Object.fromEntries(stations.map((s, i) => [s.id, String(i).padStart(2, '0')]));
  const LABEL_POS = {
    gate: [-12, 6.2, 23], stocker: [-21, 5.2, -2], film: [-11, 3.6, -8.6], litho: [0, 3.6, -8.6], etch: [11, 3.6, -8.6],
    implant: [11, 3.6, 8.6], cmp: [0, 3.6, 8.6], metro: [-11, 3.6, 8.6], loop: [15.6, RAIL_Y + 1.2, 0], capacity: [-25.5, 7.6, -15],
    utilities: [33, 8.2, -6], ship: [8, 3.6, 13], investor: [24, 4.8, 25],
  };
  const stationLabels = {};
  for (const s of stations) {
    const p = LABEL_POS[s.id]; if (!p) continue;
    stationLabels[s.id] = label(`<span class="no">${NO[s.id]}</span>${s.short === 'CMP' ? 'CMP 车间' : s.name.replace('（黄光区）', '')}`, 'fabd-label', new THREE.Vector3(...p), () => goTo(s.id, true));
  }
  // 说明性小标签（不可点）
  label('黄光区：感光胶怕白光', 'fabd-label zone', new THREE.Vector3(0, 2.6, -3.2));
  label('8 英寸 · 200 毫米', 'fabd-label zone', new THREE.Vector3(-23.6, 3.3, 12.4));
  label('12 英寸 · 300 毫米 · 面积 2.25 倍', 'fabd-label zone', new THREE.Vector3(-19.4, 4.3, 12.4));
  label('良率地图（示意）：红格 = 坏芯片', 'fabd-label zone', new THREE.Vector3(-11, 5.2, 13.8));
  label('← 材料园区', 'fabd-label link', new THREE.Vector3(-52, 1.5, 17.5));
  label('设备园区 →', 'fabd-label link', new THREE.Vector3(52, 1.5, 17.5));
  label('↑ 上游 · 芯片设计', 'fabd-label link', new THREE.Vector3(-12, 1.5, 33));
  label('下游 · 封装测试 →', 'fabd-label link', new THREE.Vector3(15, 1.4, 21.5));
  label('冷却塔', 'fabd-label zone', new THREE.Vector3(40.2, 6.6, -12));
  label('超纯水', 'fabd-label zone', new THREE.Vector3(39.4, 4.6, -2));
  label('特气', 'fabd-label zone', new THREE.Vector3(39.5, 3.2, 4));
  label('变电站', 'fabd-label zone', new THREE.Vector3(39.5, 3.6, 8.5));
  label('研发办公楼', 'fabd-label zone', new THREE.Vector3(-42, 8.2, 8));

  /* ---------- 点选区域 ---------- */
  for (const id of Object.keys(BAYS)) tagPick(bayGroups[id], id);
  tagPick(stockG, 'stocker'); tagPick(discsG, 'stocker'); tagPick(yieldG, 'metro'); tagPick(railMesh, 'loop');
  tagPick(capG, 'capacity'); tagPick(utilG, 'utilities'); tagPick(gateG, 'gate'); tagPick(shipG, 'ship'); tagPick(invG, 'investor');

  // 当前站的茶色地面框
  const focusFrame = new THREE.Group(); scene.add(focusFrame);
  const FOCUS = {
    stocker: [-25, -7.5, -17, 14], capacity: [-31, -19.5, -19.5, -10.5], gate: [-17, 20.5, -7, 30], ship: [4.5, 10.5, 12, 20.5],
    utilities: [26, -14, 44.5, 10.5], investor: [20, 21.5, 28, 28.5], loop: [-21.5, -7.5, 17, 7.5],
  };
  for (const [id, b] of Object.entries(BAYS)) FOCUS[id] = [b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2];
  const frameMat = new THREE.LineBasicMaterial({ color: C.tan, transparent: true, opacity: 0.95 });
  function setFocusFrame(id) {
    focusFrame.children.forEach((o) => { o.geometry.dispose(); if (o.material !== frameMat) o.material.dispose(); });
    focusFrame.clear();
    const f = FOCUS[id]; if (!f) return;
    const [x0, z0, x1, z1] = f, y = id === 'loop' ? RAIL_Y + 0.02 : 0.42;
    const g = new THREE.BufferGeometry().setFromPoints([[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]].map(([x, z]) => new THREE.Vector3(x, y, z)));
    focusFrame.add(new THREE.Line(g, frameMat));
    if (id !== 'loop') {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({ color: C.tan, transparent: true, opacity: 0.1, depthWrite: false }));
      pl.rotation.x = -Math.PI / 2; pl.position.set((x0 + x1) / 2, y - 0.02, (z0 + z1) / 2); focusFrame.add(pl);
    }
  }

  /* ---------- 面板与导航 ---------- */
  const panel = q('.fabd-panel'), body = q('.fabd-body'), menu = q('.fabd-menu');
  menu.innerHTML = stations.map((s) => `<button data-go="${s.id}"><span><span class="mno">${NO[s.id]}</span>${s.name}</span></button>`).join('');
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { menu.classList.add('hidden'); goTo(b.dataset.go, true); } });
  const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  function renderPanel(s) {
    let html = `<div class="tag">${NO[s.id]} · 对应学习文档：${esc(s.doc)}</div><h2>${esc(s.name)}</h2><p class="lead">${esc(s.lead)}</p>`;
    for (const [k, v] of s.blocks || []) html += `<div class="box"><div class="k">${esc(k)}</div><p>${esc(v)}</p></div>`;
    if (s.companies) {
      html += '<h3>主要玩家</h3><table>' + s.companies.map(([n, m, d]) => `<tr><td class="k">${esc(n)}<small>${esc(m)}</small></td><td>${esc(d)}</td></tr>`).join('') + '</table>';
    }
    if (s.questions) html += '<h3>看项目的十个问题</h3><ol class="qs">' + s.questions.map((x) => `<li>${esc(x)}</li>`).join('') + '</ol>';
    html += `<div class="invest"><div class="k">投资人关注</div><p>${esc(s.investor)}</p></div>`;
    const i = byId[s.id].index;
    html += `<div class="nav">${i > 0 ? `<button class="chip" data-go="${stations[i - 1].id}">‹ 上一站：${esc(stations[i - 1].short)}</button>` : '<span></span>'}${i < stations.length - 1 ? `<button class="chip primary" data-go="${stations[i + 1].id}">下一站：${esc(stations[i + 1].short)} ›</button>` : ''}</div>`;
    if (s.id === 'investor' || s.id === 'overview') html += `<p class="note">${esc(DISCLAIMER)}</p>` + (s.id === 'investor' ? '<ul class="src">' + SOURCES.map(([a, b]) => `<li>${esc(a)}：${esc(b)}</li>`).join('') + '</ul>' : '');
    body.innerHTML = html;
    body.scrollTop = 0;
  }
  body.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) goTo(b.dataset.go, true); });
  q('.fabd-close').addEventListener('click', closePanel);
  container.querySelector('.fabd-top').addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'menu') menu.classList.toggle('hidden');
    if (a === 'exit') opts.onExit?.();
  });
  q('.fabd-step').addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'prev') prev(); if (a === 'next') next();
    if (e.target.closest('.fabd-stepinfo') && current) openPanel(byId[current]);
  });

  let current = null;
  const fly = { t: 1, fromP: new THREE.Vector3(), toP: new THREE.Vector3(), fromT: new THREE.Vector3(), toT: new THREE.Vector3() };
  function goTo(id, showPanel = true) {
    const s = byId[id] || byId[stations[0].id];
    id = s.id; current = id;
    fly.fromP.copy(camera.position); fly.fromT.copy(controls.target);
    const cam = new THREE.Vector3(...s.cam), look = new THREE.Vector3(...s.look);
    if (isMobile()) cam.sub(look).multiplyScalar(1.25).add(look); // 手机屏幕窄，镜头退远一点
    fly.toP.copy(cam); fly.toT.copy(look); fly.t = 0;
    for (const [k, l] of Object.entries(stationLabels)) l.element.classList.toggle('active', k === id);
    setFocusFrame(id);
    q('.fabd-stepinfo .c').textContent = `第 ${s.index + 1} 站 / 共 ${stations.length} 站`;
    q('.fabd-stepinfo .n').textContent = s.name.replace('（黄光区）', '');
    q('[data-act="prev"]').disabled = s.index === 0;
    q('[data-act="next"]').disabled = s.index === stations.length - 1;
    if (showPanel) openPanel(s);
    opts.onStationChange?.(id);
  }
  function openPanel(s) { renderPanel(s); panel.classList.remove('hidden'); container.classList.add('panel-open'); updateViewOffset(); }
  function closePanel() { panel.classList.add('hidden'); container.classList.remove('panel-open'); updateViewOffset(); }
  // 讲解面板打开时，把画面中心挪到面板以外的区域，主体不被挡住
  function updateViewOffset() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    const open = container.classList.contains('panel-open');
    if (!open) camera.clearViewOffset();
    else if (isMobile()) camera.setViewOffset(w, h, 0, Math.round(panel.offsetHeight / 2), w, h);
    else camera.setViewOffset(w, h, Math.round((panel.offsetWidth + 14) / 2), 0, w, h);
    camera.updateProjectionMatrix();
  }
  const next = () => { const i = current ? byId[current].index : -1; if (i < stations.length - 1) goTo(stations[i + 1].id, true); };
  const prev = () => { const i = current ? byId[current].index : 1; if (i > 0) goTo(stations[i - 1].id, true); };

  // 点 3D 物体
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let downXY = null, pointers = 0, multi = false;
  const onDown = (e) => { pointers++; if (pointers > 1) multi = true; downXY = [e.clientX, e.clientY]; };
  const onCancel = () => { pointers = Math.max(0, pointers - 1); if (!pointers) multi = false; };
  const onUp = (e) => {
    const wasMulti = multi; onCancel();
    if (wasMulti || !downXY || Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) > 6) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pick, false)[0];
    if (hit) goTo(hit.object.userData.station, true);
    menu.classList.add('hidden');
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);
  controls.addEventListener('start', () => { fly.t = 1; }); // 用户一拖动就停止自动飞行
  const onKey = (e) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (!container.isConnected || !container.offsetParent && getComputedStyle(container).position !== 'fixed') return;
    const r = container.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev();
  };
  window.addEventListener('keydown', onKey);
  disposers.push(() => { window.removeEventListener('keydown', onKey); });

  // 手机抽屉：下拉收起
  { const grab = q('.fabd-grab'); let y0 = null;
    grab.addEventListener('pointerdown', (e) => { y0 = e.clientY; grab.setPointerCapture?.(e.pointerId); });
    grab.addEventListener('pointerup', (e) => { if (y0 !== null && e.clientY - y0 > 40) closePanel(); y0 = null; }); }

  /* ---------- 尺寸 ---------- */
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); labels.setSize(w, h);
    camera.aspect = w / h; camera.fov = isMobile() ? 58 : 45; camera.updateProjectionMatrix();
    updateViewOffset();
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  /* ---------- 动画 ---------- */
  const clock = new THREE.Clock();
  const hud = { layer: q('[data-hud="layer"]'), bay: q('[data-hud="bay"]'), bar: q('[data-hud="bar"]') };
  const BAY_NAME = { stocker: '晶圆仓库', film: '薄膜', litho: '光刻', etch: '刻蚀', implant: '离子注入', cmp: 'CMP', metro: '量测检测' };
  let heroU = stopU.stocker, layer = 1, dwell = 0, nextStop = 1, prevU = heroU;
  const speed = 0.028; // 每秒走轨道的比例
  let hintGone = false, raf = 0, frames = 0;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  let visible = true;
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; }); io.observe(container);
  function tick() {
    raf = requestAnimationFrame(tick);
    if (!visible && frames > 2) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (fly.t < 1) {
      fly.t = Math.min(1, fly.t + dt / 1.3);
      const k = easeInOut(fly.t);
      camera.position.lerpVectors(fly.fromP, fly.toP, k);
      controls.target.lerpVectors(fly.fromT, fly.toT, k);
    }
    controls.update();
    // 天车
    for (const o of ohts) {
      // 前面太近（包括“你的晶圆”）就停下排队，不穿过去
      const ahead = [heroU, ...ohts.filter((x) => x !== o).map((x) => x.u)].some((u) => { const d = (u - o.u + 1) % 1; return d > 0 && d < 0.024; });
      if (!ahead) o.u = (o.u + dt * 0.03) % 1;
      const p = rail.getPointAt(o.u), tg = rail.getTangentAt(o.u); o.g.position.copy(p); o.g.rotation.y = Math.atan2(tg.x, tg.z);
    }
    // 你的晶圆：在每个车间停一下
    if (dwell > 0) { dwell -= dt; }
    else {
      const target = stopU[FLOW[nextStop]];
      prevU = heroU;
      heroU = (heroU + dt * speed) % 1;
      const passed = prevU <= target ? (heroU >= target || heroU < prevU) : (heroU >= target && heroU < prevU);
      if (passed) {
        heroU = target; dwell = 1.6;
        const id = FLOW[nextStop];
        hud.bay.textContent = '正在：' + BAY_NAME[id];
        if (id === 'stocker') { layer = layer >= 40 ? 1 : layer + 1; hud.layer.textContent = `第 ${layer} 层`; }
        nextStop = (nextStop + 1) % FLOW.length;
      }
    }
    const hp = rail.getPointAt(heroU), ht = rail.getTangentAt(heroU);
    hero.position.copy(hp); hero.position.y += dwell > 0 ? -Math.sin(Math.min(1, (1.6 - dwell) / 0.4) * Math.PI / 2) * Math.min(1, dwell / 0.4) * 0.9 : 0;
    hero.rotation.y = Math.atan2(ht.x, ht.z);
    hero.userData.ring.material.opacity = 0.35 + 0.25 * Math.sin(t * 4);
    hud.bar.style.width = `${Math.min(100, (layer / 40) * 100)}%`;
    // 产能看板上的晶圆一摞摞长高
    const stack = capG.userData.stack, n = Math.floor((t * 4) % 34);
    for (let i = 0; i < 30; i++) { m4.compose(new THREE.Vector3(0, 0.05 + i * 0.075, 0), new THREE.Quaternion(), new THREE.Vector3(1, i < n ? 1 : 0.0001, 1)); stack.setMatrixAt(i, m4); }
    stack.instanceMatrix.needsUpdate = true;
    // 阴影跟着镜头目标
    sun.position.set(controls.target.x + 26, 48, controls.target.z + 22); sun.target.position.copy(controls.target); sun.target.updateMatrixWorld();
    const near = isMobile() ? 30 : 42;
    for (const l of zoneLabels) l.visible = camera.position.distanceTo(l.position) < near;
    renderer.render(scene, camera);
    labels.render(scene, camera);
    if (++frames === 2) q('.fabd-loading').classList.add('done');
    if (!hintGone && t > 7) { hintGone = true; q('.fabd-hint').classList.add('gone'); }
  }
  scene.add(sun.target);
  tick();
  goTo(opts.startAt || stations[0].id, !isMobile());

  function destroy() {
    cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); disposers.forEach((f) => f());
    canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onCancel);
    controls.dispose();
    const seen = new Set();
    scene.traverse((o) => {
      o.geometry?.dispose?.();
      for (const m of [].concat(o.material || [])) { if (seen.has(m)) continue; seen.add(m); m.map?.dispose?.(); m.dispose?.(); }
    });
    scene.environment?.dispose?.(); pmrem.dispose();
    renderer.dispose(); renderer.forceContextLoss();
    container.innerHTML = ''; container.classList.remove('fabd', 'panel-open'); container.style.position = prevPos;
  }
  return { goTo: (id) => goTo(id, true), next, prev, destroy, get current() { return current; } };
}
