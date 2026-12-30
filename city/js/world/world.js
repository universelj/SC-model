// 3D 世界。一开始只有简化的全城（assets/overview.json），进哪个小区才把哪个小区的精细模型补上。
// 画面只在有变化的时候才画：镜头停住、机器停下以后，一帧都不重画。
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createFocus } from './focus.js';
import { createFront } from '../town/front.js';
import { createShade } from './shade.js';
import { glide, ease, easeOut } from './flight.js';
import { lowMesh, lowMaterial, lift, LIFT } from './low.js';
import { fetchDistrict, buildDistrict } from './district.js';
import { DISTRICTS, ORDER, byId } from '../content/map.js';
import { WALL, TOWN, KINDS, ZONES, MACHINES, CITIES, PLINTH, placeOf } from '../content/town.js';
import { createTown, glow } from '../town/index.js';
import { createSigns } from './signs.js';
import { BASE } from '../kit.js';

const BG = 0xece7de, UP = new THREE.Vector3(0, 1, 0), TURN = THREE.MathUtils.degToRad(50), LIVE = 14000; // 机器动画：到站或动手操作后再动 14 秒，然后慢慢停下
const CITY = { x: 0, z: (WALL.z0 + TOWN.z1) / 2, w: TOWN.x * 2 + 8, d: TOWN.z1 - WALL.z0 + 10 }, BOUND = { x0: -WALL.x - 5, x1: WALL.x + 5, z0: WALL.z0 - 5, z1: TOWN.z1 + 6 }; // 平移范围：镜头看的点不跑出城外
const V3 = (a) => new THREE.Vector3(a[0] / 100, a[1] / 100, a[2] / 100);
const el = (cls, html, fn) => { const d = document.createElement('button'); d.type = 'button'; d.className = cls; d.innerHTML = html; d.tabIndex = -1; d.addEventListener('pointerdown', (e) => e.stopPropagation()); d.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); return d; };

