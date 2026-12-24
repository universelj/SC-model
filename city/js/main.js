// 半导体城 · 整城 3D 地图：五个小区放在同一个场景里
// 界面：顶部小区导航、角落小地图、分屏讲解栏（电脑左三分之一 / 手机下半屏）、浏览器语音朗读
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

const MODS = [Design, Fab, Equip, Materials, Packaging];
const SHORT = { design: '设计', fab: '制造', equip: '设备', materials: '材料', packaging: '封测' };
const $ = (s) => document.querySelector(s);
const isMobile = () => innerWidth <= 760;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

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

const camera = new THREE.PerspectiveCamera(isMobile() ? 50 : 40, 1, 0.3, 1000);
// 操作像看地图：按住左键（或单指）拖动 = 平移；右键（或双指）= 转向；滚轮（或双指捏合）= 缩放，朝鼠标所指的地方放大
const controls = GL ? new OrbitControls(camera, renderer.domElement) : null;
if (controls) {
  Object.assign(controls, {
    enableDamping: true, dampingFactor: 0.12, rotateSpeed: 0.5, zoomSpeed: 1.1, panSpeed: 1,
    minDistance: 4, maxDistance: 380, maxPolarAngle: Math.PI * 0.46, screenSpacePanning: false, zoomToCursor: true,
  });
  controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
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
  if (Math.abs(n - camera.near) > 0.05) { camera.near = n; camera.updateProjectionMatrix(); }
}

/* ---------- 城市底图：地面、主路、绿化带 ---------- */
// 地面比小区地块深一档，小区一眼就能分出来
const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 300), new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.z = 10; ground.receiveShadow = true;
scene.add(ground);
// 主路从西往东：设计 → 制造 → 封测；南北支路接设备园区和材料园区
const ROADS = [[-127, 0, -115, 0], [-49, 0, -33, 0], [33, 0, 49, 0], [115, 0, 127, 0], [0, -23, 0, -40], [0, 23, 0, 31]];
for (const r of ROADS) scene.add(road(...r, 7));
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
    scene.add(tree(x, z, 1.15));
  }
}

/* ---------- 搭五个小区 ---------- */
const D = {};
const pickables = [];
const edgeMat = new THREE.LineBasicMaterial({ color: 0x9a8262, transparent: true, opacity: 0.45 });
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
  const edgeJobs = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.cityDistrict = info.id;
    pickables.push(o);
    if (!o.geometry) return;
    o.geometry.computeBoundingSphere?.();
    const ws = new THREE.Vector3(); o.getWorldScale(ws);
    const r = (o.geometry.boundingSphere?.radius || 0) * Math.max(ws.x, ws.y, ws.z);
    if (SHADOWS && o.castShadow && r < 0.18) o.castShadow = false;
    // 建筑级的大块加一圈淡棕金描边，俯瞰时轮廓更清楚
    if (GL && !o.isInstancedMesh && r > edgeMin && o.geometry.attributes?.position?.count < 3000) edgeJobs.push(o);
  });
  for (const o of edgeJobs) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 35), edgeMat);
    e.raycast = () => {};
    o.add(e);
  }
  frame.traverse((o) => { if (o.isMesh) { o.userData.cityDistrict = info.id; pickables.push(o); } });
  const stations = res.stations.map((s, i) => {
    const f = new THREE.Vector3(...s.focus).applyMatrix4(g.matrixWorld);
    const dir = new THREE.Vector3(...(s.dir || [0.3, 0.7, 1])).normalize();
    return { ...s, no: s.no || String(i).padStart(2, '0'), index: i, world: f, dir };
  });
  // 小区名牌：小一号，放在小区边缘（不压建筑）
  let signEl = null, signObj = null, pills = [], marks = [];
  if (GL) {
    signEl = document.createElement('div');
    signEl.className = 'dsign';
    signEl.innerHTML = `<i>${esc(info.tier)}</i>${esc(info.name)}`;
    signEl.addEventListener('pointerdown', (e) => e.stopPropagation());
    signEl.addEventListener('click', (e) => { e.stopPropagation(); go(info.id, 0); });
    signObj = new CSS2DObject(signEl);
    const south = info.id === 'materials';
    signObj.position.set(p.x, 1.2, p.z + (south ? p.d / 2 + 3 : -p.d / 2 - 3));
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
  D[info.id] = { info, group: g, stations, update: res.update, setActive: res.setActive, sources: res.sources || [], signEl, signObj, pills, marks };
}
const ORDER = ['design', 'fab', 'equip', 'materials', 'packaging'].filter((id) => D[id]);

