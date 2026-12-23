// 搭建“芯片设计小区”：道路、绿化、六栋楼、两座门，以及在小区里走动的“芯片图纸”
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- 材质 ---------- */
export const M = {
  ground: new THREE.MeshStandardMaterial({ color: 0xece8e1, roughness: 0.95 }),
  plinth: new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.85 }),
  road: new THREE.MeshStandardMaterial({ color: 0xdcd8d1, roughness: 0.9 }),
  walk: new THREE.MeshStandardMaterial({ color: 0xe9e3d9, roughness: 0.9 }),
  lawn: new THREE.MeshStandardMaterial({ color: 0xe2e5d6, roughness: 0.95 }),
  white: new THREE.MeshStandardMaterial({ color: 0xfaf9f6, roughness: 0.42, metalness: 0.04 }),
  panel: new THREE.MeshStandardMaterial({ color: 0xeeebe6, roughness: 0.5 }),
  tan: new THREE.MeshStandardMaterial({ color: 0xB09673, roughness: 0.38, metalness: 0.35 }),
  tanMatte: new THREE.MeshStandardMaterial({ color: 0xc9b597, roughness: 0.65 }),
  tanPale: new THREE.MeshStandardMaterial({ color: 0xe9dfd0, roughness: 0.6 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x3b3b3b, roughness: 0.5, metalness: 0.3 }),
  gray: new THREE.MeshStandardMaterial({ color: 0xd6d6d6, roughness: 0.5, metalness: 0.2 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.25, metalness: 0.85 }),
  red: new THREE.MeshStandardMaterial({ color: 0xB22E29, roughness: 0.4, emissive: 0xB22E29, emissiveIntensity: 0.35 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xdfe8ec, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0xb6c1a2, roughness: 0.85 }),
  leaf2: new THREE.MeshStandardMaterial({ color: 0xc8b99c, roughness: 0.85 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 0.8 }),
  water: new THREE.MeshPhysicalMaterial({ color: 0xcfdde2, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85 }),
};

/* ---------- 基础形状 ---------- */
function rbox(w, h, d, mat, x = 0, y = 0, z = 0, r) {
  const rad = r ?? Math.min(0.08, w / 4, h / 4, d / 4);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, rad), mat);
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
function cyl(rt, rb, h, mat, seg = 32, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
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

/* ---------- 立面贴图：一格 = 一层楼一个开间 ---------- */
const FACADE = {
  glass: canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f7f5f1'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 18, 0, 100);
    gr.addColorStop(0, '#aebdc7'); gr.addColorStop(1, '#dbe3e7');
    g.fillStyle = gr; g.fillRect(8, 18, w - 16, 82);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(8, 18, 30, 82);
    g.fillStyle = '#B09673'; g.fillRect(0, 108, w, 6);
  }),
  band: canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f7f5f1'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 30, 0, 96);
    gr.addColorStop(0, '#b4c2cb'); gr.addColorStop(1, '#e1e7ea');
    g.fillStyle = gr; g.fillRect(0, 30, w, 66);
    g.fillStyle = '#d9cbb5'; g.fillRect(62, 30, 4, 66);
  }),
  fins: canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f2eee8'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#b7c4cc'); gr.addColorStop(1, '#dce3e6');
    g.fillStyle = gr; g.fillRect(14, 10, 40, 108); g.fillRect(74, 10, 40, 108);
    g.fillStyle = '#B09673'; g.fillRect(60, 0, 8, h);
  }),
};
function facadeMat(kind, repX, repY) {
  const t = FACADE[kind].clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.08 });
}
// 一栋带立面的楼体：底面中心在 (x, y, z)
function block(w, h, d, kind, x, y, z, module = 1.1, floor = 1) {
  const sx = facadeMat(kind, Math.max(1, Math.round(d / module)), Math.max(1, Math.round(h / floor)));
  const sz = facadeMat(kind, Math.max(1, Math.round(w / module)), Math.max(1, Math.round(h / floor)));
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sx, sx, M.panel, M.panel, sz, sz]);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true; m.receiveShadow = true;
  // 屋顶压檐
  const cap = rbox(w + 0.16, 0.18, d + 0.16, M.white, x, y + h + 0.09, z, 0.05);
  const g = new THREE.Group();
  g.add(m, cap);
  return g;
}

