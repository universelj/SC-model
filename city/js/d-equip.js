// 半导体设备园区：复用根目录晶圆厂设备 3D 模型（js/factory.js），讲解用 js/data.js
import * as THREE from 'three';
import { buildFactory, BAYS, STATION_ORDER, VIEW_DIR } from '../../js/factory.js';
import { OVERVIEW, MACHINES, SOURCES } from '../../js/data.js';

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
      focus: [x, 1.4, -1.1], dist: Math.max(9, (b.x1 - b.x0) * 1.25), dir: vd,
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
  return { group, stations, marks, sources: SOURCES, update() {} };
}