/* ---------- 镜头 ---------- */
let fly = null;
function flyTo(pos, tgt, dur = 1.1) {
  fly = { p0: camera.position.clone(), t0: target.clone(), p1: pos.clone(), t1: tgt.clone(), start: performance.now(), dur: dur * 1000 };
}
let areaAspect = innerWidth / innerHeight;
// 镜头距离：总览站把整个小区装进模型区；其他站按模型区宽高比拉远一点，免得两边被裁掉
function stationView(s) {
  const asp = Math.max(0.4, areaAspect);
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2;
  const hf = Math.atan(Math.tan(vf) * asp);
  let dist = s.dist;
  const d = cur && D[cur];
  if (d && s.index === 0) {
    const p = d.info.plot;
    const elev = Math.asin(Math.min(1, Math.abs(s.dir.y)));
    const needW = (p.w * 0.56) / Math.tan(hf);
    const needD = (p.d * 0.56 * Math.sin(elev) + 4) / Math.tan(vf);
    dist = Math.max(needW, needD, 24);
  } else {
    dist *= Math.min(2.1, Math.max(1, 1.5 / asp));
  }
  return s.world.clone().add(s.dir.clone().multiplyScalar(dist));
}
// 全城视角：电脑从南往北斜看；手机竖屏把东西向转成上下，整座城装得下
const CITY_VIEW = () => isMobile()
  ? { pos: new THREE.Vector3(235, 255, 14), target: new THREE.Vector3(0, 0, 12) }
  : { pos: new THREE.Vector3(0, 150, 150), target: new THREE.Vector3(0, 0, 10) };