/* ---------- 标签 ---------- */
export function makeLabel(html, cls, onClick) {
  const div = document.createElement('div');
  div.className = cls;
  div.innerHTML = html;
  if (onClick) {
    div.addEventListener('pointerdown', (e) => e.stopPropagation());
    div.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
  }
  return new CSS2DObject(div);
}

/* ---------- 小区布局 ---------- */
export const AVENUE = { z: 1.5, w: 3, x0: -26, x1: 30 };
// 每栋楼：中心位置、占地、高度（用于镜头取景和标签高度）
export const LAYOUT = {
  gate:    { x: -19, z: 1.5, w: 2, d: 5, h: 4.6, front: [-17.2, 1.6, 1.5] },
  fabless: { x: -11, z: -3.4, w: 6, d: 6, h: 10.6, front: [-11, 1.7, 0.6] },
  ip:      { x: -3.5, z: 6.3, w: 4.4, d: 4, h: 5.2, front: [-3.5, 1.7, 3.6] },
  rnd:     { x: -2.5, z: -3.4, w: 6, d: 4, h: 3.9, front: [-2.5, 1.7, 0.4] },
  eda:     { x: 6, z: -3.6, w: 7.4, d: 4.6, h: 6.4, front: [5.2, 1.7, 0.4] },
  asic:    { x: 11.5, z: 6.4, w: 8.2, d: 3.8, h: 4.6, front: [11.5, 1.7, 3.6] },
  tapeout: { x: 19, z: 1.5, w: 2, d: 5, h: 4.6, front: [20.8, 1.6, 1.5] },
};

function tagAll(obj, bid) {
  obj.traverse((o) => { if (o.isMesh) o.userData.bid = bid; });
  return obj;
}

/* ---------- 地面、道路、绿化 ---------- */
function buildGround(scene) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), M.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  // 小区地块
  const plinth = rbox(52, 0.24, 24, M.plinth, 1, 0.0, 1.8, 0.12);
  plinth.castShadow = false;
  scene.add(plinth);
  // 地块边缘一圈棕褐色细线
  const edge = new THREE.Mesh(new THREE.BoxGeometry(52.2, 0.06, 24.2), M.tanMatte);
  edge.position.set(1, 0.02, 1.8);
  scene.add(edge);
  // 主干道（一直通到小区外，往东接中游）
  const road = box(AVENUE.x1 - AVENUE.x0, 0.04, AVENUE.w, M.road, (AVENUE.x0 + AVENUE.x1) / 2, 0.14, AVENUE.z);
  road.castShadow = false;
  scene.add(road);
  // 道路中线（棕褐色虚线）
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.02, 0.08), M.tanMatte, 60);
  const mtx = new THREE.Matrix4();
  let n = 0;
  for (let x = AVENUE.x0 + 1; x < AVENUE.x1 - 0.5; x += 1.6) { mtx.setPosition(x, 0.17, AVENUE.z); dash.setMatrixAt(n++, mtx); }
  dash.count = n;
  scene.add(dash);
  // 人行道
  for (const z of [AVENUE.z - AVENUE.w / 2 - 0.35, AVENUE.z + AVENUE.w / 2 + 0.35]) {
    const wk = box(48, 0.06, 0.7, M.walk, 0, 0.15, z);
    wk.castShadow = false;
    scene.add(wk);
  }
  // 草坪
  const lawns = [[-15.5, -6.5, 6, 4], [1.5, -8, 6, 3], [-12, 6.8, 7, 4.5], [4.5, 7.2, 4.6, 5], [17.5, 7, 4, 4], [16, -5.5, 5, 6]];
  for (const [x, z, w, d] of lawns) {
    const l = rbox(w, 0.1, d, M.lawn, x, 0.14, z, 0.05);
    l.castShadow = false;
    scene.add(l);
  }
  // 行道树（一次性画，手机上也流畅）
  const spots = [];
  for (let x = -24; x <= 26; x += 2.6) {
    const skip = (xx) => [-19, -11, -3.5, -2.5, 5.2, 11.5, 19].some((b) => Math.abs(xx - b) < 1.6);
    if (!skip(x)) { spots.push([x, AVENUE.z - 2.25]); spots.push([x + 1.3, AVENUE.z + 2.25]); }
  }
  [[-16, -6], [-14.5, -7.5], [0, -8.5], [3, -7.6], [-14, 7.2], [-10.5, 8], [16.5, 7.8], [18.5, 6.2], [15, -4], [17.5, -6.5], [-22, -4], [-22, 7], [24, -4], [24, 7.5]].forEach((p) => spots.push(p));
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 0.8, 8), M.trunk, spots.length);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.62, 1), M.leaf, spots.length);
  const crowns2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.62, 1), M.leaf2, spots.length);
  let a = 0, b = 0;
  spots.forEach(([x, z], i) => {
    const s = 0.85 + ((i * 37) % 10) / 25;
    mtx.compose(new THREE.Vector3(x, 0.55, z), new THREE.Quaternion(), new THREE.Vector3(1, s, 1));
    trunks.setMatrixAt(i, mtx);
    mtx.compose(new THREE.Vector3(x, 1.05 + s * 0.45, z), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.15, s));
    if (i % 5 === 3) crowns2.setMatrixAt(b++, mtx); else crowns.setMatrixAt(a++, mtx);
  });
  crowns.count = a; crowns2.count = b;
  for (const im of [trunks, crowns, crowns2]) { im.castShadow = true; im.receiveShadow = true; scene.add(im); }
  // 路灯
  for (let x = -22; x <= 24; x += 7.5) {
    const p = cyl(0.04, 0.05, 2.2, M.gray, 8, x + 0.6, 1.25, AVENUE.z - 1.95);
    const lamp = rbox(0.5, 0.08, 0.16, M.white, x + 0.6, 2.36, AVENUE.z - 1.75, 0.03);
    scene.add(p, lamp);
  }
}

