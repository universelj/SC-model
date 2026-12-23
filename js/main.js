import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildFactory, makeHeroWafer, LAYOUT, STATION_ORDER } from './factory.js';
import { OVERVIEW, STEPS, MACHINES, PARTS, SOURCES } from './data.js';

const $ = (id) => document.getElementById(id);
const isMobile = () => window.innerWidth <= 760;

/* ---------- 渲染器、场景、相机 ---------- */
const canvas = $('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  window.__showLoadError?.('这个浏览器没有开启 3D 显示（WebGL）。');
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.inset = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
labelRenderer.domElement.style.zIndex = '5';
$('app').insertBefore(labelRenderer.domElement, $('scene').nextSibling);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f2ee);
scene.fog = new THREE.Fog(0xf4f2ee, 45, 95);

const camera = new THREE.PerspectiveCamera(isMobile() ? 60 : 48, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(4, 24, 30);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 1.5;
controls.maxDistance = 60;
controls.target.set(-4, 0.5, -4);
controls.screenSpacePanning = true;

// 灯光
scene.add(new THREE.HemisphereLight(0xffffff, 0xe6dfd3, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(10, 20, 14);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xfff4e6, 0.6);
fill.position.set(-15, 8, 10);
scene.add(fill);

/* ---------- 搭建工厂 ---------- */
const factory = buildFactory(scene, {
  machines: MACHINES,
  onPickMachine: (id) => { stopPlay(); focusMachine(id, true); },
  onPickPart: (id) => { stopPlay(); showPart(id); },
});

// 主角晶圆和每一步的停靠位置
const hero = makeHeroWafer();
scene.add(hero);
const STEP_POS = {
  start: [-46, 1.38, -1.4],
  clean: [-38, 1.4, -2.3],
  film: [-29, 1.4, -2.0],
  coat: [-18.5, 1.215, -3.85],
  expose: [-9.05, 0.99, -4.2],
  develop: [-15.5, 1.215, -3.85],
  etch: [2.263, 0.935, -4.115],
  strip: [15, 1.4, -2.3],
  inspect: [24, 1.4, -2.2],
};
const RAIL_Y = 3.25, RAIL_Z = -1.4;
// 进出设备时的路线（从过道到停靠点），避免穿过机器内部
const APPROACH = {
  expose: [[-7.55, 1.4, RAIL_Z], [-7.55, 1.4, -4.2], [-7.55, 0.99, -4.2]],
};
function approachOf(id) {
  if (APPROACH[id]) return APPROACH[id].map((p) => new THREE.Vector3(...p));
  const p = STEP_POS[id];
  return [new THREE.Vector3(p[0], p[1], RAIL_Z)];
}

/* ---------- 晶圆表面贴图（每一步的样子不同） ---------- */
const COLORS_SEC = { si: '#9b9ea3', film: '#7f93a6', resist: '#d9b77e', exposed: '#f1dfb8', tan: '#B09673', red: '#B22E29', dark: '#313131' };

function waferTexture(state) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const base = { bare: COLORS_SEC.si, clean: '#a9acb1', film: COLORS_SEC.film, resist: COLORS_SEC.resist, exposed: COLORS_SEC.resist, developed: COLORS_SEC.resist, etched: COLORS_SEC.resist, stripped: COLORS_SEC.film }[state];
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  if (['exposed', 'developed', 'etched', 'stripped'].includes(state)) {
    // 芯片格子
    const step = 32;
    for (let x = 0; x < 256; x += step) {
      for (let y = 0; y < 256; y += step) {
        for (let k = 0; k < 4; k++) {
          const col = state === 'exposed' ? COLORS_SEC.exposed : state === 'developed' ? COLORS_SEC.film : state === 'etched' ? COLORS_SEC.si : COLORS_SEC.si;
          g.fillStyle = col;
          g.fillRect(x + 5 + k * 6, y + 5, 3, step - 10);
        }
      }
    }
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    for (let x = 0; x <= 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(256, x); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const waferTex = {};
for (const s of ['bare', 'clean', 'film', 'resist', 'exposed', 'developed', 'etched', 'stripped']) waferTex[s] = waferTexture(s);
function setWaferState(state) {
  hero.userData.topMat.map = waferTex[state];
  hero.userData.topMat.needsUpdate = true;
}
setWaferState('bare');

/* ---------- 截面示意图（面板里） ---------- */
function drawSection(cv, state) {
  const dpr = Math.min(window.devicePixelRatio, 2);
  const W = 320, H = 170;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext('2d');
  g.scale(dpr, dpr);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  const x0 = 14, x1 = 230;
  const siTop = 118, filmT = 18, resT = 22;
  const filmTop = siTop - filmT, resTop = filmTop - resT;
  const hasFilm = !['bare', 'clean'].includes(state);
  const hasResist = ['resist', 'exposed', 'developed', 'etched'].includes(state);
  const openings = [[44, 70], [112, 138], [180, 206]];
  const pattern = ['exposed', 'developed', 'etched', 'stripped'].includes(state);

  // 硅衬底
  g.fillStyle = COLORS_SEC.si; g.fillRect(x0, siTop, x1 - x0, 36);
  // 薄膜
  if (hasFilm) {
    g.fillStyle = COLORS_SEC.film; g.fillRect(x0, filmTop, x1 - x0, filmT);
    if (state === 'etched' || state === 'stripped') {
      g.fillStyle = '#fff';
      openings.forEach(([a, b]) => g.fillRect(a, filmTop - 0.5, b - a, filmT + 0.5));
    }
  }
  // 光刻胶
  if (hasResist) {
    g.fillStyle = COLORS_SEC.resist; g.fillRect(x0, resTop, x1 - x0, resT);
    if (state === 'exposed') {
      openings.forEach(([a, b]) => {
        g.fillStyle = COLORS_SEC.exposed; g.fillRect(a, resTop, b - a, resT);
        g.strokeStyle = 'rgba(176,150,115,.6)';
        for (let i = a; i < b; i += 5) { g.beginPath(); g.moveTo(i, resTop); g.lineTo(i + 5, resTop + resT); g.stroke(); }
      });
    }
    if (state === 'developed' || state === 'etched') {
      g.fillStyle = '#fff';
      openings.forEach(([a, b]) => g.fillRect(a, resTop - 0.5, b - a, resT + 0.5));
    }
  }
  // 曝光：掩模和光线
  if (state === 'exposed') {
    g.fillStyle = COLORS_SEC.dark;
    g.fillRect(x0, 14, x1 - x0, 6);
    g.fillStyle = '#fff';
    openings.forEach(([a, b]) => g.fillRect(a, 13, b - a, 8));
    g.strokeStyle = '#7d8fd6'; g.lineWidth = 1.5;
    openings.forEach(([a, b]) => {
      for (let i = a + 5; i < b; i += 8) { arrow(g, i, 24, i, resTop - 3); }
    });
    g.fillStyle = '#777'; g.font = '11px sans-serif';
    g.fillText('掩模版', x0, 11);
  }
  // 刻蚀：等离子体
  if (state === 'etched') {
    g.fillStyle = '#c89ad8';
    for (let i = 0; i < 26; i++) {
      const px = x0 + 8 + ((i * 37) % (x1 - x0 - 16));
      const py = 28 + ((i * 17) % 40);
      g.beginPath(); g.arc(px, py, 2.2, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = '#b07cc4'; g.lineWidth = 1.5;
    openings.forEach(([a, b]) => arrow(g, (a + b) / 2, 62, (a + b) / 2, filmTop + 6));
    g.fillStyle = '#9a6bb0'; g.font = '11px sans-serif';
    g.fillText('等离子体', x0, 24);
  }
  // 清洗：水滴
  if (state === 'clean') {
    g.fillStyle = '#9fc3dc';
    for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(30 + i * 26, 70 + (i % 3) * 12, 3, 0, Math.PI * 2); g.fill(); }
  }

  // 右侧图例
  g.font = '12px "Microsoft YaHei", "PingFang SC", sans-serif';
  const legend = [];
  if (hasResist) legend.push([COLORS_SEC.resist, '光刻胶', resTop + resT / 2]);
  if (hasFilm) legend.push([COLORS_SEC.film, '薄膜', filmTop + filmT / 2]);
  legend.push([COLORS_SEC.si, '硅衬底', siTop + 18]);
  legend.forEach(([c, t, y]) => {
    g.strokeStyle = '#ccc'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x1 + 2, y); g.lineTo(x1 + 18, y); g.stroke();
    g.fillStyle = c; g.fillRect(x1 + 22, y - 6, 12, 12);
    g.fillStyle = '#313131'; g.fillText(t, x1 + 40, y + 4);
  });
  g.fillStyle = '#aaa'; g.font = '11px "Microsoft YaHei", sans-serif';
  g.fillText('晶圆截面示意（放大了几十万倍，不按比例）', x0, H - 4);
  if (pattern && state === 'stripped') { g.fillStyle = '#B09673'; g.fillText('↑ 图案已经刻进薄膜', x0 + 120, filmTop - 8); }

  function arrow(ctx, xa, ya, xb, yb) {
    ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, yb); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xb - 3, yb - 5); ctx.lineTo(xb, yb); ctx.lineTo(xb + 3, yb - 5); ctx.stroke();
  }
}

/* ---------- 面板 ---------- */
const panel = $('panel');
const body = $('panelBody');

let panelOpen = false;
// 手机上讲解卡片从底部弹出时，把画面往上挪，设备不会被卡片挡住
function applyViewOffset() {
  const w = window.innerWidth, h = window.innerHeight;
  if (isMobile() && panelOpen) camera.setViewOffset(w, h, 0, h * 0.24, w, h);
  // 电脑上讲解卡片在右边，把画面往左挪半个卡片宽
  else if (!isMobile() && panelOpen) camera.setViewOffset(w, h, (panel.offsetWidth + 14) / 2, 0, w, h);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
function openPanel() {
  panel.classList.remove('hidden');
  document.body.classList.add('panel-open');
  panelOpen = true;
  applyViewOffset();
}
function closePanel() {
  panel.classList.add('hidden');
  document.body.classList.remove('panel-open');
  panelOpen = false;
  applyViewOffset();
}
$('panelClose').onclick = closePanel;

function esc(s) { return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

function machineHTML(id) {
  const m = MACHINES[id];
  let h = `<span class="tag${m.placeholder ? ' wip' : ''}">${esc(m.tag)}</span><h2>${esc(m.title)}</h2><p class="lead">${esc(m.lead)}</p>`;
  if (m.sections?.length) {
    h += '<table>';
    for (const [k, v] of m.sections) h += `<tr class="${k === '投资人视角' ? 'invest' : ''}"><td class="k">${esc(k)}</td><td>${esc(v)}</td></tr>`;
    h += '</table>';
  }
  if (m.parts?.length) {
    h += '<h3>点开看关键部件</h3><div class="chips">';
    for (const p of m.parts) h += `<button class="chip" data-part="${p}">${esc(PARTS[p].title)}</button>`;
    h += '</div>';
  }
  if (m.placeholder) h += '<p class="note">这一站下一轮再建 3D 模型，先看文字介绍。</p>';
  return h;
}

function bindChips() {
  body.querySelectorAll('[data-part]').forEach((b) => (b.onclick = () => { stopPlay(); showPart(b.dataset.part); }));
  body.querySelectorAll('[data-machine]').forEach((b) => (b.onclick = () => focusMachine(b.dataset.machine, true)));
  body.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { stopPlay(); goStep(currentStep + Number(b.dataset.go)); }));
}

function showStepPanel(i) {
  const s = STEPS[i];
  let h = `<div class="stepbox"><div class="k">第 ${i + 1} 步 / 共 ${STEPS.length} 步 · ${esc(s.name)}</div><p>${esc(s.what)}</p><canvas class="section"></canvas></div>`;
  h += `<div class="chips" style="margin:10px 0 4px">`;
  if (i > 0) h += `<button class="chip" data-go="-1">‹ 上一步</button>`;
  if (i < STEPS.length - 1) h += `<button class="chip" data-go="1" style="background:#B09673;color:#fff">下一步：${esc(STEPS[i + 1].name)} ›</button>`;
  h += `</div>`;
  h += `<h3>这一步用的设备</h3>` + machineHTML(s.station).replace('<h2>', '<h2 style="font-size:17px">');
  body.innerHTML = h;
  drawSection(body.querySelector('canvas.section'), s.state);
  bindChips();
  body.scrollTop = 0;
  openPanel();
}

function showMachinePanel(id) {
  body.innerHTML = machineHTML(id);
  bindChips();
  body.scrollTop = 0;
  openPanel();
}

function showPart(pid) {
  const p = PARTS[pid];
  const m = MACHINES[p.of];
  focusStation(p.of);
  highlight(factory.stations[p.of]?.parts?.[pid]?.obj || factory.stations[p.of].group);
  let h = `<button class="back" data-machine="${p.of}">‹ 返回 ${esc(m.title)}</button>`;
  h += `<span class="tag">${esc(m.title.replace(/（.*）/, ''))} 的部件</span><h2>${esc(p.title)}</h2><p class="lead">${esc(p.lead)}</p>`;
  if (p.extra) h += `<table><tr class="invest"><td class="k">投资人视角</td><td>${esc(p.extra)}</td></tr></table>`;
  const others = m.parts.filter((x) => x !== pid);
  h += '<h3>同一台设备的其他部件</h3><div class="chips">' + others.map((x) => `<button class="chip" data-part="${x}">${esc(PARTS[x].title)}</button>`).join('') + '</div>';
  body.innerHTML = h;
  bindChips();
  body.scrollTop = 0;
  openPanel();
}

function showOverview() {
  const o = OVERVIEW;
  let h = `<span class="tag">${o.tag}</span><h2>${o.title}</h2><p class="lead">${o.lead}</p>`;
  h += '<h3>设备投资大致怎么分</h3><div class="bars">';
  const max = Math.max(...o.shares.map((s) => s[1]));
  for (const [k, v] of o.shares) {
    const hl = ['光刻', '刻蚀'].includes(k);
    h += `<div class="bar${hl ? ' hl' : ''}"><div class="lbl"><span>${k}${hl ? ' · 本次已建' : ''}</span><span>约 ${v}%</span></div><div class="track"><div class="fill" style="width:${(v / max) * 100}%"></div></div></div>`;
  }
  h += `</div><p class="note">${o.sharesNote}</p><table>`;
  for (const [k, v] of o.sections) h += `<tr><td class="k">${k}</td><td>${v}</td></tr>`;
  h += '</table>';
  h += '<div class="chips" style="margin-top:14px"><button class="chip" data-go-start="1" style="background:#B09673;color:#fff">从第 1 步开始跟着晶圆走 ›</button></div>';
  h += '<h3>数据来源（均为公开报道，数字为大致范围）</h3><ul class="src">' + SOURCES.map((s) => `<li>${s}</li>`).join('') + '</ul>';
  body.innerHTML = h;
  bindChips();
  body.querySelector('[data-go-start]').onclick = () => goStep(0);
  body.scrollTop = 0;
  openPanel();
  flyTo(...overviewView());
  focusStation(null);
}

/* ---------- 站点菜单 ---------- */
const menu = $('stationMenu');
function buildMenu() {
  let h = '<div class="group">已建成（可点开部件）</div>';
  for (const id of ['track', 'scanner', 'etch']) h += `<button data-st="${id}"><span>${MACHINES[id].title}</span><span class="badge">3D</span></button>`;
  h += '<div class="group">下一轮再建</div>';
  for (const id of STATION_ORDER.filter((x) => MACHINES[x].placeholder)) h += `<button data-st="${id}"><span>${MACHINES[id].title}</span><span class="badge wip">建设中</span></button>`;
  menu.innerHTML = h;
  menu.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => { menu.classList.add('hidden'); stopPlay(); focusMachine(b.dataset.st, true); }));
}
buildMenu();
$('btnStations').onclick = (e) => { e.stopPropagation(); menu.classList.toggle('hidden'); };
$('btnOverview').onclick = () => { stopPlay(); menu.classList.add('hidden'); showOverview(); };
document.addEventListener('click', (e) => { if (!menu.contains(e.target) && e.target !== $('btnStations')) menu.classList.add('hidden'); });