/* ---------- 讲解内容：按标题分组、关键数字、名词解释、小测验、出处 ---------- */
const NUM_RE = /(约\s?)?\d[\d,.]*(?:\s?[–~～-]\s?\d[\d,.]*)?\s?(?:%|％|万亿美元|亿美元|万亿元|亿元|万亿|亿|万片|万颗|层|nm|纳米|英寸|微米|美元|倍)/g;
const isSrc = (k) => /出处|来源/.test(k);
const isInv = (k) => /投资|机会|风险|看什么|钱/.test(k);
const isCo = (k) => /谁在做|厂商|龙头|代表|玩家|公司|国内|海外|谁/.test(k);
const isFig = (k) => /规模|份额|国产化|市场|产能|营收|收入|毛利|占设备投资|多少/.test(k);
// 名词表：正文里第一次出现的术语可以点开看解释
const GLS = GLOSSARY.map((g, i) => ({ ...g, i, words: [g.term, ...(g.aka || [])].filter((w) => w && w.length >= 2) }));
function glossLinker(did) {
  const seen = new Set();
  const list = [];
  for (const g of GLS) if (g.d === 'all' || g.d === did) for (const w of g.words) list.push([w, g.i]);
  list.sort((a, b) => b[0].length - a[0].length);
  const re = list.length ? new RegExp(list.map(([w]) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g') : null;
  const map = new Map(list);
  return (text) => {
    const marks = [];
    let t = String(text ?? '');
    if (re) t = t.replace(re, (m) => { const gi = map.get(m); if (gi == null || seen.has(gi)) return m; seen.add(gi); marks.push([gi, m]); return `\u0001${marks.length - 1}\u0002`; });
    let h = esc(t).replace(NUM_RE, (m) => `<span class="num">${m}</span>`);
    return h.replace(/\u0001(\d+)\u0002/g, (_, k) => { const [gi, m] = marks[+k]; return `<button class="term" data-g="${gi}">${esc(m)}</button>`; });
  };
}
function bodyHTML(d, s) {
  const hl = glossLinker(d.info.id);
  const plus = getPlus(d.info.id, s.id) || {};
  const rows = (s.rows || []).filter((r) => r && r[0] && r[1]);
  const ptech = (plus.tech || []).filter((r) => r && r[0] && r[1]);
  const pinv = (plus.invest || []).filter((r) => r && r[0] && r[1]);
  const ana = rows.find((r) => r[0] === '打个比方') || ptech.find((r) => r[0] === '打个比方');
  const rest = rows.filter((r) => r !== ana);
  const src = rest.filter((r) => isSrc(r[0]));
  const inv = [...rest.filter((r) => !isSrc(r[0]) && isInv(r[0])), ...pinv.filter((r) => !isCo(r[0]) && !isSrc(r[0]))];
  const co = [...rest.filter((r) => !isSrc(r[0]) && !isInv(r[0]) && isCo(r[0])), ...ptech.filter((r) => isCo(r[0])), ...pinv.filter((r) => isCo(r[0]))];
  const fig = rest.filter((r) => !isSrc(r[0]) && !isInv(r[0]) && !isCo(r[0]) && isFig(r[0]));
  const what = rest.filter((r) => !src.includes(r) && !isInv(r[0]) && !isCo(r[0]) && !fig.includes(r));
  const tech = ptech.filter((r) => r[0] !== "打个比方" && !isCo(r[0]));
  const items = (list) => list.map(([k, v]) => `<div class="item"><div class="k">${esc(k)}</div><div class="v">${hl(v)}</div></div>`).join('');
  const grp = (title, list, cls = '', extra = '') => (list.length || extra ? `<section class="grp ${cls}"><h3>${title}</h3>${extra}${items(list)}</section>` : '');
  const figs = (plus.figures || []).filter((f) => f && f.value);
  const tiles = figs.length ? `<div class="figs">${figs.map((f) => `<div class="fig"><b>${esc(f.value)}</b><span>${esc(f.label)}${f.year ? ' · ' + esc(f.year) : ''}</span>${f.note ? `<em>${esc(f.note)}</em>` : ''}</div>`).join('')}</div>` : '';
  let h = '';
  if (!GL) h += `<div class="nogl-note">这台设备显示不了 3D 画面，这里是文字版，内容一样。也可以看 <a href="cards.html">小区目录</a>。</div>`;
  if (ana) h += `<div class="analogy"><span class="lbl">打个比方</span>${hl(ana[1])}</div>`;
  if (s.lead) h += `<p class="lead">${hl(s.lead)}</p>`;
  h += grp('产品与技术', tech, 'tech');
  h += grp(tech.length ? '在产业链里' : '它做什么', what);
  h += grp('关键数字', fig, '', tiles);
  h += grp('主要公司', co);
  h += grp('投资视角', inv, 'invest');
  const total = d.stations.length - 1;
  const quiz = QUIZ[d.info.id];
  if (s.index === total && quiz && quiz.length) {
    h += `<section class="grp quiz"><h3>小测验 · ${quiz.length} 题</h3>${quiz.map((q, qi) => `<div class="qz" data-q="${qi}"><div class="qq">${qi + 1}. ${esc(q.q)}</div><div class="qo">${q.options.map((o, oi) => `<button data-o="${oi}">${esc(o)}</button>`).join('')}</div><div class="qe" hidden></div></div>`).join('')}</section>`;
  }
  const srcList = [...src.map((r) => r[1]), ...figs.filter((f) => f.source).map((f) => `${f.label}：${f.source}`), ...[...ptech, ...pinv].filter((r) => isSrc(r[0])).map((r) => r[1])];
  if (s.index === 0) for (const x of d.sources || []) srcList.push(Array.isArray(x) ? x.join('：') : typeof x === 'string' ? x : x.title || x.name || '');
  const uniq = [...new Set(srcList.filter(Boolean))];
  if (uniq.length) h += `<details class="src"><summary>数据来源（${uniq.length} 条）</summary><ul>${uniq.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
  if (s.index === 0 && d.info.oldPage) h += `<a class="oldlink" href="${esc(d.info.oldPage)}">打开这个小区原来的单独页面 ›</a>`;
  return h;
}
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

/* ---------- 语音朗读：浏览器自带中文语音，不连外部服务 ---------- */
const TTS = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
let speaking = false, ttsToken = 0, zhVoice = null;
function pickVoice() {
  if (!TTS) return;
  const vs = speechSynthesis.getVoices();
  zhVoice = vs.find((v) => /zh[-_]CN/i.test(v.lang)) || vs.find((v) => /^zh/i.test(v.lang)) || null;
}
if (TTS) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
function speechText(s) {
  const plus = (cur && getPlus(cur, s.id)) || {};
  const rows = [...(s.rows || []), ...(plus.tech || []), ...(plus.invest || [])];
  const parts = [s.name, s.lead, ...rows.filter((r) => r && r[1] && !isSrc(r[0])).map(([k, v]) => `${k}：${v}`)];
  return parts.filter(Boolean).join('。')
    .replace(/（[^）]*?(?:\d{4}|转引|证券|研究|统计|报告|年报|公告|官网|估算)[^）]*）/g, '')
    .replace(/\([^)]*?(?:\d{4}|source)[^)]*\)/gi, '')
    .replace(/(\d)\s?[–~～-]\s?(\d)/g, '$1到$2')
    .replace(/nm\b/g, '纳米').replace(/→/g, '，然后').replace(/[“”「」《》]/g, '');
}
function chunks(t) {
  const out = []; let cur = '';
  for (const piece of t.split(/(?<=[。；！？])/)) {
    if ((cur + piece).length > 140 && cur) { out.push(cur); cur = ''; }
    cur += piece;
  }
  if (cur.trim()) out.push(cur);
  return out;
}
function stopSpeak() {
  ttsToken++;
  if (TTS) speechSynthesis.cancel();
  setSpeaking(false);
}
function speak(s) {
  if (!TTS || !s) return;
  stopSpeak();
  const my = ++ttsToken;
  const list = chunks(speechText(s));
  setSpeaking(true);
  let i = 0;
  const next = () => {
    if (my !== ttsToken) return;
    if (i >= list.length) { setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance(list[i++]);
    u.lang = 'zh-CN'; if (zhVoice) u.voice = zhVoice; u.rate = 1.02;
    u.onend = next; u.onerror = () => { if (my === ttsToken) setSpeaking(false); };
    speechSynthesis.speak(u);
  };
  next();
}
function setSpeaking(v) {
  speaking = v;
  for (const b of [$('#pSpeak'), $('#speak')]) { b.classList.toggle('on', v); }
  $('#pSpeak').textContent = v ? '■ 停止' : '▶ 朗读';
  $('#speak').textContent = v ? '■' : '▶';
  $('#speak').setAttribute('aria-label', v ? '停止朗读' : '朗读');
}
const autoBtn = $('#pAuto');
const autoRead = { checked: localStorage.getItem('sc-autoread') === '1' };
const paintAuto = () => { autoBtn.classList.toggle('on', autoRead.checked); autoBtn.setAttribute('aria-pressed', autoRead.checked); autoBtn.title = autoRead.checked ? '切站时自动朗读：开' : '切站时自动朗读：关'; };
paintAuto();
autoBtn.addEventListener('click', () => { autoRead.checked = !autoRead.checked; localStorage.setItem('sc-autoread', autoRead.checked ? '1' : '0'); paintAuto(); });
const toggleSpeak = () => { if (speaking) stopSpeak(); else if (cur) speak(D[cur].stations[idx]); };
$('#pSpeak').addEventListener('click', toggleSpeak);
$('#speak').addEventListener('click', toggleSpeak);
if (TTS) { $('#pSpeak').hidden = false; autoBtn.hidden = false; }

/* ---------- 小地图：真实俯视布局（主路、小区、建筑轮廓、站点），可收起 ---------- */
const mini = $('#mini');
const B = { x0: -124, x1: 124, z0: -72, z1: 97 };
const MW = 240, MH = Math.round((MW * (B.z1 - B.z0)) / (B.x1 - B.x0));
const mx = (x) => (((x - B.x0) / (B.x1 - B.x0)) * MW).toFixed(1), mz = (z) => (((z - B.z0) / (B.z1 - B.z0)) * MH).toFixed(1);
const sx = (w) => ((w / (B.x1 - B.x0)) * MW).toFixed(1), sz = (d) => ((d / (B.z1 - B.z0)) * MH).toFixed(1);
// 每个小区取较大的建筑块，画成小方块轮廓
const FOOT = {};
{
  const box = new THREE.Box3(), sz3 = new THREE.Vector3();
  for (const id of ORDER) {
    const list = [];
    D[id].group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      box.setFromObject(o); box.getSize(sz3);
      if (sz3.y < 0.6 || sz3.x * sz3.z < 2.5 || sz3.x > 60 || sz3.z > 60) return;
      list.push([box.min.x, box.min.z, sz3.x, sz3.z, sz3.x * sz3.z]);
    });
    list.sort((a, b) => b[4] - a[4]);
    FOOT[id] = list.slice(0, 70);
  }
}
let miniOpen = !isMobile();
function renderMini() {
  if (!miniOpen) { mini.classList.add('closed'); mini.innerHTML = `<button class="mtoggle" id="miniT" aria-label="打开小地图">地图</button>`; return; }
  mini.classList.remove('closed');
  let svg = `<div class="cap"><span>小地图 · 点哪去哪</span><button class="mtoggle" id="miniT" aria-label="收起小地图">收起</button></div><svg viewBox="0 0 ${MW} ${MH}" role="img" aria-label="半导体城小地图">`;
  for (const r of ROADS) {
    const [x0, z0, x1, z1] = r;
    svg += `<line class="road" x1="${mx(x0)}" y1="${mz(z0)}" x2="${mx(x1)}" y2="${mz(z1)}"/>`;
  }
  svg += `<line class="road" x1="${mx(-115)}" y1="${mz(0)}" x2="${mx(115)}" y2="${mz(0)}" opacity=".5"/>`;
  for (const id of ORDER) {
    const p = D[id].info.plot, on = cur === id;
    svg += `<g class="pg${on ? ' on' : ''}" data-d="${id}"><rect class="plot" x="${mx(p.x - p.w / 2)}" y="${mz(p.z - p.d / 2)}" width="${sx(p.w)}" height="${sz(p.d)}" rx="2"/>`;
    for (const [x, z, w, d] of FOOT[id]) svg += `<rect class="bld" x="${mx(x)}" y="${mz(z)}" width="${sx(w)}" height="${sz(d)}"/>`;
    svg += `<text class="ptxt" x="${mx(p.x)}" y="${(+mz(p.z + p.d / 2)) - 3}" text-anchor="middle">${SHORT[id]}</text></g>`;
  }
  if (cur) for (const s of D[cur].stations) {
    if (s.index === 0) continue;
    svg += `<circle class="st${s.index === idx ? ' on' : ''}" data-d="${cur}" data-i="${s.index}" cx="${mx(s.world.x)}" cy="${mz(s.world.z)}" r="${s.index === idx ? 3.6 : 2.6}"/>`;
  }
  svg += `<circle class="eye" id="eye" r="5" cx="-20" cy="-20"/></svg>`;
  mini.innerHTML = svg;
}
mini.addEventListener('click', (e) => {
  if (e.target.closest('#miniT')) { miniOpen = !miniOpen; renderMini(); return; }
  const t = e.target.closest('[data-d]'); if (!t) return;
  go(t.dataset.d, t.dataset.i ? +t.dataset.i : 0);
});
let eyeT = 0;
function updateEye(now) {
  if (now - eyeT < 200) return; eyeT = now;
  const e = document.getElementById('eye'); if (!e) return;
  e.setAttribute('cx', mx(target.x)); e.setAttribute('cy', mz(target.z));
}

/* ---------- 状态与界面 ---------- */
let cur = null, idx = 0, expanded = false;
const card = $('#card'), menu = $('#menu');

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
  renderNav();
  renderMini();
  for (const id of ORDER) {
    const d = D[id];
    if (d.signEl) { d.signEl.classList.toggle('dim', !!cur && cur !== id); d.signObj.visible = !cur || cur !== id; }
    d.pills.forEach((p) => { p.o.visible = cur === id; p.d.classList.toggle('on', cur === id && idx === p.si); });
    d.marks.forEach((m) => { m.o.visible = cur === id; });
    if (d.setActive) try { d.setActive(cur === id ? d.stations[idx]?.id : null); } catch (e) { /* 忽略 */ }
  }
  if (!cur) {
    card.innerHTML = `<div class="ttl">五个小区，一条主路</div><div class="lead">从西往东：设计 → 制造 → 封测；设备园区在晶圆厂北边，材料园区在南边。点上面的按钮、小地图或名牌进小区。</div>`;
    $('#prev').disabled = true; $('#next').disabled = false;
    $('#expand').hidden = true; $('#speak').hidden = true;
    setExpanded(!GL);
    if (!GL) renderCityText();
    return;
  }
  const d = D[cur], s = d.stations[idx], total = d.stations.length - 1;
  $('#expand').hidden = false; $('#speak').hidden = !TTS;
  $('#prev').disabled = false; $('#next').disabled = false;
  card.innerHTML = `<div class="meta"><b>${esc(s.no)}</b> / ${total} · ${esc(d.info.name)}</div><div class="ttl">${esc(s.name)}</div><div class="lead">${esc(s.lead)}</div>`;
  $('#pTier').textContent = d.info.tier;
  $('#pDistrict').textContent = d.info.name;
  $('#pNo').textContent = s.no;
  $('#pName').textContent = s.name;
  $('#pBar').style.width = `${(idx / Math.max(total, 1)) * 100}%`;
  const last = idx === total && ORDER.indexOf(cur) === ORDER.length - 1;
  $('#pNext').textContent = idx === total ? (last ? '回到全城 ›' : `下一个小区：${SHORT[ORDER[ORDER.indexOf(cur) + 1]]} ›`) : '下一站 ›';
  $('#pPrev').textContent = idx === 0 ? (ORDER.indexOf(cur) > 0 ? `‹ 上一个小区` : '‹ 全城') : '‹ 上一站';
  $('#pBody').innerHTML = bodyHTML(d, s);
  $('#pBody').scrollTop = 0;
}
function renderCityText() {
  // 文字版首页：五个小区的入口
  $('#pTier').textContent = '全城'; $('#pDistrict').textContent = '半导体城';
  $('#pNo').textContent = ''; $('#pName').textContent = '五个小区，一条主路';
  $('#pBar').style.width = '0';
  $('#pPrev').textContent = '‹'; $('#pNext').textContent = '从芯片设计开始 ›';
  $('#pBody').innerHTML = `<div class="nogl-note">这台设备显示不了 3D 画面，这里是文字版，内容一样。</div><p class="lead">半导体产业链从西往东：芯片设计（上游）→ 晶圆制造（中游）→ 封装测试（下游）；设备园区和材料园区在晶圆厂两侧，给它供机器和原料。点上面的五个按钮进入各小区。</p>`
    + ORDER.map((id) => { const i = D[id].info; return `<div class="item" style="cursor:pointer" data-go="${id}"><div class="k">${esc(i.tier)} · ${esc(i.name)}</div><div class="v">${esc(i.tagline)}（${D[id].stations.length - 1} 站）</div></div>`; }).join('');
}
$('#pBody').addEventListener('click', (e) => { const t = e.target.closest('[data-go]'); if (t) go(t.dataset.go, 0); });

function setExpanded(v) {
  const changed = expanded !== v;
  expanded = v;
  document.body.classList.toggle('expanded', v);
  $('#pClose').hidden = !GL;
  resize();
  if (changed && cur && GL) { const s = D[cur].stations[idx]; flyTo(stationView(s), s.world, 0.6); }
}
$('#expand').addEventListener('click', () => setExpanded(true));
$('#pClose').addEventListener('click', () => setExpanded(false));
card.addEventListener('click', () => { if (cur) setExpanded(true); });

let lastWasCity = true;
function go(id, i = 0, fast = false) {
  stopSpeak();
  menu.hidden = true;
  if (!id) {
    cur = null; idx = 0;
    const v = CITY_VIEW(); flyTo(v.pos, v.target, fast ? 0.01 : 1.3);
    history.replaceState(null, '', '#');
    lastWasCity = true;
  } else {
    const d = D[id]; if (!d) return;
    cur = id; idx = Math.max(0, Math.min(i, d.stations.length - 1));
    const s = d.stations[idx];
    // 进小区时自动展开分屏讲解（之后用户收起就保持收起）
    if (lastWasCity) { expanded = true; document.body.classList.add('expanded'); }
    lastWasCity = false;
    document.body.classList.add('in-district');
    resize();
    flyTo(stationView(s), s.world, fast ? 0.01 : 1.2);
    history.replaceState(null, '', `#${id}/${s.id}`);
  }
  render();
  resize();
  if (cur && TTS && autoRead.checked) speak(D[cur].stations[idx]);
}
function step(dlt) {
  if (!cur) { if (dlt > 0) go(ORDER[0], 0); return; }
  const d = D[cur];
  const i = idx + dlt;
  if (i >= d.stations.length) { const n = ORDER.indexOf(cur) + 1; return n < ORDER.length ? go(ORDER[n], 0) : go(null); }
  if (i < 0) { const n = ORDER.indexOf(cur) - 1; return n >= 0 ? go(ORDER[n], D[ORDER[n]].stations.length - 1) : go(null); }
  go(cur, i);
}
$('#prev').addEventListener('click', () => step(-1));
$('#next').addEventListener('click', () => step(1));
$('#pPrev').addEventListener('click', () => step(-1));
$('#pNext').addEventListener('click', () => step(1));
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea')) return;
  if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
  else if (e.key === 'Escape') { if (!menu.hidden) menu.hidden = true; else go(null); }
});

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
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; fly = null; });
  renderer.domElement.addEventListener('wheel', () => { fly = null; }, { passive: true });
  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (!hit) return;
    const did = hit.object.userData.cityDistrict, sid = hit.object.userData.cityStation;
    if (!did) return;
    if (cur !== did || !sid) { go(did, 0); return; }
    const s = D[did].stations.find((x) => x.id === sid);
    if (s) go(did, s.index);
  });
}

