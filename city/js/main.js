// 半导体城 · 整城 3D 地图：五个小区放在同一个场景里
// 讲解牌用引线指着模型上的部件（ui 在这个文件里），长文放在按需打开的“资料册”；参观路线见 content/tour-data.js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { C, road, plotFrame, tree } from './kit.js';
import * as Design from './d-design.js';
import * as Fab from './d-fab.js';
import * as Equip from './d-equip.js';
import * as Materials from './d-materials.js';
import * as Packaging from './d-packaging.js';
import { getPlus, GLOSSARY, QUIZ } from './content/index.js';
import { BEATS } from './content/beats.js';
import { TOUR, CHAPTERS } from './content/tour-data.js';
import { esc, bookTabs, sourcesHTML, glossLinker, splitLead } from './detail.js';
import { photosOf } from './content/photos.js';
import { TTS, hasVoice, speak, stopSpeak, isSpeaking, onSpeakState, stationText } from './speech.js';
import { createMinimap } from './minimap.js';
import { findDynamic, mergeStatic } from './optimize.js';
import { xsec } from './xsec.js';

const MODS = [Design, Fab, Equip, Materials, Packaging];
const SHORT = { design: '设计', fab: '制造', equip: '设备', materials: '材料', packaging: '封测' };
const $ = (s) => document.querySelector(s);
const isMobile = () => innerWidth <= 760;

/* ---------- 渲染器（显示不了 3D 时转成文字版） ---------- */
const canvas = $('#scene');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  console.warn('WebGL 不可用，改为文字版', e);
}
const GL = !!renderer;
if (!GL) document.body.classList.add('nogl');
const SHADOWS = GL && !isMobile();
let labels = null;
const scene = new THREE.Scene();
const BG = 0xece7de;
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 260, 520);
if (GL) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile() ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = SHADOWS;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // 建筑不动，阴影只在需要时重算
  labels = new CSS2DRenderer();
  labels.domElement.className = 'labels';
  canvas.after(labels.domElement);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
}
// 光：比之前少一点漫射、多一点方向光，让建筑的明暗面分得开
scene.add(new THREE.HemisphereLight(0xffffff, 0xd9cfbf, 0.75));
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(60, 110, 70);
sun.castShadow = SHADOWS;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 105, bottom: -105, near: 10, far: 360 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xfff3e2, 0.35);
fill.position.set(-60, 40, -40);
scene.add(fill);

const camera = new THREE.PerspectiveCamera(isMobile() ? 50 : 40, 1, 0.3, 1600);
// 操作像看地图：按住左键（或单指）拖动 = 平移；右键 = 转向（手机用右侧按钮，双指不转，免得头晕）；滚轮（或双指捏合）= 缩放，朝鼠标所指的地方放大
const controls = GL ? new OrbitControls(camera, renderer.domElement) : null;
if (controls) {
  Object.assign(controls, {
    enableDamping: true, dampingFactor: 0.22, rotateSpeed: 0.32, zoomSpeed: 1.1, panSpeed: 1,
    minDistance: 4, maxDistance: isMobile() ? 760 : 420, maxPolarAngle: Math.PI * 0.46, screenSpacePanning: false, zoomToCursor: true,
  });
  controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
}
const target = controls ? controls.target : new THREE.Vector3();
// 平移范围：镜头看的点不跑出城外
const BOUND = { x0: -135, x1: 135, z0: -85, z1: 105 };
const _off = new THREE.Vector3();
function clampTarget() {
  const x = THREE.MathUtils.clamp(target.x, BOUND.x0, BOUND.x1), z = THREE.MathUtils.clamp(target.z, BOUND.z0, BOUND.z1);
  const y = THREE.MathUtils.clamp(target.y, 0, 12);
  _off.set(x - target.x, y - target.y, z - target.z);
  if (_off.lengthSq() > 1e-8) { target.add(_off); camera.position.add(_off); }
}
// 近裁剪面跟着镜头远近调：拉远看时地面不再一闪一闪（深度精度不够引起的“打架”）
function tuneNear() {
  const d = camera.position.distanceTo(target);
  const n = THREE.MathUtils.clamp(d * 0.02, 0.3, 4);
  if (cur || d < 130) camera.layers.enable(1); else camera.layers.disable(1);
  scene.fog.near = Math.max(260, d * 1.3); scene.fog.far = Math.max(520, d * 2.6);
  if (Math.abs(n - camera.near) > 0.05) { camera.near = n; camera.updateProjectionMatrix(); }
}

/* ---------- 城市底图：地面、主路、绿化带 ---------- */
// 地面比小区地块深一档，小区一眼就能分出来
const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.z = 10; ground.receiveShadow = true;
scene.add(ground);
// 主路从西往东：设计 → 制造 → 封测；南北支路接设备园区和材料园区
const ROADS = [[-127, 0, -115, 0], [-49, 0, -33, 0], [33, 0, 49, 0], [115, 0, 127, 0], [0, -23, 0, -40], [0, 23, 0, 31]];
const city = new THREE.Group(); scene.add(city); // 路和行道树，最后合并
for (const r of ROADS) city.add(road(...r, 7));
function roadSign(text, x, z) {
  if (!GL) return;
  const d = document.createElement('div');
  d.className = 'roadsign'; d.textContent = text;
  const o = new CSS2DObject(d); o.position.set(x, 0.5, z); scene.add(o);
}
roadSign('上游 → 中游', -41, -6.5);
roadSign('中游 → 下游', 41, -6.5);
// 绿化带：只沿主路两侧种一排，不再满地撒
for (const [x0, z0, x1, z1] of ROADS) {
  const horiz = z0 === z1, L = Math.abs(horiz ? x1 - x0 : z1 - z0);
  for (let t = 2.5; t < L - 1; t += 4.5) for (const side of [-1, 1]) {
    const x = horiz ? Math.min(x0, x1) + t : x0 + side * 6.2;
    const z = horiz ? z0 + side * 6.2 : Math.min(z0, z1) + t;
    city.add(tree(x, z, 1.15));
  }
}

/* ---------- 每站的“看点”：第 0 个是整体介绍，后面的指向具体部件 ---------- */
function beatsOf(did, s, g) {
  const list = s.parts?.length ? s.parts.map((p) => ({ ...p, d: 6.2 })) : BEATS[did]?.[s.id] || [];
  const local = (b) => b.at || (b.o && s.base ? b.o.map((v, i) => v + s.base[i]) : null) || (b.a && s.at?.[b.a]) || null;
  const vdirOf = (b) => { const v = b.dir || (b.f && s.front) || (/^(road|door)$/.test(b.a) && s.routeDir); return v ? new THREE.Vector3(...v).normalize() : s.dir; };
  const out = [{ t: s.name, x: s.lead, world: s.world, intro: true }];
  for (const b of list) {
    const p = local(b);
    if (!p) { console.warn('看点缺位置', did, s.id, b.t); continue; }
    out.push({ ...b, world: new THREE.Vector3(...p).applyMatrix4(g.matrixWorld), vdir: vdirOf(b) });
  }
  return out;
}

