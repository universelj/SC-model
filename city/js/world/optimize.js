// 性能：把不动的模型按“材质 + 所属站点”合并成少量大网格，绘制次数能降到原来的几十分之一。
// 会动的东西不能合并。这里不靠人工标记，而是真的跑几遍动画，看哪些物体动了、换了材质。
import * as THREE from 'three';

export function findDynamic(root, { update, setActive, stationIds = [] } = {}) {
  const objs = []; root.traverse((o) => objs.push(o));
  const snap = () => objs.map((o) => { o.updateMatrix(); return { m: o.matrix.clone(), v: o.visible, mat: o.material }; });
  const dyn = new Set(objs.filter((o) => o.userData.dynamic));
  const same = (a, b) => a.elements.every((v, i) => Math.abs(v - b.elements[i]) < 1e-6);
  const diff = (a, b) => objs.forEach((o, i) => { if (!same(a[i].m, b[i].m) || a[i].v !== b[i].v || a[i].mat !== b[i].mat) dyn.add(o); });
  if (update) {
    update(0.43); const base = snap(); // 不取 0：有的卡车在 t = 0 时缩放为 0，没法求逆
    for (const t of [0.13, 0.71, 1.37, 2.9, 5.3, 11.7]) { update(t); diff(base, snap()); }
    update(0.43);
  }
  if (setActive) {
    setActive(null); const base = snap();
    for (const id of stationIds) { setActive(id); diff(base, snap()); }
    setActive(null);
  }
  return dyn;
}

const mergeable = (o) => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material)
  && !o.material.vertexColors && o.geometry?.attributes?.position && o.visible && !o.userData.noMerge;

// 合并 root 下面的静态网格；会动的子树各自再合并一次。返回合并后可点选的网格
export function mergeStatic(root, dynamic = new Set(), edge = null) {
  root.updateMatrixWorld(true);
  const out = [];
  const groupRoots = [root, ...dynamic];
  const jobs = new Map(groupRoots.map((r) => [r, { meshes: [], edges: [] }]));
  const visit = (o, owner) => {
    if (dynamic.has(o)) owner = o;
    if (o.isMesh) {
      if (o === owner || !mergeable(o)) out.push(o); else jobs.get(owner).meshes.push(o);
      if (edge && edge.test(o)) jobs.get(owner).edges.push(o);
    }
    for (const c of o.children) visit(c, owner);
  };
  visit(root, root);
  const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const [owner, job] of jobs) {
    if (!job.meshes.length && !job.edges.length) continue;
    inv.copy(owner.matrixWorld).invert();
    // 描边先算（合并后原网格就没了）
    if (job.edges.length) {
      const byStation = new Map();
      for (const o of job.edges) {
        if (o.geometry.type === 'PlaneGeometry' && o.material.transparent) continue; // 墙上的字不描边
        const key = o.userData.cityStation || ''; if (!byStation.has(key)) byStation.set(key, []); const pts = byStation.get(key);
        const e = new THREE.EdgesGeometry(o.geometry, 35), p = e.attributes.position;
        m.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pts.push(v.x, v.y, v.z); }
        e.dispose();
      }
      for (const [key, pts] of byStation) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        const l = new THREE.LineSegments(g, edge.material); l.raycast = () => {}; if (key) l.userData.cityStation = key; owner.add(l);
      }
    }
    const buckets = new Map();
    for (const o of job.meshes) {
      const u = o.userData;
      const k = [o.material.uuid, u.cityDistrict || '', u.cityStation || '', o.castShadow, o.receiveShadow, o.renderOrder].join('|');
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(o);
    }
    for (const list of buckets.values()) {
      if (list.length === 1) { out.push(list[0]); continue; }
      let nv = 0, ni = 0;
      for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let vo = 0, io = 0;
      for (const o of list) {
        const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
        m.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(m); P.set([v.x, v.y, v.z], (vo + i) * 3);
          if (n) { v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); N.set([v.x, v.y, v.z], (vo + i) * 3); }
          if (uv) { U[(vo + i) * 2] = uv.getX(i); U[(vo + i) * 2 + 1] = uv.getY(i); }
        }
        const cnt = g.index ? g.index.count : p.count, flip = m.determinant() < 0;
        for (let i = 0; i < cnt; i++) { const j = flip ? i - (i % 3) + (2 - (i % 3)) : i; I[io + i] = vo + (g.index ? g.index.getX(j) : j); }
        vo += p.count; io += cnt;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      g.setIndex(new THREE.BufferAttribute(I, 1));
      const f = list[0], big = new THREE.Mesh(g, f.material);
      big.castShadow = f.castShadow; big.receiveShadow = f.receiveShadow; big.renderOrder = f.renderOrder;
      Object.assign(big.userData, { cityDistrict: f.userData.cityDistrict, cityStation: f.userData.cityStation });
      owner.add(big); out.push(big);
      for (const o of list) {
        // 有子物体的只摘掉网格本身，子物体留在原位
        if (o.children.length) { const h = new THREE.Group(); h.position.copy(o.position); h.quaternion.copy(o.quaternion); h.scale.copy(o.scale); for (const c of [...o.children]) h.add(c); o.parent.add(h); }
        o.parent.remove(o);
      }
    }
  }
  root.updateMatrixWorld(true);
  return out;
}
