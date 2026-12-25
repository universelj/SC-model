// 半导体城 · 公共小工具：材质、方块、圆柱、树、绿篱、围墙、文字贴图
import * as THREE from 'three';

export const C = {
  bg: 0xf4f2ee, ground: 0xe9e5dd, plot: 0xf3f0ea, road: 0xd9d4ca, walk: 0xeeeae3, line: 0xb09673,
  grass: 0xd5dcc6, hedge: 0xb9c6a4, tree: 0xadbd99, trunk: 0x9c8a74,
  white: 0xf8f7f4, wall: 0xf2efe9, wallDark: 0xe2ddd4, tan: 0xb09673, tanLight: 0xd9cbb5, tanPale: 0xeee5d8,
  red: 0xb22e29, dark: 0x313131, glass: 0xd8e2e5, metal: 0xc9cdd0, steel: 0x9aa1a6, gold: 0xc8a457,
  silicon: 0x8d96a3, wafer: 0xa9b3be, copper: 0xc07a4a, substrate: 0xcbb994, die: 0x4a4f57, mold: 0x3c3c3c,
};
export const FONT = '"Microsoft YaHei","微软雅黑","PingFang SC","Hiragino Sans GB","Noto Sans SC",sans-serif';

const cache = {};
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  return cache[key] || (cache[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02, ...o }));
}
// 圆角方块。同样大小的只算一次、共用一份；和 three 自带的 RoundedBoxGeometry 样子一样，顶点只有它的四分之一
const units = {}, rounds = new Map();
export function roundBox(w, h, d, r, seg = 2) {
  r = Math.min(r, w / 2, h / 2, d / 2); const key = [w, h, d, r, seg].join(), had = rounds.get(key); if (had) return had;
  const n = seg * 2 + 1, unit = (units[n] ||= new THREE.BoxGeometry(1, 1, 1, n, n, n)), s = 0.5 / n, from = unit.attributes.position.array, face = unit.attributes.normal.array, bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
  const P = new Float32Array(from.length), N = new Float32Array(from.length), U = new Float32Array((from.length / 3) * 2);
  for (let i = 0, j = 0; i < from.length; i += 3, j += 2) {
    const sx = Math.sign(from[i]), sy = Math.sign(from[i + 1]), sz = Math.sign(from[i + 2]); let x = from[i] - sx * s, y = from[i + 1] - sy * s, z = from[i + 2] - sz * s; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    N[i] = x; N[i + 1] = y; N[i + 2] = z; const px = (P[i] = bx * sx + x * r), py = (P[i + 1] = by * sy + y * r), pz = (P[i + 2] = bz * sz + z * r);
    if (face[i]) { U[j] = 0.5 - (face[i] * pz) / d; U[j + 1] = 0.5 + py / h; } else if (face[i + 1]) { U[j] = 0.5 + px / w; U[j + 1] = 0.5 - (face[i + 1] * pz) / d; } else { U[j] = 0.5 + (face[i + 2] * px) / w; U[j + 1] = 0.5 + py / h; }
  }
  const g = new THREE.BufferGeometry(); g.type = 'RoundBox'; g.setIndex(unit.index); for (const [k, a, m] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, m));
  rounds.set(key, g); return g;
}
export function box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
  const g = o.r ? roundBox(w, h, d, o.r) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, o.material || mat(color, o.m));
  m.position.set(x, y + h / 2, z);
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  return m;
}
export function cyl(rt, rb, h, color, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 24), o.material || mat(color, o.m));
  m.position.set(x, y + h / 2, z);
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  return m;
}
export function tree(x, z, s = 1) {
  const g = new THREE.Group();
  g.add(cyl(0.12 * s, 0.16 * s, 0.9 * s, C.trunk, 0, 0, 0, { seg: 8 }));
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75 * s, 0), mat(C.tree, { flatShading: true }));
  top.position.y = 1.35 * s; top.castShadow = true;
  g.add(top);
  g.position.set(x, 0, z);
  return g;
}
// 文字贴图（平放在地上或贴在墙上）
export function textPlane(text, w, h, o = {}) {
  const px = 64, cw = Math.round(w * px), ch = Math.round(h * px);
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const g = cv.getContext('2d');
  if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, cw, ch); }
  g.fillStyle = o.color || '#313131';
  g.font = `${o.weight || 700} ${Math.round(ch * (o.size || 0.62))}px ${FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, cw / 2, ch / 2 + 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !o.bg, depthWrite: !!o.bg }));
  return m;
}
// 小区地块：抬高的地坪 + 一圈矮墙和绿篱，留出路口（gaps: [{side:'w'|'e'|'n'|'s', at, w}]）
export function plotFrame(w, d, gaps = [], tint = C.plot) {
  const g = new THREE.Group();
  const base = box(w, 0.16, d, tint, 0, 0, 0, { cast: false });
  g.add(base);
  const edge = box(w + 0.3, 0.06, d + 0.3, C.tan, 0, 0, 0, { cast: false });
  g.add(edge);
  const sides = {
    n: { len: w, pos: (t) => [t, -d / 2], rot: 0 },
    s: { len: w, pos: (t) => [t, d / 2], rot: 0 },
    w: { len: d, pos: (t) => [-w / 2, t], rot: Math.PI / 2 },
    e: { len: d, pos: (t) => [w / 2, t], rot: Math.PI / 2 },
  };
  for (const [k, s] of Object.entries(sides)) {
    const holes = gaps.filter((p) => p.side === k).map((p) => [p.at - p.w / 2, p.at + p.w / 2]).sort((a, b) => a[0] - b[0]);
    let cur = -s.len / 2;
    const segs = [];
    for (const [a, b] of holes) { if (a > cur) segs.push([cur, a]); cur = Math.max(cur, b); }
    if (cur < s.len / 2) segs.push([cur, s.len / 2]);
    for (const [a, b] of segs) {
      const L = b - a; if (L < 0.4) continue;
      const mid = (a + b) / 2; const [x, z] = s.pos(mid);
      const wall = box(L, 0.55, 0.28, C.wall, 0, 0.16, 0, { r: 0.05 });
      const cap = box(L, 0.06, 0.34, C.tan, 0, 0.71, 0, { cast: false });
      const hedge = box(L, 0.75, 0.55, C.hedge, 0, 0.16, k === 'n' || k === 'w' ? 0.6 : -0.6, { r: 0.2, m: { roughness: 1 } });
      const seg = new THREE.Group(); seg.add(wall, cap, hedge);
      seg.position.set(x, 0, z); seg.rotation.y = s.rot;
      g.add(seg);
    }
    // 路口两侧门柱
    for (const [a, b] of holes) for (const t of [a, b]) {
      const [x, z] = s.pos(t);
      const p = box(0.6, 1.6, 0.6, C.white, x, 0.16, z, { r: 0.08 });
      g.add(p);
      g.add(box(0.66, 0.12, 0.66, C.tan, x, 1.76, z, { cast: false }));
    }
  }
  return g;
}
// 路：从 (x0,z0) 到 (x1,z1) 的直路（只支持水平或竖直），带中线
export function road(x0, z0, x1, z1, w = 6) {
  const g = new THREE.Group();
  const horiz = Math.abs(z1 - z0) < 1e-6;
  const L = horiz ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const r = box(horiz ? L : w, 0.05, horiz ? w : L, C.road, cx, 0.01, cz, { cast: false });
  g.add(r);
  for (const side of [-1, 1]) {
    const off = side * (w / 2 + 0.6);
    g.add(box(horiz ? L : 1.2, 0.08, horiz ? 1.2 : L, C.walk, horiz ? cx : cx + off, 0.01, horiz ? cz + off : cz, { cast: false }));
  }
  const n = Math.floor(L / 3);
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(horiz ? 1.4 : 0.14, 0.02, horiz ? 0.14 : 1.4), mat(C.line), n);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const t = -L / 2 + 1.5 + i * 3;
    m4.setPosition(horiz ? cx + t : cx, 0.07, horiz ? cz : cz + t);
    dash.setMatrixAt(i, m4);
  }
  g.add(dash);
  return g;
}
export function tagAll(obj, station) {
  obj.traverse((o) => { if (o.isMesh) o.userData.cityStation = station; });
  return obj;
}
// 穿洁净服的人：给参观者一个大小参照（s = 1 时约 1.72 米高）
export function person(x, z, s = 1, rot = 0, y = 0) {
  const g = new THREE.Group();
  g.add(cyl(0.17, 0.24, 1.12, C.white, 0, 0.28, 0, { seg: 12 }));
  for (const k of [-1, 1]) {
    g.add(cyl(0.08, 0.09, 0.3, C.wallDark, k * 0.1, 0, 0, { seg: 8, cast: false }));
    const arm = cyl(0.05, 0.06, 0.62, C.white, k * 0.25, 0.72, 0.06, { seg: 8, cast: false });
    arm.rotation.x = -0.35; g.add(arm);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10), mat(C.white));
  head.position.y = 1.56; head.castShadow = true; g.add(head);
  g.add(box(0.2, 0.07, 0.06, C.dark, 0, 1.55, 0.125, { cast: false }));
  g.position.set(x, y, z); g.rotation.y = rot; g.scale.setScalar(s);
  return g;
}
// 能掀开的房子：items[id] = { lid 盖子, inside 里面, up 升多高, on?(k) }；open(id) 选中哪座，tick() 每帧推进，moving() 说明还在动
export function lifts(items, show = (F, k) => { F.inside.visible = k > 0.01; }) {
  let want = null, last = 0;
  return {
    open(id) { want = items[id] ? id : null; },
    moving: () => Object.entries(items).some(([id, F]) => (F.k || 0) !== (id === want ? 1 : 0)),
    tick() {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
      for (const [id, F] of Object.entries(items)) {
        const to = id === want ? 1 : 0; F.k ||= 0; if (F.k === to) continue;
        F.k = to ? Math.min(1, F.k + dt * 1.1) : Math.max(0, F.k - dt * 1.8);
        F.lid.position.y = (F.y0 ??= F.lid.position.y) + F.k * F.k * (3 - 2 * F.k) * F.up; F.lid.visible = F.k < 0.97; show(F, F.k);
      }
    },
  };
}
