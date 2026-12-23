import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildPark, makeBlueprint, makeLabel, LAYOUT, AVENUE, ipBlocks } from './park.js';
import { BUILDINGS, STEPS, MONEY, SOURCES } from './data.js';

const $ = (id) => document.getElementById(id);
const isMobile = () => window.innerWidth <= 760;
const ORDER = ['gate', 'fabless', 'ip', 'rnd', 'eda', 'asic', 'tapeout'];

/* ---------- 渲染器、场景、相机 ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true });
} catch (e) {
  window.__showLoadError?.('这个浏览器没有开启 3D 显示（WebGL）。');
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
Object.assign(labelRenderer.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: '5' });
$('app').insertBefore(labelRenderer.domElement, $('scene').nextSibling);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f2ee);
scene.fog = new THREE.Fog(0xf4f2ee, 60, 140);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;

const camera = new THREE.PerspectiveCamera(isMobile() ? 58 : 45, window.innerWidth / window.innerHeight, 0.1, 400);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.09;
controls.rotateSpeed = 0.6;
controls.zoomSpeed = 0.8;
controls.maxPolarAngle = Math.PI * 0.46;
controls.minDistance = 4;
controls.maxDistance = 80;
controls.screenSpacePanning = true;

scene.add(new THREE.HemisphereLight(0xffffff, 0xe6dfd3, 0.95));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(-14, 26, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(isMobile() ? 1536 : 2048, isMobile() ? 1536 : 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 20, bottom: -20, near: 1, far: 80 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
sun.target.position.set(1, 0, 1);
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xfff4e6, 0.45);
fill.position.set(20, 10, -10);
scene.add(fill);

/* ---------- 搭建小区 ---------- */
const park = buildPark(scene);
const G = park.groups;

// 楼上的名牌
const labels = {};
for (const id of ORDER) {
  const b = BUILDINGS[id], L = LAYOUT[id];
  const lab = makeLabel(`<span class="no">${b.no}</span>${b.short}`, 'label3d' + (id === 'gate' || id === 'tapeout' ? ' gate' : ''), () => { stopPlay(); showBuilding(id, true); });
  lab.position.set(L.x, L.h + 0.9, L.z);
  scene.add(lab);
  labels[id] = lab;
}
// 往东去中游的路牌
const toFab = makeLabel('中游 · 晶圆制造 ›', 'label3d zone', () => { location.href = '../fab/'; });
toFab.element.style.cursor = 'pointer';
toFab.position.set(LAYOUT.tapeout.x + 5.3, 2.6, AVENUE.z - 2.1);
scene.add(toFab);
const toWest = makeLabel('‹ 半导体城', 'label3d zone', () => { location.href = '../../city/'; });
toWest.element.style.cursor = 'pointer';
toWest.position.set(AVENUE.x0 + 2, 1.2, AVENUE.z);
scene.add(toWest);

// 主角：“你的芯片图纸”
const bp = makeBlueprint();
scene.add(bp, bp.userData.ring);
const bpTagDiv = document.createElement('div');
bpTagDiv.className = 'herotag';
bpTagDiv.textContent = '你的芯片图纸';
const bpTag = new CSS2DObject(bpTagDiv);
bpTag.position.set(0, 0.95, 0);
bp.add(bpTag);
const bpPos = new THREE.Vector3(...LAYOUT.gate.front);
bp.position.copy(bpPos);

/* ---------- 语音讲解 ---------- */
const voice = { on: false, supported: 'speechSynthesis' in window, zh: null, token: 0 };
function pickVoice() {
  if (!voice.supported) return;
  const vs = speechSynthesis.getVoices();
  voice.zh = vs.find((v) => /zh[-_]CN/i.test(v.lang)) || vs.find((v) => /^zh/i.test(v.lang)) || null;
}
if (voice.supported) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function stopSpeak() { if (voice.supported) { voice.token++; speechSynthesis.cancel(); } }
function speak(text, onDone) {
  if (!voice.on || !voice.supported) return;
  stopSpeak();
  const my = ++voice.token;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN'; if (voice.zh) u.voice = voice.zh;
  u.rate = 1.02;
  u.onend = () => { if (my === voice.token && onDone) onDone(); };
  speechSynthesis.speak(u);
}
function setVoice(on) {
  voice.on = on;
  $('btnVoice').classList.toggle('on', on);
  $('btnVoice').setAttribute('aria-pressed', on);
  if (!on) stopSpeak();
}
const buildingSay = (id) => { const b = BUILDINGS[id]; return `${b.title}。${b.analogy || ''}${b.lead}`; };
let lastSay = () => STEPS[currentStep].say;
$('btnVoice').onclick = () => {
  if (!voice.supported) { alert('这个浏览器不支持语音朗读，可以换用 Safari 或 Chrome 试试。'); return; }
  if (voice.on) { setVoice(false); return; }
  setVoice(true);
  speak(lastSay(), playing ? onStepSpoken : null);
};