/* ---------- 各栋楼 ---------- */
// 01 芯片设计公司总部：最高的塔楼，楼顶是一颗“芯片”
function buildFabless() {
  const L = LAYOUT.fabless, g = new THREE.Group();
  g.add(rbox(6, 1.1, 6, M.white, 0, 0.67, 0, 0.1));
  g.add(box(6.04, 0.16, 6.04, M.tan, 0, 1.0, 0));
  g.add(block(4.2, 7.6, 4.2, 'fins', 0, 1.22, 0, 1.05, 0.95));
  // 塔楼四角的棕褐色竖条
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(box(0.16, 7.6, 0.16, M.tan, sx * 2.12, 1.22 + 3.8, sz * 2.12));
  // 楼顶芯片
  const top = 1.22 + 7.6 + 0.18;
  g.add(rbox(3.4, 0.34, 3.4, M.dark, 0, top + 0.2, 0, 0.06));
  const pinGeo = new THREE.BoxGeometry(0.16, 0.08, 0.42);
  for (let i = 0; i < 7; i++) {
    const o = -1.35 + i * 0.45;
    for (const [px, pz, rot] of [[o, 1.88, 0], [o, -1.88, 0], [1.88, o, 1], [-1.88, o, 1]]) {
      const p = new THREE.Mesh(pinGeo, M.tan);
      p.position.set(px, top + 0.14, pz);
      if (rot) p.rotation.y = Math.PI / 2;
      p.castShadow = true;
      g.add(p);
    }
  }
  g.add(rbox(1.7, 0.12, 1.7, M.tan, 0, top + 0.42, 0, 0.04));
  const dot = cyl(0.12, 0.12, 0.04, M.red, 20, 1.2, top + 0.39, 1.2);
  g.add(dot);
  // 入口雨棚
  g.add(rbox(2.6, 0.12, 1.2, M.tan, 0, 1.8, 3.4, 0.04));
  g.add(cyl(0.05, 0.05, 1.6, M.gray, 8, -1.1, 1.0, 3.85), cyl(0.05, 0.05, 1.6, M.gray, 8, 1.1, 1.0, 3.85));
  g.position.set(L.x, 0.12, L.z);
  return tagAll(g, 'fabless');
}

