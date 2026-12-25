// 把一个小区的模型搭好、合并好，并记下每一站由哪些网格组成。用到哪个小区才加载哪个
import * as THREE from 'three';
import { plotFrame } from '../kit.js';
import { byId } from '../content/map.js';
import { findDynamic, mergeStatic } from './optimize.js';

const LOAD = {
  design: () => import('../design/index.js'), fab: () => import('../fab/index.js'), equip: () => import('../equip/index.js'),
  materials: () => import('../materials/index.js'), packaging: () => import('../packaging/index.js'),
};
export const fetchDistrict = (id) => LOAD[id]();

// 只搭，不合并（烘焙工具也用它）
export function assemble(mod, id) {
  const { plot: p, at, gaps } = byId[id], frame = plotFrame(p.w, p.d, gaps), res = mod.build(), g = res.group;
  frame.position.set(p.x, 0, p.z); g.position.set(at[0], 0, at[1]); g.updateMatrixWorld(true); frame.updateMatrixWorld(true);
  const ws = new THREE.Vector3();
  for (const root of [g, frame]) root.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.cityDistrict = id; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    o.getWorldScale(ws); o.userData.r = o.geometry.boundingSphere.radius * Math.max(ws.x, ws.y, ws.z);
    if (o.castShadow && o.userData.r < 0.18) o.castShadow = false;
  });
  return { id, res, group: g, frame };
}
export const dynamicOf = ({ res, group }) => findDynamic(group, { update: res.update, setActive: res.setActive, stationIds: res.stations.map((s) => s.id) });

const pause = () => new Promise((r) => { setTimeout(r); });
// baked.dyn：烘焙时量好的“哪些零件会动”，省得每次打开都现量一遍；对不上就现量
export async function buildDistrict(id, baked, { edge, edgeMin }) {
  const mod = await fetchDistrict(id); await pause();
  const a = assemble(mod, id), { group, frame, res } = a, objs = []; group.traverse((o) => objs.push(o));
  let dyn;
  if (baked?.n === objs.length) { dyn = new Set(baked.dyn.map((i) => objs[i])); res.update?.(0.43); res.setActive?.(null); } else dyn = dynamicOf(a);
  await pause();
  const test = (o) => !o.isInstancedMesh && o.userData.r > edgeMin && o.geometry.attributes.position.count < 3000;
  const picks = [...mergeStatic(group, dyn, { material: edge, test }), ...mergeStatic(frame)];
  // 每一站由哪些网格组成：聚焦时只留它们清晰
  const parts = {};
  group.traverse((o) => {
    if (!(o.isMesh || o.isLine)) return;
    let p = o; while (p && !p.userData.cityStation) p = p.parent;
    if (p) (parts[p.userData.cityStation] ||= []).push(o);
  });
  return { id, group, frame, picks, parts, res };
}