/* ---------- 搭五个小区 ---------- */
const D = {};
const pickables = [];
const edgeMat = new THREE.LineBasicMaterial({ color: 0x9a8262, transparent: true, opacity: 0.22 });
const edgeMin = isMobile() ? 2.6 : 1.6;
for (const mod of MODS) {
  const info = mod.info;
  const p = info.plot;
  const frame = plotFrame(p.w, p.d, info.gaps);
  frame.position.set(p.x, 0, p.z);
  scene.add(frame);
  let res;
  try { res = mod.build(); } catch (e) { console.error(info.id, e); continue; }
  const g = res.group;
  g.position.set(p.x, 0, p.z);
  scene.add(g);
  g.updateMatrixWorld(true);
  // 原页面的 2D 文字标签在整城里不用，统一去掉
  const css = []; g.traverse((o) => { if (o.isCSS2DObject) css.push(o); });
  css.forEach((o) => o.parent.remove(o));
  g.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.cityDistrict = info.id;
    if (!o.geometry) return;
    o.geometry.computeBoundingSphere?.();
    const ws = new THREE.Vector3(); o.getWorldScale(ws);
    o.userData.r = (o.geometry.boundingSphere?.radius || 0) * Math.max(ws.x, ws.y, ws.z);
    if (o.castShadow && o.userData.r < 0.18) o.castShadow = false;
  });
  frame.traverse((o) => { if (o.isMesh) o.userData.cityDistrict = info.id; });
  const stations = res.stations.map((s, i) => {
    const f = new THREE.Vector3(...s.focus).applyMatrix4(g.matrixWorld);
    const dir = new THREE.Vector3(...(s.dir || [0.3, 0.7, 1])).normalize();
    const st = { ...s, no: s.no || String(i).padStart(2, '0'), index: i, world: f, dir };
    st.beats = beatsOf(info.id, st, g);
    return st;
  });
  // 小区名牌：小一号，放在小区边缘（不压建筑）
  let signEl = null, signObj = null, pills = [], marks = [];
  if (GL) {
    signEl = document.createElement('div');
    signEl.className = 'dsign';
    signEl.innerHTML = isMobile() ? esc(SHORT[info.id]) : `<i>${esc(info.tier)}</i>${esc(info.name)}`;
    signEl.addEventListener('pointerdown', (e) => e.stopPropagation());
    signEl.addEventListener('click', (e) => { e.stopPropagation(); go(info.id, 0); });
    signObj = new CSS2DObject(signEl);
    const south = info.id === 'materials';
    if (isMobile()) signObj.position.set(p.x - p.w / 2 - 4, 1.2, p.z); // 竖屏时镜头从东往西看，西边在上
    else signObj.position.set(p.x, 1.2, p.z + (south ? p.d / 2 + 3 : -p.d / 2 - 3));
    scene.add(signObj);
    pills = stations.map((s) => {
      if (s.index === 0) return null;
      const d = document.createElement('div');
      d.className = 'pill';
      d.innerHTML = `<i>${esc(s.no)}</i>${esc(s.name)}`;
      d.addEventListener('pointerdown', (e) => e.stopPropagation());
      d.addEventListener('click', (e) => { e.stopPropagation(); go(info.id, s.index); });
      const o = new CSS2DObject(d);
      o.position.copy(s.world).add(new THREE.Vector3(0, 1.8, 0));
      o.visible = false;
      scene.add(o);
      return { o, d, si: s.index };
    }).filter(Boolean);
    // 不是讲解站、但值得标出来的地方（比如设备园区入口的晶圆盒仓库）
    marks = (res.marks || []).map((m) => {
      const d = document.createElement('div');
      d.className = 'pill mark';
      d.textContent = m.text;
      d.addEventListener('pointerdown', (e) => e.stopPropagation());
      d.addEventListener('click', (e) => { e.stopPropagation(); go(info.id, m.station ? Math.max(0, stations.findIndex((x) => x.id === m.station)) : 0); });
      const o = new CSS2DObject(d);
      o.position.copy(new THREE.Vector3(...m.pos).applyMatrix4(g.matrixWorld));
      o.visible = false;
      scene.add(o);
      return { o, d };
    });
  }
  D[info.id] = { info, group: g, stations, update: res.update, setActive: res.setActive, moving: res.moving, showWafer: res.showWafer, frame, sources: res.sources || [], signEl, signObj, pills, marks };
}
const ORDER = ['design', 'fab', 'equip', 'materials', 'packaging'].filter((id) => D[id]);

const ORDER_OK = ORDER.length === MODS.length;
if (!ORDER_OK) console.warn('有小区没有搭好');

const mini = createMinimap($('#mini'), { D, ORDER, ROADS, SHORT, isMobile, state: () => ({ cur, idx }), go: (id, i) => go(id, i) });

/* ---------- 合并静态模型（小地图已经量完建筑轮廓） ---------- */
if (GL) {
  const edge = { material: edgeMat, test: (o) => !o.isInstancedMesh && o.userData.r > edgeMin && o.geometry.attributes?.position?.count < 3000 };
  for (const id of ORDER) {
    const d = D[id], dyn = findDynamic(d.group, { ...d, stationIds: d.stations.map((s) => s.id) });
    pickables.push(...mergeStatic(d.group, dyn, edge), ...mergeStatic(d.frame));
  }
  mergeStatic(city);
  // 会动的小零件没法合并。远看全城时它们不到一个像素，放到第 1 层，走近了才画
  const ws = new THREE.Vector3();
  for (const id of ORDER) D[id].group.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (o.isInstancedMesh ? true : o.geometry.boundingSphere.radius * o.getWorldScale(ws).x < 1.1) o.layers.set(1);
  });
}
const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const refreshShadow = () => { if (GL) renderer.shadowMap.needsUpdate = true; };

