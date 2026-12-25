// 晶圆制造小区的模型：六座晶圆厂（屋顶能掀开）、中心广场的大晶圆、背后的厂务区。文字在 content/pages-fab.js
import * as THREE from 'three';
import { C, box, cyl, mat, road, textPlane, tagAll, tree, lifts } from '../kit.js';
import { fabInside, device, lineColor, FLOOR } from './inside.js';
import { utility } from './utility.js';

// 一座晶圆厂：主厂房 + 棕金腰线 + 屋顶空调机组 + 排气烟囱 + 屋顶晶圆尺寸标志
function fabBuilding({ w, d, h, wafer = 12, label, accent = C.tan }) {
  const g = new THREE.Group();
  g.add(box(w, h, d, C.white, 0, 0, 0, { r: 0.18 }));
  g.add(box(w + 0.06, 0.4, d + 0.06, accent, 0, h * 0.62, 0, { cast: false }));
  // 玻璃门厅（朝南）
  g.add(box(w * 0.32, h * 0.45, 1.4, C.glass, -w * 0.22, 0, d / 2 + 0.5, { m: { roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.85 } }));
  g.add(box(w * 0.34, 0.2, 1.6, C.tan, -w * 0.22, h * 0.45, d / 2 + 0.5, { cast: false }));
  // 屋顶机组
  const nx = Math.max(2, Math.floor(w / 4)), nz = Math.max(1, Math.floor(d / 5));
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    if (i === nx - 1 && k === 0) continue;
    g.add(box(1.8, 0.7, 1.6, C.wallDark, -w / 2 + 2 + i * ((w - 4) / Math.max(1, nx - 1)), h, -d / 2 + 2.2 + k * ((d - 4.4) / Math.max(1, nz - 1 || 1)), { r: 0.08 }));
  }
  for (const s of [-1, 1]) g.add(cyl(0.35, 0.4, 3.2, C.metal, w / 2 - 1.2, h, s * (d / 2 - 1.4), { seg: 12 }));
  // 屋顶的晶圆标志：12 英寸大、8 英寸小、6 英寸更小
  const r = wafer === 12 ? 2.1 : wafer === 8 ? 1.45 : 1.1;
  const disc = cyl(r, r, 0.12, C.wafer, w / 2 - r - 1.4, h + 0.05, -d / 2 + r + 0.9, { m: { metalness: 0.6, roughness: 0.25 }, seg: 40 });
  g.add(disc);
  g.add(cyl(r * 0.92, r * 0.92, 0.02, C.tanLight, w / 2 - r - 1.4, h + 0.17, -d / 2 + r + 0.9, { seg: 40, cast: false }));
  const t = textPlane(label, Math.min(w * 0.8, label.length * 1.05 + 1), 1.0, { bg: '#ffffff' });
  t.position.set(w * 0.12, h * 0.8, d / 2 + 0.02);
  g.add(t);
  return g;
}