/* ---------- 讲解面板（手机上是可拖动的底部抽屉） ---------- */
const panel = $('panel'), body = $('panelBody');
let panelOpen = false, sheet = 'half';
const sheetPx = () => ({ peek: 118, half: Math.round(window.innerHeight * 0.46), full: Math.round(window.innerHeight * 0.88) });
function panelCover() { return !isMobile() || !panelOpen ? 0 : panel.getBoundingClientRect().height || sheetPx()[sheet]; }
function setSheet(state) {
  sheet = state;
  panel.dataset.sheet = state;
  document.body.classList.toggle('sheet-peek', state === 'peek');
  panel.style.height = isMobile() ? sheetPx()[state] + 'px' : '';
  applyViewOffset();
}
(function setupSheetDrag() {
  const grab = $('panelHandle');
  let y0 = 0, h0 = 0, dragging = false, moved = 0;
  grab.addEventListener('pointerdown', (e) => {
    if (!isMobile()) return;
    dragging = true; moved = 0; y0 = e.clientY; h0 = panel.getBoundingClientRect().height;
    panel.classList.add('dragging');
    grab.setPointerCapture(e.pointerId);
  });
  grab.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dy = e.clientY - y0;
    moved = Math.max(moved, Math.abs(dy));
    panel.style.height = Math.min(window.innerHeight * 0.9, Math.max(90, h0 - dy)) + 'px';
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    panel.classList.remove('dragging');
    if (moved < 6) { setSheet(sheet === 'peek' ? 'half' : sheet === 'half' ? 'full' : 'half'); return; }
    const hNow = panel.getBoundingClientRect().height, opts = sheetPx();
    setSheet(Object.keys(opts).reduce((a, b) => (Math.abs(opts[a] - hNow) < Math.abs(opts[b] - hNow) ? a : b)));
  };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', end);
})();
function applyViewOffset() {
  const w = window.innerWidth, h = window.innerHeight;
  if (isMobile() && panelOpen) camera.setViewOffset(w, h, 0, Math.min(panelCover(), h * 0.6) / 2, w, h);
  else if (!isMobile() && panelOpen) camera.setViewOffset(w, h, (panel.offsetWidth + 14) / 2, 0, w, h);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
function openPanel() {
  const was = panelOpen;
  panel.classList.remove('hidden');
  document.body.classList.add('panel-open');
  panelOpen = true;
  if (!was || sheet === 'peek') setSheet(isMobile() ? 'half' : sheet); else applyViewOffset();
}
function closePanel() {
  panel.classList.add('hidden');
  document.body.classList.remove('panel-open');
  panelOpen = false;
  applyViewOffset();
}
$('panelClose').onclick = closePanel;

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const goldChip = 'style="background:#B09673;color:#fff"';

function buildingHTML(id) {
  const b = BUILDINGS[id];
  let h = `<span class="tag">${esc(b.no)} · ${esc(b.tag)}</span><h2>${esc(b.title)}</h2>`;
  if (b.analogy) h += `<div class="analogy"><b>打个比方：</b>${esc(b.analogy)}</div>`;
  h += `<p class="lead">${esc(b.lead)}</p>`;
  if (b.rows?.length) {
    h += '<table>';
    for (const [k, v] of b.rows) h += `<tr class="${k === '投资人看什么' || k === '主要风险' ? 'invest' : ''}"><td class="k">${esc(k)}</td><td>${esc(v)}</td></tr>`;
    h += '</table>';
  }
  if (b.next) h += `<div class="chips" style="margin-top:14px"><a class="chip" href="${b.next.href}" ${goldChip}>${esc(b.next.text)}</a></div>`;
  if (id === 'rnd') h += `<div class="chips" style="margin-top:12px"><button class="chip" data-b="fabless">看芯片设计公司怎么赚钱 ›</button><button class="chip" data-b="eda">看 EDA 软件 ›</button></div>`;
  return h;
}
function bindChips() {
  body.querySelectorAll('[data-b]').forEach((el) => (el.onclick = () => { stopPlay(); showBuilding(el.dataset.b, true); }));
  body.querySelectorAll('[data-go]').forEach((el) => (el.onclick = () => { stopPlay(); goStep(currentStep + Number(el.dataset.go)); }));
  body.querySelectorAll('[data-step]').forEach((el) => (el.onclick = () => { stopPlay(); goStep(Number(el.dataset.step)); }));
  body.querySelectorAll('[data-act="play"]').forEach((el) => (el.onclick = () => {
    if (playing) { stopPlay(); stopSpeak(); } else startPlay();
    showStepPanel(currentStep);
  }));
}
function showStepPanel(i) {
  const s = STEPS[i], b = BUILDINGS[s.at];
  let h = `<div class="stepbox"><div class="k">第 ${i + 1} 站 / 共 ${STEPS.length} 站 · ${esc(s.name)} · 在 ${b.no} 号楼</div><p>${esc(s.what)}</p></div>`;
  h += '<div class="chips" style="margin:10px 0 4px">';
  if (i > 0) h += '<button class="chip" data-go="-1">‹ 上一站</button>';
  if (i < STEPS.length - 1) h += `<button class="chip" data-go="1" ${goldChip}>下一站：${esc(STEPS[i + 1].name)} ›</button>`;
  h += `<button class="chip" data-act="play">${playing ? '❚❚ 暂停自动讲解' : '▶ 自动讲解'}</button></div>`;
  h += '<h3>这一站的楼</h3>' + buildingHTML(s.at).replace('<h2>', '<h2 style="font-size:17px">');
  body.innerHTML = h;
  bindChips();
  body.scrollTop = 0;
  openPanel();
}
function showBuilding(id, fly) {
  lastSay = () => buildingSay(id);
  speak(buildingSay(id));
  body.innerHTML = buildingHTML(id);
  bindChips();
  body.scrollTop = 0;
  openPanel();
  focusBuilding(id);
  if (fly) flyTo(...viewFor(id));
}
function showMoney() {
  const o = MONEY;
  lastSay = () => o.lead;
  speak(o.lead);
  let h = `<span class="tag">投资速查</span><h2>${o.title}</h2><p class="lead">${o.lead}</p>`;
  h += '<h3>毛利率对比</h3><div class="legend"><span><i style="background:#B09673"></i>IP</span><span><i style="background:#8a7458"></i>EDA</span><span><i style="background:#313131"></i>卖芯片</span><span><i style="background:#B22E29"></i>设计服务</span></div><div class="bars">';
  for (const [k, v, kind] of o.margins) h += `<div class="bar ${kind.toLowerCase()}"><div class="lbl"><span>${k}</span><span>${v}%</span></div><div class="track"><div class="fill" style="width:${v}%"></div></div></div>`;
  h += `</div><p class="note">${o.marginsNote}</p><h3>市场有多大</h3><table>`;
  for (const [k, v] of o.sizes) h += `<tr><td>${k}</td><td style="text-align:right;white-space:nowrap;color:#B09673;font-weight:700">${v}</td></tr>`;
  h += '</table><div class="chips" style="margin-top:14px"><button class="chip" data-step="0" ' + goldChip + '>从第 1 站开始跟着图纸走 ›</button></div>';
  h += '<h3>数据来源</h3><ul class="src">' + SOURCES.map((s) => `<li>${esc(s)}</li>`).join('') + '</ul>';
  body.innerHTML = h;
  bindChips();
  body.scrollTop = 0;
  openPanel();
  focusBuilding(null);
  flyTo(...overviewView());
}
$('btnMoney').onclick = () => { stopPlay(); showMoney(); };

/* ---------- 楼栋菜单 ---------- */
const menu = $('stationMenu');
(function buildMenu() {
  let h = '<div class="group">按参观顺序</div>';
  for (const id of ORDER) h += `<button data-st="${id}"><span><b class="mno">${BUILDINGS[id].no}</b>${BUILDINGS[id].short}</span></button>`;
  menu.innerHTML = h;
  menu.querySelectorAll('[data-st]').forEach((el) => (el.onclick = () => { menu.classList.add('hidden'); stopPlay(); goStep(ORDER.indexOf(el.dataset.st)); }));
})();
$('btnStations').onclick = (e) => { e.stopPropagation(); menu.classList.toggle('hidden'); };
document.addEventListener('click', (e) => { if (!menu.contains(e.target) && e.target !== $('btnStations')) menu.classList.add('hidden'); });

/* ---------- 镜头 ---------- */
function overviewView() {
  return isMobile() ? [new THREE.Vector3(6, 46, 46), new THREE.Vector3(1, 0, 1)] : [new THREE.Vector3(8, 30, 36), new THREE.Vector3(1.5, 0, 1)];
}
function viewFor(id) {
  const L = LAYOUT[id];
  const target = new THREE.Vector3(L.x, Math.min(L.h * 0.45, 3.6), (L.z + AVENUE.z) / 2);
  const size = Math.max(L.w, L.d, L.h * 0.9);
  const dist = size * (isMobile() ? 2.6 : 1.9) + 6;
  const dir = new THREE.Vector3(0.5, 0.58, 1).normalize();
  return [target.clone().addScaledVector(dir, dist), target];
}
let fly = null;
function flyTo(pos, target, dur = 1.5) {
  fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), start: performance.now(), dur: dur * 1000 };
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// 选中的楼：名牌变色，楼体轻微泛出棕褐色
let focused = null;
const GLOW = new THREE.Color(0xB09673).multiplyScalar(0.14);
function restoreMats(id) {
  G[id]?.traverse((o) => { if (o.isMesh && o.userData.origMat) { o.material = o.userData.origMat; delete o.userData.origMat; } });
}
function focusBuilding(id) {
  if (focused === id) return;
  if (focused) { labels[focused].element.classList.remove('active'); restoreMats(focused); }
  focused = id;
  ipBlocks.forEach((c) => (c.userData.label.visible = id === 'ip'));
  if (!id) return;
  labels[id].element.classList.add('active');
  G[id].traverse((o) => {
    if (!o.isMesh || o.userData.origMat) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.some((m) => m.emissiveMap || m.transparent)) return;
    o.userData.origMat = o.material;
    const cl = ms.map((m) => { const c = m.clone(); c.emissive = (m.emissive ? m.emissive.clone() : new THREE.Color(0)).add(GLOW); return c; });
    o.material = Array.isArray(o.material) ? cl : cl[0];
  });
}

