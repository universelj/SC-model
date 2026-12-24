// 材料小区：一个可以独立挂载到“半导体城”里的场景模块。
// 用法：const d = createMaterialsDistrict({ onPick }); scene.add(d.group); 每帧调用 d.update(秒)。
// 坐标约定见 README：原点在小区中心（晶圆厂中心），y 轴向上，地面 y = 0，占地约 x、z 各 -46 到 46。
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bWafer, bMask, bResist, bGas, bWet, bCmp, bTarget, bPack } from './plants.js';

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
  const anim = { trucks: [], flows: [], plants: {} };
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
    if (pick.update) anim.plants[L.id] = pick.update;
    b.updateMatrixWorld(true);
    const at = Object.fromEntries(Object.entries(pick.at || {}).map(([k, v]) => [k, b.localToWorld(new THREE.Vector3(...v))]));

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
        anim.trucks.push({ mesh: tk, curve, offset: k * 0.5, speed: 0.03, dir });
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
        anim.flows.push({ mesh: dot, curve, offset: k / 10, speed: 0.04 });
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
    stations.push({ at, pos: new THREE.Vector3(x, 0, z), port: port.clone(), pipe: L.kind === 'pipe', id: L.id, no: noOf(L.id), name: nameOf(L.id), target, view: rot.multiplyScalar(17).add(new THREE.Vector3(0, 13, 0)) });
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

  let activeId = '*'; // '*'：谁都没点时不挑，单独页面里全部慢慢动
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
    for (const [id, run] of Object.entries(anim.plants)) if (activeId === '*' || activeId === id) run(t);
  }

  return { group, stations, pickables, update, setActive, info: DISTRICT_INFO, get activeId() { return activeId; } };
}
