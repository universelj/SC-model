// 材料园区的模型：八座小工厂围着中间的晶圆厂（materials/）。文字在 content/pages-materials.js
import * as THREE from 'three';
import { createMaterialsDistrict } from './district.js';
import { byId } from '../content/map.js';
import { C, box, road, tree } from '../kit.js';
const S = 0.62;

export function* build() {
  const group = new THREE.Group(), gx = byId.materials.gaps[0].at / byId.materials.k, d = yield* createMaterialsDistrict();
  d.group.scale.setScalar(S); d.group.position.y = 0.17; group.add(d.group, road(gx, byId.materials.plot.d / 2 / byId.materials.k, gx, 25.7)); // 南门接到环路
  for (const a of [-1, 1]) for (const b of [-1, 1]) { group.add(box(9.4, 0.06, 9, C.grass, a * 25.1, 0.16, b * 22.9, { cast: false })); for (const [x, z, k] of [[28.4, 27.2, 1.5], [24.2, 27.6, 1.2], [28.8, 23.2, 1.25]]) group.add(tree(a * (x - 0.8), b * (z - 2.4), k)); } // 四个角是草坪
  const loc = (v, y) => [v.x * S, y, v.z * S];
  const stations = byId.materials.stations.map(({ id, index }) => {
    if (!index) return { id, focus: [0, 0, 2], dist: 64, dir: [0, 1, 0.75] };
    const st = d.stations.find((s) => s.id === id), f = st.pos.clone().multiplyScalar(-1).setY(0).normalize(), r = st.view.clone().normalize();
    const at = { yard: loc(st.pos, 2.4), show: loc(st.pos.clone().multiplyScalar(1 - 4.6 / st.pos.length()), 1.5), road: st.pipe ? st.near.clone().multiplyScalar(S).toArray() : loc(st.pos.clone().lerp(st.port, 0.62), 0.8), door: loc(st.port, st.pipe ? 2.6 : 1), gate: loc(st.gate, st.pipe ? 1.2 : 0.5) };
    for (const [k, v] of Object.entries(st.at)) at[k] = v.multiplyScalar(S).toArray();
    return { id, at, front: [f.x, 0.5, f.z], focus: [at.yard[0], 1.1, at.yard[2]], dist: 12.5, dir: [f.x, 0.5, f.z], routeDir: [r.x, Math.max(r.y, 0.55), r.z] };
  });
  d.pickables.forEach((o) => { if (o.userData.stationId) o.userData.cityStation = o.userData.stationId; });
  return { group, stations, update: (t) => d.update(t), setActive: (id) => d.setActive(id) };
}