/* ---------- 跟着图纸走 ---------- */
let currentStep = 0, move = null;
function routeBetween(fromId, toId) {
  const a = new THREE.Vector3(...LAYOUT[fromId].front), b = new THREE.Vector3(...LAYOUT[toId].front);
  const y = 1.7;
  const pts = [bp.position.clone(), new THREE.Vector3(a.x, y, AVENUE.z), new THREE.Vector3(b.x, y, AVENUE.z), b];
  return pts;
}
function moveBlueprint(fromId, toId) {
  const pts = routeBetween(fromId, toId);
  let len = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); seg.push(d); len += d; }
  move = { pts, seg, len, start: performance.now(), dur: Math.min(3200, 900 + len * 110) };
}
function updateBar(i) {
  $('stepCount').textContent = `第 ${i + 1} 站 / 共 ${STEPS.length} 站`;
  $('stepName').textContent = STEPS[i].name;
  $('btnPrev').disabled = i === 0;
  $('btnNext').disabled = i === STEPS.length - 1;
}
function goStep(i, opts = {}) {
  i = Math.max(0, Math.min(STEPS.length - 1, i));
  const prev = STEPS[currentStep].at;
  currentStep = i;
  const s = STEPS[i];
  updateBar(i);
  bp.userData.setState(s.state);
  if (prev !== s.at) moveBlueprint(prev, s.at);
  focusBuilding(s.at);
  flyTo(...viewFor(s.at), 1.7);
  lastSay = () => s.say;
  if (!opts.silent) speak(s.say, playing ? onStepSpoken : null);
  showStepPanel(i);
  hideHint();
}
$('btnPrev').onclick = () => { stopPlay(); goStep(currentStep - 1); };
$('btnNext').onclick = () => { stopPlay(); goStep(currentStep + 1); };
$('btnRecenter').onclick = () => { stopPlay(); closePanel(); focusBuilding(null); flyTo(...overviewView()); };