/* ---------- 相机飞行 ---------- */
// 总览视角：手机竖屏时拉近到光刻区和刻蚀区
function overviewView() {
  if (isMobile() && window.innerHeight > window.innerWidth) return [[-1, 17, 20], [-6, 0.5, -4]];
  return [[4, 24, 30], [-4, 0.5, -4]];
}
let fly = null;
function flyTo(pos, target, dur = 1.5) {
  fly = {
    start: performance.now(), dur,
    p0: camera.position.clone(), p1: new THREE.Vector3(...pos),
    t0: controls.target.clone(), t1: new THREE.Vector3(...target),
  };
}
function viewFor(id) {
  const v = LAYOUT[id].view;
  // 手机竖屏时视角拉远一点
  if (isMobile() && window.innerHeight > window.innerWidth) {
    const p = new THREE.Vector3(...v.pos), t = new THREE.Vector3(...v.target);
    const d = p.clone().sub(t).multiplyScalar(1.35);
    return { pos: t.clone().add(d).toArray(), target: v.target };
  }
  return v;
}

/* ---------- 高亮和标签 ---------- */
const hl = new THREE.Box3Helper(new THREE.Box3(), 0xB09673);
hl.visible = false;
scene.add(hl);
function highlight(obj) {
  if (!obj) { hl.visible = false; return; }
  obj.updateWorldMatrix(true, true);
  const b = new THREE.Box3();
  obj.traverse((o) => { if (o.isMesh && o.geometry.type !== 'PlaneGeometry') b.expandByObject(o); });
  b.expandByScalar(0.06);
  hl.box.copy(b);
  hl.visible = true;
}