/* ---------- 镜头 ---------- */
let busy = 0; // 最近一次操作的时间：操作时满帧，静止时降帧省电
const poke = () => { busy = performance.now(); };
let cur = null, idx = 0, beat = 0;      // 哪个小区、哪一站、哪处看点
let tour = null;                        // 参观到第几步；null = 自己逛
let expanded = !GL, auto = false;       // 资料册是否打开；是否自动讲解
let lastDraw = 0;
let fly = null, areaAspect = innerWidth / innerHeight;
const UP = new THREE.Vector3(0, 1, 0);
// 镜头怎么走：离得近、朝向差不多，就平稳推过去；离得远或要转向，就淡入淡出直接切换。
// 不做长距离飞行和绕圈，那样容易头晕。
const veil = document.createElement('canvas'); veil.className = 'veil'; veil.setAttribute('aria-hidden', 'true');
if (GL) labels.domElement.after(veil);
function dissolve() {
  if (!GL || !lastDraw) return;
  renderer.render(scene, camera); // 同一帧里截下旧画面，盖在上面再慢慢变透明
  const src = renderer.domElement, k = Math.min(1, 1100 / src.width);
  veil.width = src.width * k; veil.height = src.height * k; veil.getContext('2d').drawImage(src, 0, 0, veil.width, veil.height);
  Object.assign(veil.style, { left: src.style.left, top: src.style.top, width: src.style.width, height: src.style.height, transition: 'none', opacity: 1 });
  void veil.offsetWidth; veil.style.transition = 'opacity .45s ease'; veil.style.opacity = 0;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function flyTo(pos, tgt, dur = 1.1) {
  const turn = _a.copy(camera.position).sub(target).angleTo(_b.copy(pos).sub(tgt)), far = target.distanceTo(tgt), size = _b.length();
  if (turn > 0.14 || far > Math.max(6, size * 0.9)) {
    dissolve(); fly = null; camera.position.copy(pos); target.copy(tgt); off.x = off.tx; off.y = off.ty; applyOffset(camera, off.x, off.y); cx = cy = null; poke();
    return;
  }
  fly = { p0: camera.position.clone(), t0: target.clone(), p1: pos.clone(), t1: tgt.clone(), start: performance.now(), dur: dur * 1000 };
}
function viewOf(s, b) {
  const asp = Math.max(0.4, areaAspect), dir = b.vdir || s.dir;
  let dist = b.d || s.dist, tgt = b.world;
  if (b.intro && s.index === 0) {
    const p = D[cur].info.plot, vf = THREE.MathUtils.degToRad(camera.fov) / 2, hf = Math.atan(Math.tan(vf) * asp);
    dist = Math.max((p.w * 0.58) / Math.tan(hf), (p.d * 0.56 * Math.abs(dir.y) + 4) / Math.tan(vf), 24);
  } else dist *= Math.min(isMobile() ? 1.7 : 2.1, Math.max(1, 1.5 / asp));
  return { pos: tgt.clone().addScaledVector(dir, dist), tgt };
}
// 参观时的镜头：设备站看整台机器、稍微偏向正在讲的部件；其他站直接用看点的镜头
function tourView(T, s) {
  const b = beatFor(T, s);
  if (T.view || (T.d === 'equip')) {
    const v = viewOf(s, { world: s.world.clone().lerp(b.world, T.view ? 0 : 0.45), vdir: s.dir, d: s.dist * (T.view ? 1 : 0.82) });
    return v;
  }
  return viewOf(s, b);
}
const beatFor = (T, s) => (typeof T.at === 'string' ? s.beats.find((b) => b.id === T.at) : s.beats[T.at + 1]) || s.beats[0];
// 全城视角：按屏幕比例算距离，保证五个小区和名牌都在画面里
function cityView() {
  const m = isMobile(), dir = m ? new THREE.Vector3(0.68, 0.73, 0).normalize() : new THREE.Vector3(0, 0.72, 0.7).normalize();
  const tgt = m ? new THREE.Vector3(4, 0, 12) : new THREE.Vector3(0, 0, 14);
  const cam = camera.clone(); cam.clearViewOffset(); cam.aspect = innerWidth / innerHeight; cam.near = 1; cam.updateProjectionMatrix();
  const pts = [];
  for (const id of ORDER) { const p = D[id].info.plot; for (const a of [-1, 1]) for (const b of [-1, 1]) pts.push(new THREE.Vector3(p.x + (a * p.w) / 2, 0, p.z + (b * p.d) / 2)); }
  const v = new THREE.Vector3(), top = 1 - (m ? 240 : 200) / innerHeight, bot = -1 + (m ? 400 : 270) / innerHeight, side = 1 - (m ? 36 : 60) / innerWidth;
  let lo = 60, hi = 900, shift = 0;
  for (let i = 0; i < 26; i++) {
    const d = (lo + hi) / 2; cam.position.copy(tgt).addScaledVector(dir, d); cam.lookAt(tgt); cam.updateMatrixWorld();
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const p of pts) { v.copy(p).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    if (x1 - x0 < side * 2 && y1 - y0 < top - bot) { hi = d; shift = [(x0 + x1) / 2, (y0 + y1) / 2 - (top + bot) / 2]; } else lo = d;
  }
  return { pos: tgt.clone().addScaledVector(dir, hi), tgt, off: [((shift[0] || 0) * innerWidth) / 2, (-(shift[1] || 0) * innerHeight) / 2] };
}

/* ---------- 画面偏移：给讲解牌让出位置 ---------- */
const off = { x: 0, y: 0, tx: 0, ty: 0 };
let W = innerWidth, H = innerHeight, ox = 0; // 画布宽高、左边让给资料册的宽度
function wantOffset() {
  if (!GL) return;
  if (!cur) { const v = cityView(); [off.tx, off.ty] = v.off; } else if (expanded) { off.tx = off.ty = 0; } else if (isMobile()) { off.tx = 0; off.ty = Math.round((card.offsetHeight + rail.offsetHeight - 50) / 2); } else { off.tx = Math.round((card.offsetWidth + 70) / 2); off.ty = 10; }
}
const applyOffset = (cam, x, y) => { cam.setViewOffset(W, H, x, y, W, H); };

/* ---------- 讲解牌 ---------- */
const card = $('#call'), rail = $('#rail'), menu = $('#menu'), lead = $('#lead');
const dots = [];   // 模型上的数字圆点
let anchorW = null; // 引线指向的位置（世界坐标）
function setDots(s) {
  for (const d of dots.splice(0)) { scene.remove(d.o); d.el.remove(); }
  if (!GL || !s) return;
  s.beats.forEach((b, i) => {
    if (!i) return;
    const el = document.createElement('button');
    el.className = 'spot'; el.textContent = i; el.title = b.t; el.setAttribute('aria-label', `看点 ${i}：${b.t}`);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => { e.stopPropagation(); showBeat(i); });
    const o = new CSS2DObject(el); o.position.copy(b.world); scene.add(o); dots.push({ o, el, i });
  });
}
const station = () => (cur ? D[cur].stations[idx] : null);
const stepOf = (d, s) => TOUR.findIndex((T) => T.d === d && T.s === s);
const drawing = (i) => (i < 0 ? '' : xsec(TOUR[i].from === undefined ? TOUR[i - 1]?.st : TOUR[i].from, TOUR[i].st));
let media = 'pic'; // 讲解牌里看“变化图”还是“实物照片”
const TAB_ASK = { learn: '怎么工作', num: '关键数字', co: '谁在做', inv: '投资怎么看', quiz: '小测验' };
function renderCard() {
  const s = station();
  card.hidden = !s || !GL; lead.style.display = card.hidden ? 'none' : '';
  if (!s) { anchorW = null; return; }
  const hl = glossLinker(cur), b = s.beats[beat], T = tour != null ? TOUR[tour] : null, n = s.beats.length - 1;
  const inTour = T && beat === 0;
  const main = inTour ? { t: T.t, x: T.x } : b;
  anchorW = inTour ? beatFor(T, s).world : b.world;
  const k = T ? tour : beat === 0 ? stepOf(cur, s.id) : -1;
  const pic = inTour || (!T && beat === 0 && (cur === 'equip' || cur === 'packaging')) ? drawing(k) : '';
  const shots = photosOf(cur, s.id, inTour ? s.beats.indexOf(beatFor(T, s)) : beat);
  const showPhoto = shots.length && (!pic || media === 'photo');
  const ph = shots[0];
  const photo = showPhoto ? `<button class="c-photo" data-a="photo" aria-label="放大照片：${esc(ph.cap)}"><img src="${esc(ph.src)}" alt="${esc(ph.cap)}" loading="eager"><span>${esc(ph.cap)}</span></button>` : '';
  const sw = pic && shots.length ? `<div class="c-sw" role="group" aria-label="切换图片"><button data-m="pic" class="${showPhoto ? '' : 'on'}">晶圆变化</button><button data-m="photo" class="${showPhoto ? 'on' : ''}">实物照片</button></div>` : '';
  const figs = !T && beat === 0 && !pic && !shots.length ? (getPlus(cur, s.id)?.figures || []).slice(0, 2) : [];
  const where = T ? `${CHAPTERS[T.ch]} ${tour + 1}/${TOUR.length}` : n ? (beat ? `看点 ${beat}/${n}` : `${n} 处看点`) : '';
  const nextName = nextStation(), [first, rest] = splitLead(main.x);
  const same = card.dataset.key === `${cur}/${s.id}/${beat}/${tour}`; card.dataset.key = `${cur}/${s.id}/${beat}/${tour}`;
  const tabs = bookTabs(D[cur], s).map((t) => t.id);
  card.innerHTML = `
    <div class="c-top"><span class="c-no">${beat || T ? esc(s.name) : esc(s.tag || D[cur].info.name)}</span><span class="c-where">${esc(where)}</span>
      ${TTS ? '<button class="c-ico say" data-a="say" aria-label="朗读" title="朗读"></button>' : ''}<button class="c-ico" data-a="fold" aria-label="收起或展开讲解牌" title="收起 / 展开">–</button></div>
    <div class="c-body${same ? '' : ' in'}">
      <h2>${beat && !inTour ? `<i>${beat}</i>` : ''}${esc(main.t)}</h2>
      ${sw}${showPhoto ? photo : pic}
      <p class="key">${hl(first)}</p>
      ${rest ? `<p>${hl(rest)}</p>` : ''}
      ${main.more ? `<p class="more">${hl(main.more)}</p>` : ''}
      ${figs.length ? `<div class="c-figs">${figs.map((f) => `<div><b>${esc(f.value)}</b><span>${esc(f.label)} · ${esc(f.year)}</span></div>`).join('')}</div>` : ''}
      <div class="c-ask"><span>想深入</span>${tabs.map((t) => `<button data-tab="${t}">${TAB_ASK[t]}</button>`).join('')}</div>
    </div>
    <div class="c-foot">
      <button class="c-btn" data-a="prev" aria-label="上一处">‹</button>
      ${n ? `<span class="c-dots">${s.beats.map((x, i) => `<button data-b="${i}" class="${i === beat ? 'on' : ''}" title="${esc(x.t)}" aria-label="${esc(x.t)}">${i || '●'}</button>`).join('')}</span>` : '<span class="c-dots"></span>'}
      <button class="c-btn primary" data-a="next">${T ? (tour + 1 < TOUR.length ? '下一步 ›' : '走完了 ›') : beat < n ? '下一处 ›' : esc(nextName) + ' ›'}</button>
    </div>`;
  for (const d of dots) d.el.classList.toggle('on', inTour ? s.beats[d.i] === beatFor(T, s) : d.i === beat);
  paintSay(isSpeaking());
}
function nextStation() {
  const d = D[cur];
  if (idx + 1 < d.stations.length) return `下一站 ${d.stations[idx + 1].name.replace('芯片品类街 · ', '')}`;
  const n = ORDER.indexOf(cur) + 1; return n < ORDER.length ? `去${D[ORDER[n]].info.name}`.slice(0, 12) : '回到全城';
}
card.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.b) return showBeat(+b.dataset.b);
  if (b.dataset.m) { media = b.dataset.m; renderCard(); return; }
  if (b.dataset.tab) { tab = b.dataset.tab; renderBook(); return setExpanded(true); }
  const a = b.dataset.a;
  if (a === 'next') advance(1); else if (a === 'prev') advance(-1);
  else if (a === 'photo') openPhoto(photosOf(cur, station().id, tour != null && !beat ? station().beats.indexOf(beatFor(TOUR[tour], station())) : beat));
  else if (a === 'fold') { b.textContent = card.classList.toggle('fold') ? '+' : '–'; wantOffset(); }
  else if (a === 'say') { if (isSpeaking()) { setAuto(false); stopSpeak(); } else sayCard(); }
});
function cardText() {
  const s = station(); if (!s) return '';
  const T = tour != null && beat === 0 ? TOUR[tour] : s.beats[beat];
  return `${T.t}。${T.x}${T.more || ''}`;
}
const sayCard = (done) => speak(cardText(), done);
function paintSay(v) {
  for (const b of [card.querySelector('[data-a="say"]'), $('#pSpeak')]) if (b) { b.textContent = v ? '■' : '▶'; b.classList.toggle('on', v); b.title = v ? '停止朗读' : '朗读'; b.setAttribute('aria-label', b.title); }
}
/* ---------- 照片放大看 ---------- */
function openPhoto(list, i = 0) {
  if (!list?.length) return;
  const box = $('#photo'), p = list[i];
  box.innerHTML = `<figure><img src="${esc(p.src)}" alt="${esc(p.cap)}"><figcaption><b>${esc(p.cap)}</b>${p.note ? `<p>${esc(p.note)}</p>` : ''}<small>摄影：${esc(p.by)} · ${esc(p.lic)} · <a href="${esc(p.page)}" target="_blank" rel="noopener">维基共享资源原图</a></small></figcaption>
    ${list.length > 1 ? `<div class="ph-nav">${list.map((q, k) => `<button data-k="${k}" class="${k === i ? 'on' : ''}" aria-label="${esc(q.cap)}"><img src="${esc(q.src)}" alt=""></button>`).join('')}</div>` : ''}<button class="ph-x" aria-label="关闭">×</button></figure>`;
  box.hidden = false; box.onclick = (e) => { const k = e.target.closest('[data-k]'); if (k) openPhoto(list, +k.dataset.k); else if (!e.target.closest('figure') || e.target.closest('.ph-x')) box.hidden = true; };
}
/* ---------- 资料册：分页看，不用一口气读完 ---------- */
let tab = 'learn';
function renderBook() {
  const s = station(); if (!s) return;
  const d = D[cur], tabs = bookTabs(d, s), on = tabs.find((t) => t.id === tab) || tabs[0];
  $('#pDistrict').textContent = d.info.name; $('#pNo').textContent = s.no; $('#pName').textContent = s.name;
  $('#pTabs').innerHTML = GL ? tabs.map((t) => `<button role="tab" data-tab="${t.id}" aria-selected="${t === on}" class="${t === on ? 'on' : ''}">${t.name}</button>`).join('') : '';
  const ph = photosOf(cur, s.id);
  const pics = ph.length ? `<div class="b-ph">${ph.map((p, i) => `<button data-p="${i}"><img src="${esc(p.src)}" alt="${esc(p.cap)}" loading="lazy"><span>${esc(p.cap)}</span></button>`).join('')}</div>` : '';
  $('#pBody').innerHTML = GL ? (on?.id === 'learn' ? pics : '') + (on?.html || '') + sourcesHTML(d, s)
    : `<div class="nogl-note">这台设备显示不了 3D 画面，这里是文字版，内容一样。也可以看 <a href="cards.html">小区目录</a>。</div>${pics}${tabs.map((t) => `<h3 class="b-h">${t.name}</h3>${t.html}`).join('')}${sourcesHTML(d, s)}`;
  $('#pBody').scrollTop = 0;
}
$('#pTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; renderBook(); } });
$('#pBody').addEventListener('click', (e) => {
  const p = e.target.closest('[data-p]'); if (p) return openPhoto(photosOf(cur, station().id), +p.dataset.p);
  const m = e.target.closest('.b-more'); if (m) m.closest('.it').classList.add('open');
});
onSpeakState(paintSay);

// 引线和讲解牌的位置：电脑上牌子浮在部件旁边，跟着模型走；手机上牌子在下方，引线往上指
const _v = new THREE.Vector3(), _cam = camera.clone();
let cx = null, cy = null;
function placeCard(dt) {
  if (card.hidden || !anchorW || expanded) { lead.style.display = 'none'; return; }
  // 飞行途中按“到达后”的位置摆，牌子不会跟着乱跑
  if (fly) { _cam.copy(camera, false); _cam.position.copy(fly.p1); _cam.up.copy(UP); _cam.lookAt(fly.t1); applyOffset(_cam, off.tx, off.ty); _cam.updateMatrixWorld(); }
  _v.copy(anchorW).project(fly ? _cam : camera);
  const behind = _v.z > 1, ax = ((_v.x + 1) / 2) * W, ay = ((1 - _v.y) / 2) * H;
  const inside = !behind && ax > -20 && ax < W + 20 && ay > -20 && ay < H + 20;
  let x1, y1;
  if (isMobile()) { card.style.transform = ''; const r = card.getBoundingClientRect(); x1 = Math.max(r.left + 24, Math.min(ax, r.right - 24)); y1 = r.top; } else {
    const cw = card.offsetWidth, ch = card.offsetHeight, gap = Math.min(430, W * 0.32);
    const right = ax < W * 0.7;
    const tx = Math.max(12, Math.min(right ? ax + gap : ax - 150 - cw, W - cw - 64)), ty = Math.max(62, Math.min(ay - ch * 0.42, H - ch - rail.offsetHeight - 26));
    const k = cx == null ? 1 : 1 - Math.exp(-dt * 10); cx = cx == null ? tx : cx + (tx - cx) * k; cy = cy == null ? ty : cy + (ty - cy) * k;
    card.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
    x1 = cx > ax ? cx : cx + cw; y1 = cy + 58;
  }
  lead.style.display = inside && !(idx === 0 && beat === 0) ? '' : 'none'; // 总览讲的是整个小区，不指具体部件
  lead.style.opacity = fly ? 0 : 1;
  if (inside) {
    const bend = isMobile() ? `M${ax} ${ay}L${x1} ${y1}` : `M${ax} ${ay}L${ax + (x1 - ax) * 0.45} ${y1}L${x1} ${y1}`;
    lead.querySelector('path').setAttribute('d', bend);
    const c = lead.querySelector('circle'); c.setAttribute('cx', ax); c.setAttribute('cy', ay);
  }
}

/* ---------- 底部导轨：全城 = 入口；自己逛 = 本小区站点；参观 = 章节进度 ---------- */
const savedStep = () => { const n = +localStorage.getItem('sc-tour'); return n > 0 && n < TOUR.length ? n : 0; };
function renderRail() {
  rail.className = tour != null ? 'rail tour' : cur ? 'rail' : 'rail home';
  if (!cur) {
    const k = savedStep();
    rail.innerHTML = `<div class="r-home"><div><b>一颗芯片是怎么来的？</b><span>跟着它走一遍：画图纸、做晶圆、切开、包好、出厂。每一步都能看到它变成了什么样。</span></div>
      <div class="r-btns"><button class="c-btn primary" data-t="${k}">${k ? `接着上次，第 ${k + 1} 步 ›` : '开始参观 ›'}</button>${k ? '<button class="c-btn" data-t="0">从头开始</button>' : ''}</div></div>
      <div class="r-tip">也可以点任意小区自己逛</div>`;
    return;
  }
  const autoBtn = `<button class="r-auto${auto ? ' on' : ''}" data-r="auto" aria-pressed="${auto}">${auto ? '❚❚ 暂停' : '▶ 自动讲解'}</button>`;
  if (tour != null) {
    rail.innerHTML = `${autoBtn}<div class="r-ch">${CHAPTERS.map((c, ci) => {
      const steps = TOUR.map((T, i) => [T, i]).filter(([T]) => T.ch === ci);
      return `<div class="r-c${TOUR[tour].ch === ci ? ' on' : ''}" style="flex-grow:${steps.length}"><span>${c}</span><div>${steps.map(([T, i]) => `<button data-t="${i}" class="${i < tour ? 'done' : i === tour ? 'on' : ''}" title="${esc(T.t)}" aria-label="第 ${i + 1} 步：${esc(T.t)}"></button>`).join('')}</div></div>`;
    }).join('')}</div><button class="r-exit" data-r="exit">退出参观</button>`;
  } else {
    rail.innerHTML = `${autoBtn}<div class="r-st">${D[cur].stations.map((s, i) => `<button data-i="${i}" class="${i === idx ? 'on' : ''}"><i>${esc(s.no)}</i>${esc(i ? s.name.replace('芯片品类街 · ', '') : '总览')}</button>`).join('')}</div>`;
    const on = rail.querySelector('.r-st .on'), box = rail.querySelector('.r-st');
    if (on) box.scrollLeft = on.offsetLeft - box.clientWidth / 2 + on.offsetWidth / 2;
  }
}
rail.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.t != null) goTour(+b.dataset.t);
  else if (b.dataset.i != null) go(cur, +b.dataset.i);
  else if (b.dataset.r === 'auto') setAuto(!auto);
  else if (b.dataset.r === 'exit') { setAuto(false); tour = null; go(cur, idx); }
});

