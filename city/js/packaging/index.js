// 封测小区的模型：北边一条传统封装产线（逐台机器），南边五座先进封装展台。文字在 content/pages-packaging.js
import { C, box, cyl, textPlane, tagAll, tree, person } from '../kit.js';
import * as THREE from 'three';
import { hero } from './heroes.js';
import { machine } from './machines.js';
import { byId } from '../content/map.js';

export function* build() {
  const group = new THREE.Group();
  const add = (o) => (group.add(o), o);
  const NAME = Object.fromEntries(byId.packaging.stations.map((s) => [s.id, s.name.replace(/（.*/, '')]));
  const anims = [];
  // 主路
  add(box(66, 0.05, 6, C.road, 0, 0.16, 0, { cast: false }));

  // 北边：传统封装产线（无顶棚的车间，方便从上往下看）
  const hall = new THREE.Group(); hall.position.set(-4, 0.16, -12.5); add(hall);
  hall.add(box(52, 0.08, 13, C.walk, 0, 0, 0, { cast: false }));
  for (const [x, z, w, d] of [[0, -6.5, 52, 0.25], [-26, 0, 0.25, 13], [26, 0, 0.25, 13]]) hall.add(box(w, 1.6, d, C.wall, x, 0, z, { r: 0.05 }));
  for (const x of [-26, -13, 0, 13, 26]) hall.add(box(0.5, 3.2, 0.5, C.white, x, 0, -6.5, { r: 0.06 }));
  hall.add(box(52.4, 0.25, 0.6, C.tan, 0, 3.2, -6.5, { cast: false }));
  hall.add(box(52, 0.5, 0.06, C.glass, 0, 0.9, 6.5, { cast: false, m: { transparent: true, opacity: 0.5, roughness: 0.1 } }));
  // 传送带
  hall.add(box(48, 0.5, 0.7, C.wallDark, 0, 0, 2.8, { r: 0.05 }));
  hall.add(box(48, 0.04, 0.6, C.tanLight, 0, 0.5, 2.8, { cast: false }));
  const trays = [];
  for (let i = 0; i < 10; i++) { const t = box(0.6, 0.08, 0.45, C.tan, 0, 0.54, 2.8); hall.add(t); trays.push(t); }
  const sign = textPlane('传统封装产线：晶圆进 → 芯片出', 16, 1.2, { bg: '#ffffff', color: '#8a7354' });
  sign.position.set(0, 2.3, -6.35); hall.add(sign);
  const lineIds = [['incoming', 'prober'], ['thinning', 'grinder'], ['dicing', 'dicer'], ['attach', 'attacher'], ['bonding', 'bonder'], ['molding', 'molder'], ['final-test', 'tester']];
  const P = {}, BASE = {}, AT = {};
  for (const [i, [id, kind]] of lineIds.entries()) {
    yield; const x = -21 + i * 7;
    const { g, update, at } = machine(kind);
    g.position.set(x, 0.08, -1.2);
    tagAll(g, id); hall.add(g); anims.push([id, update]); AT[id] = at;
    const n = textPlane(String(i + 1).padStart(2, '0') + ' ' + NAME[id], 5, 0.75, { color: '#313131', size: 0.55 });
    n.rotation.x = -Math.PI / 2; n.position.set(x, 0.1, 4.6); hall.add(n);
    P[id] = [x - 4, 1.4, -13.7]; BASE[id] = [x - 4, 0.24, -13.7];
    if (i % 2 === 0) hall.add(person(x + 3.3, 0.5, 1, 2.6, 0.08));
  }
  yield;
  // 出货楼（东北角）
  const ship = machine('shipping'); ship.g.position.set(28, 0.16, -13); tagAll(ship.g, 'shipping'); add(ship.g); anims.push(['shipping', ship.update]); AT.shipping = ship.at;
  P.shipping = [28, 1.6, -11]; BASE.shipping = [28, 0.16, -13];

  // 南边：先进封装展区，一座展台一种产品线
  const adv = [['fc', '倒装 FC'], ['wlp', '晶圆级 / 扇出'], ['cowos', '2.5D · CoWoS'], ['hbm', '3D 堆叠 · HBM'], ['sip', '系统级 SiP']];
  for (const [i, [id, label]] of adv.entries()) {
    yield; const x = -24 + i * 12, z = 13.5;
    const st = new THREE.Group(); st.position.set(x, 0.16, z); add(st);
    st.add(box(10.4, 0.12, 12, C.tanPale, 0, 0, 0, { cast: false, r: 0.05 }));
    st.add(box(10.4, 2.6, 0.4, C.white, 0, 0, 5.6, { r: 0.08 }));
    st.add(box(10.44, 0.22, 0.44, C.tan, 0, 2.6, 5.6, { cast: false }));
    const t = textPlane(label, 7, 1.1, { bg: '#ffffff' });
    t.position.set(0, 1.7, 5.38); t.rotation.y = Math.PI; st.add(t);
    st.add(cyl(3.6, 3.8, 0.5, C.white, 0, 0.12, 0, { seg: 48 }));
    st.add(cyl(3.62, 3.62, 0.06, C.tan, 0, 0.62, 0, { seg: 48, cast: false }));
    const h = hero(id); h.g.position.y = 0.68; st.add(h.g);
    AT[id] = Object.fromEntries(Object.entries(h.at).map(([k, v]) => [k, [v[0], v[1] + 0.68, v[2]]]));
    for (const o of st.children.slice(4)) tagAll(o, id); // 底板和背墙不算展品，聚焦时退成背景
    P[id] = [x, 2.2, z]; BASE[id] = [x, 0.84, z];
  }
  const advSign = textPlane('先进封装展区：一座展台一种产品线', 18, 1.3, { color: '#8a7354', size: 0.55 });
  advSign.rotation.x = -Math.PI / 2; advSign.position.set(0, 0.22, 5.4); add(advSign);
  for (const [x, z] of [[-31, -4], [31, 4], [-31, 4], [20, -4]]) add(tree(x, z, 1.1));

  const stations = byId.packaging.stations.map(({ id, index }) => {
    if (!index) return { id, focus: [0, 0, 1], dist: 60, dir: [0, 0.95, 0.8] };
    const isAdv = adv.some(([k]) => k === id), b = BASE[id];
    return { id, base: b, at: Object.fromEntries(Object.entries(AT[id] || {}).map(([k, v]) => [k, v.map((n, j) => n + b[j])])), focus: P[id], dist: isAdv ? 11.5 : id === 'shipping' ? 16 : 10, dir: isAdv ? [0, 0.6, -1] : [0, 0.5, 1] };
  });
  let active = '*'; // '*' 只在加载时用来找出哪些零件会动；之后只有正在看的那台机器会动，其余静止，免得满屏乱晃
  function update(t) {
    trays.forEach((tr, i) => { tr.position.x = -23.5 + ((t * 0.8 + i * 4.8) % 48); });
    for (const [id, u] of anims) if (active === '*' || id === active) u(t);
  }
  return { group, stations, update, setActive: (id) => { active = id; } };
}