/* ---------- 右下角视角按钮：放大、缩小、左右转、回到本站视角 ---------- */
const UP = new THREE.Vector3(0, 1, 0);
function zoomBy(f) {
  if (!GL) return;
  const off = camera.position.clone().sub(target);
  const len = THREE.MathUtils.clamp(off.length() * f, controls.minDistance, controls.maxDistance);
  flyTo(target.clone().add(off.setLength(len)), target.clone(), 0.35);
}
function orbitBy(a) {
  if (!GL) return;
  fly = { orbit: true, off0: camera.position.clone().sub(target), a, t: target.clone(), start: performance.now(), dur: 450 };
}
function homeView() {
  if (!GL) return;
  if (cur) { const s = D[cur].stations[idx]; flyTo(stationView(s), s.world, 0.7); }
  else { const v = CITY_VIEW(); flyTo(v.pos, v.target, 0.8); }
}
$('#zIn').addEventListener('click', () => zoomBy(0.7));
$('#zOut').addEventListener('click', () => zoomBy(1 / 0.7));
$('#zL').addEventListener('click', () => orbitBy(-Math.PI / 6));
$('#zR').addEventListener('click', () => orbitBy(Math.PI / 6));
$('#zHome').addEventListener('click', homeView);
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea')) return;
  if (e.key === '+' || e.key === '=') zoomBy(0.7);
  else if (e.key === '-' || e.key === '_') zoomBy(1 / 0.7);
});