/* ---------- 自动讲解：念完（没有语音就按字数等）自动往下走 ---------- */
let autoTimer = 0;
function setAuto(v) { auto = v; clearTimeout(autoTimer); if (!v) stopSpeak(); renderRail(); if (v) runAuto(); }
function runAuto() {
  clearTimeout(autoTimer);
  if (!auto || !cur) return;
  const next = () => { autoTimer = setTimeout(() => { if (auto) advance(1); }, 900); };
  if (hasVoice()) autoTimer = setTimeout(() => sayCard(next), 1300);
  else autoTimer = setTimeout(next, 3000 + cardText().length * 190);
}

/* ---------- 切换 ---------- */
function renderNav() {
  $('#dnav').innerHTML = `<button class="dn home${cur ? '' : ' on'}" data-d="">全城</button>` + ORDER.map((id) => {
    const i = D[id].info;
    return `<button class="dn${cur === id ? ' on' : ''}" data-d="${id}"><small>${esc(i.tier)}</small>${SHORT[id]}</button>`;
  }).join('');
  $('#dnav .on')?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
}
$('#dnav').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) go(b.dataset.d || null, 0); });

function render() {
  document.body.classList.toggle('in-district', !!cur);
  document.body.classList.toggle('in-tour', tour != null);
  renderNav(); renderBack(); mini.render(); renderRail(); renderCard();
  const s = station();
  for (const id of ORDER) {
    const d = D[id];
    if (d.signEl) { d.signEl.classList.toggle('dim', !!cur && cur !== id); d.signObj.visible = !cur || cur !== id; }
    d.pills.forEach((p) => { p.o.visible = cur === id && tour == null && idx !== p.si; });
    d.marks.forEach((m) => { m.o.visible = cur === id && tour == null; });
    if (d.setActive) try { d.setActive(cur === id ? s.id : null); } catch (e) { console.error(e); }
    d.showWafer?.(cur === id && tour != null ? TOUR[tour].st : null, true);
  }
  if (!s) { if (!GL) renderCityText(); wantOffset(); return; }
  renderBook();
  wantOffset();
}
function renderCityText() {
  // 文字版首页：五个小区的入口
  $('#pDistrict').textContent = '全城'; $('#pNo').textContent = ''; $('#pName').textContent = '半导体城';
  $('#pPrev').textContent = '‹'; $('#pNext').textContent = '从芯片设计开始 ›';
  $('#pBody').innerHTML = `<div class="nogl-note">这台设备显示不了 3D 画面，这里是文字版，内容一样。</div><p class="lead">半导体产业链从西往东：芯片设计（上游）→ 晶圆制造（中游）→ 封装测试（下游）；设备园区和材料园区在晶圆厂两侧，给它供机器和原料。点上面的五个按钮进入各小区。</p>`
    + ORDER.map((id) => { const i = D[id].info; return `<div class="item" style="cursor:pointer" data-go="${id}"><div class="k">${esc(i.tier)} · ${esc(i.name)}</div><div class="v">${esc(i.tagline)}（${D[id].stations.length - 1} 站）</div></div>`; }).join('');
}
$('#pBody').addEventListener('click', (e) => { const t = e.target.closest('[data-go]'); if (t) go(t.dataset.go, 0); });

