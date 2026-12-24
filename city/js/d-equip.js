// 半导体设备园区：复用根目录晶圆厂设备 3D 模型（js/factory.js），讲解用 js/data.js
import * as THREE from 'three';
import { buildFactory, BAYS, STATION_ORDER, VIEW_DIR } from '../../js/factory.js';
import { OVERVIEW, MACHINES, PARTS, SOURCES } from '../../js/data.js';
import { machineUpdater, heroWafer } from './equip-anim.js';
import { person } from './kit.js';

const NAMES = { clean: '清洗机', depo: '薄膜沉积设备', track: '涂胶显影机', scanner: '光刻机', etch: '刻蚀机', strip: '去胶机', metro: '量测检测设备', implant: '离子注入机', cmp: 'CMP 抛光机' };

export const info = {
  id: 'equip', tier: '中游', name: '半导体设备园区', tagline: '晶圆厂里每台机器是什么',
  plot: { x: 0, z: -54, w: 96, d: 28 },
  gaps: [{ side: 's', at: 0, w: 8 }],
  oldPage: '../equipment.html',
};

export function build() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  // 车间原点：x -36..42、z -9.4..4.5，中心约 (3, -2.5)
  // 车间地板比小区地坪（高 0.16）再高一点，两层不在同一平面上，远看就不会一闪一闪
  inner.position.set(-3, 0.2, 2.5);
  group.add(inner);
  const res = buildFactory(inner, { machines: MACHINES, onPickMachine() {}, onPickPart() {} });
  // 屋顶是敞开的，高墙不投影，不然整个车间都罩在影子里
  inner.traverse((o) => { const q = o.isMesh && o.geometry.parameters; if (q && Math.min(q.height, Math.max(q.width, q.depth || 0)) > 4) o.castShadow = false; });
  // 每台机器的部件讲解点：位置用 factory.js 里部件标签的位置
  const partsOf = (id) => Object.entries(res.stations[id].parts || {}).filter(([pid]) => PARTS[pid]).map(([pid, info]) => {
    const p = info.label.clone().applyMatrix4(res.stations[id].group.matrixWorld);
    // 小部件直接指到它身上；一整圈的腔体之类用标签位置
    const bb = new THREE.Box3().setFromObject(info.obj), sz = bb.getSize(new THREE.Vector3());
    if (Math.max(sz.x, sz.z) < 1.9) { bb.getCenter(p); p.y = bb.max.y - sz.y * 0.25 + 0.25; }
    return { id: pid, t: PARTS[pid].title, x: PARTS[pid].lead, more: PARTS[pid].extra, at: [p.x, p.y - 0.25, p.z] };
  });
  for (const [x, z, r] of [[-22.4, 0.6, 2.4], [-15.9, 0.5, -2.2], [4.6, 0.7, 2.8], [19.6, 0.5, -2.6], [25.6, 0.6, 2.2], [33.6, 0.6, -2.4]]) inner.add(person(x, z, 1, r));
  const stations = [];
  const shares = OVERVIEW.shares.map(([k, v]) => `${k} 约 ${v}%`).join('；');
  stations.push({
    id: 'overview', name: '设备园区总览', tag: OVERVIEW.tag,
    lead: OVERVIEW.lead,
    rows: [...OVERVIEW.sections, ['钱花在哪', shares + '。' + OVERVIEW.sharesNote]],
    focus: [0, 0, 0], dist: 62, dir: [0, 0.9, 0.75],
  });
  for (const id of STATION_ORDER) {
    const m = MACHINES[id]; const b = BAYS[id];
    if (!m || !b) continue;
    const x = (b.x0 + b.x1) / 2 - 3;
    const vd = VIEW_DIR[id] || [0.35, 0.6, 1];
    stations.push({
      id, no: b.num, name: NAMES[id] || m.title, tag: m.tag.replace(' · 可拆看部件', ''),
      lead: m.lead, rows: m.sections,
      parts: partsOf(id), focus: [x, 1.4, -1.1], dist: Math.max(9, (b.x1 - b.x0) * 1.25), dir: vd,
    });
  }
  // 点车间里的机器 → 对应讲解
  group.traverse((o) => {
    if (!o.isMesh) return;
    let p = o, id = null;
    while (p && p !== group) { if (p.userData && p.userData.machineId) { id = p.userData.machineId; break; } p = p.parent; }
    if (id && stations.some((s) => s.id === id)) o.userData.cityStation = id;
  });
  // 入口的晶圆盒停靠台和仓库不是讲解站，但在总览里也标出来
  const marks = [{ text: '入口 · 晶圆盒仓库', pos: [-34.5, 3.3, 0.4] }];
  const run = machineUpdater(res), wafer = heroWafer(res, group); let active = '*';
  return { group, stations, marks, sources: SOURCES, update(t) { run(t, active); wafer.tick(t); }, setActive(id) { active = id; }, showWafer: wafer.show, hero: () => { const l = []; wafer.hero.traverse((o) => l.push(o)); return l; } };
}
