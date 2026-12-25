// 芯片设计小区的园区：道路、绿化、五栋楼、两座门。楼里的工作间在 rooms.js
import * as THREE from 'three';
import { roundBox, road, textPlane } from '../kit.js';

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
  const m = new THREE.Mesh(roundBox(w, h, d, rad, rad > 0.1 ? 3 : 2), mat);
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

/* ---------- 小区布局 ---------- */
// 这里的坐标以小区地块的中心为原点再挪 OX、OZ（index.js）；主干道横穿整个小区，两头正对两座大门
const AVENUE = 1.5, WEST = -32, EAST = 34;
// 每栋楼的中心位置
export const LAYOUT = {
  fabless: { x: -11, z: -5.6 }, rnd: { x: -2.5, z: -5.6 }, eda: { x: 6, z: -5.8 }, ip: { x: -3.5, z: 8.5 }, asic: { x: 11.5, z: 8.5 },
};

function tagAll(obj, bid) {
  obj.traverse((o) => { if (o.isMesh) o.userData.cityStation = bid; });
  return obj;
}

/* ---------- 地面、道路、绿化 ---------- */
function buildGround(scene) {
  const flat = (o) => { o.castShadow = false; scene.add(o); }, A = AVENUE, mtx = new THREE.Matrix4();
  // 主干道：和城里的马路同样宽，从西门一直通到东门
  const main = road(WEST, 0, EAST, 0); main.position.set(0, -0.16, A); scene.add(main);
  // 楼前的铺装和草坪
  for (const [x, z, w, d] of [[-3, -7.9, 27.4, 10.4], [6.15, 10.15, 35.7, 8.9]]) flat(rbox(w, 0.12, d, M.walk, x, 0.02, z, 0.05));
  for (const [x, z, w, d] of [[-24.1, -11.6, 14, 17.6], [22.05, -11.6, 21.9, 17.6], [-3, -17.1, 27.4, 7], [-21.6, 10.2, 19, 8.8], [28.7, 10.2, 8.6, 8.8]]) flat(rbox(w, 0.14, d, M.lawn, x, 0.03, z, 0.06));
  // 树：沿着人行道外侧一排，草坪上几丛；大门口和楼门前空出来
  const spots = [];
  for (const [side, xs] of [[-1, [-27.5, -23.5, -19.5, 13.8, 17.8, 21.8, 25.8, 29.6]], [1, [-27.5, -23.5, -19.5, -15.5, 25.8, 29.6]]]) for (const x of xs) spots.push([x, A + side * 5.4]);
  spots.push([-28.5, -17.5], [-25, -12.8], [-20.6, -17.4], [-22.6, -8.6], [-11, -17.6], [-4.6, -18.2], [3, -17.4], [8.4, -18], [15.6, -17], [20.4, -12.4], [25.4, -17.6], [30, -12.8], [-28, 11.2], [-22, 10.4], [-15.4, 11.4], [29.6, 11.2]);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 0.9, 8), M.trunk, spots.length);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.72, 1), M.leaf, spots.length);
  const crowns2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.72, 1), M.leaf2, spots.length);
  let a = 0, b = 0;
  spots.forEach(([x, z], i) => {
    const s = 0.9 + ((i * 37) % 10) / 22;
    mtx.compose(new THREE.Vector3(x, 0.5, z), new THREE.Quaternion(), new THREE.Vector3(1, s, 1)); trunks.setMatrixAt(i, mtx);
    mtx.compose(new THREE.Vector3(x, 1.1 + s * 0.5, z), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.15, s));
    if (i % 5 === 3) crowns2.setMatrixAt(b++, mtx); else crowns.setMatrixAt(a++, mtx);
  });
  crowns.count = a; crowns2.count = b;
  for (const im of [trunks, crowns, crowns2]) { im.castShadow = true; im.receiveShadow = true; scene.add(im); }
  // 楼前的低矮花箱
  for (const [x, z] of [[-4.4, -1], [-0.8, -1], [3, -1], [6.6, -1], [-5, 1], [-2, 1], [7, 1]]) scene.add(rbox(1.7, 0.24, 0.5, M.tanMatte, x, 0.2, A + z * 4.75, 0.04), rbox(1.54, 0.26, 0.36, M.leaf, x, 0.4, A + z * 4.75, 0.1));
  // 路灯：站在人行道靠马路的一侧，离树都在两米以外
  for (const x of [-25.5, -6.9, 11.8, 23.8]) scene.add(cyl(0.05, 0.07, 2.9, M.gray, 8, x, 1.5, A - 3.3), rbox(0.2, 0.09, 0.9, M.white, x, 2.97, A - 2.98, 0.03));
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
function buildIp() {
  const L = LAYOUT.ip, g = new THREE.Group();
  g.add(block(4.2, 1.6, 3.8, 'band', 0, 0.12, 0, 1.2, 1.6));
  const m2 = block(3.4, 1.5, 3.2, 'band', -0.35, 1.9, 0.2, 1.2, 1.5); m2.rotation.y = 0.18; g.add(m2);
  const m3 = new THREE.Group();
  m3.add(rbox(2.6, 1.3, 2.4, M.tan, 0, 0.65, 0, 0.08));
  m3.add(box(2.64, 0.08, 2.44, M.white, 0, 0.66, 0));
  m3.position.set(0.3, 3.58, -0.1); m3.rotation.y = -0.22;
  g.add(m3);
  // 门前漂着的“标准模块”小方块
  const mats = [M.tan, M.white, M.tanPale, M.white];
  mats.forEach((m, i) => {
    const c = rbox(0.5, 0.5, 0.5, m, -1.5 + i * 1.0, 2.4 + (i % 2) * 0.45, 2.6, 0.06);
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

// 两座大门，正好立在马路进出小区的口子上：西边进来的是想法，东边出去的是图纸
function buildArch(x, accent, text, face) {
  const g = new THREE.Group();
  for (const z of [-4.6, 4.6]) g.add(rbox(1.1, 5, 1.1, M.white, 0, 2.5, z, 0.08), box(1.18, 0.3, 1.18, M.tan, 0, 0.55, z));
  g.add(rbox(1.3, 1.1, 10.6, M.white, 0, 5.3, 0, 0.1), box(1.36, 0.16, 10.66, accent, 0, 4.84, 0));
  const t = textPlane(text, 8.4, 0.86, { color: '#5a4630', size: 0.8 }); t.position.set(face * 0.67, 5.42, 0); t.rotation.y = (face * Math.PI) / 2; g.add(t);
  g.position.set(x, 0, AVENUE); return tagAll(g, 'gate');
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
  g.position.set(4.6, 0.06, 8.7);
  scene.add(g);
}

/* ---------- 总装 ---------- */
export function buildPark(scene) {
  buildGround(scene);
  const groups = { fabless: buildFabless(), rnd: buildRnd(), eda: buildEda(), ip: buildIp(), asic: buildAsic() };
  scene.add(...Object.values(groups), buildArch(WEST, M.tan, '芯片设计小区', -1), buildArch(EAST, M.red, '图纸送往晶圆厂', -1));
  buildPlaza(scene);
  return groups;
}