let focused = null;
function focusStation(id) {
  focused = id;
  for (const [sid, st] of Object.entries(factory.stations)) {
    st.label?.element.classList.toggle('active', sid === id);
    for (const pl of st.partLabels) pl.visible = sid === id;
  }
}

function focusMachine(id, showInfo) {
  focusStation(id);
  highlight(factory.stations[id].group);
  const v = viewFor(id);
  flyTo(v.pos, v.target);
  if (showInfo) showMachinePanel(id);
}

/* ---------- 晶圆的旅程 ---------- */
let currentStep = 0;
let move = null; // 晶圆移动的路径
function setWaferAt(stepId) {
  hero.position.set(...STEP_POS[stepId]);
}
function moveWafer(fromId, toId) {
  const a = new THREE.Vector3(...STEP_POS[fromId]);
  const b = new THREE.Vector3(...STEP_POS[toId]);
  const outA = approachOf(fromId).reverse();
  const inB = approachOf(toId);
  const pts = [a, ...outA, new THREE.Vector3(outA[outA.length - 1].x, RAIL_Y, RAIL_Z), new THREE.Vector3(inB[0].x, RAIL_Y, RAIL_Z), ...inB, b]
    .filter((p, i, arr) => i === 0 || p.distanceTo(arr[i - 1]) > 1e-4);
  const lens = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); lens.push(l); total += l; }
  move = { pts, lens, total, d: 0, speed: Math.max(6, total / 2.4) };
}

