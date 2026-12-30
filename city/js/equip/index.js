// 设备园区的模型：洁净室里分两排摆开的机器（equip/）。文字在 content/pages-equip.js 和 content/beats.js
import * as THREE from 'three';
import { buildFactory, BAYS, STATION_ORDER } from './factory.js';
import { machineUpdater, heroWafer } from './anim.js';
import { person, road } from '../kit.js';
import { byId } from '../content/map.js';

export function* build() {
  const group = new THREE.Group(), inner = new THREE.Group();
  // 车间地板比小区地坪（高 0.16）再高一点，两层不在同一平面上，远看就不会一闪一闪；往南挪一点让车间居中
  inner.position.set(0, 0.2, 2.25); group.add(inner);
  const res = yield* buildFactory(inner); { const { plot, k, gaps } = byId.equip, x = gaps[0].at / k; group.add(road(x, plot.d / 2 / k, x, 14.8)); } // 大门口到参观通道
  // 屋顶是敞开的，高墙不投影，不然整个车间都罩在影子里
  // 头顶上的天车轨道、吊杆也不投影，不然每台机器上都横着几道黑杠
  group.updateMatrixWorld(true); const bb = new THREE.Box3();
  inner.traverse((o) => { const q = o.isMesh && o.geometry.parameters; if (o.isMesh && ((q && Math.min(q.height, Math.max(q.width, q.depth || 0)) > 3.3) || bb.setFromObject(o).min.y > 3.3)) o.castShadow = false; });
  // 每个部件的看点位置：小部件直接指到它身上，一整圈的腔体之类用登记的位置
  const partsOf = (id) => Object.fromEntries(Object.entries(res.stations[id].parts || {}).map(([pid, part]) => {
    const p = part.label.clone().applyMatrix4(res.stations[id].group.matrixWorld), bb = new THREE.Box3().setFromObject(part.obj), sz = bb.getSize(new THREE.Vector3());
    if (Math.max(sz.x, sz.z) < 1.9 && id !== 'parts' && id !== 'furnace') { bb.getCenter(p); p.y = bb.max.y - sz.y * 0.25 + 0.25; }
    return [pid, [p.x, p.y - 0.25, p.z]];
  }));
  for (const [id, dx, z, r] of [['clean', 3.1, 0.6, 2.4], ['depo', 3, 0.5, -2.2], ['etch', -4, 0.7, 2.8], ['strip', 2.8, 0.5, -2.6], ['implant', -3.9, 0.6, 2.2], ['cmp', -4, 0.6, -2.4], ['parts', 4, 1.4, 2.6]]) inner.add(person(BAYS[id].cx + dx, z + BAYS[id].z, 1, r));
  const stations = [{ id: 'overview', focus: [0, 0, 0], dist: 46, dir: [0, 0.9, 0.75] }];
  for (const id of STATION_ORDER) { const b = BAYS[id]; stations.push({ id, at: partsOf(id), focus: [b.cx, 1.4, b.z - 1.1], dist: Math.max(9, (b.x1 - b.x0) * 1.25), dir: [0, id === 'strip' ? 0.95 : 0.42, 1] }); } // 去胶机的腔体藏在上片台后面，要站高一点看
  // 点车间里的机器 → 对应讲解
  group.traverse((o) => { if (!o.isMesh) return; for (let p = o; p && p !== group; p = p.parent) if (p.userData?.machineId) { if (res.stations[p.userData.machineId]) o.userData.cityStation = p.userData.machineId; break; } });
  // 入口的晶圆盒停靠台和仓库不是讲解站，但在总览里也标出来
  const marks = [{ text: '入口 · 晶圆盒仓库', pos: [BAYS.entry.cx, 3.3, BAYS.entry.z + 0.4] }];
  const run = machineUpdater(res), wafer = heroWafer(res, group); let active = '*';
  return { group, stations, marks, update(t) { run(t, active); wafer.tick(t); }, setActive(id) { active = id; }, showWafer: wafer.show, moving: wafer.moving, hero: () => { const l = []; wafer.hero.traverse((o) => l.push(o)); return l; } };
}