let playing = false, playTimer = null;
function nextAuto() {
  if (!playing) return;
  if (currentStep >= STEPS.length - 1) { stopPlay(); return; }
  goStep(currentStep + 1);
  if (!voice.on) scheduleNext();
}
function onStepSpoken() { if (playing) playTimer = setTimeout(nextAuto, 900); }
function scheduleNext() { clearTimeout(playTimer); playTimer = setTimeout(nextAuto, Math.max(6500, STEPS[currentStep].what.length * 170)); }
function stopPlay() {
  playing = false;
  clearTimeout(playTimer);
  $('btnPlay').classList.remove('on');
  $('btnPlay').textContent = '▶ 跟着图纸走';
}
function startPlay() {
  playing = true;
  $('btnPlay').classList.add('on');
  $('btnPlay').textContent = '❚❚ 暂停';
  if (voice.on) speak(STEPS[currentStep].say, onStepSpoken); else scheduleNext();
}
$('btnPlay').onclick = () => {
  if (playing) { stopPlay(); stopSpeak(); showStepPanel(currentStep); return; }
  startPlay();
  showStepPanel(currentStep);
};

/* ---------- 点选楼栋 ---------- */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let downPos = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downPos = [e.clientX, e.clientY]; hideHint(); });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downPos || Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]) > 6) return;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(Object.values(G), true).find((h) => h.object.userData.bid);
  if (hit) { stopPlay(); showBuilding(hit.object.userData.bid, true); }
});