export function* build() {
  const group = new THREE.Group();
  const add = (o) => (group.add(o), o);
  // 内部十字路：四段都从大门口接进来，中间是广场
  for (const r of [[-33, 0, -5, 0], [5, 0, 33, 0], [0, -31, 0, -5], [0, 5, 0, 23]]) add(road(...r));
  add(box(10, 0.05, 10, C.road, 0, 0.16, 0, { cast: false }));
  const plaza = cyl(5.6, 5.6, 0.12, C.tanPale, 0, 0.16, 0, { seg: 56, cast: false });
  add(plaza);
  // 中心广场：一片巨大的晶圆雕塑（展示一片晶圆上几百颗芯片）
  const sculpt = new THREE.Group();
  const w = cyl(2.6, 2.6, 0.14, C.wafer, 0, 0, 0, { m: { metalness: 0.65, roughness: 0.2 }, seg: 64 });
  sculpt.add(w);
  const grid = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.03, 0.34), mat(0xffffff), 200);
  let n = 0; const m4 = new THREE.Matrix4();
  const cGood = new THREE.Color(C.tan), cBad = new THREE.Color(C.red);
  for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) {
    const x = i * 0.38, z = k * 0.38, r = Math.hypot(x, z);
    if (r < 2.3) {
      m4.setPosition(x, 0.15, z); grid.setMatrixAt(n, m4);
      // 良率地图示意：边缘坏芯片（红格）多一些，中间少
      const bad = (r > 1.9 && (i * 7 + k * 3) % 3 === 0) || (i === 2 && k === -1);
      grid.setColorAt(n++, bad ? cBad : cGood);
    }
  }
  grid.count = n; sculpt.add(grid);
  sculpt.rotation.x = 0.6; sculpt.position.set(0, 2.2, 0);
  add(sculpt);
  add(cyl(0.25, 0.4, 1.9, C.tan, 0, 0.16, 0.6, { seg: 12 }));
  tagAll(sculpt, 'overview');

  // 六座厂房：外壳是能掀开的“盖子”，进站时升起，露出里面的产线和一个放大的器件模型
  const FABS = {}, anchors = {}, SIZE = {};
  const B = (opts, x, z, id) => {
    const b = new THREE.Group(); b.position.set(x, 0.16, z); add(b);
    const lid = fabBuilding({ ...opts, accent: lineColor(id) }); lid.userData.dynamic = true; b.add(lid);
    const inside = fabInside(id, opts); inside.g.visible = false; inside.g.userData.dynamic = true; b.add(inside.g);
    // 放大的器件模型：摆在后墙前面的展台上，和产线在同一个画面里
    const dev = device(id), s = opts.w > 15 ? 0.78 : opts.w > 10 ? 0.62 : 0.46, dx = opts.w * 0.24, ped = opts.w > 15 ? 1.7 : 1.5, dy = FLOOR + ped + 0.3 * s, dz = -opts.d / 2 + 0.4 + 2.8 * s;
    inside.g.add(box(9.2 * s, ped, 5.8 * s, C.white, dx, FLOOR, dz, { r: 0.05 }));
    dev.g.scale.setScalar(s); dev.g.position.set(dx, dy, dz); dev.g.visible = false; dev.g.userData.dynamic = true; b.add(dev.g);
    tagAll(b, id);
    const at = { lobby: [x - opts.w * 0.22, 2, z + opts.d / 2], subfab: [x, 0.9, z + opts.d / 2 - 0.9] };
    for (const [k, v] of Object.entries(inside.at)) at[k] = [x + v[0], v[1] + 0.16, z + v[2]];
    for (const [k, v] of Object.entries(dev.at)) at['dev.' + k] = [x + dx + v[0] * s, dy + 0.16 + v[1] * s, z + dz + v[2] * s];
    at.dev = [x + dx, dy + 0.16 + 2 * s, z + dz];
    anchors[id] = at; SIZE[id] = [x, z, opts.w, opts.d];
    FABS[id] = { lid, inside: inside.g, dev: dev.g, up: 13, run: inside.update };
    return lid;
  };
  const adv = B({ w: 24, d: 14, h: 6.5, wafer: 12, label: '先进逻辑 12英寸' }, -16.5, -12.5, 'adv'); yield;
  const mature = B({ w: 22, d: 14, h: 5.2, wafer: 12, label: '成熟逻辑 12英寸' }, 17, -12.5, 'mature'); yield;
  const dram = B({ w: 13, d: 12, h: 5.6, wafer: 12, label: 'DRAM' }, -25.1, 13, 'dram'); yield;
  const nand = B({ w: 13, d: 12, h: 6.2, wafer: 12, label: '3D NAND' }, -11.1, 13, 'nand'); yield;
  const special = B({ w: 13, d: 12, h: 4.2, wafer: 8, label: '特色工艺 8英寸' }, 10.5, 13, 'special'); yield;
  const compound = B({ w: 9, d: 10, h: 3.6, wafer: 6, label: 'SiC/GaN' }, 25, 13.5, 'compound'); yield;

  // 屋顶上的小记号（跟着屋顶一起升起）：EUV 光刻机、DRAM 一格格、NAND 一摞层
  const mark = (lid, id, m) => { tagAll(m, id); lid.add(m); };
  const euv = new THREE.Group();
  euv.add(box(4.2, 1.4, 2.2, C.white, 0, 0, 0, { r: 0.2 })); euv.add(box(4.25, 0.25, 2.25, C.red, 0, 0.9, 0, { cast: false }));
  euv.position.set(-4.5, 6.5, -1.5); mark(adv, 'adv', euv);
  for (let i = 0; i < 9; i++) mark(nand, 'nand', box(3.2, 0.16, 3.2, i % 2 ? C.tan : C.tanLight, -1.5, 6.2 + i * 0.2, -1.5, { cast: i === 8 }));
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) mark(dram, 'dram', box(0.6, 0.3, 0.6, (i + k) % 2 ? C.tan : C.die, -2 + i * 0.8, 5.6, -2 + k * 0.8));
  for (let i = 0; i < 3; i++) mark(mature, 'mature', cyl(0.8, 0.8, 1.6, 0x9a7f63, -5 + i * 2.2, 5.2, 0, { seg: 24 })); // 炉管
  for (let i = 0; i < 9; i++) mark(special, 'special', box(0.8, 0.3, 0.8, [0xb5442f, 0x5f9150, 0x4a78a8][(i + Math.floor(i / 3)) % 3], -2.5 + (i % 3) * 0.95, 4.2, -1.5 + Math.floor(i / 3) * 0.95)); // 滤镜
  mark(compound, 'compound', cyl(1, 1, 0.9, 0x8c6fa8, -1.2, 3.6, -1, { seg: 6 })); // 碳化硅晶锭
  // 厂务区：水、气、废气、空调、供电
  yield; const util = utility(); util.g.userData.dynamic = false; tagAll(util.g, 'utility'); add(util.g); util.trees.forEach(add);
  // 树
  for (const [x, z] of [[-30.6, -5.6], [-30.6, 5.4], [-18.1, 5.5], [5.4, -21.4], [30.4, 5.6], [30.4, -5.6], [18.8, 5.5], [-5.4, 21.4], [5.4, 21.4]]) add(tree(x, z, 1.1));

  // 每站的取景：focus 看哪里，dist 多远，dir 从哪个方向看，fit 必须装进画面的范围
  const stations = [
    { id: 'overview', focus: [0, 0, 1], dist: 60, dir: [0, 0.95, 0.8] },
    { id: 'adv', focus: [-16.5, 4.2, -12.5], dist: 27 }, { id: 'mature', focus: [17, 4.2, -12.5], dist: 26 },
    { id: 'dram', focus: [-25.1, 4, 13], dist: 20 }, { id: 'nand', focus: [-11.1, 4, 13], dist: 20 }, { id: 'special', focus: [10.5, 4, 13], dist: 20 }, { id: 'compound', focus: [25, 3.8, 13.5], dist: 18 },
    { id: 'utility', focus: util.fit.mid, dist: 26, dir: [0, 0.42, -1], fit: util.fit, at: util.at },
    { id: 'yield', focus: [0, 2, 0], dist: 16, dir: [0, 0.8, 1], at: { good: [0.4, 2.25, 0.36], bad: [1.9, 1.85, 0.94] } },
  ];
  for (const st of stations) {
    st.dir ||= [0, 0.5, 1]; st.at ||= anchors[st.id] || {};
    if (SIZE[st.id]) { const [x, z, w, d] = SIZE[st.id]; st.fit = { mid: [x, 3.2, z], half: [w / 2, 3.1, d / 2] }; } // 进厂时整座厂都要在画面里
  }
  // 进哪座厂，哪座厂的屋顶升起，升得差不多了放大的器件模型才出现
  const roofs = lifts(FABS, (F, k) => { F.inside.visible = k > 0.01; F.dev.visible = k > 0.75; }); let act = '*';
  return {
    group, stations, moving: roofs.moving,
    setActive(id) { roofs.open(id); act = id; },
    update(t) { roofs.tick(); if (act === '*' || act === 'utility') util.update(t); for (const F of Object.values(FABS)) if (F.k > 0 || act === '*') F.run(t); },
  };
}