/* ui：{ state() → {did, i, beat, step, town}, beats(did, i), route(芯片) → 它走过的站, free() → 没被面板挡住的范围, narrow(), go(did, i), visit(地址), beat(n), back(), flying(on), failed(e) }。town 是 chip/hbm、machine/server 这样的地址 */
export function createWorld({ canvas, baked, ui }) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  const lite = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 760; // 手机：不算影子、清晰度低一档
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // 系统设了“减弱动态效果”：只淡入淡出，机器也不动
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
  const V = {};
  for (const d of DISTRICTS) {
    const b = baked.d[d.id], low = lowMesh(b.low, baked.pal, soft); low.userData.cityDistrict = d.id; scene.add(low);
    const st = b.st.map((s) => ({ p: V3(s.w), dir: V3(s.dir).normalize(), dist: s.dist / 100, box: s.box && { c: V3(s.box), q: V3(s.box.slice(3)), r: (s.box[6] || 0) / 1000 }, at: s.at || {}, base: s.base && V3(s.base), front: s.front && V3(s.front), route: s.routeDir && V3(s.routeDir) }));
    st[0].box = { c: new THREE.Vector3(d.plot.x, 0, d.plot.z), q: new THREE.Vector3(d.plot.w / 2, 0.5, d.plot.d / 2) };
    V[d.id] = { d, low, st, full: null };
  }
  const hot = [], css = Object.fromEntries(KINDS.map((k) => [k.id, k.css]));
  const near = (x, z, w, d) => { lens = lensOf({}); flyTo(frame(corners({ c: new THREE.Vector3(x, 0, z), q: new THREE.Vector3(w / 2, 1, d / 2) }), new THREE.Vector3(x, 0, z), aslant(true), 0.94, 700)); };
  /* ---------- 说明牌：字都在模型脚下。远处看小区名，进了小区才摆出各站的；凑近了，小区的牌子收小，不挡后面的模型 ---------- */
  // 手机上 18 个芯片名写在讲解栏最上面，模型上只留三片的牌子。窗口小的时候，牌子做大一点、用短名，才看得清
  const signs = createSigns(soft); scene.add(signs.group); let far = true;
  const PLATE = { fab: { h: 2.6, gap: 1.9 }, equip: { h: 3.4, gap: 0.9, pitch: 17 }, materials: { h: 2, gap: 0.6, pitch: 14 }, design: { h: 1.7, gap: 0.6, pitch: 8.3, front: 2.4, from: 15 }, packaging: { h: 1.7, gap: 0.6, pitch: 7.2, front: 2.9 } }; // front 最前面一排的牌子再往外放一点（封测的展台前面有矮墙）；pitch 两站隔多远：牌子比这还宽，就一前一后错成两排
  const SIDE = { design: [, , , { gap: -7, slide: 14 }], fab: [, , { gap: -7, slide: -20 }], materials: [, , { gap: -7 }] }; // 从东、北、西看过去，这几块往里收，不站到路上和河里
  function setSigns() {
    const n = ui.narrow(), f = ui.free(), { did, i, step, town: at } = here, p = placeOf(at), view = !did && at && step?.view !== 'city' ? p : null, chip = view?.kind && view, L = [], close = !!did || !!view || !far, big = n ? 1 : THREE.MathUtils.clamp(930 / (f.x1 - f.x0), 1, 1.38), small = n || big > 1.2;
    const add = (id, name, go, o) => L.push({ id, name, go, text: name, style: 'plate', y: 0, ...o });
    if (chip && shut(here)) { put(L); return; } // 拆开看一颗芯片：层名由拆解台自己标
    if (!view) for (const d of DISTRICTS) if (d.id !== did) add(d.id, d.name, () => ui.go(d.id, 0), { text: small ? d.short : d.name, tag: d.tier, x: d.plot.x, z: d.plot.z, a: d.plot.w / 2, c: d.plot.d / 2, y: -0.9, lift: d.plot.z > -10 ? (close ? 2.6 : 1.5) : close ? 0.95 : 0.45, gap: close ? 3 : 1.3, h: close ? 2.7 : 6 * (n ? 2.1 : big), slide: { 0: d.id === 'equip' ? -10 : 0, 1: -14, 3: 14 }, side: SIDE[d.id] });
    if (did && !i && !step) { const k = PLATE[did], d = framed(here, (lens = lensOf(here))).d, tall = THREE.MathUtils.clamp(((n ? 10.5 : 12.5) / 0.66) * ((Math.tan((lens * Math.PI) / 360) * d * 2) / H), k.h, k.h * 2.4), two = k.pitch && tall * 3.7 > k.pitch; // 字至少十来个像素高，看得清
      const st = V[did].st, row = (i) => st.filter((q, j) => j && Math.abs(q.p.z - st[i].p.z) < 1.5), odd = (i) => row(i).filter((q) => q.p.x < st[i].p.x).length % 2, rim = (i) => Math.max(...row(i).map((q) => q.box.c.z + q.box.q.z)); // 同一排的牌子对齐成一条线，太挤就隔一块往前错一步
      for (const s of byId[did].stations.slice(1)) { const { box: b, p: o } = st[s.index], q = b?.q || new THREE.Vector3(2, 1, 2), c = b?.c || o, r = b?.r || 0, a = Math.abs(q.x * Math.cos(r)) + Math.abs(q.z * Math.sin(r)); add(`${did}/${s.id}`, s.name, () => ui.go(did, s.index), { text: small ? s.short : s.name.replace(/（.+?）/g, ''), short: s.short, x: c.x, z: c.z, a, c: k.pitch && did !== 'materials' ? rim(s.index) - c.z : Math.abs(q.x * Math.sin(r)) + Math.abs(q.z * Math.cos(r)), y: 0.3, lift: k.front && c.z > (k.from || 5) ? 1 : 0, gap: k.gap + (k.front && c.z > (k.from || 5) ? k.front : two && odd(s.index) ? tall * 1.95 : 0), h: tall, max: !k.pitch ? a * 2 + 3 : k.front && c.z > (k.from || 5) ? 11.4 : k.pitch * (two ? 2 : 1) - 0.8 }); }
      for (const m of baked.d[did].marks) add(m.text, m.text, null, { text: m.text.split(' · ')[0], x: m.w[0] / 100, z: m.w[2] / 100, a: 2, c: 2, y: 0.3, gap: k.gap, h: tall, max: k.pitch }); }
    if (!did && !view) for (const q of ZONES) { const k = KINDS.find((x) => x.id === q.kind); add(`kind-${q.kind}`, k.name, () => near(q.x, q.z, q.w + 6, q.d + 14), { css: k.css, x: q.x, z: q.z, slide: { 0: q.kind === 'power' ? -14 : -11.3 }, a: q.w / 2, c: q.d / 2, gap: big > 1.2 ? 4.2 : 1.9, h: n ? 10 : 5 * Math.min(big, 1.1) }); }
    if (!did && !(n && !chip)) for (const q of ZONES) for (const c of q.chips) if (!view || chip === c) add(`chip-${c.id}`, c.name, () => ui.visit(`chip/${c.id}`), { text: small ? c.short : c.name, short: c.short, x: c.x, z: c.z, a: 8.8, c: 6.8, y: 0.18, gap: 0.4, h: 5.5 * big, max: 21.8 });
    if (!did) for (const m of MACHINES) if (!view || (chip && ui.inside(chip.id).includes(m.id))) add(`machine-${m.id}`, m.name, () => ui.visit(`machine/${m.id}`), { tag: '下游', x: m.x, z: m.z, a: m.w / 2, c: m.d / 2, gap: 0.4, h: 6 * (n ? 1.9 : Math.min(big, 1.15)), max: 64 });
    if (view?.pins) { const row = view.pins.map(([id, x, y, z]) => ({ id, at: new THREE.Vector3(view.x + x * view.k, y * view.k, view.z + z * view.k) })); // 机器里的芯片：牌子在机器脚下排一排，细线指到芯片上
      for (const t of row) { const c = placeOf(`chip/${t.id}`), text = t.id === 'soc' ? '智驾 SoC' : small ? c.short : c.name; add(`pin-${t.id}`, text, () => ui.visit(`chip/${t.id}`), { short: c.short, dot: css[c.kind], line: KINDS.find((k) => k.id === c.kind).color, to: t.at, row, x: view.x, z: view.z, a: view.w / 2, c: view.d / 2, gap: 0.6, h: 2.7 * Math.min(big, 1.2), pitch: Math.min(view.w / row.length, 12.5), max: Math.min(view.w / row.length, 12.5) - 0.5 }); } }
    if (!did && !view) for (const g of WALL.gates) add(g.id, g.name, null, { style: 'plaque', x: g.x, z: WALL.z1, a: 3.7, c: 3.7, y: 5.4, gap: 0, h: n ? 7 : 5 });
    if (chip) { const S = stopsOf(chip).map((t, k) => ({ t, k, x: t.p.x })), h = 5.6 * (n ? 1.5 : big), need = h * 3.7; // 芯片走过的站，标上 1、2、3；挨得近的往两边让
      for (const o of S) { const g = S.filter((q) => Math.abs(q.t.p.z - o.t.p.z) < 9).sort((a, b) => a.t.p.x - b.t.p.x), mid = g.reduce((m, q) => m + q.t.p.x, 0) / g.length; if (g[0] !== o) continue; for (let m = 1; m < g.length; m++) g[m].x = Math.max(g[m].x, g[m - 1].x + need); const move = mid - g.reduce((m, q) => m + q.x, 0) / g.length; for (const q of g) q.x += move; }
      for (const { t, k, x } of S) { const q = V[t.did].st[t.i].box?.q || { x: 3, z: 3 }; add(`stop-${k + 1}`, `第 ${k + 1} 站 ${t.s.name}`, () => ui.go(t.did, t.i), { text: `${k + 1} ${t.s.short}`, css: css[chip.kind], x, z: t.p.z, a: q.x, c: q.z, y: 0.4, gap: 1, h }); } }
    if (!chip) for (const k of CITIES) add(`city-${k.id}`, k.name, null, { style: 'ground', sub: k.tag, tag: k.tier, x: k.x, z: k.z, y: -0.72, h: k.h });
    put(L);
  }
  // 牌子是画出来的，上面盖一个看不见的按钮：能点、能用键盘选、读屏能念
  function put(L) {
    if (!signs.set(L)) return; for (const h of hot.splice(0)) scene.remove(h.o), h.e.remove();
    for (const it of L) if (it.go) { const e = el('sg', '', it.go), o = new CSS2DObject(e); e.setAttribute('aria-label', it.name); e.dataset.sign = it.id; e.tabIndex = 0; scene.add(o); hot.push({ e, o, it }); }
    focus.shadows(); wake();
  }
  const outline = ({ quad }) => quad.map((p) => { v.copy(p).project(camera); return [((v.x + 1) * W) / 2, ((1 - v.y) * H) / 2]; });
  function cover() { // 按钮的形状跟着牌子走：斜着的牌子，点到边上的空地不算
    for (const { e, o, it } of hot) { if (!it.quad) continue; const P = outline(it), X = P.map((p) => p[0]), Y = P.map((p) => p[1]), x = Math.min(...X), y = Math.min(...Y), w = Math.max(...X) - x, h = Math.max(...Y) - y; v.copy(it.quad[0]).project(camera); if (Math.abs(v.z) > 1) continue; v.set(((x + w / 2) / W) * 2 - 1, 1 - ((y + h / 2) / H) * 2, v.z).unproject(camera); o.position.copy(v); e.style.width = `${w.toFixed(1)}px`; e.style.height = `${h.toFixed(1)}px`; e.style.clipPath = `polygon(${P.map((p) => `${(p[0] - x).toFixed(1)}px ${(p[1] - y).toFixed(1)}px`).join()})`; }
  }
  /* 选中一颗芯片：只亮它自己的路，沿路几站标上 1、2、3；选中一台机器：标出里面的芯片 */
  let city = null, lit = null;
  const raise = () => { if (!city) { city = createTown(); scene.add(city.group); } };
  const stopsOf = (c) => ui.route(c.id).map(([did, i]) => ({ did, i, s: byId[did].stations[i], p: V[did].st[i].p }));
  function setPlace(at) {
    if (lit) { scene.remove(lit); lit.traverse((o) => o.geometry?.dispose()); lit = null; }
    const p = placeOf(at), chip = !shut(here) && p?.kind && p, k = chip ? 0.8 : 1; for (const m of [soft, ground.material, ...city.mats]) m.color.copy(m.userData.own ||= m.color.clone()).multiplyScalar(k); // 选中芯片时，全城压暗一点，那条路才显眼
    city.ink.visible = !chip; if (chip) { const L = stopsOf(chip); lit = glow(L.map((x) => x.p), chip, ui.inside(chip.id), ui.narrow() ? 1.6 : 1); scene.add(lit); }
    setSigns();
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

  // 全城用长一点的镜头：远处的老城不会缩得太小；走进小区、拆开芯片还用原来的
  let lens = 40; const lensOf = (s) => { const n = ui.narrow(); return s.did || shut(s) ? (n ? 50 : 40) : n ? 40 : 28; }, reach = () => (camera.position.distanceTo(target) * Math.tan((camera.fov * Math.PI) / 360)) / 0.364; // reach：折算成 40 度镜头有多远

  // 把一个方框摆进空位的正中间，返回镜头位置和画面要挪多少
  const probe = new THREE.PerspectiveCamera(), v = new THREE.Vector3();
  function frame(pts, c, dir, pad, max, f = ui.free()) {
    const fw = Math.max(80, f.x1 - f.x0) * pad, fh = Math.max(80, f.y1 - f.y0) * pad; let lo = 3, hi = max, mid = [0, 0];
    probe.fov = lens; probe.aspect = W / H; probe.near = 0.5; probe.far = 2000; probe.updateProjectionMatrix();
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
    const f = ui.free(), room = Math.max(80, Math.min((f.x1 - f.x0) / 1.35, f.y1 - f.y0)), d = Math.min(b * 2.4, (0.255 * b * (H / 2)) / (Math.tan((lens * Math.PI) / 360) * 0.45 * room));
    return { pos: c.clone().addScaledVector(dir, d), tgt: c.clone(), d, near: true, off: [-(f.x0 + f.x1 - W) / 2, -(f.y0 + f.y1 - H) / 2] };
  }
  // 全城和小区总览都从西南角斜着往下看：两面墙、屋顶、影子都看得到，才显得出立体。方向一样，点进小区时画面不转圈。竖屏更斜一点，正好占满
  const aslant = (city) => { const [a, b] = (city ? (ui.narrow() ? [-7, 48] : [-5, 45]) : ui.narrow() ? [-50, 47] : here.did === 'equip' ? [-12, 40] : [-30, 42]).map(THREE.MathUtils.degToRad); return new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); }; // 全城更正一点：两排才看得出是两排
  function cityView() {
    const n = ui.narrow(), f = ui.free(), pts = [], room = n ? f : { x0: 12, x1: f.x1 + 8, y0: 26, y1: f.y1 + 10 }; // 电脑上顶边中间是空的，城可以再大一点
    for (const s of [-1, 1]) for (const [x, z, y] of [[WALL.x, WALL.z0, 9], [WALL.x, WALL.z1, 0], [WALL.gates[1].x, WALL.z1, 18], [TOWN.x, TOWN.z1, -2]]) pts.push(new THREE.Vector3(s * x, y, z));
    return frame(pts, new THREE.Vector3(0, 0, CITY.z), aslant(true), n ? 0.96 : 0.985, 1400, room);
  }
  // 每个看点指着哪里、从哪边看
  function aims(did, i) {
    const s = V[did].st[i], o = byId[did].at, K = byId[did].k || 1;
    return (s.aims ||= ui.beats(did, i).map((b, k) => {
      if (!k) return { p: s.p, dir: s.dir };
      const a = b.a || b.id, p = b.at ? new THREE.Vector3(o[0] + b.at[0] * K, b.at[1] * K, o[1] + b.at[2] * K) : b.o && s.base ? s.base.clone().add(new THREE.Vector3(...b.o).multiplyScalar(K)) : s.at[a] ? V3(s.at[a]) : null;
      if (!p) { console.warn('看点缺位置', did, byId[did].stations[i].id, b.t); return { p: s.p, dir: s.dir, lost: true }; }
      const dir = b.dir ? new THREE.Vector3(...b.dir).normalize() : (b.f && s.front) || (/^(road|door)$/.test(b.a) && s.route) || s.dir;
      return { p, dir: dir.clone().normalize(), d: b.d && b.d * K, wide: b.a === 'line', road: /^(road|door)$/.test(b.a), dot: /^(road|door)$/.test(b.a) && s.at.gate && V3(s.at.gate) }; // 讲运输路线的圆点放在厂区门口
    }));
  }
  function placeView(at) {
    const p = placeOf(at), d = aslant(true), n = ui.narrow(); if (shut(here)) return chipView(p); if (!p.kind) return frame([...corners({ c: new THREE.Vector3(p.x, 8, p.z), q: new THREE.Vector3(p.w * 0.46, 8, p.d * 0.44) }), ...[-1, 1].map((k) => new THREE.Vector3(p.x + k * p.w * 0.46, 0, p.z + p.d / 2 + 4))], new THREE.Vector3(p.x, 5, p.z), d, n ? 0.98 : 0.92, 500);
    const pts = [...stopsOf(p).flatMap((x) => (n ? [-26, 26] : [-13, 13]).map((k) => x.p.clone().setX(x.p.x + k))), ...corners({ c: new THREE.Vector3(p.x, 3, p.z), q: new THREE.Vector3(9, 4, 9) }), new THREE.Vector3(WALL.gates[1].x, 18, WALL.z1), new THREE.Vector3(WALL.gates[1].x + 4, 0, TOWN.road)]; for (const m of ui.inside(p.id)) { const q = placeOf(`machine/${m}`); pts.push(new THREE.Vector3(q.x - 20, 0, q.z + q.d / 2 + 6), new THREE.Vector3(q.x + 20, 0, q.z + q.d / 2 + 6)); }
    return frame(pts, new THREE.Vector3(0, 0, CITY.z), d, n ? 0.94 : 0.92, 1400);
  }
  // 拆开看：芯片摆在空位正中，一侧留给名牌，底下留给按钮
  function room() { const f = ui.free(), n = ui.narrow(), S = ui.solid().map((e) => e?.getBoundingClientRect()).filter((r) => r?.width); return n ? { x0: f.x0, x1: W - 6, full: W - 6, S, y0: f.y0 + 4, y1: f.y1 - 40 } : { x0: 12, x1: f.x1 * 0.5, full: f.x1, S, y0: f.y0, y1: Math.min(f.y1, ...S.filter((r) => r.left < 60 && r.top > H / 2).map((r) => r.top - 8)) }; }
  // 一圈点的外框（凸多边形）和一个方块碰不碰得到
  const wrap = (P) => { const s = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && x(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(s), ...half(s.slice().reverse())]; };
  const meet = (P, r) => { const Q = [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]], apart = (A) => A.some(([x, y], i) => { const [u, w] = A[(i + 1) % A.length], nx = w - y, ny = x - u, a = P.map((q) => q[0] * nx + q[1] * ny), b = Q.map((q) => q[0] * nx + q[1] * ny); return Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a); }); return !apart(P) && !apart(Q); };
  function chipView(p) {
    const n = ui.narrow(), f = ui.free(), q = room(), own = stage?.id === p.id && stage, wide = own?.wide, whole = !own, box = whole ? { x0: f.x0, x1: f.x1, y0: q.y0 + (n ? 26 : 38), y1: n ? q.y1 : f.y1 } : n ? { x0: f.x0, x1: f.x1 - (wide ? 0 : 104), y0: q.y0 + (wide ? 40 : 0), y1: q.y1 } : { x0: wide ? 30 : Math.min(178, f.x1 * 0.26), x1: f.x1, y0: f.y0 + (wide ? 34 : 0), y1: f.y1 };
    const w = own ? own.view(here.beat, true) : front.view();
    // 从合适的大小开始试：碰到底下那条、讲解，就往旁边让一点，还不行再缩小一点
    let go = null; const k0 = whole ? 0.74 : wide ? 0.94 : n ? 0.97 : 0.9; for (let k = k0; k > k0 - 0.32; k -= 0.03) {
      go = frame(w.pts, w.c, w.dir, k, 200, box); probe.position.copy(go.pos); probe.lookAt(go.tgt); probe.updateMatrixWorld(); const hulls = w.sets.map((l) => wrap(l.map((o) => { v.copy(o).project(probe); return [((v.x + 1) * W) / 2 - go.off[0], ((1 - v.y) * H) / 2 - go.off[1]]; }))), slack = [((1 - k) * (box.x1 - box.x0)) / 2, ((1 - k) * (box.y1 - box.y0)) / 2];
      for (const [a, b] of [[0, 0], [0, -0.5], [-0.5, 0], [0, -1], [-1, 0], [-0.5, -0.5], [0.5, 0], [0.5, -0.5], [-1, -1], [0.5, 0.5]]) { const dx = a * slack[0], dy = b * slack[1]; if (hulls.every((h) => { const P = h.map(([x, y]) => [x + dx, y + dy]); return q.S.every((r) => (r.top < 30 && r.height < 90) || !meet(P, { left: r.left - 5, right: r.right + 5, top: r.top - 5, bottom: r.bottom + 5 })); })) { go.off = [go.off[0] - dx, go.off[1] - dy]; return go; } }
    }
    return go;
  }
  function viewOf(s) { lens = lensOf(s); return { ...framed(s), fov: lens }; }
  function framed({ did, i, beat, step, town: at }) {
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
  // 点了首页的芯片，要等镜头停稳、再过一小会儿，点一下才算数：路上多点的那几下，既不拆开，也不退回
  // front 首页那颗，走到跟前看的就是它；stage 拆开的那颗，人点了才露面；spare 在后台先备好的那颗；left 刚离开的，等虚化退了再放回城里
  let front = null, stage = null, spare = null, making = null, rest = 0; const left = [], arriving = () => shut(here) && !(rest && performance.now() - rest > 600);
  const hidden = () => city.hide([...new Set([front, stage, ...left].filter(Boolean).map((o) => o.id))]);
  const base = (k) => { controls.mouseButtons.LEFT = k ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN; controls.mouseButtons.RIGHT = k ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; controls.touches.ONE = k ? THREE.TOUCH.ROTATE : THREE.TOUCH.PAN; controls.rotateSpeed = k ? 0.6 : 0.32; };
  function unstage(keep) { if (!stage) return; const o = stage; stage = null; if (keep) { spare = o; o.show(false); } else { scene.remove(o.group); o.drop(); } shade.mood(1); look(active ? V[active].d.plot : CITY); }
  // 换到哪颗、合上、离开：先把跟前的东西换好，再动镜头
  function toChip(s) {
    const id = shut(s) ? s.town.slice(5) : null, same = stage && stage.id === id;
    if (same && s.open) { if (stage.zoom !== s.beat > stage.n1) dissolve(); return; } // 换到再放大的那台戏：淡入淡出
    if (id && stage) { dissolve(); unstage(same); if (same) front.show(true); focus.drop(); picked = ''; } else if (stage) stage.set(0, false);
    if (id !== spare?.id) { if (spare) scene.remove(spare.group), spare.drop(); spare = making = null; }
    if (front?.id === id) return; if (front) { if (front.group.visible) front.mute(), left.push(front); else scene.remove(front.group), front.drop(); front = null; if (!id && !stage) look(CITY); }
    if (id) { const p = placeOf(s.town); front = createFront(p, colorOf(p), { host: labels.domElement, part: () => { if (!arriving() && !twice() && !here.open) ui.part(); }, room }); scene.add(front.group); }
    hidden(); focus.shadows();
  }
  const colorOf = (p) => KINDS.find((k) => k.id === p.kind).color;
  // 拆解台在后台备好，不露面；人已经点了要拆，备好就换上
  function prepare() {
    const p = placeOf(here.town); if (stage || spare?.id === p.id) return enter();
    if (making?.id !== p.id) { const job = making = { id: p.id }, rest = () => new Promise((r) => { setTimeout(r); });
      job.done = (async () => { env ||= light(rest); const [m] = await Promise.all([import('../chips/stage.js'), env]), o = await m.createStage(p, colorOf(p), { host: labels.domElement, edge, beat: (n) => ui.beat(n), narrow: ui.narrow, room }); o.show(false); if (making !== job) return o.drop(); await renderer.compileAsync(o.group, camera, scene).catch(() => {}); if (making !== job) return o.drop(); scene.add(o.group); spare = o; making = null; })().catch((e) => { if (making === job) making = null; if (here.open) ui.failed(e); else console.error(e); }); }
    return (here.open ? hinted(making.done) : making.done).then(enter);
  }
  function enter() {
    if (stage || !shut(here) || !here.open || spare?.id !== front.id) return; const p = placeOf(here.town);
    dissolve(); stage = spare; spare = null; front.show(false); stage.show(true); shade.mood(0.45); shade.over({ x: p.x, z: p.z, w: 20, d: 18 }); focus.shadows(); stage.set(here.beat, false, true); picked = ''; focus.drop(); fly = null; setFocus(); focus.finish();
    stage.set(here.beat, true, calm); flyTo(viewOf(here), 1100); wake();
  }

  /* ---------- 飞过去 ---------- */
  function dissolve() { // 同一帧里截下旧画面，盖在上面再慢慢变透明
    if (!W) return; draw(); const k = Math.min(1, 1100 / canvas.width);
    veil.width = canvas.width * k; veil.height = canvas.height * k; veil.getContext('2d').drawImage(canvas, 0, 0, veil.width, veil.height);
    Object.assign(veil.style, { transition: 'none', opacity: 1 }); void veil.offsetWidth; Object.assign(veil.style, { transition: 'opacity .7s ease', opacity: 0 });
  }
  function flyTo(w, quick) {
    wheel.left = 0; controls._scale = 1; controls._sphericalDelta.set(0, 0, 0); controls._panOffset.set(0, 0, 0); // 滚轮和拖动没走完的那一截不要了，免得到了地方又自己挪一下
    [off.tx, off.ty] = w.off || [off.tx, off.ty]; const g = glide(camera.position.clone(), target.clone(), w.pos, w.tgt), o0 = [off.x, off.y], f0 = camera.fov, f1 = w.fov || (w.off ? lens : f0), run = (o) => ({ t: 0, k: 0, ease, o0, f0, f1, ...o }); wake();
    if (calm && !quick) { dissolve(); fly = null; camera.position.copy(w.pos); target.copy(w.tgt); zoomTo(f1); shift(off.tx, off.ty); land(); return; }
    if (g.turn > TURN) { // 转向很大：旧画面往后退着淡出，新画面从稍远处推近，不在画面里转圈
      const back = camera.position.clone().sub(target).multiplyScalar(1.14).add(target);
      fly = run({ ...glide(camera.position.clone(), target.clone(), back, target.clone()), dur: 420, ease: (k) => k * k, o1: o0, f1: f0, next() {
        dissolve(); const far = w.pos.clone().sub(w.tgt).multiplyScalar(1.3).add(w.tgt); camera.position.copy(far); target.copy(w.tgt);
        return run({ ...glide(far, w.tgt.clone(), w.pos, w.tgt), dur: 1300, ease: easeOut, o0: [off.tx, off.ty], f0: f1 });
      } });
    } else fly = run({ ...g, dur: quick || g.dur });
  }
  const zoomTo = (f) => { if (camera.fov !== f) { camera.fov = f; camera.updateProjectionMatrix(); } };
  function jump(w) { fly = null; zoomTo(w.fov || lens); camera.position.copy(w.pos); target.copy(w.tgt); [off.tx, off.ty] = w.off; shift(off.tx, off.ty); camera.lookAt(target); }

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
    const { did } = here, my = turn; ui.flying(false); live = performance.now() + LIVE;
    if (landed === my) return; landed = my;
    if (shut(here)) { show(null); return prepare(); } if (stage) { dissolve(); unstage(); hidden(); }
    if (!did) { show(null); return; }
    if (active === did) { pose(); return; }
    const f = await hinted(load(did)); if (!f || my !== turn) return;
    dissolve(); show(did); pose(); wake();
  }

  /* ---------- 聚焦：选中的清楚，周围虚化。总览、讲运输路线的看点要看周围，不虚化 ---------- */
  let picked = '';
  function setFocus() {
    const { did, i, beat, step } = here, f = did && active === did && V[did].full, a = f && i ? aims(did, i)[step && !beat ? step.at || 0 : beat] : null;
    const top = shut(here) && (stage || front), list = top ? top.list : a && !a.road ? f.parts[byId[did].stations[i].id] : null, key = top ? here.town + (stage ? '/open' : '') : list ? `${did}/${i}` : '';
    document.body.classList.toggle('focus', !!list); if (key === picked) return; wake();
    if (!list) { picked = key; focus.pick(null); return; }
    if (focus.amount > 0.02) { focus.pick(null); return; } // 先让上一台退回背景，再虚化新的
    if (fly && fly.k < 0.45) return; // 快到了再虚化
    if (top === front && top) shade.over({ x: placeOf(here.town).x, z: placeOf(here.town).z, w: 84, d: 70 }), focus.shadows(); // 只算跟前这一片，影子的边才清楚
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

  /* ---------- 点模型 ---------- */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), hull = new THREE.Box3(); ray.layers.enable(1); ray.layers.enable(2); let down = null;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  // 双击、手抖连点，只算第一下
  const taps = [{ t: -9999, x: 0, y: 0 }, { t: -9999, x: 0, y: 0 }], near2 = (a, b) => b.t - a.t < 500 && Math.hypot(b.x - a.x, b.y - a.y) < 24, twice = () => performance.now() - taps[1].t < 400 && near2(...taps);
  document.addEventListener('pointerup', (e) => { taps.shift(); taps.push({ t: performance.now(), x: e.clientX, y: e.clientY }); }, true);
  const wheel = { left: 0, x: 0, y: 0 }, grab = () => { if (fly) { fly = null; shift(off.tx, off.ty); land(); } live = performance.now() + LIVE; wake(400); };
  canvas.addEventListener('pointerdown', (e) => { if (arriving() || near2(taps[1], { t: performance.now(), x: e.clientX, y: e.clientY })) { down = null; e.stopImmediatePropagation(); return; } down = [e.clientX, e.clientY]; grab(); }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons) wake(400); else if ((stage || front) && shut(here) && e.pointerType === 'mouse') { const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ptr, camera); const k = arriving() ? -1 : (stage || front).hit(ray); stage?.light(k > 0 ? k : -1); canvas.style.cursor = k > 0 ? 'pointer' : ''; } else canvas.style.cursor = '';
  });
  canvas.addEventListener('wheel', (e) => { // 滚轮一格一格的，拆成平滑的小步
    if (e.soft) return; if (arriving()) { e.preventDefault(); e.stopImmediatePropagation(); return; } grab(); if (e.ctrlKey || Math.abs(e.deltaY) < 40) return; e.preventDefault(); e.stopImmediatePropagation();
    wheel.left = THREE.MathUtils.clamp(wheel.left + e.deltaY * (e.deltaMode === 1 ? 33 : 1), -600, 600); wheel.x = e.clientX; wheel.y = e.clientY;
  }, { passive: false, capture: true });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerup', (e) => {
    const from = down; down = null; if (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 6) return;
    const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ptr, camera);
    if (shut(here)) { const k = (stage || front).hit(ray); if (k > 0 && !stage) { if (!here.open) ui.part(); } else if (k > 0) ui.beat(k === stage.cur ? 0 : k); else if (k < 0) ui.back(); return; }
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
  let raf = 0, inside = false, again = false, last = 0, until = 0, live = 0, speed = 0, animT = 0, wasMoving = false, shadowT = 0, frames = 0, pace = 16; const took = []; let parted = false;
  // 正在画这一帧时又有人喊“再画”，只记一笔，画完再排下一帧；直接排会同时跑起好几条循环，同一帧画好几遍
  function wake(ms = 0) { until = Math.max(until, performance.now() + ms); if (inside) again = true; else if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
  function clampTarget() {
    const c = shut(here) && placeOf(here.town), g = THREE.MathUtils.clamp, x = c ? g(target.x, c.x - 9, c.x + 9) : g(target.x, BOUND.x0, BOUND.x1), y = g(target.y, 0, c ? 26 : 12), z = c ? g(target.z, c.z - 8, c.z + 8) : g(target.z, BOUND.z0, BOUND.z1);
    v.set(x - target.x, y - target.y, z - target.z); if (v.lengthSq() > 1e-8) { target.add(v); camera.position.add(v); }
  }
  function tuneNear() { // 近裁剪面、雾、小零件跟着镜头远近调。近裁剪面离镜头越远，前后关系分得越细，贴得近的两层才不会闪
    const d = camera.position.distanceTo(target), n = THREE.MathUtils.clamp(d * 0.05, 0.3, 10); if (here.did || reach() < 130) camera.layers.enable(1); else camera.layers.disable(1);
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
      fly.at(e, camera.position, target); zoomTo(fly.f0 + (fly.f1 - fly.f0) * e); shift(fly.o0[0] + (o1[0] - fly.o0[0]) * e, fly.o0[1] + (o1[1] - fly.o0[1]) * e); busy = true;
      if (fly.k >= 1) { fly = fly.next ? fly.next() : null; if (!fly) land(); }
    } else if (off.x !== off.tx || off.y !== off.ty) { const near = Math.abs(off.x - off.tx) + Math.abs(off.y - off.ty) < 0.5, k = 1 - Math.exp(-dt * 6); shift(near ? off.tx : off.x + (off.tx - off.x) * k, near ? off.ty : off.y + (off.ty - off.y) * k); busy = true; }
    if (Math.abs(wheel.left) > 1) { const d = wheel.left * (1 - Math.exp(-dt * 14)); wheel.left -= d; busy = true; const e = new WheelEvent('wheel', { deltaY: d, clientX: wheel.x, clientY: wheel.y, cancelable: true }); e.soft = true; canvas.dispatchEvent(e); }
    if (fly) camera.lookAt(target); else { busy = controls.update() || busy; clampTarget(); }
    ui.flying(!!fly); tuneNear(); setFocus(); focus.step(dt); busy ||= focus.fading || !!(picked === '' && focus.goal);
    // 机器：先正常动，时间到了就慢慢停住
    const f = active && V[active].full, goal = !calm && now < live && here.did && f?.res.update && !f.res.still ? 1 : 0; speed = Math.abs(goal - speed) < 0.01 ? goal : speed + (goal - speed) * (1 - Math.exp(-dt * 2.5)); animT += Math.min(dt, 0.05) * speed; busy ||= speed > 0;
    const moving = !!f?.res.moving?.(); if (f?.res.update) try { f.res.update(animT); } catch (e) { f.res.update = null; console.error(e); }
    if (stage?.step(dt)) { busy = true; if (now - shadowT > 90) { shadowT = now; focus.shadows(); } parted = true; } else if (parted) { parted = false; focus.shadows(); }
    if ((moving && now - shadowT > 160) || (wasMoving && !moving)) { shadowT = now; focus.shadows(); } if (moving) focus.touch(); wasMoving = moving; busy ||= moving;
    const wide = reach() > (far ? 215 : 230); if (wide !== far) { far = wide; setSigns(); } if (signs.turn(camera, target)) focus.shadows(); draw(); mark(); cover(); labels.render(scene, camera); { const top = shut(here) && (stage || front); document.body.classList.toggle('chipping', !!top); if (top) top.tags(camera, W, H); }
    if (!fly && !rest && shut(here) && !focus.fading && picked.startsWith(here.town)) rest = performance.now(); if (left.length && (!focus.amount || (front && picked === `chip/${front.id}`))) { for (const o of left.splice(0)) scene.remove(o.group), o.drop(); hidden(); focus.shadows(); }
    return busy;
  }
  // 在全城里自己放大到某个小区跟前：把它补成精细的
  async function nearby() {
    if (here.did || here.town || fly || reach() > 95) return; const my = turn;
    const d = DISTRICTS.find(({ plot: p }) => Math.abs(target.x - p.x) < p.w / 2 && Math.abs(target.z - p.z) < p.d / 2); if (!d || active === d.id) return;
    if (await load(d.id) && my === turn && !here.did) { dissolve(); show(d.id); wake(); }
  }
  function resize() {
    W = innerWidth; H = innerHeight; camera.fov = lensOf(here); camera.aspect = W / H; renderer.setSize(W, H, false); labels.setSize(W, H); focus.resize(W, H); shift(off.x, off.y); setSigns(); wake();
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); owed.length = 0; works = false; }); canvas.addEventListener('webglcontextrestored', () => { focus.touch(); focus.shadows(); wake(); });

  /* ---------- 对外 ---------- */
  function sync(dur) {
    const s = ui.state(); if (!shut(s) || !shut(here) || s.town !== here.town) rest = 0; const back = stage && shut(s) && !s.open && s.town === `chip/${stage.id}`; toChip(s); here = { ...s }; turn++; setPlace(s.town); base(shut(s)); if (shut(s)) { if (stage) stage.set(s.beat, true, calm); else if (s.open && spare?.id === front.id) enter(); }
    if (back) { fly = null; setFocus(); focus.finish(); } // 合上：周围一直虚着
    const w = viewOf(here); close = !!w.near; setDots(); paintDots(); if (active && active === s.did) pose(); live = performance.now() + LIVE; flyTo(w, dur);
  }
  const api = {
    sync, wake, resize,
    start() { // 打开就先显示简化模型，不留空白
      const { did } = ui.state(); here = { did, i: 0, beat: 0, step: null }; raise(); resize(); look(CITY); let w = viewOf(here);
      if (!did) { sync(); w = viewOf(here); jump({ ...w, pos: w.pos.clone().sub(w.tgt).multiplyScalar(calm ? 1 : 1.12).add(w.tgt) }); flyTo(w, 900); return; }
      // 直接打开某一站的链接：先看到整个小区，精细的搭好了再推近；等的时候人又点了别处，就听他的
      jump(w); wake(); const my = turn;
      hinted(load(did)).then((f) => { if (my !== turn) return; if (f) { dissolve(); show(did); } sync(); });
    },
    relayout(dur = 420) { if (W !== innerWidth || H !== innerHeight) resize(); else setSigns(); flyTo(viewOf(here), dur); },
    get stage() { return stage; }, get front() { return front; }, get spare() { return spare; },
    zoom(k) { const o = camera.position.clone().sub(target); flyTo({ pos: target.clone().add(o.setLength(THREE.MathUtils.clamp(o.length() * k, 4, 1200))), tgt: target.clone() }, 420); },
    prefetch: (did) => fetchDistrict(did), prebuild: (did) => (lite ? null : load(did, true)), // 手机内存小，只搭正在看的
    test: { V, aims, load, signs: () => signs.list.map((it) => ({ id: it.id, text: it.name, go: !!it.go, at: outline(it) })),
      where(s) { // 只算不画：摆正以后每个圆点落在屏幕哪里，参观时正在讲的那处落在哪里（自动检查用）
        const w = viewOf(s), c = camera.clone(), at = (p) => { v.copy(p).project(c); return [Math.round(((v.x + 1) * W) / 2), Math.round(((1 - v.y) * H) / 2)]; }; c.fov = w.fov; c.position.copy(w.pos); c.lookAt(w.tgt); c.setViewOffset(W, H, ...w.off, W, H); c.updateMatrixWorld();
        const A = aims(s.did, s.i); return { dots: s.step ? [] : A.slice(1).map((a) => at(a.dot || a.p)), main: at(s.step ? (A[s.step.at] || A[0]).p : w.tgt), free: ui.free() };
      },
      renderer, camera, target, focus, scene, shade, get frames() { return frames; }, get calls() { return renderer.info.render.calls; }, get state() { return { ...here, active, fly: !!fly, focus: focus.amount, picked, speed }; },
      async settle() { for (let n = 0; n < 1200 && (fly || (here.did && active !== here.did) || (shut(here) && here.town !== `chip/${(here.open ? stage : front)?.id}`)); n++) { if (fly) { fly.at(1, camera.position, target); zoomTo(fly.f1); fly = fly.next ? fly.next() : null; if (!fly) { shift(off.tx, off.ty); camera.lookAt(target); await land(); } } else await new Promise((r) => { setTimeout(r, 30); }); } stage?.step(1, true); focus.shadows(); for (let k = 0; k < 3; k++) { setFocus(); focus.finish(); } const n = frames, beat = () => new Promise((r) => { requestAnimationFrame(r); }); wake(); do await beat(); while (frames === n); const s = owed.at(-1); while (owed.includes(s)) { behind(); await beat(); } while (arriving()) await beat(); }, get owed() { return owed.length; }, get pending() { return !!raf; } },
  };
  return api;
}