function goStep(i, opts = {}) {
  i = Math.max(0, Math.min(STEPS.length - 1, i));
  const prev = STEPS[currentStep];
  const s = STEPS[i];
  if (opts.instant || i === currentStep) setWaferAt(s.id);
  else moveWafer(prev.id, s.id);
  currentStep = i;
  setWaferState(s.state);
  $('stepCount').textContent = `第 ${i + 1} 步 / 共 ${STEPS.length} 步`;
  $('stepName').textContent = s.name;
  $('btnPrev').disabled = i === 0;
  $('btnNext').disabled = i === STEPS.length - 1;
  focusStation(s.station);
  const st = factory.stations[s.station];
  highlight(s.part ? st.parts[s.part]?.obj : st.group);
  const v = viewFor(s.station);
  flyTo(v.pos, v.target, 1.8);
  if (!opts.noPanel) showStepPanel(i);
}

$('btnPrev').onclick = () => { stopPlay(); goStep(currentStep - 1); };
$('btnNext').onclick = () => { stopPlay(); goStep(currentStep + 1); };

/* ---------- 自动播放 ---------- */
let playTimer = null;
function stopPlay() {
  if (playTimer) { clearInterval(playTimer); playTimer = null; }
  $('btnPlay').classList.remove('on');
  $('btnPlay').textContent = '▶ 跟着晶圆走';
}
function startPlay() {
  $('btnPlay').classList.add('on');
  $('btnPlay').textContent = '❚❚ 暂停';
  if (currentStep >= STEPS.length - 1) goStep(0, { instant: true });
  else goStep(currentStep, { instant: true });
  playTimer = setInterval(() => {
    if (currentStep >= STEPS.length - 1) { stopPlay(); return; }
    goStep(currentStep + 1);
  }, 7000);
}
$('btnPlay').onclick = () => (playTimer ? stopPlay() : startPlay());

