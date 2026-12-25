// 简化全城：把 assets/overview.json 里的方块、圆柱、球还原成一整块网格，每个小区只画一次
import * as THREE from 'three';

const BOX = [[4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [1, 5, 7, 3], [0, 2, 6, 4]]; // 顶点编号 = x + 2z + 4y（各取 0/1）；底面看不见，省掉
const unit = (geo) => { const p = geo.attributes.position, m = new Map(), v = [], f = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => n.toFixed(4)).join(); if (!m.has(k)) { m.set(k, v.length / 3); v.push(p.getX(i), p.getY(i), p.getZ(i)); } f.push(m.get(k)); } geo.dispose(); return { v, f: geo.index ? [...geo.index.array].map((i) => f[i]) : f }; };

export function lowMesh(rec, pal, material) {
  const P = [], C = [], I = [], flat = [], q = new THREE.Quaternion(), v = new THREE.Vector3(), c = new THREE.Color();
  const color = pal.map((h) => c.setHex(h).toArray());
  const put = (x, y, z, k) => { P.push(x / 100, y / 100, z / 100); C.push(...color[k]); };
  for (const [k, x, y, z, hx, hy, hz, ...r] of [...rec.box, ...rec.tilt]) {
    const o = P.length / 3, to = hy < 9 || hx * hz > 4e5 ? [] : I; if (to !== I) flat.push([y + hy, to]); if (r.length === 1) q.set(0, Math.sin(r[0] / 2000), 0, Math.cos(r[0] / 2000)); else q.set(r[0], r[1], r[2], r[3]).normalize();
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? hx : -hx, i & 4 ? hy : -hy, i & 2 ? hz : -hz).applyQuaternion(q); put(x + v.x, y + v.y, z + v.z, k); }
    for (const [a, b, d, e] of r.length > 1 ? [...BOX, [0, 1, 3, 2]] : hy < 9 ? BOX.slice(0, 1) : BOX) to.push(o + a, o + b, o + d, o + a, o + d, o + e); // 薄薄一层的（马路、人行道、草坪）只留上面：侧面远看是一条忽隐忽现的细黑线
  }
  for (const [k, x, y, z, rt, rb, h, seg, ...r] of rec.cyl) {
    const o = P.length / 3; if (r.length) q.set(r[0], r[1], r[2], r[3]).normalize(); else q.identity();
    for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, s = Math.sin(a), t = Math.cos(a); for (const [R, H] of [[rt, h / 2], [rb, -h / 2]]) { v.set(R * s, H, R * t).applyQuaternion(q); put(x + v.x, y + v.y, z + v.z, k); } }
    for (let i = 0; i < seg; i++) { const a = o + i * 2, b = o + ((i + 1) % seg) * 2; I.push(a, a + 1, b + 1, a, b + 1, b); if (i > 1) { I.push(o, o + (i - 1) * 2, a); if (r.length) I.push(o + 1, a + 1, o + (i - 1) * 2 + 1); } }
  }
  const ball = unit(new THREE.SphereGeometry(1, 12, 8)), dome = unit(new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2)), crown = unit(new THREE.IcosahedronGeometry(1, 0));
  for (const [k, x, y, z, rx, ry, rz, half] of rec.sph) { const u = [ball, dome, crown][half], o = P.length / 3; for (let i = 0; i < u.v.length; i += 3) put(x + u.v[i] * rx, y + u.v[i + 1] * ry, z + u.v[i + 2] * rz, k); for (const i of u.f) I.push(o + i); }
  for (const [k, vs, t] of rec.tri) { const o = P.length / 3, p = [0, 0, 0]; let n = 0; for (let i = 0; i < vs.length; i += 3) { p[0] += vs[i]; p[1] += vs[i + 1]; p[2] += vs[i + 2]; put(...p, k); } for (const d of t) { n += d; I.push(o + n); } }
  for (const [, l] of flat.sort((a, b) => b[0] - a[0])) for (const i of l) I.push(i); // 地面、马路、草坪这些平的放最后画：被楼挡住的部分显卡会跳过，不白画
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.matrixAutoUpdate = false; return m;
}
// 精细模型靠环境贴图补亮，简化的不加载那张贴图，直接按同样的量提亮。侧着看细长的面，朝向会算不出来（NaN），补一个，免得出黑点
export const LIFT = 0.24;
export function lift(m, k) {
  m.userData.lift = { value: k };
  m.onBeforeCompile = function (s, r) { THREE.Material.prototype.onBeforeCompile.call(this, s, r); s.uniforms.lift = m.userData.lift; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float lift;\nvoid main() {').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (any(isnan(normal))) normal = vec3(0., 0., 1.);').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * lift * nook;\n#include <opaque_fragment>'); };
  return m;
}
export const lowMaterial = () => lift(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), LIFT);