/* ---------- 返回：看点 → 本站 → 小区总览 → 全城 ---------- */
// 往里走会记一条浏览记录，所以浏览器后退、手机侧滑也能退回上一层
const levelOf = (h) => (!h ? 0 : /^tour/.test(h) || !/\//.test(h) || /\/(overview|gate)$/.test(h) ? 1 : 2);
function setHash(h) {
  const old = location.hash.slice(1); if (old === h) return;
  const deeper = levelOf(h) > levelOf(old);
  history[deeper ? 'pushState' : 'replaceState'](deeper ? { from: old } : null, '', h ? '#' + h : location.pathname + location.search);
}
function backTo() { // 返回按钮上写的是“回哪里”
  if (!cur) return null;
  if (expanded && GL) return '关闭资料';
  if (tour != null) return beat ? '回到这一步' : '回到全城';
  if (beat) return station().index ? station().name : '小区总览';
  return idx ? `${D[cur].info.name}` : '回到全城';
}
function goBack() {
  if (!cur) return;
  if (expanded && GL) return setExpanded(false);
  if (beat) return showBeat(0);
  setAuto(false);
  if (tour != null || !idx) return go(null);
  go(cur, 0);
}
function renderBack() {
  const t = backTo(), b = $('#back'); b.hidden = !t; $('.brand').hidden = !!t;
  if (t) { b.querySelector('span').textContent = t; b.setAttribute('aria-label', '返回：' + t); }
}
$('#back').addEventListener('click', () => goBack());
function frameNow(dur) {
  const s = station(); resize(); wantOffset();
  if (!GL) return;
  if (!s) { const v = cityView(); flyTo(v.pos, v.tgt, dur ?? 1.3); return; }
  const v = tour != null && beat === 0 ? tourView(TOUR[tour], s) : viewOf(s, s.beats[beat]);
  flyTo(v.pos, v.tgt, dur ?? (tour != null ? 1.9 : 1.2));
}
function enter(id, i, t, b = 0) {
  stopSpeak(); clearTimeout(autoTimer); menu.hidden = true; $('#hint')?.classList.add('gone');
  const same = cur === id && idx === i;
  cur = id; idx = i; tour = t; beat = b;
  if (!same || !dots.length) setDots(station());
  card.classList.remove('fold');
  if (isMobile()) mini.close();
  render(); frameNow(); runAuto();
}
// 自己逛：进某个小区的某一站
function go(id, i = 0) {
  if (!id) { auto = false; if (GL) expanded = false; document.body.classList.toggle('expanded', expanded); enter(null, 0, null); setHash(''); return; }
  const d = D[id]; if (!d) return;
  i = Math.max(0, Math.min(i, d.stations.length - 1));
  enter(id, i, null); setHash(`${id}/${d.stations[i].id}`);
}
// 参观：走到第 n 步
function goTour(n) {
  n = Math.max(0, Math.min(n, TOUR.length - 1));
  const T = TOUR[n], i = D[T.d]?.stations.findIndex((s) => s.id === T.s) ?? -1;
  if (i < 0) { console.warn('参观路线缺站', T.d, T.s); return; }
  localStorage.setItem('sc-tour', n);
  enter(T.d, i, n); setHash('tour/' + (n + 1));
}
function showBeat(i) {
  if (!cur) return;
  stopSpeak(); clearTimeout(autoTimer);
  beat = i; card.classList.remove('fold'); renderCard(); renderBack(); frameNow(1); runAuto();
}
function advance(k) {
  if (!cur) { if (k > 0) goTour(savedStep()); return; }
  if (tour != null) {
    if (beat && k < 0) return showBeat(0);
    if (tour + k >= TOUR.length) { localStorage.removeItem('sc-tour'); return go(null); }
    return tour + k < 0 ? go(null) : goTour(tour + k);
  }
  const d = D[cur], n = station().beats.length;
  if (!expanded && beat + k >= 0 && beat + k < n) return showBeat(beat + k);
  const i = idx + k;
  if (i >= d.stations.length) { const m = ORDER.indexOf(cur) + 1; return m < ORDER.length ? go(ORDER[m], 0) : go(null); }
  if (i < 0) { const m = ORDER.indexOf(cur) - 1; return m >= 0 ? go(ORDER[m], D[ORDER[m]].stations.length - 1) : go(null); }
  go(cur, i);
}
function setExpanded(v) {
  expanded = v || !GL; document.body.classList.toggle('expanded', expanded);
  if (v) setAuto(false);
  renderBack();
  if (GL) frameNow(0.6);
}
$('#pClose').addEventListener('click', () => setExpanded(false)); $('#pClose').hidden = !GL;
$('#pPrev').addEventListener('click', () => advance(-1));
$('#pNext').addEventListener('click', () => advance(1));
$('#pSpeak').hidden = !TTS;
$('#pSpeak').addEventListener('click', () => { if (isSpeaking()) stopSpeak(); else if (cur) speak(stationText(cur, station())); });
$('.brand').addEventListener('click', () => go(null));
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea')) return;
  if (e.key === 'ArrowRight') advance(1);
  else if (e.key === 'ArrowLeft') advance(-1);
  else if (e.key === 'Escape') { if (!$('#photo').hidden) $('#photo').hidden = true; else if (!gloss.hidden) gloss.hidden = true; else if (!menu.hidden) menu.hidden = true; else goBack(); }
  else if (e.key === '+' || e.key === '=') zoomBy(0.7);
  else if (e.key === '-' || e.key === '_') zoomBy(1 / 0.7);
});