/* ---------- 讲解栏宽度：拖动右边的分隔线调整，双击恢复默认 ---------- */
{
  const handle = $('#pResize'), root = document.documentElement;
  const clampW = (w) => Math.round(Math.max(260, Math.min(w, Math.min(560, innerWidth * 0.5))));
  const saved = +localStorage.getItem('sc-pw');
  if (saved) root.style.setProperty('--pw', clampW(saved) + 'px');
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
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; root.style.setProperty('--pw', clampW(lastX) + 'px'); resize(); });
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove('drag'); document.body.classList.remove('resizing');
    localStorage.setItem('sc-pw', String(clampW(lastX)));
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  handle.addEventListener('dblclick', () => { root.style.removeProperty('--pw'); localStorage.removeItem('sc-pw'); resize(); });
}

/* ---------- 名牌防重叠：重叠时先试着往上挪一格，还挤就暂时藏起来（当前站永远显示） ---------- */
let declT = 0;
function declutter(now) {
  if (!GL || now - declT < 140) return;
  declT = now;
  const list = [];
  if (cur) {
    const d = D[cur];
    const act = d.pills.find((p) => p.si === idx);
    if (act) list.push(act.d);
    for (const p of d.pills) if (p !== act) list.push(p.d);
    for (const m of d.marks) list.push(m.d);
  }
  for (const id of ORDER) if (D[id].signEl && D[id].signObj.visible) list.push(D[id].signEl);
  const placed = [];
  const hit = (r) => placed.some((q) => r.left < q.right + 4 && r.right > q.left - 4 && r.top < q.bottom + 3 && r.bottom > q.top - 3);
  for (const el of list) {
    if (el.style.display === 'none') continue;
    const r0 = el.getBoundingClientRect();
    if (!r0.width) continue;
    const shift = el.classList.contains('alt') ? -26 : 0;
    const base = { left: r0.left, right: r0.right, top: r0.top - shift, bottom: r0.bottom - shift };
    const up = { left: base.left, right: base.right, top: base.top - 26, bottom: base.bottom - 26 };
    if (!placed.length || !hit(base)) { el.classList.remove('alt', 'hide'); placed.push(base); }
    else if (!hit(up)) { el.classList.add('alt'); el.classList.remove('hide'); placed.push(up); }
    else { el.classList.add('hide'); el.classList.remove('alt'); }
  }
}