// 03 前端设计中心：低矮的研发楼，锯齿形天窗，正面一面“代码墙”
let codeTex;
function buildRnd() {
  const L = LAYOUT.rnd, g = new THREE.Group();
  g.add(block(6, 3, 4, 'band', 0, 0.12, 0, 1.2, 1));
  for (let i = 0; i < 4; i++) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(1.4, 0); shape.lineTo(0, 0.7); shape.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 3.6, bevelEnabled: false });
    const m = new THREE.Mesh(geo, i % 2 ? M.tanPale : M.tan);
    m.position.set(-2.8 + i * 1.45, 3.3, -1.8);
    m.castShadow = true;
    g.add(m);
  }
  codeTex = canvasTex(512, 220, (c, w, h) => {
    c.fillStyle = '#fbfaf7'; c.fillRect(0, 0, w, h);
    c.font = 'bold 15px monospace';
    const lines = [['module ', 'npu_core', '(', '#B22E29', '#313131'], ['  input  ', 'clk, rst_n,', '', '#B09673', '#313131'], ['  input  ', '[127:0] data_in,', '', '#B09673', '#313131'], ['  output ', '[127:0] result', ');', '#B09673', '#313131'], ['  always @(', 'posedge clk', ')', '#B22E29', '#313131'], ['    acc <= ', 'acc + a * b;', '', '#313131', '#8a7458'], ['endmodule', '', '', '#B22E29', '#313131']];
    lines.forEach(([k, v, e, c1, c2], i) => {
      const y = 30 + i * 27;
      c.fillStyle = '#c9b597'; c.fillText(String(i + 1).padStart(2, ' '), 14, y);
      c.fillStyle = c1; c.fillText(k, 50, y);
      const kw = c.measureText(k).width;
      c.fillStyle = c2; c.fillText(v + e, 50 + kw, y);
    });
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.63), new THREE.MeshStandardMaterial({ map: codeTex, emissive: 0xffffff, emissiveMap: codeTex, emissiveIntensity: 0.35, roughness: 0.6 }));
  wall.position.set(-0.6, 1.75, 2.02);
  g.add(wall);
  g.add(box(3.96, 0.08, 0.08, M.tan, -0.6, 2.6, 2.04), box(3.96, 0.08, 0.08, M.tan, -0.6, 0.9, 2.04));
  // 连廊：前端设计中心属于芯片设计公司，用连廊和总部相连
  g.add(rbox(2.8, 0.6, 1.2, M.glass, -4.4, 2.4, -0.4, 0.05));
  g.add(box(2.8, 0.08, 1.24, M.tan, -4.4, 2.08, -0.4));
  g.position.set(L.x, 0.12, L.z);
  return tagAll(g, 'rnd');
}

// 04 EDA 软件楼：正面一整块“版图屏幕”，侧面是圆柱形的机房
let layoutTex;
function buildEda() {
  const L = LAYOUT.eda, g = new THREE.Group();
  g.add(block(5, 6, 4.4, 'glass', -1.1, 0.12, 0, 1.1, 1));
  layoutTex = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#fbfaf7'; c.fillRect(0, 0, w, h);
    let s = 7;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    c.lineCap = 'square';
    for (let i = 0; i < 90; i++) {
      const horiz = i % 2 === 0;
      c.strokeStyle = ['#B09673', '#d9cbb5', '#8a7458', '#313131'][Math.floor(rnd() * 4)];
      c.lineWidth = 3 + Math.floor(rnd() * 5);
      const x = 30 + rnd() * 450, y = 30 + rnd() * 450, len = 40 + rnd() * 200;
      c.beginPath(); c.moveTo(x, y);
      if (horiz) { c.lineTo(Math.min(482, x + len), y); c.lineTo(Math.min(482, x + len), Math.min(482, y + len * 0.3)); }
      else { c.lineTo(x, Math.min(482, y + len)); c.lineTo(Math.min(482, x + len * 0.3), Math.min(482, y + len)); }
      c.stroke();
    }
    c.fillStyle = 'rgba(178,46,41,.85)';
    for (let i = 0; i < 14; i++) c.fillRect(30 + rnd() * 450, 30 + rnd() * 450, 9, 9);
    c.strokeStyle = '#B09673'; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.7), new THREE.MeshStandardMaterial({ map: layoutTex, emissive: 0xffffff, emissiveMap: layoutTex, emissiveIntensity: 0.3, roughness: 0.5 }));
  screen.position.set(-1.1, 3.6, 2.23);
  g.add(screen);
  g.add(rbox(4.0, 0.12, 0.2, M.tan, -1.1, 1.62, 2.28, 0.03));
  // 圆柱机房：一圈圈的“服务器”环
  const cx = 2.4;
  g.add(cyl(1.35, 1.35, 4.2, M.white, 40, cx, 0.12 + 2.1, 0.2));
  for (let i = 0; i < 6; i++) g.add(cyl(1.38, 1.38, 0.16, i % 2 ? M.tanPale : M.tan, 40, cx, 0.7 + i * 0.66, 0.2));
  g.add(cyl(1.45, 1.45, 0.14, M.white, 40, cx, 4.39, 0.2));
  // 楼顶天线和小信号灯
  g.add(cyl(0.04, 0.04, 1.6, M.steel, 8, -2.6, 6.95, -1.2));
  g.add(cyl(0.09, 0.09, 0.09, M.red, 12, -2.6, 7.8, -1.2));
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.6), M.white);
  dish.rotation.x = Math.PI * 0.75; dish.position.set(0.2, 6.75, -0.9); dish.castShadow = true;
  g.add(dish);
  g.position.set(L.x, 0.12, L.z);
  return tagAll(g, 'eda');
}

