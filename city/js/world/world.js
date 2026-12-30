// 3D 世界。一开始只有简化的全城（assets/overview.json），进哪个小区才把哪个小区的精细模型补上。
// 画面只在有变化的时候才画：镜头停住、机器停下以后，一帧都不重画。
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createFocus } from './focus.js';
import { createShade } from './shade.js';
import { glide, ease, easeOut } from './flight.js';
import { lowMesh, lowMaterial, lift, LIFT } from './low.js';
import { fetchDistrict, buildDistrict } from './district.js';
import { DISTRICTS, ORDER, byId } from '../content/map.js';
import { WALL, TOWN, KINDS, ZONES, MACHINES, CITIES, PLINTH, placeOf } from '../content/town.js';
import { createTown, glow } from '../town/index.js';
import { BASE } from '../kit.js';

const BG = 0xece7de, UP = new THREE.Vector3(0, 1, 0), TURN = THREE.MathUtils.degToRad(50), LIVE = 14000; // 机器动画：到站或动手操作后再动 14 秒，然后慢慢停下
const CITY = { x: 0, z: 84.5, w: 258, d: 310 }, BOUND = { x0: -130, x1: 130, z0: -78, z1: 242 }; // 平移范围：镜头看的点不跑出城外
const V3 = (a) => new THREE.Vector3(a[0] / 100, a[1] / 100, a[2] / 100);
const el = (cls, html, fn) => { const d = document.createElement('button'); d.type = 'button'; d.className = cls; d.innerHTML = html; d.tabIndex = -1; d.addEventListener('pointerdown', (e) => e.stopPropagation()); d.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); return d; };