/* ---------- 尺寸：分屏时把模型画在讲解栏旁边，谁也不挡谁 ---------- */
function resize() {
  if (!GL) return;
  const W = innerWidth, H = innerHeight;
  let x = 0, y = 0, w = W, h = H;
  if (expanded && cur) {
    const panel = $('#panel');
    if (isMobile()) { h = Math.round(H - (panel.offsetHeight || H * 0.5)); }
    else { x = panel.offsetWidth || 420; w = W - x; }
  }
  for (const el of [canvas, labels.domElement]) Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', right: 'auto', bottom: 'auto' });
  renderer.setSize(w, h, false);
  labels.setSize(w, h);
  camera.aspect = areaAspect = w / h;
  camera.clearViewOffset();
  camera.updateProjectionMatrix();
  document.documentElement.style.setProperty('--ax', x + 'px');
  document.documentElement.style.setProperty('--ah', h + 'px');
}
addEventListener('resize', resize);

/* ---------- 循环 ---------- */
const clock = new THREE.Clock();
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function loop(now) {
  const t = clock.getElapsedTime();
  if (fly) {
    const k = Math.min(1, (performance.now() - fly.start) / fly.dur), e = ease(k);
    if (fly.orbit) {
      target.copy(fly.t);
      camera.position.copy(fly.t).add(fly.off0.clone().applyAxisAngle(UP, fly.a * e));
    } else {
      camera.position.lerpVectors(fly.p0, fly.p1, e);
      target.lerpVectors(fly.t0, fly.t1, e);
    }
    if (k >= 1) fly = null;
  }
  controls.update();
  if (!fly) clampTarget();
  tuneNear();
  for (const id of ORDER) {
    const d = D[id];
    if (!d.update) continue;
    if (!cur || cur === id) { try { d.update(t); } catch (e) { d.update = null; console.error(e); } }
  }
  renderer.render(scene, camera);
  labels.render(scene, camera);
  updateEye(now || 0);
  declutter(now || 0);
  requestAnimationFrame(loop);
}

// 起步
resize();
const [hd, hs] = decodeURIComponent(location.hash.slice(1)).split('/');
const v0 = CITY_VIEW();
if (hd && D[hd]) {
  camera.position.copy(v0.pos); target.copy(v0.target);
  go(hd, Math.max(0, D[hd].stations.findIndex((s) => s.id === hs)));
} else {
  camera.position.copy(v0.pos).add(new THREE.Vector3(-50, 40, 50)); target.copy(v0.target);
  go(null);
}
$('#loading').remove();
if (isMobile() || window.matchMedia?.('(pointer: coarse)')?.matches) $('#hint').textContent = '单指拖动 = 平移 · 双指 = 转向和缩放 · 点建筑或名牌进去看';
setTimeout(() => $('#hint')?.classList.add('gone'), 8000);
if (GL) requestAnimationFrame(loop);
