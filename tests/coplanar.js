// 找会“闪”的地方：两张颜色不同的面贴在同一个平面上，镜头一动就抢着露出来。在浏览器里跑，由 smoke.mjs 的“贴面”这一组调用
import * as THREE from 'three';

const paint = (m, vc, i) => (vc ? new THREE.Color().fromBufferAttribute(vc, i) : m.color || new THREE.Color()).getHexString() + (m.map ? '带图' : '') + (m.transparent ? '半透明' : '');
const area = (P) => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const clip = (P, Q) => Q.reduce((R, [x0, y0], i) => { // 两个三角形重叠的部分
  const [x1, y1] = Q[(i + 1) % Q.length], side = ([x, y]) => (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0), S = [];
  R.forEach((a, k) => { const b = R[(k + 1) % R.length], sa = side(a), sb = side(b); if (sa >= 0) S.push(a); if (sa >= 0 !== sb >= 0) { const f = sa / (sa - sb); S.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } }); return S;
}, P);

// roots 里看得见的网格两两比较：相距不到 gap 米、重叠超过 least 平方米、又露在外面的，列出来
export function coplanar(roots, { gap = 0.0025, least = 0.01 } = {}) {
  const meshes = [], flat = new Map(), found = new Map(), [A, B, C, u, v, n] = Array.from({ length: 6 }, () => new THREE.Vector3()), m = new THREE.Matrix4();
  for (const r of roots) { r.updateMatrixWorld(true); r.traverseVisible((o) => o.isMesh && meshes.push(o)); }
  meshes.forEach((o, id) => {
    const g = o.geometry, p = g.attributes.position, at = (i) => (g.index ? g.index.getX(i) : i), mats = [o.material].flat();
    for (let t = 0; t < (o.isInstancedMesh ? o.count : 1); t++) {
      if (o.isInstancedMesh) { o.getMatrixAt(t, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
      for (let i = 0; i < (g.index || p).count; i += 3) {
        [A, B, C].forEach((q, k) => q.fromBufferAttribute(p, at(i + k)).applyMatrix4(m)); n.crossVectors(u.subVectors(B, A), v.subVectors(C, A)); const l = n.length(); if (l < least / 10) continue;
        const M = mats[mats.length > 1 ? g.groups.find((q) => i >= q.start && i < q.start + q.count)?.materialIndex || 0 : 0]; n.divideScalar((m.determinant() < 0) !== (M.side === THREE.BackSide) ? -l : l); if (n.y < -0.3 || M.polygonOffset) continue; // 底面看不见
        const N = n.toArray(), ax = [0, 1, 2].sort((x, y) => Math.abs(N[x]) - Math.abs(N[y])).slice(0, 2), d = n.dot(A), P = [A, B, C].map((q) => ax.map((k) => q.getComponent(k))); if (area(P) < 0) P.reverse();
        const key = [...N.map((x) => Math.round(x * 50)), Math.floor(d / gap / 2)], f = { id, col: paint(M, g.attributes.color, at(i)), N, d, ax, P, x0: Math.min(...P.map((q) => q[0])), x1: Math.max(...P.map((q) => q[0])), y0: Math.min(...P.map((q) => q[1])), y1: Math.max(...P.map((q) => q[1])) }; (flat.get(key.join()) || flat.set(key.join(), { key, L: [] }).get(key.join())).L.push(f);
      }
    }
  });
  const pair = (a, b) => {
    if (a.col === b.col && !/带图/.test(a.col) || (a.id === b.id && a.col === b.col) || a.y1 < b.y0 || b.y1 < a.y0 || a.ax.join() !== b.ax.join() || Math.abs(a.d - b.d) > gap || a.N.reduce((s, x, k) => s + x * b.N[k], 0) < 0.99995) return;
    const R = clip(a.P, b.P), S = R.length > 2 ? Math.abs(area(R)) : 0; if (S < least / 10) return; const k = [[a.id, a.col].join(), [b.id, b.col].join()].sort().join('|') + a.N.map((x) => Math.round(x * 10)), h = found.get(k) || found.set(k, { a, b, S: 0, big: 0 }).get(k); h.S += S; if (S > h.big) Object.assign(h, { big: S, R, a, b });
  };
  for (const { key, L } of flat.values()) { // 同一平面上的，按左边界排好再往右扫
    const own = L.length, all = [...L, ...(flat.get([...key.slice(0, 3), key[3] + 1].join())?.L || [])].map((f, i) => [f, i < own]).sort((x, y) => x[0].x0 - y[0].x0);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length && all[j][0].x0 <= all[i][0].x1; j++) if (all[i][1] || all[j][1]) pair(all[i][0], all[j][0]);
  }
  // 露在外面吗：从这张面往外走，先碰到别的东西的里子，就是埋在里面的，看不见
  const ray = new THREE.Raycaster(), hard = meshes.filter((o) => ![o.material].flat().every((q) => q.transparent)), sides = new Map(); ray.layers.enableAll(); for (const o of hard) for (const q of [o.material].flat()) if (!sides.has(q)) { sides.set(q, q.side); q.side = THREE.DoubleSide; }
  const list = [...found.values()].filter((h) => h.S > least).filter((h) => {
    const top = h.a.d > h.b.d ? h.a : h.b, k = 3 - top.ax[0] - top.ax[1], c = [0, 0, 0]; for (const q of h.R) top.ax.forEach((x, i) => { c[x] += q[i] / h.R.length; }); c[k] = (top.d - c[top.ax[0]] * top.N[top.ax[0]] - c[top.ax[1]] * top.N[top.ax[1]]) / top.N[k]; h.c = c;
    return [[0, 0, 0], [0.35, 0.2, 0.3], [-0.3, 0.3, -0.2]].some((t) => { const dir = u.fromArray(top.N).add(v.fromArray(t)).normalize().clone(); ray.set(A.fromArray(c).addScaledVector(n.fromArray(top.N), 0.0004), dir); ray.far = 40; const hit = ray.intersectObjects(hard, false)[0]; return !hit || (hit.distance > 0.03 && hit.face.normal.clone().transformDirection(hit.object.matrixWorld).dot(dir) < 0); });
  });
  for (const [q, s] of sides) q.side = s;
  const name = (f) => { const { cityStation, cityDistrict } = meshes[f.id].userData; return cityStation || cityDistrict || '城'; };
  return list.sort((a, b) => b.S - a.S).map((h) => `${[...new Set([name(h.a), name(h.b)])].join('和')} ${h.a.col}/${h.b.col} ${h.S.toFixed(2)} 平方米 在 ${h.c.map((x) => x.toFixed(1)).join(' ')}`);
}