// 02 IP 授权楼：像积木一样错落堆起来的标准模块
export const ipBlocks = [];
function buildIp() {
  const L = LAYOUT.ip, g = new THREE.Group();
  g.add(block(4.2, 1.6, 3.8, 'band', 0, 0.12, 0, 1.2, 1.6));
  const m2 = block(3.4, 1.5, 3.2, 'band', -0.35, 1.9, 0.2, 1.2, 1.5); m2.rotation.y = 0.18; g.add(m2);
  const m3 = new THREE.Group();
  m3.add(rbox(2.6, 1.3, 2.4, M.tan, 0, 0.65, 0, 0.08));
  m3.add(box(2.64, 0.08, 2.44, M.white, 0, 0.66, 0));
  m3.position.set(0.3, 3.58, -0.1); m3.rotation.y = -0.22;
  g.add(m3);
  // 门前漂着的“标准模块”小方块（点楼后显示名称）
  const names = ['CPU 内核', '内存接口', '高速接口', 'USB'];
  const mats = [M.tan, M.white, M.tanPale, M.white];
  names.forEach((n, i) => {
    const c = rbox(0.5, 0.5, 0.5, mats[i], -1.5 + i * 1.0, 0, 2.6, 0.06);
    c.userData.baseY = 2.4 + (i % 2) * 0.45;
    c.position.y = c.userData.baseY;
    const lab = makeLabel(n, 'partlabel');
    lab.position.set(0, 0.45, 0);
    lab.visible = false;
    c.add(lab);
    c.userData.label = lab;
    ipBlocks.push(c);
    g.add(c);
  });
  g.position.set(L.x, 0.12, L.z);
  return tagAll(g, 'ip');
}

// 05 设计服务楼：办公楼加一座坡顶“车间”
function buildAsic() {
  const L = LAYOUT.asic, g = new THREE.Group();
  g.add(block(3.6, 4.2, 3.6, 'fins', -2.2, 0.12, 0, 1.05, 1.05));
  const shed = box(4.4, 2.3, 3.4, M.white, 1.9, 0.12 + 1.15, 0);
  g.add(shed);
  const shape = new THREE.Shape();
  shape.moveTo(-2.35, 0); shape.lineTo(2.35, 0); shape.lineTo(0, 1.0); shape.lineTo(-2.35, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 3.6, bevelEnabled: false }), M.tan);
  roof.position.set(1.9, 2.42, -1.8); roof.castShadow = true;
  g.add(roof);
  // 车间大门（朝向主干道）和红色小标识
  g.add(rbox(1.8, 1.5, 0.08, M.gray, 1.9, 0.9, -1.72, 0.03));
  for (let i = 0; i < 5; i++) g.add(box(1.7, 0.03, 0.1, M.white, 1.9, 0.35 + i * 0.27, -1.78));
  g.add(box(0.5, 0.16, 0.06, M.red, 1.2, 2.0, -1.73));
  g.add(rbox(1.6, 0.1, 0.9, M.tan, -2.2, 1.55, -2.2, 0.03));
  g.position.set(L.x, 0.12, L.z);
  return tagAll(g, 'asic');
}