/* ---------- 小测验、术语解释、名词表 ---------- */
// 小测验作答
$('#pBody').addEventListener('click', (e) => {
  const b = e.target.closest('.qz button'); if (!b || !cur) return;
  const box = b.closest('.qz'); const q = QUIZ[cur][+box.dataset.q]; const oi = +b.dataset.o;
  box.querySelectorAll('button').forEach((x, i) => { x.disabled = true; x.classList.toggle('right', i === q.answer); x.classList.toggle('wrong', i === oi && oi !== q.answer); });
  const ex = box.querySelector('.qe'); ex.hidden = false; ex.textContent = (oi === q.answer ? '答对了。' : '再想想：正确答案是“' + q.options[q.answer] + '”。') + q.explain;
});
// 点术语：小气泡解释
const tip = $('#tip');
document.addEventListener('click', (e) => {
  const t = e.target.closest('.term');
  if (!t) { if (!e.target.closest('#tip')) tip.hidden = true; return; }
  const g = GLOSSARY[+t.dataset.g]; if (!g) return;
  tip.innerHTML = `<b>${esc(g.term)}</b>${g.aka && g.aka.length ? `<i>也叫：${esc(g.aka.join('、'))}</i>` : ''}<p>${esc(g.plain)}</p><button class="p-link" id="tipAll">看全部名词 ›</button>`;
  tip.hidden = false;
  const r = t.getBoundingClientRect(), tw = Math.min(300, innerWidth - 20);
  tip.style.width = tw + 'px';
  tip.style.left = Math.max(10, Math.min(r.left, innerWidth - tw - 10)) + 'px';
  const below = r.bottom + 8, th = tip.offsetHeight;
  tip.style.top = (below + th > innerHeight - 10 ? Math.max(10, r.top - th - 8) : below) + 'px';
});
tip.addEventListener('click', (e) => { if (e.target.id === 'tipAll') { tip.hidden = true; openGloss(); } });
// 总名词表
const gloss = $('#gloss');
const DNAME = { all: '通用', design: '芯片设计', fab: '晶圆制造', equip: '半导体设备', materials: '半导体材料', packaging: '封装测试' };
function renderGloss(q = '') {
  const order = ['all', ...(cur ? [cur] : []), ...['design', 'fab', 'equip', 'materials', 'packaging'].filter((x) => x !== cur)];
  const ql = q.trim().toLowerCase();
  const hit = (g) => !ql || [g.term, ...(g.aka || []), g.plain].join(' ').toLowerCase().includes(ql);
  $('#glossList').innerHTML = order.map((d) => {
    const list = GLOSSARY.filter((g) => g.d === d && hit(g));
    return list.length ? `<div class="gh">${DNAME[d] || d}</div>` + list.map((g) => `<div class="gi"><b>${esc(g.term)}</b>${g.aka && g.aka.length ? `<i>${esc(g.aka.join('、'))}</i>` : ''}<p>${esc(g.plain)}</p></div>`).join('') : '';
  }).join('') || '<p class="empty">没有找到这个词。</p>';
}
function openGloss() { renderGloss($('#glossQ').value); gloss.hidden = false; $('#glossQ').focus({ preventScroll: true }); }
$('#glossQ').addEventListener('input', (e) => renderGloss(e.target.value));
$('#glossClose').addEventListener('click', () => { gloss.hidden = true; });
gloss.addEventListener('click', (e) => { if (e.target === gloss) gloss.hidden = true; });
$('#pGloss').addEventListener('click', openGloss);

