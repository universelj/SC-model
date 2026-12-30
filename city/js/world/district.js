// 把一个小区的模型搭好、合并好，并记下每一站由哪些网格组成。用到哪个小区才加载哪个
import * as THREE from 'three';
import { plotFrame } from '../kit.js';
import { byId } from '../content/map.js';
import { findDynamic, mergeStatic, run } from './optimize.js';

const LOAD = {
  design: () => import('../design/index.js'), fab: () => import('../fab/index.js'), equip: () => import('../equip/index.js'),
  materials: () => import('../materials/index.js'), packaging: () => import('../packaging/index.js'),
};
export const fetchDistrict = (id) => LOAD[id]();

// 只搭，不合并。各小区的 build() 每搭好一站就 yield 一次
function* steps(mod, id) {
  const { plot: p, at, gaps, k = 1 } = byId[id], frame = plotFrame(p.w, p.d, gaps); yield; const res = yield* mod.build(), g = res.group; yield;
  frame.position.set(p.x, 0, p.z); g.position.set(at[0], 0, at[1]); g.scale.setScalar(k); g.updateMatrixWorld(true); frame.updateMatrixWorld(true);
  const ws = new THREE.Vector3();
  const all = []; for (const root of [g, frame]) root.traverse((o) => { if (o.isMesh) all.push(o); });
  for (const o of all) {
    o.userData.cityDistrict = id; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    o.getWorldScale(ws); o.userData.r = o.geometry.boundingSphere.radius * Math.max(ws.x, ws.y, ws.z);
    if (o.castShadow && o.userData.r < 0.18) o.castShadow = false; yield;
  }
  return { id, res, group: g, frame };
}
export const assemble = (mod, id) => run(steps(mod, id)); // 一口气搭完，烘焙工具用
export const dynamicOf = ({ res, group }) => findDynamic(group, { update: res.update, setActive: res.setActive, stationIds: res.stations.map((s) => s.id) });

// 每干几毫秒就歇一下，让页面有空画画面、接点击。rest() 会说下一段最多能干多久
async function sliced(it, rest) { let t = performance.now(), most = 6; for (;;) { const r = it.next(); if (r.done) { await rest(); return r.value; } if (performance.now() - t > most) { const free = await rest(); most = free === undefined ? 8 : Math.max(2, Math.min(12, free)); t = performance.now(); } } }
// baked.dyn：烘焙时量好的“哪些零件会动”，省得每次打开都现量一遍；对不上就现量
export async function buildDistrict(id, baked, { edge, edgeMin, rest }) {
  const mod = await fetchDistrict(id); await rest();
  const a = await sliced(steps(mod, id), rest), { group, frame, res } = a, objs = []; group.traverse((o) => objs.push(o));
  let dyn;
  if (baked?.n === objs.length) { dyn = new Set(baked.dyn.map((i) => objs[i])); res.update?.(0.43); res.setActive?.(null); } else dyn = dynamicOf(a);
  await rest();
  const test = (o) => !o.isInstancedMesh && o.userData.r > edgeMin && o.geometry.attributes.position.count < 3000;
  const picks = [...await sliced(mergeStatic(group, dyn, { material: edge, test }), rest), ...await sliced(mergeStatic(frame), rest)];
  // 平的（地板、草坪、台子）放到最后画，越低越后：被楼和设备挡住的部分显卡会跳过，不白画
  const box = new THREE.Box3(); for (const root of [group, frame]) root.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.material.transparent || o.renderOrder) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const y = box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).max.y; if (y < 0.4) o.renderOrder = 5 - y; });
  // 每一站由哪些网格组成：聚焦时只留它们清晰
  const parts = {};
  group.traverse((o) => {
    if (!(o.isMesh || o.isLine)) return;
    let p = o; while (p && !p.userData.cityStation) p = p.parent;
    if (p) (parts[p.userData.cityStation] ||= []).push(o);
  });
  return { id, group, frame, picks, parts, res };
}
