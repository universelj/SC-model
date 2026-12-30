// 把整座新城并成一块：颜色记在顶点上，和简化全城用同一种材质，所以两座城的光影一个样，首页也只多画几次
import * as THREE from 'three';
import { lift, LIFT } from '../world/low.js';
import { roundBox } from '../kit.js';

// 小小的圆角远看看不出来：很小的直接用方块，大一点的少分几段。首页要画的三角形少一半，慢的电脑也转得动
const plainer = new Map(), v = new THREE.Vector3();
function trim(o) {
  const z = o.geometry.userData.size; if (!z) return; const r = z[3] * v.setFromMatrixScale(o.matrixWorld).x, k = `${z.join()} ${r < 0.16}`;
  if (!plainer.has(k)) plainer.set(k, r < 0.16 ? new THREE.BoxGeometry(z[0], z[1], z[2]) : roundBox(z[0], z[1], z[2], z[3], 1)); o.geometry = plainer.get(k);
}

export function solid(root) {
  root.updateMatrixWorld(true); const plain = [], pics = new Map(), m = new THREE.Matrix4(), im = new THREE.Matrix4(), n3 = new THREE.Matrix3(), c = new THREE.Color(), t = new THREE.Color();
  root.traverse((o) => { if (!o.isMesh || !o.visible) return; trim(o); const k = o.material, clear = k.transparent && !k.map; (k.map || clear ? pics.get(k) || pics.set(k, []).get(k) : plain).push(o); });
  const join = (list, paint) => { // paint：颜色写进顶点；不写的就留着贴图坐标
    let nv = 0, ni = 0; for (const o of list) { const g = o.geometry, k = o.isInstancedMesh ? o.count : 1; nv += g.attributes.position.count * k; ni += (g.index ? g.index.count : g.attributes.position.count) * k; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = paint && new Uint8Array(nv * 3), U = !paint && new Float32Array(nv * 2), I = new Uint32Array(ni); let vo = 0, io = 0; const spans = {};
    for (const o of list) {
      const i0 = io; let tag = o; while (tag && !tag.userData.tag) tag = tag.parent; tag = tag?.userData.tag; const g = o.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index?.array, nv1 = p.length / 3, cnt = ix ? ix.length : nv1; if (U) for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) U.set(g.attributes.uv.array, (vo + k * nv1) * 2);
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
        m.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, im); m.multiply(im); } const e = m.elements, q = n3.getNormalMatrix(m).elements, flip = m.determinant() < 0; if (C) { c.copy(o.material.color); if (o.instanceColor) c.multiply((o.getColorAt(k, t), t)); }
        for (let i = 0, j = vo * 3; i < p.length; i += 3, j += 3) {
          const x = p[i], y = p[i + 1], z = p[i + 2], a = n[i], b = n[i + 1], d = n[i + 2], u = q[0] * a + q[3] * b + q[6] * d, w = q[1] * a + q[4] * b + q[7] * d, s = q[2] * a + q[5] * b + q[8] * d, l = Math.sqrt(u * u + w * w + s * s) || 1;
          P[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N[j] = u / l; N[j + 1] = w / l; N[j + 2] = s / l; if (C) { C[j] = c.r * 255; C[j + 1] = c.g * 255; C[j + 2] = c.b * 255; }
        }
        for (let i = 0; i < cnt; i++) { const j = flip ? i - (i % 3) + (2 - (i % 3)) : i; I[io + i] = vo + (ix ? ix[j] : j); } vo += nv1; io += cnt;
      }
      if (tag) (spans[tag] ||= []).push([i0, io]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.userData.spans = spans; return g;
  };
  const skin = lift(new THREE.MeshLambertMaterial({ vertexColors: true }), LIFT), out = new THREE.Group(), add = (g, k, cast) => { const o = new THREE.Mesh(g, k); o.castShadow = cast; o.receiveShadow = true; o.matrixAutoUpdate = false; out.add(o); };
  for (const cast of [true, false]) { const l = plain.filter((o) => o.castShadow === cast); if (l.length) add(join(l, true), skin, cast); }
  for (const [k, l] of pics) add(join(l, false), k.isMeshBasicMaterial ? k : lift(new THREE.MeshLambertMaterial({ map: k.map, color: k.color, transparent: k.transparent, opacity: k.opacity, side: k.side, alphaTest: k.alphaTest, depthWrite: k.depthWrite, polygonOffset: k.polygonOffset, polygonOffsetFactor: k.polygonOffsetFactor, polygonOffsetUnits: k.polygonOffsetUnits }), LIFT), false);
  return out;
}