// 站点目录：当前小区放最前
$('#pList').addEventListener('click', (e) => {
  e.stopPropagation();
  if (!menu.hidden) { menu.hidden = true; return; }
  const ids = cur ? [cur, ...ORDER.filter((x) => x !== cur)] : ORDER;
  menu.innerHTML = ids.map((id) => {
    const d = D[id];
    return `<div class="gh">${esc(d.info.tier)} · ${esc(d.info.name)}</div>${d.stations.map((s) => `<button data-d="${id}" data-i="${s.index}"${cur === id && idx === s.index ? ' class="on"' : ''}><i>${esc(s.no)}</i>${esc(s.name)}</button>`).join('')}`;
  }).join('');
  menu.hidden = false;
});
menu.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) go(b.dataset.d, +b.dataset.i); });
document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('#menu,#pList')) menu.hidden = true; });

/* ---------- 点模型 ---------- */
if (GL) {
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), el = renderer.domElement;
  ray.layers.enable(1);
  let down = null;
  const grab = () => { if (fly) { fly = null; [off.x, off.y] = [off.tx, off.ty]; } poke(); };
  el.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; grab(); });
  el.addEventListener('pointermove', (e) => { if (e.buttons) poke(); });
  el.addEventListener('wheel', grab, { passive: true });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = el.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(pickables, false).find((h) => shown(h.object));
    const { cityDistrict: did, cityStation: sid } = hit?.object.userData || {};
    if (!did) return goBack(); // 点空白 = 退回上一层
    const i = D[did].stations.findIndex((x) => x.id === sid);
    // 从全城点进去先看总览；已经在小区里就直接到那一站；点到当前站的机器，跳到最近的看点
    if (!cur) return go(did, 0);
    if (cur === did && i === idx) {
      const near = station().beats.slice(1).map((b, k) => [b.world.distanceTo(hit.point), k + 1]).sort((a, b) => a[0] - b[0])[0];
      if (near && near[0] < 2.5) showBeat(near[1]);
      return;
    }
    if (i < 0) return goBack(); // 点到地面、围墙，也算空白
    if (tour != null) return; // 参观途中误点别的楼，不打断路线
    go(did, Math.max(0, i));
  });
}

/* ---------- 右下角视角按钮 ---------- */
function zoomBy(f) {
  if (!GL) return;
  const o = camera.position.clone().sub(target);
  flyTo(target.clone().add(o.setLength(THREE.MathUtils.clamp(o.length() * f, controls.minDistance, controls.maxDistance))), target.clone(), 0.35);
}
function orbitBy(a) {
  if (!GL) return;
  const o = camera.position.clone().sub(target);
  fly = { orbit: true, off0: o, a, t: target.clone(), p1: target.clone().add(o.clone().applyAxisAngle(UP, a)), t1: target.clone(), start: performance.now(), dur: 900 };
}
$('#zIn').addEventListener('click', () => zoomBy(0.7));
$('#zOut').addEventListener('click', () => zoomBy(1 / 0.7));
$('#zL').addEventListener('click', () => orbitBy(-Math.PI / 9));
$('#zR').addEventListener('click', () => orbitBy(Math.PI / 9));
$('#zHome').addEventListener('click', () => frameNow(0.7));
let motion = (localStorage.getItem('sc-motion') ?? (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? '0' : '1')) === '1';
const paintMotion = () => { const b = $('#zMotion'); b.textContent = motion ? '动' : '静'; b.setAttribute('aria-pressed', motion); b.title = motion ? '机器在动，点一下停住' : '机器已停住，点一下恢复'; };
$('#zMotion').addEventListener('click', () => { motion = !motion; localStorage.setItem('sc-motion', motion ? '1' : '0'); paintMotion(); });
paintMotion();

/* ---------- 讲解栏宽度：拖动左边的分隔线调整，双击恢复默认 ---------- */
{
  const handle = $('#pResize'), root = document.documentElement;
  const clampW = (w) => Math.round(Math.max(320, Math.min(innerWidth - w, Math.min(620, innerWidth * 0.55))));
  const saved = +localStorage.getItem('sc-pw2');
  if (saved) root.style.setProperty('--pw', clampW(innerWidth - saved) + 'px');
  let dragging = false, raf = 0, lastX = 0;
  handle.addEventListener('pointerdown', (e) => {
    if (isMobile()) return;
    dragging = true; lastX = e.clientX;
    handle.setPointerCapture?.(e.pointerId);
    handle.classList.add('drag'); document.body.classList.add('resizing');
    e.preventDefault();
  });
  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    lastX = e.clientX;
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; root.style.setProperty('--pw', clampW(lastX) + 'px'); resize(); wantOffset(); });
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove('drag'); document.body.classList.remove('resizing');
    localStorage.setItem('sc-pw2', String(clampW(lastX)));
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  handle.addEventListener('dblclick', () => { root.style.removeProperty('--pw'); localStorage.removeItem('sc-pw2'); resize(); });
}