/* ---------- 点击设备 ---------- */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let downPos = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = [e.clientX, e.clientY];
  hideHint();
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const moved = Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]);
  downPos = null;
  if (moved > 8) return;
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(factory.pickables, true);
  for (const h of hits) {
    let o = h.object, part = null, machine = null;
    while (o) {
      if (!part && o.userData.partId) part = o.userData.partId;
      if (o.userData.machineId) { machine = o.userData.machineId; break; }
      o = o.parent;
    }
    if (!machine) continue;
    stopPlay();
    if (part && focused === machine) showPart(part);
    else focusMachine(machine, true);
    return;
  }
});

/* ---------- 提示 ---------- */
let hintGone = false;
function hideHint() {
  if (hintGone) return;
  hintGone = true;
  $('hint').classList.add('gone');
}
setTimeout(hideHint, 9000);

/* ---------- 动画循环 ---------- */
const clock = new THREE.Clock();
const tmp = new THREE.Vector3();
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // 相机飞行
  if (fly) {
    // 按真实时间计算，手机卡顿时也能准时到位
    const f = Math.min((performance.now() - fly.start) / 1000 / fly.dur, 1);
    const k = ease(f);
    camera.position.lerpVectors(fly.p0, fly.p1, k);
    controls.target.lerpVectors(fly.t0, fly.t1, k);
    if (f >= 1) fly = null;
  }
  controls.update();

  const A = factory.anim;
  // 涂胶/显影：晶圆旋转
  A.track.coater.userData.spinner.rotation.y += dt * 18;
  A.track.developer.userData.spinner.rotation.y += dt * 6;
  // 涂胶显影机的机械手：来回走、转动
  A.track.robot.position.x = Math.sin(t * 0.6) * 2.2;
  A.track.robot.userData.arm.rotation.y = Math.sin(t * 1.3) * 1.2;
  // 光刻机：两个晶圆台来回移动，掩模台反向扫描，光束闪烁
  const [sa, sb] = A.scanner.waferStage.userData.stages;
  sa.position.x = -0.55 + Math.sin(t * 2.2) * 0.12;
  sa.position.z = 0.3 + Math.sin(t * 0.7) * 0.1;
  sb.position.x = 0.95 + Math.sin(t * 1.1) * 0.1;
  A.scanner.reticleStage.userData.reticle.position.x = -Math.sin(t * 2.2) * 0.25;
  A.scanner.beam.material.opacity = 0.18 + 0.12 * Math.sin(t * 8);
  // 刻蚀机：机械手转、等离子体呼吸
  A.etch.robotArm.rotation.y = t * 0.8;
  for (const p of A.etch.plasmas) {
    p.material.opacity = 0.3 + 0.22 * (0.5 + 0.5 * Math.sin(t * 3 + p.userData.phase));
    p.scale.y = 0.9 + 0.15 * Math.sin(t * 5 + p.userData.phase);
  }
  // 天车小车
  for (const c of factory.carts) {
    c.position.x += c.userData.speed * dt;
    if (c.position.x > 48) c.position.x = -46;
    if (c.position.x < -46) c.position.x = 48;
  }

  // 主角晶圆移动
  if (move) {
    move.d += move.speed * dt;
    let d = Math.min(move.d, move.total);
    for (let i = 0; i < move.lens.length; i++) {
      if (d <= move.lens[i] || i === move.lens.length - 1) {
        tmp.lerpVectors(move.pts[i], move.pts[i + 1], Math.min(d / move.lens[i], 1));
        hero.position.copy(tmp);
        break;
      }
      d -= move.lens[i];
    }
    if (move.d >= move.total) move = null;
  } else if (STEPS[currentStep].id === 'expose') {
    // 曝光时晶圆跟着晶圆台一起动
    sa.getWorldPosition(tmp);
    hero.position.set(tmp.x, tmp.y + 0.14, tmp.z);
  }
  hero.userData.ring.material.opacity = 0.5 + 0.4 * Math.sin(t * 4);
  hero.userData.ring.scale.setScalar(1 + 0.1 * Math.sin(t * 4));

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  requestAnimationFrame(animate);
}

/* ---------- 窗口变化 ---------- */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = isMobile() ? 60 : 48;
  applyViewOffset();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------- 启动 ---------- */
goStep(0, { instant: true, noPanel: true });
const [ov0, ov1] = overviewView();
camera.position.set(...ov0);
controls.target.set(...ov1);
fly = null;
focusStation(null);
highlight(null);
if (!isMobile()) showOverview();
$('loading').classList.add('done');
animate();
