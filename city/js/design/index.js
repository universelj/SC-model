// 芯片设计小区的模型：园区（design/park.js）、楼里的工作间（design/rooms.js）、芯片品类街（products.js）。文字在 content/pages-design.js
import * as THREE from 'three';
import { buildPark, LAYOUT } from './park.js';
import { room } from './rooms.js';
import { C, box, textPlane, tagAll, lifts } from '../kit.js';
import { product } from '../products.js';

// 芯片品类街：一个展台一类芯片 [产品模型, 牌子, 腰线颜色, 归哪一站讲]
const LINES = [
  ['cpu', 'CPU', C.tan, 'digital'], ['gpu', 'GPU/AI', C.tan, 'digital'], ['soc', '手机 SoC', C.tan, 'digital'], ['mcu', 'MCU', C.tan, 'digital'], ['mem', '存储', C.steel, 'memchip'],
  ['analog', '模拟', C.tanLight, 'analogline'], ['power', '功率', C.tanLight, 'analogline'], ['rf', '射频', C.tanLight, 'analogline'], ['cis', '传感器', C.tanLight, 'analogline'],
];

export function* build() {
  const group = new THREE.Group(), inner = new THREE.Group(), OX = -1, OZ = -1.5, OY = 0.16;
  // 园区的主干道在 z = 1.5，挪过来正好接上城里的马路
  inner.position.set(OX, OY, OZ); group.add(inner);
  const park = buildPark(inner); yield;

  // 品类街：沿地块南侧一排产品展台，斜面朝参观者，上面放按真实样子做的产品
  const street = new THREE.Group(); street.position.set(0, 0.16, 17.2); group.add(street);
  street.add(box(58, 0.05, 2.2, C.walk, 0, 0, -2.2, { cast: false }));
  const sign = textPlane('芯片品类街 · 按产品线逛', 12, 1.1, { color: '#8a7354', size: 0.6 }); sign.rotation.x = -Math.PI / 2; sign.position.set(0, 0.07, -2.2); street.add(sign);
  const shelf = {};
  for (const [i, [id, label, color, sid]] of LINES.entries()) {
    yield; const x = -26 + i * 6.5, b = new THREE.Group(); b.position.set(x, 0, 0.6);
    b.add(box(5.2, 0.2, 3.6, C.wallDark, 0, 0, 0, { cast: false }), box(5.6, 0.94, 4, C.white, 0, 0.1, 0, { r: 0.1 }), box(5.74, 0.18, 4.14, color, 0, 0.98, 0, { r: 0.05 })); // 底座往里收，不露黑边：细黑边远看不到一个像素宽，镜头一动就闪
    const item = product(id); item.scale.setScalar(1.22); item.rotation.x = 0.3; item.position.set(0, 1.85, -0.1);
    const t = textPlane(label, 3.4, 0.62, { color: '#313131' }); t.position.set(0, 0.56, 2.02);
    b.add(item, box(4.6, 0.6, 0.5, C.wallDark, 0, 1.14, -1.2, { r: 0.05 }), t); street.add(tagAll(b, sid)); shelf[id] = [x, 2.1, 17.8];
  }

  // 五栋楼的盖子能掀开，里面是工作间；流片站是一座敞开的亭子，不用掀
  const stations = [{ id: 'gate', focus: [0, 0, 2], dist: 62, dir: [0, 0.95, 0.8] }], LIDS = {};
  for (const id of ['fabless', 'ip', 'rnd', 'eda', 'asic', 'tapeout']) {
    yield; const open = id === 'tapeout', L = LAYOUT[id], r = room(id, open), x = open ? 18.6 : L.x + OX, z = open ? 7.6 : L.z + OZ, y = 0.29;
    r.g.position.set(x, y, z); tagAll(r.g, id); group.add(r.g);
    if (!open) { r.g.visible = false; r.g.userData.dynamic = true; park[id].userData.dynamic = true; LIDS[id] = { lid: park[id], inside: r.g, up: 13 }; }
    const at = Object.fromEntries(Object.entries(r.at).map(([k, v]) => [k, [v[0] + x, v[1] + y, v[2] + z]]));
    stations.push({ id, at, focus: [x, 1.7, z], dist: 9, dir: [0, 0.3, 1], fit: { mid: [x, 1.65, z], half: [r.W / 2, 1.4, r.Dp / 2] } });
  }
  for (const [id, a, b] of [['digital', 'cpu', 'mcu'], ['memchip', 'mem', 'mem'], ['analogline', 'analog', 'cis']]) {
    const x0 = shelf[a][0] - 2.8, x1 = shelf[b][0] + 2.8, mid = [(x0 + x1) / 2, 1.6, 17.8]; stations.push({ id, at: shelf, focus: mid, dist: a === b ? 14 : 26, dir: [0, 0.6, 1], fit: { mid, half: [(x1 - x0) / 2, 1.5, 2] } });
  }
  const roofs = lifts(LIDS);
  return { group, stations, setActive: roofs.open, moving: roofs.moving, update: roofs.tick, still: true }; // still：除了屋顶没有会动的东西
}