// 两座门：西边是小区大门，东边是流片交付站（图纸从这里送去晶圆厂）
let maskPlate;
function buildArch(bid, accent) {
  const L = LAYOUT[bid], g = new THREE.Group();
  for (const z of [-2.25, 2.25]) {
    g.add(rbox(0.7, 4.0, 0.7, M.white, 0, 2.0, z, 0.08));
    g.add(box(0.74, 0.12, 0.74, M.tan, 0, 0.5, z));
  }
  g.add(rbox(1.0, 0.7, 5.3, M.white, 0, 4.25, 0, 0.1));
  g.add(box(1.04, 0.12, 5.34, accent === 'red' ? M.red : M.tan, 0, 3.98, 0));
  if (bid === 'tapeout') {
    // 交付亭和一块慢慢旋转的“光罩”
    g.add(rbox(1.6, 1.4, 1.4, M.white, -0.6, 0.82, 4.0, 0.08));
    g.add(box(1.64, 0.1, 1.44, M.tan, -0.6, 1.55, 4.0));
    g.add(cyl(0.18, 0.24, 0.9, M.tan, 20, 1.4, 0.55, 4.0));
    maskPlate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.04), new THREE.MeshStandardMaterial({ map: layoutTex, roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.92 }));
    maskPlate.position.set(1.4, 1.55, 4.0);
    maskPlate.castShadow = true;
    g.add(maskPlate);
    // 往东的路牌
    g.add(cyl(0.04, 0.04, 2.0, M.gray, 8, 4.6, 1.1, -0.6));
    g.add(rbox(1.6, 0.42, 0.06, M.tan, 5.25, 1.9, -0.6, 0.04));
  } else {
    g.add(rbox(1.4, 0.4, 0.6, M.tan, 0, 0.32, 3.4, 0.06));
  }
  g.position.set(L.x, 0.12, L.z);
  return tagAll(g, bid);
}

// 中央小广场：一颗巨大的芯片雕塑和一池浅水
function buildPlaza(scene) {
  const g = new THREE.Group();
  g.add(rbox(4.2, 0.12, 4.2, M.walk, 0, 0.08, 0, 0.06));
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.06, 48), M.water);
  pool.position.set(0, 0.17, 0); g.add(pool);
  g.add(rbox(1.5, 0.22, 1.5, M.dark, 0, 0.5, 0, 0.05));
  g.add(rbox(0.8, 0.08, 0.8, M.tan, 0, 0.64, 0, 0.03));
  for (let i = 0; i < 5; i++) {
    const o = -0.56 + i * 0.28;
    for (const [px, pz, r] of [[o, 0.86, 0], [o, -0.86, 0], [0.86, o, 1], [-0.86, o, 1]]) {
      const p = box(0.08, 0.05, 0.24, M.tan, px, 0.44, pz); if (r) p.rotation.y = Math.PI / 2; g.add(p);
    }
  }
  g.add(cyl(0.12, 0.16, 0.3, M.white, 16, 0, 0.3, 0));
  g.position.set(4.6, 0.12, 6.6);
  scene.add(g);
}