/* ---------- 名牌防重叠：重叠时先试着往上挪一格，还挤就暂时藏起来 ---------- */
let declT = 0;
function declutter(now) {
  if (!GL || now - declT < 140) return;
  declT = now;
  const list = [];
  if (cur) {
    const d = D[cur];
    for (const p of d.pills) if (p.o.visible) list.push(p.d);
    for (const m of d.marks) list.push(m.d);
  }
  for (const id of ORDER) if (D[id].signEl && D[id].signObj.visible) list.push(D[id].signEl);
  const placed = [];
  if (!card.hidden && !expanded) placed.push(card.getBoundingClientRect()); // 不压讲解牌
  if (cur) for (const x of dots) placed.push(x.el.getBoundingClientRect());
  for (const el of [rail, $('#mini'), $('#zoomer'), $('#dnav'), $('#back')]) { const r = el?.getBoundingClientRect(); if (r?.width) placed.push(r); } // 不压固定按钮
  const hit = (r) => placed.some((q) => r.left < q.right + 4 && r.right > q.left - 4 && r.top < q.bottom + 3 && r.bottom > q.top - 3);
  for (const el of list) {
    if (el.style.display === 'none') continue;
    const r0 = el.getBoundingClientRect();
    if (!r0.width) continue;
    const shift = el.classList.contains('alt') ? -26 : 0;
    const base = { left: r0.left, right: r0.right, top: r0.top - shift, bottom: r0.bottom - shift };
    const up = { left: base.left, right: base.right, top: base.top - 26, bottom: base.bottom - 26 };
    if (cur && (base.left < 0 || base.right > innerWidth)) { el.classList.add('hide'); el.classList.remove('alt'); continue; } // 半截在屏幕外的不显示
    if (!placed.length || !hit(base)) { el.classList.remove('alt', 'hide'); placed.push(base); }
    else if (!hit(up)) { el.classList.add('alt'); el.classList.remove('hide'); placed.push(up); }
    else { el.classList.add('hide'); el.classList.remove('alt'); }
  }
}

/* ---------- 尺寸 ---------- */
function resize() {
  if (!GL) return;
  let x = 0, w = innerWidth, h = innerHeight;
  if (expanded && cur) {
    const panel = $('#panel');
    if (isMobile()) h = Math.round(h - (panel.offsetHeight || h * 0.5)); else w -= panel.offsetWidth || 420;
  }
  if (x === ox && w === W && h === H && renderer.domElement.style.width) return;
  ox = x; W = w; H = h;
  for (const el of [canvas, labels.domElement]) Object.assign(el.style, { left: x + 'px', top: 0, width: w + 'px', height: h + 'px', right: 'auto', bottom: 'auto' });
  renderer.setSize(w, h, false); labels.setSize(w, h);
  camera.aspect = areaAspect = w / h;
  applyOffset(camera, off.x, off.y);
  document.documentElement.style.setProperty('--ar', innerWidth - w + 'px');
  poke();
}
let rz = 0;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { cx = cy = null; frameNow(0.4); }, 120); });

/* ---------- 循环 ---------- */
let animT = 0;
const ease = (t) => t * t * (3 - 2 * t);
let wasMoving = false, lastRaf = 0, slow = 0;
function loop(now) {
  requestAnimationFrame(loop);
  // 显卡吃力时自动降清晰度，保证点得动、转得顺
  const step = now - lastRaf; lastRaf = now;
  if (fly || now - busy < 800) {
    slow = step > 45 && step < 1500 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 10 && renderer.getPixelRatio() > 0.8) { slow = 0; renderer.setPixelRatio(Math.max(0.8, renderer.getPixelRatio() * 0.75)); }
  }
  const sliding = Math.abs(off.x - off.tx) + Math.abs(off.y - off.ty) > 0.5;
  // 飞行和拖动时满帧；只有机器在动时约 30 帧；全城静看时约 15 帧
  const gap = fly || sliding || now - busy < 1500 ? 0 : cur ? 30 : 62;
  if (now - lastDraw < gap) return;
  const dt = Math.min(0.1, (now - lastDraw) / 1000); lastDraw = now;
  if (motion) animT += dt; // 关掉动画时停在原地
  const t = animT;
  if (fly) {
    const k = Math.min(1, (performance.now() - fly.start) / fly.dur), e = ease(k);
    if (fly.orbit) {
      target.copy(fly.t);
      camera.position.copy(fly.t).add(fly.off0.clone().applyAxisAngle(UP, fly.a * e));
    } else {
      camera.position.lerpVectors(fly.p0, fly.p1, e);
      target.lerpVectors(fly.t0, fly.t1, e);
    }
    if (k >= 1) { fly = null; poke(); }
  }
  if (sliding || off.x !== off.tx || off.y !== off.ty) {
    const k = 1 - Math.exp(-dt * 6);
    off.x = sliding ? off.x + (off.tx - off.x) * k : off.tx; off.y = sliding ? off.y + (off.ty - off.y) * k : off.ty;
    applyOffset(camera, off.x, off.y);
  }
  controls.update();
  if (!fly) clampTarget();
  tuneNear();
  let moving = false;
  for (const id of ORDER) {
    const d = D[id], m = d.moving?.(); moving ||= !!m;
    if (d.update && (!cur || cur === id || m)) { try { d.update(t); } catch (e) { d.update = null; console.error(e); } }
  }
  if (moving || wasMoving) refreshShadow();
  wasMoving = moving;
  renderer.render(scene, camera);
  labels.render(scene, camera);
  placeCard(dt);
  mini.eye(now, target);
  declutter(now);
}

/* ---------- 起步：支持 #小区/站点 和 #tour/步数 链接 ---------- */
function route() {
  const [a, b] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (a === 'tour' && GL) return goTour((parseInt(b, 10) || 1) - 1);
  if (a && D[a]) return go(a, Math.max(0, D[a].stations.findIndex((s) => s.id === b)));
  go(null);
}
document.body.classList.toggle('expanded', expanded);
renderRail(); resize();
{ const v = cityView(); [off.x, off.y] = v.off; applyOffset(camera, off.x, off.y); camera.position.copy(v.pos).add(new THREE.Vector3(-40, 30, 40)); target.copy(v.tgt); }
refreshShadow();
route();
addEventListener('hashchange', route);
$('#loading').remove();
if (isMobile() || window.matchMedia?.('(pointer: coarse)')?.matches) $('#hint').textContent = '单指拖动 = 平移 · 双指捏合 = 缩放 · 点空白 = 返回';
setTimeout(() => $('#hint')?.classList.add('gone'), 7000);
window.__city = { D, TOUR, go, goTour, showBeat, cam: () => [...camera.position.toArray(), ...camera.getWorldDirection(new THREE.Vector3()).toArray()], snap() { if (fly) fly.start = -1e9; off.x = off.tx; off.y = off.ty; applyOffset(camera, off.x, off.y); cx = cy = null; }, get state() { return { cur, idx, beat, tour, fly: !!fly, calls: renderer?.info.render.calls, tris: renderer?.info.render.triangles }; } }; // 给 tests/ 用
if (GL) requestAnimationFrame(loop);
