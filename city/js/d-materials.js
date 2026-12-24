// 半导体材料园区：复用 districts/materials 的模型和讲解（八类材料，每类细到品种）
import * as THREE from 'three';
import { createMaterialsDistrict } from '../../districts/materials/js/district.js';
import { OVERVIEW, MATERIALS, SOURCES } from '../../districts/materials/js/data.js';

export const info = {
  id: 'materials', tier: '中游', name: '半导体材料园区', tagline: '八类材料怎么送进晶圆厂',
  plot: { x: 0, z: 62, w: 64, d: 62 },
  gaps: [{ side: 'n', at: 0, w: 8 }],
  oldPage: '../districts/materials/',
};
const S = 0.62;

export function build() {
  const group = new THREE.Group();
  const d = createMaterialsDistrict({ labels: false, showFab: true, materials: MATERIALS });
  d.group.scale.setScalar(S);
  d.group.position.y = 0.17;
  group.add(d.group);
  const stations = [{
    id: 'overview', no: '00', name: '材料园区总览', tag: OVERVIEW.tag, lead: OVERVIEW.lead,
    rows: [...OVERVIEW.facts, ['投资视角', OVERVIEW.invest]],
    focus: [0, 0, 2], dist: 64, dir: [0, 1, 0.75],
  }];
  const loc = (v, y) => [v.x * S, y, v.z * S];
  for (const st of d.stations) if (st.pos) Object.assign(st, { front: st.pos.clone().multiplyScalar(-1).setY(0).normalize(), yard: loc(st.pos, 2.4), show: loc(st.pos.clone().multiplyScalar(1 - 4.6 / st.pos.length()), 1.5), mid: loc(st.pos.clone().lerp(st.port, 0.62), st.pipe ? 2.6 : 0.8), door: loc(st.port, st.pipe ? 2.6 : 1) });
  for (const m of MATERIALS) {
    const st = d.stations.find((s) => s.id === m.id);
    if (!st) continue;
    const f = st.target.clone().multiplyScalar(S);
    const dir = st.view.clone().normalize(), inside = Object.fromEntries(Object.entries(st.at).map(([k, v]) => [k, v.multiplyScalar(S).toArray()]));
    stations.push({
      id: m.id, no: m.no, name: m.name, tag: m.tag, lead: m.oneLine,
      rows: [['是什么', m.what], ['主要品种', m.kinds], ['送到哪', m.feeds], ['市场规模', m.market], ['国产化', m.local], ['全球龙头', m.leaders], ['国内代表', m.china], ['机会', m.upside], ['风险', m.risk], ['本类出处', (m.sources || []).join('；')]].filter((r) => r[1]),
      front: [st.front.x + st.front.z * 0.35, 0.62, st.front.z - st.front.x * 0.35], at: { yard: st.yard, show: st.show, ...inside, road: st.mid, door: st.door },
      focus: [st.yard[0], 1.1, st.yard[2]], dist: 12.5, dir: [st.front.x + st.front.z * 0.3, 0.72, st.front.z - st.front.x * 0.3], routeDir: [dir.x, Math.max(dir.y, 0.55), dir.z],
    });
  }
  d.pickables.forEach((o) => { if (o.userData.stationId) o.userData.cityStation = o.userData.stationId; });
  return { group, stations, sources: SOURCES, update: (t) => d.update(t), setActive: (id) => d.setActive(id) };
}