/* ---------- “你的芯片图纸”贴图：每一站长得不一样 ---------- */
function bpTexture(state) {
  return canvasTex(320, 232, (g, w, h) => {
    g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#B09673'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
    g.strokeStyle = 'rgba(176,150,115,.18)'; g.lineWidth = 1;
    for (let x = 20; x < w; x += 20) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, h - 10); g.stroke(); }
    for (let y = 20; y < h; y += 20) { g.beginPath(); g.moveTo(10, y); g.lineTo(w - 10, y); g.stroke(); }
    g.font = 'bold 22px "Microsoft YaHei", sans-serif';
    const title = { idea: '一个想法', spec: '规格书', blocks: '架构 + IP', rtl: 'RTL 代码', verify: '验证通过', layout: '版图', gds: 'GDSII 图纸' }[state];
    g.fillStyle = '#313131'; g.fillText(title, 20, 38);
    g.fillStyle = '#B09673'; g.fillRect(20, 46, 60, 4);
    if (state === 'idea') {
      g.strokeStyle = '#B09673'; g.lineWidth = 6;
      g.beginPath(); g.arc(160, 120, 34, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
      g.beginPath(); g.moveTo(140, 152); g.lineTo(140, 170); g.lineTo(180, 170); g.lineTo(180, 152); g.stroke();
      g.fillStyle = '#B22E29'; g.fillRect(146, 178, 28, 8);
    }
    if (state === 'spec') {
      g.font = '16px "Microsoft YaHei", sans-serif'; g.fillStyle = '#313131';
      ['算力：每秒 xx 万亿次', '功耗：≤ 5 瓦', '工艺：xx 纳米', '目标价：xx 美元'].forEach((t, i) => { g.fillStyle = '#B09673'; g.fillRect(24, 78 + i * 34, 8, 8); g.fillStyle = '#313131'; g.fillText(t, 42, 87 + i * 34); });
    }
    if (state === 'blocks') {
      const bl = [[24, 70, 120, 60, '自研 AI 核', '#313131', '#fff'], [156, 70, 140, 60, 'CPU 内核 · IP', '#B09673', '#fff'], [24, 142, 90, 60, '内存接口', '#e9dfd0', '#313131'], [124, 142, 80, 60, 'USB', '#e9dfd0', '#313131'], [214, 142, 82, 60, '高速接口', '#e9dfd0', '#313131']];
      g.font = 'bold 15px "Microsoft YaHei", sans-serif';
      bl.forEach(([x, y, bw, bh, t, bg, fg]) => { g.fillStyle = bg; g.fillRect(x, y, bw, bh); g.fillStyle = fg; g.fillText(t, x + 8, y + bh / 2 + 5); });
    }
    if (state === 'rtl') {
      g.font = 'bold 15px monospace';
      ['module npu (', '  input clk,', '  output [127:0] y);', ' always @(posedge clk)', '   y <= a * b + c;', 'endmodule'].forEach((t, i) => { g.fillStyle = i === 0 || i === 5 ? '#B22E29' : '#313131'; g.fillText(t, 24, 80 + i * 24); });
    }
    if (state === 'verify') {
      g.strokeStyle = '#313131'; g.lineWidth = 3;
      for (let r = 0; r < 3; r++) {
        const y0 = 80 + r * 40; g.beginPath(); g.moveTo(24, y0 + 20);
        for (let x = 24; x < 230; x += 26) { const hi = (x / 26 + r) % 2 < 1; g.lineTo(x, hi ? y0 : y0 + 20); g.lineTo(x + 26, hi ? y0 : y0 + 20); }
        g.stroke();
      }
      g.strokeStyle = '#B09673'; g.lineWidth = 10;
      g.beginPath(); g.moveTo(244, 130); g.lineTo(264, 152); g.lineTo(300, 100); g.stroke();
    }
    if (state === 'layout' || state === 'gds') {
      let s = state === 'gds' ? 11 : 3;
      const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      const cols = ['#B09673', '#d9cbb5', '#8a7458', '#313131', '#c9b597'];
      const n = state === 'gds' ? 70 : 34;
      for (let i = 0; i < n; i++) {
        g.fillStyle = cols[i % cols.length];
        const horiz = rnd() > 0.5;
        g.fillRect(24 + rnd() * 250, 64 + rnd() * 130, horiz ? 20 + rnd() * 60 : 5, horiz ? 5 : 20 + rnd() * 50);
      }
      if (state === 'gds') {
        g.save(); g.translate(236, 176); g.rotate(-0.2);
        g.strokeStyle = '#B22E29'; g.lineWidth = 4; g.strokeRect(-56, -22, 112, 44);
        g.fillStyle = '#B22E29'; g.font = 'bold 18px "Microsoft YaHei", sans-serif'; g.fillText('可流片', -28, 7);
        g.restore();
      }
    }
  });
}
export const BP_STATES = ['idea', 'spec', 'blocks', 'rtl', 'verify', 'layout', 'gds'];
export function makeBlueprint() {
  const g = new THREE.Group();
  const top = new THREE.MeshStandardMaterial({ map: bpTexture('idea'), emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.5 });
  top.emissiveMap = top.map;
  const tile = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.09, 0.05), [M.tan, M.tan, M.tan, M.tan, top, M.white]);
  tile.castShadow = true;
  g.add(tile);
  const textures = Object.fromEntries(BP_STATES.map((s) => [s, bpTexture(s)]));
  g.userData.setState = (s) => { top.map = textures[s]; top.emissiveMap = textures[s]; top.needsUpdate = true; };
  // 地面上的光圈
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 40), new THREE.MeshBasicMaterial({ color: 0xB09673, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  g.userData.ring = ring;
  return g;
}

/* ---------- 总装 ---------- */
export function buildPark(scene) {
  buildGround(scene);
  const groups = {
    gate: buildArch('gate', 'tan'),
    fabless: buildFabless(),
    rnd: buildRnd(),
    eda: buildEda(),
    ip: buildIp(),
    asic: buildAsic(),
  };
  groups.tapeout = buildArch('tapeout', 'red');
  for (const g of Object.values(groups)) scene.add(g);
  buildPlaza(scene);
  return { groups, maskPlate: () => maskPlate };
}