/* ui：{ state() → {did, i, beat, step, town}, beats(did, i), route(芯片) → 它走过的站, free() → 没被面板挡住的范围, narrow(), go(did, i), visit(地址), beat(n), back(), flying(on), failed(e) }。town 是 chip/hbm、machine/server 这样的地址 */
export function createWorld({ canvas, baked, ui, motion }) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  const lite = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 760; // 手机：不算影子、清晰度低一档
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // 系统设了“减弱动态效果”：只淡入淡出
  const scene = new THREE.Scene(); scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 420, 900);
  Object.assign(renderer, { outputColorSpace: THREE.SRGBColorSpace, toneMapping: THREE.NeutralToneMapping });
  const crisp = Math.min(devicePixelRatio, lite ? 1.5 : 2); renderer.setPixelRatio(crisp);
  const labels = new CSS2DRenderer(); labels.domElement.className = 'labels'; canvas.after(labels.domElement);
  const veil = document.createElement('canvas'); veil.className = 'veil'; veil.setAttribute('aria-hidden', 'true'); labels.domElement.after(veil);

  /* ---------- 光和地面 ---------- */
  const shade = createShade(renderer, scene, { size: lite ? 1024 : 2048 }), look = (p) => { shade.over(p); focus.shadows(); }; // 影子只算看得到的那一块：看全城算全城，进小区只算这个小区
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), lift(new THREE.MeshLambertMaterial({ color: 0xdbd8d0 }), LIFT));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -BASE, 10); ground.renderOrder = 9; scene.add(ground); // 最后画：被城挡住的不用画

  /* ---------- 简化全城 + 名牌 ---------- */
  const soft = lowMaterial(), edge = new THREE.LineBasicMaterial({ color: 0x9a8262, transparent: true, opacity: 0.22 });
  scene.add(lowMesh(baked.base, baked.pal, soft));
  const V = {}, tag = (o, p) => { o.position.copy(p); scene.add(o); return o; };
  for (const d of DISTRICTS) {
    const b = baked.d[d.id], low = lowMesh(b.low, baked.pal, soft); low.userData.cityDistrict = d.id; scene.add(low);
    const st = b.st.map((s) => ({ p: V3(s.w), dir: V3(s.dir).normalize(), dist: s.dist / 100, box: s.box && { c: V3(s.box), q: V3(s.box.slice(3)), r: (s.box[6] || 0) / 1000 }, at: s.at || {}, base: s.base && V3(s.base), front: s.front && V3(s.front), route: s.routeDir && V3(s.routeDir) }));
    st[0].box = { c: new THREE.Vector3(d.plot.x, 0, d.plot.z), q: new THREE.Vector3(d.plot.w / 2, 0.5, d.plot.d / 2) };
    const sign = el('dsign', `<i>${d.tier}</i>${d.name}`, () => ui.go(d.id, 0)), so = tag(new CSS2DObject(sign), new THREE.Vector3());
    const pills = d.stations.slice(1).map((s) => { const e = el('pill', '', () => ui.go(d.id, s.index)), o = tag(new CSS2DObject(e), st[s.index].p.clone().setY(st[s.index].p.y + 1.8)); e.setAttribute('aria-label', `${s.no} ${s.name}`); o.visible = false; return { o, e, s }; });
    for (const m of b.marks) { const e = el('pill mark', m.text, () => ui.go(d.id, 0)), o = tag(new CSS2DObject(e), V3(m.w)); o.visible = false; pills.push({ o, e }); }
    V[d.id] = { d, low, st, sign, so, pills, full: null };
  }
  /* ---------- 新城：18 种芯片、三片芯片广场、三台机器、两座城门的名牌，一打开就全在 ---------- */
  const town = [], css = Object.fromEntries(KINDS.map((k) => [k.id, k.css])), dot = (k) => `<i class="dot" data-c="${css[k]}" style="background:${css[k]}"></i>`;
  const note = (list, cls, html, x, y, z, fn, o = {}) => { const e = el(cls, html, fn); e.dataset.free = cls.includes('mark') ? '' : 1; const so = tag(new CSS2DObject(e), new THREE.Vector3(x, y, z)); list.push({ e, o: so, ...o }); };
  const near = (x, z, w, d) => flyTo(frame(corners({ c: new THREE.Vector3(x, 0, z), q: new THREE.Vector3(w / 2, 1, d / 2) }), new THREE.Vector3(x, 0, z), aslant(true), 0.94, 700));
  for (const q of ZONES) { for (const c of q.chips) note(town, 'pill chipn', c.name, c.x, 1.4, c.z + 7.2, () => ui.visit(`chip/${c.id}`), { chip: c, key: `chip/${c.id}` }); note(town, 'dsign kind', dot(q.kind) + KINDS.find((k) => k.id === q.kind).name, q.x, 7, q.z - q.d / 2 - 10, () => near(q.x, q.z, q.w + 6, q.d + 14)); }
  for (const m of MACHINES) note(town, 'dsign mach', m.name, m.x, 0, m.z + m.d / 2 + 1, () => ui.visit(`machine/${m.id}`), { key: `machine/${m.id}` });
  for (const k of CITIES) note(town, 'dsign town', `${k.name}<i>${k.tag}</i>`, k.x, 0, k.z, () => (k.id === 'old' ? near(0, (WALL.z0 + WALL.z1) / 2, WALL.x * 2, WALL.z1 - WALL.z0) : near(0, (TOWN.z0 + TOWN.z1) / 2, TOWN.x * 2, TOWN.z1 - TOWN.z0)), { at: [[k.x, k.z], k.small || [k.x, k.z]] });
  for (const k of WALL.gates) note(town, 'pill mark', k.name, k.x, 20, WALL.z1, () => {});
  let sizes = new WeakMap(); // 每块牌子的宽高量一次就记住，换了屏幕宽窄再重量
  // 手机上 18 个芯片名写在讲解栏最上面，模型上只留三片的牌子，不挤成一团
  // 窗口小、模型那块地方窄的时候（tight），牌子用短名、小一号，18 个名字才放得下
  let tight = false; const isTight = () => { const f = ui.free(); return !ui.narrow() && f.x1 - f.x0 < 720; };
  const placeSigns = () => { sizes = new WeakMap(); tight = isTight(); labels.domElement.classList.toggle('tight', tight); for (const { e, o, chip, at } of town) { const n = ui.narrow(); if (chip) e.textContent = n || tight ? chip.short : chip.name; if (at) [o.position.x, o.position.z] = at[+n]; } for (const { d, so, sign, pills } of Object.values(V)) { const { x, z, w, d: dd } = d.plot, n = ui.narrow(); for (const { e, s } of pills) if (s) e.innerHTML = `<i>${s.no}</i><span>${n ? s.short : s.name}</span>`; sign.innerHTML = n || tight ? d.short : `<i>${d.tier}</i>${d.name}`; so.position.set(x, d.id === 'materials' ? 9 : 1.2, z + (d.id === 'materials' ? 0 : -dd / 2 - 3)); } };
  /* 选中一颗芯片：只亮它自己的路，沿路几站标上 1、2、3；选中一台机器：标出里面的芯片 */
  const extra = []; let city = null, lit = null;
  const raise = () => { if (!city) { city = createTown(); scene.add(city.group); } };
  const stopsOf = (c) => ui.route(c.id).map(([did, i]) => ({ did, i, s: byId[did].stations[i], p: V[did].st[i].p }));
  function setPlace(at) {
    for (const x of extra.splice(0)) scene.remove(x.o), x.e.remove(); if (lit) { scene.remove(lit); lit.traverse((o) => o.geometry?.dispose()); lit = null; }
    const p = placeOf(at), chip = !shut(here) && p?.kind && p, k = chip ? 0.8 : 1; for (const m of [soft, ground.material, ...city.mats]) m.color.copy(m.userData.own ||= m.color.clone()).multiplyScalar(k); // 选中芯片时，全城压暗一点，那条路才显眼
    city.ink.visible = !chip; if (chip) { const L = stopsOf(chip); lit = glow(L.map((x) => x.p), chip, ui.inside(chip.id), ui.narrow() ? 1.6 : 1); scene.add(lit); L.forEach((x, n) => note(extra, 'pill stop', `<i data-c="${css[chip.kind]}" style="background:${css[chip.kind]}">${n + 1}</i>${ui.narrow() || tight ? x.s.short : x.s.name.replace(/（.+?）/g, '')}`, x.p.x, x.p.y + 2.5, x.p.z, () => ui.go(x.did, x.i))); }
    else if (p?.pins) for (const [id, x, y, z] of p.pins) { const c = placeOf(`chip/${id}`); note(extra, 'pill pin', dot(c.kind) + (id === 'soc' ? '智驾 SoC' : ui.narrow() ? c.short : c.name), p.x + x * p.k, y * p.k, p.z + z * p.k, () => ui.visit(`chip/${id}`)); }
    const use = chip ? ui.inside(chip.id).map((m) => `machine/${m}`) : []; for (const n of town) { n.o.visible = !at || (!shut(here) && (n.key === at || use.includes(n.key))); n.e.classList.toggle('on', n.key === at); }
  }

  /* ---------- 镜头和操作 ---------- */
  const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 1600), controls = new OrbitControls(camera, canvas), target = controls.target;
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.22, rotateSpeed: 0.32, zoomSpeed: 1.1, minDistance: 4, maxDistance: 1200, maxPolarAngle: Math.PI * 0.46, screenSpacePanning: false, zoomToCursor: true });
  controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }; controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
  const focus = createFocus(renderer, scene, camera, BG, shade), draw = () => focus.render();

  /* ---------- 不让显卡欠账 ---------- */
  // 每画一帧插一个记号，显卡欠着两帧没画完就先不画新的。不然慢机器上旧画面越排越长：人已经点了别处、按了刷新，还得等它把旧的全画完
  const gl = renderer.getContext(), owed = []; let since = 0, trust = true, works = false;
  function mark(send) { const s = trust && gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return; if (!owed.length) since = performance.now(); owed.push(s); if (send) gl.flush(); } // send：后台准备的东西不上屏，要主动送出去
  function behind(most = 1) {
    while (owed.length && gl.getSyncParameter(owed[0], gl.SYNC_STATUS) !== gl.UNSIGNALED) { gl.deleteSync(owed.shift()); since = performance.now(); works = true; }
    if (!works && owed.length > most && performance.now() - since > 10000) { trust = false; owed.length = 0; } // 从来没灵过，等了十秒也没动静：这台机器的记号不能用，不等了。灵过就一直等，再慢也不能让画面越积越多
    return owed.length > most;
  }
  const off = { x: 0, y: 0, tx: 0, ty: 0 }; let W = 0, H = 0, fly = null, here = { did: null, i: 0, beat: 0, step: null }, turn = 0, landed = null;
  const shift = (x, y) => { off.x = x; off.y = y; camera.setViewOffset(W, H, x, y, W, H); };

  // 把一个方框摆进空位的正中间，返回镜头位置和画面要挪多少
  const probe = new THREE.PerspectiveCamera(), v = new THREE.Vector3();
  function frame(pts, c, dir, pad, max, f = ui.free()) {
    const fw = Math.max(80, f.x1 - f.x0) * pad, fh = Math.max(80, f.y1 - f.y0) * pad; let lo = 3, hi = max, mid = [0, 0];
    probe.fov = camera.fov; probe.aspect = W / H; probe.near = 0.5; probe.far = 2000; probe.updateProjectionMatrix();
    for (let k = 0; k < 24; k++) {
      const d = (lo + hi) / 2; probe.position.copy(c).addScaledVector(dir, d); probe.lookAt(c); probe.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9, bad = false;
      for (const p of pts) { v.copy(p).applyMatrix4(probe.matrixWorldInverse); if (v.z > -0.6) bad = true; v.copy(p).project(probe); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      if (!bad && ((x1 - x0) * W) / 2 <= fw && ((y1 - y0) * H) / 2 <= fh) { hi = d; mid = [((x0 + x1) * W) / 4, (-(y0 + y1) * H) / 4]; } else lo = d;
    }
    return { pos: c.clone().addScaledVector(dir, hi), tgt: c.clone(), d: hi, off: [mid[0] - (f.x0 + f.x1 - W) / 2, mid[1] - (f.y0 + f.y1 - H) / 2] };
  }
  const corners = ({ c, q, r = 0 }) => [0, 1, 2, 3, 4, 5, 6, 7].map((j) => new THREE.Vector3(j & 1 ? q.x : -q.x, j & 2 ? q.y : -q.y, j & 4 ? q.z : -q.z).applyAxisAngle(UP, r).add(c));
  // 镜头对着一个点：b 是在空位里看着舒服的距离
  function point(c, dir, b) {
    const f = ui.free(), room = Math.max(80, Math.min((f.x1 - f.x0) / 1.35, f.y1 - f.y0)), d = Math.min(b * 2.4, (0.255 * b * (H / 2)) / (Math.tan((camera.fov * Math.PI) / 360) * 0.45 * room));
    return { pos: c.clone().addScaledVector(dir, d), tgt: c.clone(), d, near: true, off: [-(f.x0 + f.x1 - W) / 2, -(f.y0 + f.y1 - H) / 2] };
  }
  // 全城和小区总览都从西南角斜着往下看：两面墙、屋顶、影子都看得到，才显得出立体。方向一样，点进小区时画面不转圈。竖屏更斜一点，正好占满
  const aslant = (city) => { const [a, b] = (city ? (ui.narrow() ? [-20, 46] : [-17, 40]) : ui.narrow() ? [-50, 47] : [-30, 42]).map(THREE.MathUtils.degToRad); return new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); }; // 全城更正一点：两排才看得出是两排
  function cityView() {
    const n = ui.narrow(), pts = [];
    for (const s of [-1, 1]) for (const [x, z, y] of [[WALL.x, WALL.z0, 9], [WALL.x, WALL.z1, 0], [WALL.gates[1].x, WALL.z1, 18], [TOWN.x, TOWN.z1, -2]]) pts.push(new THREE.Vector3(s * x, y, z));
    return frame(pts, new THREE.Vector3(0, 0, 80), aslant(true), n ? 0.96 : 0.985, 1400);
  }
  // 每个看点指着哪里、从哪边看
  function aims(did, i) {
    const s = V[did].st[i], o = byId[did].at;
    return (s.aims ||= ui.beats(did, i).map((b, k) => {
      if (!k) return { p: s.p, dir: s.dir };
      const a = b.a || b.id, p = b.at ? new THREE.Vector3(o[0] + b.at[0], b.at[1], o[1] + b.at[2]) : b.o && s.base ? s.base.clone().add(new THREE.Vector3(...b.o)) : s.at[a] ? V3(s.at[a]) : null;
      if (!p) { console.warn('看点缺位置', did, byId[did].stations[i].id, b.t); return { p: s.p, dir: s.dir, lost: true }; }
      const dir = b.dir ? new THREE.Vector3(...b.dir).normalize() : (b.f && s.front) || (/^(road|door)$/.test(b.a) && s.route) || s.dir;
      return { p, dir: dir.clone().normalize(), d: b.d, wide: b.a === 'line', road: /^(road|door)$/.test(b.a), dot: /^(road|door)$/.test(b.a) && s.at.gate && V3(s.at.gate) }; // 讲运输路线的圆点放在厂区门口
    }));
  }
  function placeView(at) {
    const p = placeOf(at), d = aslant(true), n = ui.narrow(); if (shut(here)) return chipView(p); if (!p.kind) return frame(corners({ c: new THREE.Vector3(p.x, 8, p.z), q: new THREE.Vector3(p.w * 0.46, 8, p.d * 0.44) }), new THREE.Vector3(p.x, 5, p.z), d, n ? 0.98 : 0.92, 500);
    const pts = [...stopsOf(p).flatMap((x) => (n ? [-26, 26] : [-13, 13]).map((k) => x.p.clone().setX(x.p.x + k))), ...corners({ c: new THREE.Vector3(p.x, 3, p.z), q: new THREE.Vector3(9, 4, 9) }), new THREE.Vector3(WALL.gates[1].x, 18, WALL.z1), new THREE.Vector3(WALL.gates[1].x + 4, 0, TOWN.road)]; for (const m of ui.inside(p.id)) { const q = placeOf(`machine/${m}`); pts.push(new THREE.Vector3(q.x - 20, 0, q.z + q.d / 2), new THREE.Vector3(q.x + 20, 0, q.z + q.d / 2)); }
    return frame(pts, new THREE.Vector3(0, 0, 80), d, n ? 0.94 : 0.92, 1400);
  }
  // 拆开看：芯片摆在空位正中，一侧留给名牌，底下留给按钮
  function room() { const f = ui.free(), n = ui.narrow(), S = ui.solid().map((e) => e?.getBoundingClientRect()).filter((r) => r?.width); return n ? { x0: f.x0, x1: W - 6, full: W - 6, S, y0: f.y0 + 4, y1: f.y1 - 40 } : { x0: 12, x1: f.x1 * 0.5, full: f.x1, S, y0: f.y0, y1: Math.min(f.y1, ...S.filter((r) => r.left < 60 && r.top > H / 2).map((r) => r.top - 8)) }; }
  // 一圈点的外框（凸多边形）和一个方块碰不碰得到
  const wrap = (P) => { const s = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && x(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(s), ...half(s.slice().reverse())]; };
  const meet = (P, r) => { const Q = [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]], apart = (A) => A.some(([x, y], i) => { const [u, w] = A[(i + 1) % A.length], nx = w - y, ny = x - u, a = P.map((q) => q[0] * nx + q[1] * ny), b = Q.map((q) => q[0] * nx + q[1] * ny); return Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a); }); return !apart(P) && !apart(Q); };
  function chipView(p) {
    const n = ui.narrow(), f = ui.free(), q = room(), wide = stage?.wide, whole = !here.beat && !here.open, box = whole ? { x0: f.x0, x1: f.x1, y0: q.y0 + (n ? 26 : 38), y1: n ? q.y1 : f.y1 } : n ? { x0: f.x0, x1: f.x1 - (wide ? 0 : 104), y0: q.y0 + (wide ? 40 : 0), y1: q.y1 } : { x0: wide ? 30 : Math.min(178, f.x1 * 0.26), x1: f.x1, y0: f.y0 + (wide ? 34 : 0), y1: f.y1 };
    const w = stage?.id === p.id ? stage.view(here.beat, here.open) : { pts: corners({ c: new THREE.Vector3(p.x, 5, p.z), q: new THREE.Vector3(9.4, 5, 7.4) }), c: new THREE.Vector3(p.x, 5, p.z), dir: new THREE.Vector3(-0.47, 0.47, 0.75).normalize() };
    // 从合适的大小开始试：碰到底下那条、转向按钮、小地图，就往旁边让一点，还不行再缩小一点
    let go = null; const k0 = whole ? 0.74 : wide ? 0.94 : n ? 0.97 : 0.9; for (let k = k0; k > k0 - 0.32; k -= 0.03) {
      go = frame(w.pts, w.c, w.dir, k, 200, box); if (!w.sets) break; probe.position.copy(go.pos); probe.lookAt(go.tgt); probe.updateMatrixWorld(); const hulls = w.sets.map((l) => wrap(l.map((o) => { v.copy(o).project(probe); return [((v.x + 1) * W) / 2 - go.off[0], ((1 - v.y) * H) / 2 - go.off[1]]; }))), slack = [((1 - k) * (box.x1 - box.x0)) / 2, ((1 - k) * (box.y1 - box.y0)) / 2];
      for (const [a, b] of [[0, 0], [0, -0.5], [-0.5, 0], [0, -1], [-1, 0], [-0.5, -0.5], [0.5, 0], [0.5, -0.5], [-1, -1], [0.5, 0.5]]) { const dx = a * slack[0], dy = b * slack[1]; if (hulls.every((h) => { const P = h.map(([x, y]) => [x + dx, y + dy]); return q.S.every((r) => (r.top < 30 && r.height < 90) || !meet(P, { left: r.left - 5, right: r.right + 5, top: r.top - 5, bottom: r.bottom + 5 })); })) { go.off = [go.off[0] - dx, go.off[1] - dy]; return go; } }
    }
    return go;
  }
  function viewOf({ did, i, beat, step, town: at }) {
    if (!did) return at && step?.view !== 'city' ? placeView(at) : cityView();
    const s = V[did].st[i], A = aims(did, i), whole = () => (s.box ? frame(corners(s.box), s.box.c, i ? s.dir : aslant(), i ? 0.86 : 0.97, i ? 110 : 260) : { ...point(s.p, s.dir, s.dist), near: false });
    if (step && !beat) { // 参观：设备站整台机器摆正中，红点标出正在讲的部件；别的站直接看讲到的地方，个别步骤在 tour-data.js 里单独写了取景
      const a = A[step.at] || A[0], w = step.view; if (w === 'whole' || (!w && (did === 'equip' || !step.at || a.wide))) return whole();
      return w ? point(new THREE.Vector3(byId[did].at[0] + w.p[0], w.p[1], byId[did].at[1] + w.p[2]), new THREE.Vector3(...w.dir).normalize(), w.d) : point(a.p, a.dir, a.d || s.dist);
    }
    const a = A[beat]; return !beat || !a || a.wide ? whole() : point(a.p, a.dir, a.d || s.dist);
  }

  /* ---------- 拆解台：点开一颗芯片才下载、才搭 ---------- */
  const shut = (s) => !!s.town && !s.did && !s.step && !s.road && s.town.startsWith('chip'); // 现在是不是在看一颗芯片的构造
  let stage = null; const base = (k) => { controls.mouseButtons.LEFT = k ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN; controls.mouseButtons.RIGHT = k ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; controls.touches.ONE = k ? THREE.TOUCH.ROTATE : THREE.TOUCH.PAN; controls.rotateSpeed = k ? 0.6 : 0.32; };
  function unstage() { if (!stage) return; scene.remove(stage.group); city.hide(null); stage.drop(); stage = null; shade.mood(1); look(active ? V[active].d.plot : CITY); }
  async function putStage() {
    const p = placeOf(here.town); if (stage?.id === p.id) return;
    const made = await hinted((async () => { const rest = () => new Promise((r) => { setTimeout(r); }); env ||= light(rest); const [m] = await Promise.all([import('../chips/stage.js'), env]); return m.createStage(p, KINDS.find((k) => k.id === p.kind).color, { host: labels.domElement, edge, beat: (n) => ui.beat(n), part: () => ui.part(), narrow: ui.narrow, room }); })().catch((e) => { ui.failed(e); return null; }));
    if (!made) return; if (!shut(here) || here.town !== `chip/${p.id}`) return made.drop();
    dissolve(); unstage(); stage = made; city.hide(p.id); scene.add(stage.group); shade.mood(0.45); shade.over({ x: p.x, z: p.z, w: 20, d: 18 }); focus.shadows(); stage.set(here.beat, false, true); picked = ''; focus.drop(); setFocus(); focus.finish();
    stage.set(here.beat, here.open, calm); flyTo(viewOf(here), 1100); wake();
  }

  /* ---------- 飞过去 ---------- */
  function dissolve() { // 同一帧里截下旧画面，盖在上面再慢慢变透明
    if (!W) return; draw(); const k = Math.min(1, 1100 / canvas.width);
    veil.width = canvas.width * k; veil.height = canvas.height * k; veil.getContext('2d').drawImage(canvas, 0, 0, veil.width, veil.height);
    Object.assign(veil.style, { transition: 'none', opacity: 1 }); void veil.offsetWidth; Object.assign(veil.style, { transition: 'opacity .7s ease', opacity: 0 });
  }
  function flyTo(w, quick) {
    [off.tx, off.ty] = w.off || [off.tx, off.ty]; const g = glide(camera.position.clone(), target.clone(), w.pos, w.tgt), o0 = [off.x, off.y], run = (o) => ({ t: 0, k: 0, ease, o0, ...o }); wake();
    if (calm && !quick) { dissolve(); fly = null; camera.position.copy(w.pos); target.copy(w.tgt); shift(off.tx, off.ty); land(); return; }
    if (g.turn > TURN) { // 转向很大：旧画面往后退着淡出，新画面从稍远处推近，不在画面里转圈
      const back = camera.position.clone().sub(target).multiplyScalar(1.14).add(target);
      fly = run({ ...glide(camera.position.clone(), target.clone(), back, target.clone()), dur: 420, ease: (k) => k * k, o1: o0, next() {
        dissolve(); const far = w.pos.clone().sub(w.tgt).multiplyScalar(1.3).add(w.tgt); camera.position.copy(far); target.copy(w.tgt);
        return run({ ...glide(far, w.tgt.clone(), w.pos, w.tgt), dur: 1300, ease: easeOut, o0: [off.tx, off.ty] });
      } });
    } else fly = run({ ...g, dur: quick || g.dur });
  }
  function jump(w) { fly = null; camera.position.copy(w.pos); target.copy(w.tgt); [off.tx, off.ty] = w.off; shift(off.tx, off.ty); camera.lookAt(target); }

  /* ---------- 精细模型：到了哪个小区补哪个 ---------- */
  let env = null, active = null; const hurry = new Set(); // 人已经到了、正等着看的小区
  const light = (rest) => import('three/addons/environments/RoomEnvironment.js').then(async ({ RoomEnvironment }) => { await rest(); const p = new THREE.PMREMGenerator(renderer); shade.apart(() => { scene.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; }); scene.environmentIntensity = 0.35; mark(true); });
  async function load(did, soon) { // soon：趁空闲提前搭，不和画面抢时间
    const s = V[did]; if (!soon) hurry.add(did); if (s.full) return s.full;
    return (s.loading ||= (async () => {
      const rest = () => new Promise((r) => { (function go() { if (hurry.has(did)) setTimeout(r); else if (fly) setTimeout(go, 120); else if (behind(0)) setTimeout(go, 40); else if (window.requestIdleCallback) requestIdleCallback((d) => r(d.timeRemaining()), { timeout: 300 }); else setTimeout(r, 16); })(); }); // 镜头在动、显卡在忙，就先停手
      env ||= light(rest);
      const [full] = await Promise.all([buildDistrict(did, baked.d[did], { edge, edgeMin: lite ? 2.6 : 1.6, rest }), env]);
      await renderer.compileAsync(full.group, camera, scene).catch(() => {}); mark(true); await rest();
      const pics = new Set(); full.group.traverse((o) => { for (const m of [o.material || []].flat()) for (const k of ['map', 'emissiveMap']) if (m[k]) pics.add(m[k]); }); let n = 0;
      for (const t of pics) { renderer.initTexture(t); if (++n % 6 === 0) { mark(true); await rest(); } } // 贴图先送进显卡，露面那一帧就不会卡
      return (s.full = full);
    })().catch((e) => { s.loading = null; ui.failed(e); return null; }));
  }
  // 只有当前小区是精细的，其他小区用简化的
  function show(did) {
    if (active === did) return; const was = active && V[active]; active = did;
    if (was) { was.full.res.setActive?.(null); was.full.res.showWafer?.(null); scene.remove(was.full.group, was.full.frame); was.low.visible = true; }
    const now = did && V[did]; if (now) { scene.add(now.full.group, now.full.frame); now.low.visible = false; }
    look(now ? now.d.plot : CITY);
  }
  function pose(animate = true) { // 掀屋顶、晶圆走到哪、开哪台机器
    const f = active && V[active].full; if (!f || active !== here.did) return;
    f.res.setActive?.(byId[here.did].stations[here.i].id); f.res.showWafer?.(here.step ? here.step.st : null, animate);
  }
  let waits = 0; // 等了 0.6 秒精细模型还没搭好，就给一句提示
  async function hinted(p) { let on = false; const t = setTimeout(() => { on = true; waits++; ui.busy(true); }, 600); try { return await p; } finally { clearTimeout(t); if (on) ui.busy(--waits > 0); } }
  async function land() { // 到站：该补精细模型的补上
    const { did } = here, my = turn; tidy = true; ui.flying(false); live = performance.now() + LIVE;
    if (landed === my) return; landed = my;
    if (shut(here)) { show(null); return putStage(); } if (stage) { dissolve(); unstage(); }
    if (!did) { show(null); return; }
    if (active === did) { pose(); return; }
    const f = await hinted(load(did)); if (!f || my !== turn) return;
    dissolve(); show(did); pose(); wake();
  }

  /* ---------- 聚焦：选中的清楚，周围虚化。总览、讲运输路线的看点要看周围，不虚化 ---------- */
  let picked = '';
  function setFocus() {
    const { did, i, beat, step } = here, f = did && active === did && V[did].full, a = f && i ? aims(did, i)[step && !beat ? step.at || 0 : beat] : null;
    const on = stage && here.town === `chip/${stage.id}` && shut(here), list = on ? stage.list : a && !a.road ? f.parts[byId[did].stations[i].id] : null, key = on ? here.town : list ? `${did}/${i}` : '';
    document.body.classList.toggle('focus', !!list); if (key === picked) return; wake();
    if (!list) { picked = key; focus.pick(null); return; }
    if (focus.amount > 0.02) { focus.pick(null); return; } // 先让上一台退回背景，再虚化新的
    if (fly && fly.k < 0.45) return; // 快到了再虚化
    picked = key; focus.pick(f?.res.hero ? [...list, ...f.res.hero()] : list);
  }

  /* ---------- 模型上的数字圆点 ---------- */
  const dots = []; let close = false;
  function setDots() {
    const { did, i } = here, key = did ? `${did}/${i}` : ''; if (dots.key === key) return; dots.key = key;
    for (const d of dots.splice(0)) scene.remove(d.o), d.e.remove();
    if (did) aims(did, i).forEach((a, n) => { if (!n || a.lost) return; const t = ui.beats(did, i)[n].t, e = el('spot', String(n), () => ui.beat(n)); e.title = t; e.setAttribute('aria-label', `看点 ${n}：${t}`); const o = new CSS2DObject(e); o.position.copy(a.dot || a.p); scene.add(o); dots.push({ o, e, n }); });
  }
  const paintDots = () => { const { beat, step } = here, on = step && !beat ? step.at : beat; for (const d of dots) { d.e.classList.toggle('on', d.n === on); d.e.classList.toggle('near', d.n === on && close); } }; // 凑近看某一处时，它自己的圆点先收起，免得挡住

  /* ---------- 名牌防重叠 ---------- */
  // 牌子先放在自己模型的头顶上；挤的时候往旁边让一点、放到脚下，或者往上抬（牵一根细线下来）；厂房占地大，放在自己屋顶上哪都行
  // 停稳以后多排几遍（最多 12 毫秒），谁被挤得最远下一遍就让谁先挑，留下挪得最少的那一遍。实在放不下的缩成编号：站点的牌子一块都不丢
  const MINI = 30, put = new WeakMap(), rank = new Map(); let tidy = true, turnsOf = null;
  const cross = (a, b, x = 3, y = 2) => a.left < b.right + x && a.right > b.left - x && a.top < b.bottom + y && a.bottom > b.top - y;
  const stem = (r) => ({ left: r.a.x, right: r.a.x, top: r.bottom, bottom: r.bottom + r.line }), hits = (r, q) => cross(stem(r), q, 1, 0);
  const onScreen = (box) => { const P = corners(box).map((p) => v.copy(p).project(camera).toArray()), x = P.map((p) => ((p[0] + 1) * W) / 2), y = P.map((p) => ((1 - p[1]) * H) / 2); return { left: Math.min(...x), right: Math.max(...x), top: Math.min(...y), bottom: Math.max(...y) }; };
  // 模型高低只差一点的，牌子排成一排：头顶取这一排里最高的，脚下取最低的
  function rows(models) {
    const run = (key, sign, as) => { let q = null; for (const m of models.filter((x) => !x.big).sort((a, b) => (a[key] - b[key]) * sign)) { if (!q || Math.abs(m[key] - q.last) > 12) q = { at: m[key] }; q.last = m[key]; m[as] = q.at; } };
    for (const m of models) m.big = m.bottom - m.top >= 80; run('top', 1, 'row'); run('bottom', -1, 'foot');
  }
  // 能放的几层：rise 往上抬多少像素，cost 算挪了多远，wide 左右最多挪多少，line 细线多长
  function layers(a, m) {
    const near = Math.max(8, a.w / 2 - 9), up = (r0, len) => [0, 1, 2, 3].map((n) => ({ rise: r0 + n * 30, cost: n * 38, wide: near, line: n && Math.max(0, Math.round(n * 30 + len)) })); if (a.free) return [0, -13, 13, 26, ...(/stop|pin|mach/.test(a.e.className) ? [39, -26, 52, -39, 65, -52, 78] : [])].map((rise) => ({ rise, cost: Math.abs(rise) * 1.2, wide: a.e.classList.contains('town') ? 90 : /stop|pin|mach/.test(a.e.className) ? 94 : /chipn/.test(a.e.className) ? 46 : 30 })); if (!m) return up(0, -13);
    if (!m.big) return [...up(a.y + a.h - m.row - 5, m.top - m.row), { rise: a.y - m.foot + 3, cost: 34, wide: near, foot: true }];
    const l = up(0, -13), roof = l[0].wide = Math.max(near, Math.min(a.x - m.left, m.right - a.x) - 16); for (let n = 1; a.y + a.h + n * 30 <= m.bottom; n++) l.push({ rise: -n * 30, cost: n * 30, wide: roof }); return l;
  }
  // 这块牌子所有放得下的地方，挪得少的排前面。压着别人的模型、放在脚下却又挨着别人的头顶、细线被挡住，都要扣分
  function places(a, w, solid, models) {
    const out = [], edge = a.s || a.free ? Math.min(Math.max(a.x, 5 + w / 2), W - 5 - w / 2) - a.x : 0;
    for (const l of a.l) for (let k = 0, far = a.s || a.free ? l.wide : 0; k <= 2 * far; k += 8) for (const d of k ? [edge - k, edge + k] : [edge]) {
      const x = Math.round(a.x + d), y = Math.round(a.y - l.rise), r = { a, rise: Math.round(l.rise), dx: x - a.x, line: l.line || 0, left: x - w / 2, right: x + w / 2, top: y, bottom: y + a.h }; if (Math.abs(d) > far || (a.s && (r.left < 4 || r.right > W - 4)) || solid.some((q) => cross(r, q))) continue;
      r.cost = l.cost + Math.abs(d) + (a.s && models.some((m) => m.a !== a && cross(r, m, -6, l.foot ? 14 : -6)) ? (l.foot ? 45 : 20) : 0) + (r.line && a.s && solid.some((q) => !q.dot && hits(r, q)) ? 60 : 0); out.push(r); }
    return out.sort((p, q) => p.cost - q.cost);
  }
  function arrange(order, more) {
    rank.clear(); for (;;) { const plan = new Map(), cost = new Map(), placed = []; let sum = 0, stuck = null; // 放不下的先插队，插队也放不下才缩成编号
      for (const a of [2, 1, 0].flatMap((k) => order.filter((x) => (rank.get(x) || 0) === k))) { const k = rank.get(a) || 0, small = k > 1; let got = null, best = Infinity;
        for (const r of small ? (a.few ||= more(a)) : a.all) { if (r.cost >= best) break; if (placed.some((q) => cross(r, q))) continue; let c = r.cost; if (a.s) for (const q of placed) { if (r.line && hits(r, q)) c += 60; if (q.line && q.a.s && hits(q, r)) c += 60; } if (c < best) { best = c; got = r; } }
        if (!got && a.s && k < 2) { stuck = a; break; } if (got) placed.push(got); const c = got ? best + (small ? 80 : 0) : a.s || a.free ? 1000 : 60; plan.set(a, got); cost.set(a, c); sum += c; }
      if (!stuck) return { order, plan, cost, sum, placed, mini: new Set([...rank].filter(([, k]) => k > 1).map(([a]) => a)) }; rank.set(stuck, (rank.get(stuck) || 0) + 1); }
  }
  const sizeOf = (e) => { let b = sizes.get(e); if (!b) { e.classList.remove('mini'); b = { w: e.offsetWidth, h: e.offsetHeight }; if (b.w) sizes.set(e, b); } return b; };
  const spot = (o) => { v.copy(o.position).project(camera); return [((v.x + 1) * W) / 2, ((1 - v.y) * H) / 2, Math.abs(v.z) <= 1]; };
  function declutter() {
    const still = tidy, cur = here.did, list = [], models = [], at = []; tidy = false; camera.updateMatrixWorld(); if (cur) for (const p of V[cur].pills) if (p.o.visible) list.push(p); for (const id of ORDER) if (V[id].so.visible) list.push({ e: V[id].sign, o: V[id].so }); if (!cur) { const n = ui.narrow(), rank = ({ e }) => (e.classList.contains('on') ? -1 : /stop|pin/.test(e.className) ? 0 : e.classList.contains('chipn') ? (n ? 4 : 0) : e.classList.contains('town') ? 3 : e.classList.contains('mark') ? 4 : 2); list.push(...[...town, ...extra].filter((x) => { const on = !n || rank(x) < 4; x.e.classList.toggle('hide', !on); return x.o.visible && on; })); list.sort((a, b) => rank(a) - rank(b)); }
    const solid = ui.solid().map((e) => e?.getBoundingClientRect()).filter((r) => r?.width); for (const d of dots) { const [x, y, ok] = spot(d.o); if (ok) solid.push({ left: x - 13, right: x + 13, top: y - 13, bottom: y + 13, dot: true }); }
    for (const { e, s, o } of list) { const { w, h } = sizeOf(e), [x, y, ok] = spot(o), a = { e, s, w, h, x, y: y - h / 2, free: !!e.dataset.free }; if (!w) { if (still && ok) { tidy = true; wake(60); } continue; } // 刚露面，还没量到宽窄，下一帧再排
      if (cur && (!ok || (s ? x < 0 || x > W || y > H : x - w / 2 < 0 || x + w / 2 > W))) { e.classList.add('hide'); continue; } const box = s && V[cur].st[s.index].box; if (box) models.push(a.m = Object.assign(onScreen(box), { a })); at.push(a); }
    rows(models); for (const a of at) { a.l = a.s ? layers(a, a.m) : layers(a).slice(0, a.free ? 11 : cur ? 4 : 2); a.all = places(a, a.w, solid, models); }
    const more = (a) => places(a, MINI, solid, models), by = (f) => at.slice().sort((a, b) => f(a) - f(b)), old = turnsOf?.did === cur ? by((a) => { const i = turnsOf.list.indexOf(a.e); return i < 0 ? 99 : i; }) : at; let p = arrange(old, more);
    if (still && at.length > 1 && (cur || at.some((a) => a.free && !p.plan.get(a)))) { const t0 = performance.now(), slow = () => performance.now() - t0 > (cur ? 12 : 60), keep = (q) => { if (q.sum <= p.sum) p = q; return q; }; let seed = 7; const pick = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
      for (let order of [at, by((a) => a.x), by((a) => -a.x), by((a) => a.y), by((a) => -a.y)]) for (let k = 0; k < 12 && !slow(); k++) { const q = keep(arrange(order, more)), turn = new Map(order.map((a, n) => [a, n - q.cost.get(a) / (8 + k)])); order = order.slice().sort((a, b) => turn.get(a) - turn.get(b)); }
      for (let k = 0; k < 200 && !slow(); k++) { const order = p.order.slice(), [a] = order.splice(pick(order.length), 1); order.splice(pick(order.length + 1), 0, a); keep(arrange(order, more)); } } // 再随手挪一块的先后，不变差就留下
    turnsOf = { did: cur, list: p.order.map((a) => a.e) };
    for (const [a, r] of p.plan) { const { e } = a; e.classList.toggle('mini', p.mini.has(a)); e.classList.toggle('hide', !r); if (!r) continue; let line = a.s && r.line && !p.placed.some((q) => q !== r && hits(r, q)) && !solid.some((q) => !q.dot && hits(r, q)) ? r.line : 0; if (line) for (const q of solid) if (q.dot && hits(r, q)) line = Math.min(line, Math.max(0, Math.round(q.top - r.bottom)));
      const k = `${r.rise} ${r.dx} ${line}`; if (put.get(e) === k) continue; put.set(e, k); e.style.setProperty('--up', `${r.rise}px`); e.style.setProperty('--side', `${r.dx}px`); e.style.setProperty('--line', `${line}px`); }
  }

  /* ---------- 点模型 ---------- */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), hull = new THREE.Box3(); ray.layers.enable(1); ray.layers.enable(2); let down = null;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const wheel = { left: 0, x: 0, y: 0 }, grab = () => { if (fly) { fly = null; shift(off.tx, off.ty); land(); } live = performance.now() + LIVE; wake(400); };
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; grab(); });
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons) wake(400); else if (stage && shut(here) && e.pointerType === 'mouse') { const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ptr, camera); const k = stage.hit(ray); stage.light(k > 0 ? k : -1); if (stage.hint(k > 0)) wake(400); canvas.style.cursor = k > 0 ? 'pointer' : ''; } else canvas.style.cursor = '';
  });
  canvas.addEventListener('wheel', (e) => { // 滚轮一格一格的，拆成平滑的小步
    if (e.soft) return; grab(); if (e.ctrlKey || Math.abs(e.deltaY) < 40) return; e.preventDefault(); e.stopImmediatePropagation();
    wheel.left = THREE.MathUtils.clamp(wheel.left + e.deltaY * (e.deltaMode === 1 ? 33 : 1), -600, 600); wheel.x = e.clientX; wheel.y = e.clientY;
  }, { passive: false, capture: true });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ptr, camera);
    if (shut(here)) { const k = stage ? stage.hit(ray) : -1; if (k >= 0 && stage.shut) ui.part(); else if (k > 0) ui.beat(k === stage.cur ? 0 : k); else if (k < 0) ui.back(); return; }
    const pool = [...ORDER.map((id) => V[id].low), ...(active ? V[active].full.picks : [])], hit = ray.intersectObjects(pool, false).find((h) => shown(h.object)), { cityDistrict: did, cityStation: sid } = hit?.object.userData || {};
    if (!here.did) { // 新城：芯片的台座、机器都能点。挨着的取离镜头最近的那个
      const best = [...ZONES.flatMap((q) => q.chips.map((c) => [`chip/${c.id}`, c.x, 5, c.z, 9, 6, 7])), ...MACHINES.map((m) => [`machine/${m.id}`, m.x, 9, m.z, m.w / 2, 9, m.d / 2])].map(([k, x, y, z, a, b, c]) => { hull.min.set(x - a, y - b, z - c); hull.max.set(x + a, y + b, z + c); return [k, ray.ray.intersectBox(hull, v) ? v.distanceTo(camera.position) : Infinity]; }).sort((a, b) => a[1] - b[1])[0];
      if (best[1] < (hit?.distance ?? Infinity)) return ui.visit(best[0]);
    }
    if (!did) return ui.back(); // 点空白 = 退回上一层
    if (!here.did) return ui.go(did, 0); // 从全城点进去先看总览
    const i = byId[did].stations.findIndex((x) => x.id === sid);
    if (picked && !(here.did === did && i === here.i)) return ui.back(); // 虚化的地方都算空白
    if (here.did === did && i === here.i) { // 点到当前站的机器，跳到最近的看点
      const near = aims(did, i).slice(1).map((a, k) => [a.p.distanceTo(hit.point), k + 1]).sort((a, b) => a[0] - b[0])[0]; if (near?.[0] < 2.5) ui.beat(near[1]); return;
    }
    if (i < 0 && did === here.did) return ui.back(); // 点到地面、围墙，也算空白
    if (!here.step) ui.go(did, Math.max(0, i)); // 参观途中误点别的楼，不打断路线
  });

  /* ---------- 循环：有事才转 ---------- */
  let raf = 0, inside = false, again = false, last = 0, until = 0, live = 0, speed = 0, animT = 0, on = motion, wasMoving = false, shadowT = 0, frames = 0, pace = 16; const took = []; let parted = false;
  // 正在画这一帧时又有人喊“再画”，只记一笔，画完再排下一帧；直接排会同时跑起好几条循环，同一帧画好几遍
  function wake(ms = 0) { until = Math.max(until, performance.now() + ms); if (inside) again = true; else if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
  function clampTarget() {
    const c = shut(here) && placeOf(here.town), g = THREE.MathUtils.clamp, x = c ? g(target.x, c.x - 9, c.x + 9) : g(target.x, BOUND.x0, BOUND.x1), y = g(target.y, 0, c ? 26 : 12), z = c ? g(target.z, c.z - 8, c.z + 8) : g(target.z, BOUND.z0, BOUND.z1);
    v.set(x - target.x, y - target.y, z - target.z); if (v.lengthSq() > 1e-8) { target.add(v); camera.position.add(v); }
  }
  function tuneNear() { // 近裁剪面、雾、小零件跟着镜头远近调。近裁剪面离镜头越远，前后关系分得越细，贴得近的两层才不会闪
    const d = camera.position.distanceTo(target), n = THREE.MathUtils.clamp(d * 0.05, 0.3, 10); if (here.did || d < 130) camera.layers.enable(1); else camera.layers.disable(1);
    scene.fog.near = Math.max(420, d * 1.5); scene.fog.far = Math.max(900, d * 3); if (Math.abs(n - camera.near) > 0.05) { camera.near = n; camera.updateProjectionMatrix(); }
  }
  function loop(now) {
    raf = 0; if (behind(pace < 40 ? 2 : 1)) { raf = requestAnimationFrame(loop); return; } // 画得快的机器多排一帧，不影响流畅
    inside = true; again = false; let busy = false; try { busy = tick(now); } finally { inside = false; }
    if (busy || again || now < until) raf = requestAnimationFrame(loop); else { took.length = 0; if (renderer.getPixelRatio() < crisp) { clarity(crisp); draw(); mark(); } nearby(); }
  }
  // 显卡吃力时，镜头动着的画面降一档清晰度，一停下就按最清楚的补一张。看最近这些帧的中间值，偶尔卡一下不算；走到一半不换，免得闪
  // 镜头没动、只是机器在动的时候不降，不然细小的东西会跟着清晰度一闪一闪；实在太慢（heavy）才降。再不行，玻璃面板也换成不透明的（plain），省掉模糊
  let lean = crisp, heavy = false, rushing = false; const clarity = (x) => { if (renderer.getPixelRatio() !== x) { renderer.setPixelRatio(x); focus.touch(); } };
  function tune(step, rush) {
    if (rush !== rushing) { rushing = rush; took.length = 0; return; }
    took.push(step); const n = took.length; if (fly || n < 8 || (n < 45 && took.reduce((x, y) => x + y) < 3000)) return;
    const mid = took.sort((x, y) => x - y)[n >> 1], floor = mid > 120 ? 0.6 : mid > 40 ? 0.8 : 1; took.length = 0;
    if (mid > 120 || (mid > 45 && lean <= floor)) document.documentElement.classList.add('plain'); if (!rush && mid > 60) heavy = true; if ((rush || heavy) && mid > 21 && lean > floor) lean = Math.max(floor, lean * 0.8);
  }
  function tick(now) {
    const step = last ? now - last : 16, rush = !!(fly || wheel.left || now < until); if (last) tune(step, rush); last = now; frames++; if (rush || (speed && heavy)) clarity(lean); else if (speed) clarity(crisp);
    // 偶尔卡一下，动作只是慢一点，不会突然跳一截；一直都慢的机器按它平时的速度走，不会变成慢动作
    const usual = pace, dt = Math.min(step, Math.max(100, usual)) / 1000; pace = pace * 0.7 + Math.min(step, 500) * 0.3;
    let busy = false;
    if (fly) { // 按画出来的帧累计时间
      fly.t += Math.min(step, Math.max(70, usual)); fly.k = Math.min(1, fly.t / fly.dur); const e = fly.ease(fly.k), o1 = fly.o1 || [off.tx, off.ty];
      fly.at(e, camera.position, target); shift(fly.o0[0] + (o1[0] - fly.o0[0]) * e, fly.o0[1] + (o1[1] - fly.o0[1]) * e); busy = true;
      if (fly.k >= 1) { fly = fly.next ? fly.next() : null; if (!fly) land(); }
    } else if (off.x !== off.tx || off.y !== off.ty) { const near = Math.abs(off.x - off.tx) + Math.abs(off.y - off.ty) < 0.5, k = 1 - Math.exp(-dt * 6); shift(near ? off.tx : off.x + (off.tx - off.x) * k, near ? off.ty : off.y + (off.ty - off.y) * k); busy = true; }
    if (Math.abs(wheel.left) > 1) { const d = wheel.left * (1 - Math.exp(-dt * 14)); wheel.left -= d; busy = true; const e = new WheelEvent('wheel', { deltaY: d, clientX: wheel.x, clientY: wheel.y, cancelable: true }); e.soft = true; canvas.dispatchEvent(e); }
    if (fly) camera.lookAt(target); else { busy = controls.update() || busy; clampTarget(); }
    ui.flying(!!fly); tuneNear(); setFocus(); focus.step(dt); busy ||= focus.fading || !!(picked === '' && focus.goal);
    // 机器：先正常动，时间到了或者关掉动画，就慢慢停住
    const f = active && V[active].full, goal = on && now < live && here.did && f?.res.update && !f.res.still ? 1 : 0; speed = Math.abs(goal - speed) < 0.01 ? goal : speed + (goal - speed) * (1 - Math.exp(-dt * 2.5)); animT += Math.min(dt, 0.05) * speed; busy ||= speed > 0;
    const moving = !!f?.res.moving?.(); if (f?.res.update) try { f.res.update(animT); } catch (e) { f.res.update = null; console.error(e); }
    if (stage?.step(dt)) { busy = true; if (now - shadowT > 90) { shadowT = now; focus.shadows(); } parted = true; } else if (parted) { parted = false; focus.shadows(); }
    if (wasMoving && !moving) tidy = true; if ((moving && now - shadowT > 160) || (wasMoving && !moving)) { shadowT = now; focus.shadows(); } if (moving) focus.touch(); wasMoving = moving; busy ||= moving;
    draw(); mark(); labels.render(scene, camera); if (stage) { const on = shut(here); document.body.classList.toggle('chipping', on); if (on) stage.tags(camera, W, H); } else document.body.classList.remove('chipping');
    if (!fly) { ui.eye?.(target); if (tidy || !busy || frames % 9 === 0) declutter(); }
    return busy;
  }
  // 在全城里自己放大到某个小区跟前：把它补成精细的
  async function nearby() {
    if (here.did || here.town || fly || camera.position.distanceTo(target) > 95) return; const my = turn;
    const d = DISTRICTS.find(({ plot: p }) => Math.abs(target.x - p.x) < p.w / 2 && Math.abs(target.z - p.z) < p.d / 2); if (!d || active === d.id) return;
    if (await load(d.id) && my === turn && !here.did) { dissolve(); show(d.id); wake(); }
  }
  function resize() {
    W = innerWidth; H = innerHeight; camera.fov = ui.narrow() ? 50 : 40; camera.aspect = W / H; renderer.setSize(W, H, false); labels.setSize(W, H); focus.resize(W, H); shift(off.x, off.y); placeSigns(); wake();
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); owed.length = 0; works = false; }); canvas.addEventListener('webglcontextrestored', () => { focus.touch(); focus.shadows(); wake(); });

  /* ---------- 对外 ---------- */
  function sync(dur) {
    const s = ui.state(); here = { ...s }; turn++; setPlace(s.town); base(shut(s)); if (stage && shut(s) && s.town === `chip/${stage.id}` && stage.set(s.beat, s.open, calm)) dissolve(); else if (stage && !shut(s)) stage.set(0, false);
    if (s.did) for (const n of town) n.o.visible = false; for (const [id, d] of Object.entries(V)) { d.so.visible = s.did !== id && !s.town; d.sign.classList.toggle('dim', !!s.did); for (const p of d.pills) p.o.visible = s.did === id && !s.i && !s.step; }
    const w = viewOf(here); close = !!w.near; setDots(); paintDots(); if (active && active === s.did) pose(); live = performance.now() + LIVE; flyTo(w, dur);
  }
  const api = {
    sync, wake, resize,
    start() { // 打开就先显示简化模型，不留空白
      const { did } = ui.state(); here = { did, i: 0, beat: 0, step: null }; raise(); resize(); look(CITY); let w = viewOf(here);
      if (!did) { sync(); w = viewOf(here); jump({ ...w, pos: w.pos.clone().sub(w.tgt).multiplyScalar(calm ? 1 : 1.12).add(w.tgt) }); flyTo(w, 900); return; }
      // 直接打开某一站的链接：先看到整个小区，精细的搭好了再推近；等的时候人又点了别处，就听他的
      for (const n of town) n.o.visible = false; for (const [id, d] of Object.entries(V)) { d.so.visible = false; d.sign.classList.toggle('dim', id !== did); } jump(w); wake(); const my = turn;
      hinted(load(did)).then((f) => { if (my !== turn) return; if (f) { dissolve(); show(did); } sync(); });
    },
    relayout(dur = 420) { if (W !== innerWidth || H !== innerHeight) resize(); else if (tight !== isTight()) placeSigns(); flyTo(viewOf(here), dur); },
    home: () => flyTo(viewOf(here), 900), get stage() { return stage; },
    zoom(k) { const o = camera.position.clone().sub(target); flyTo({ pos: target.clone().add(o.setLength(THREE.MathUtils.clamp(o.length() * k, 4, 1200))), tgt: target.clone() }, 420); },
    orbit(a) { const o = camera.position.clone().sub(target); flyTo({ pos: target.clone().add(o.applyAxisAngle(UP, a)), tgt: target.clone() }, 900); },
    setMotion(x) { on = x; live = performance.now() + LIVE; wake(); },
    prefetch: (did) => fetchDistrict(did), prebuild: (did) => (lite ? null : load(did, true)), // 手机内存小，只搭正在看的
    test: { V, aims, load,
      where(s) { // 只算不画：摆正以后每个圆点落在屏幕哪里，参观时正在讲的那处落在哪里（自动检查用）
        const w = viewOf(s), c = camera.clone(), at = (p) => { v.copy(p).project(c); return [Math.round(((v.x + 1) * W) / 2), Math.round(((1 - v.y) * H) / 2)]; }; c.position.copy(w.pos); c.lookAt(w.tgt); c.setViewOffset(W, H, ...w.off, W, H); c.updateMatrixWorld();
        const A = aims(s.did, s.i); return { dots: s.step ? [] : A.slice(1).map((a) => at(a.dot || a.p)), main: at(s.step ? (A[s.step.at] || A[0]).p : w.tgt), free: ui.free() };
      },
      renderer, camera, target, focus, scene, shade, get frames() { return frames; }, get calls() { return renderer.info.render.calls; }, get state() { return { ...here, active, fly: !!fly, focus: focus.amount, picked, speed }; },
      async settle() { for (let n = 0; n < 1200 && (fly || (here.did && active !== here.did) || (shut(here) && here.town !== `chip/${stage?.id}`)); n++) { if (fly) { fly.at(1, camera.position, target); fly = fly.next ? fly.next() : null; if (!fly) { shift(off.tx, off.ty); camera.lookAt(target); await land(); } } else await new Promise((r) => { setTimeout(r, 30); }); } stage?.step(1, true); focus.shadows(); for (let k = 0; k < 3; k++) { setFocus(); focus.finish(); } const n = frames, beat = () => new Promise((r) => { requestAnimationFrame(r); }); wake(); do await beat(); while (frames === n); const s = owed.at(-1); while (owed.includes(s)) { behind(); await beat(); } }, get owed() { return owed.length; }, get pending() { return !!raf; } },
  };
  return api;
}