let hintGone = false;
function hideHint() { if (hintGone) return; hintGone = true; $('hint').classList.add('gone'); }
setTimeout(hideHint, 9000);

/* ---------- 动画 ---------- */
const clock = new THREE.Clock();
const tmp = new THREE.Vector3();
function animate() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, now = performance.now();
  if (fly) {
    const k = Math.min(1, (now - fly.start) / fly.dur), e = ease(k);
    camera.position.lerpVectors(fly.p0, fly.p1, e);
    controls.target.lerpVectors(fly.t0, fly.t1, e);
    if (k >= 1) fly = null;
  }
  if (move) {
    const k = Math.min(1, (now - move.start) / move.dur);
    let d = ease(k) * move.len, i = 0;
    while (i < move.seg.length - 1 && d > move.seg[i]) { d -= move.seg[i]; i++; }
    tmp.lerpVectors(move.pts[i], move.pts[i + 1], move.seg[i] ? Math.min(1, d / move.seg[i]) : 1);
    bpPos.copy(tmp);
    if (k >= 1) move = null;
  }
  bp.position.set(bpPos.x, bpPos.y + Math.sin(t * 2) * 0.08, bpPos.z);
  // 图纸始终大致朝向镜头，略微后仰
  tmp.set(camera.position.x, bp.position.y, camera.position.z);
  bp.lookAt(tmp);
  bp.rotateX(-0.35);
  const ring = bp.userData.ring;
  ring.position.set(bpPos.x, 0.2, bpPos.z);
  ring.scale.setScalar(1 + 0.12 * Math.sin(t * 3));
  ipBlocks.forEach((c, i) => { c.position.y = c.userData.baseY + Math.sin(t * 1.6 + i) * 0.12; c.rotation.y = t * 0.4 + i; });
  const mp = park.maskPlate(); if (mp) mp.rotation.y = t * 0.7;
  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  requestAnimationFrame(animate);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = isMobile() ? 58 : 45;
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  if (panelOpen) setSheet(sheet); else applyViewOffset();
});

/* ---------- 开场 ---------- */
const [ov0, ov1] = overviewView();
camera.position.copy(ov0).add(new THREE.Vector3(10, 14, 16));
controls.target.copy(ov1);
flyTo(ov0, ov1, 2.2);
updateBar(0);
animate();
$('loading').classList.add('done');
// 开场先展示大门的讲解
setTimeout(() => { body.innerHTML = buildingHTML('gate') + `<div class="chips" style="margin-top:14px"><button class="chip" data-step="0" ${goldChip}>开始参观：跟着芯片图纸走 ›</button><button class="chip" id="openMoney">钱怎么赚</button></div>`; bindChips(); $('openMoney').onclick = showMoney; openPanel(); }, 900);
