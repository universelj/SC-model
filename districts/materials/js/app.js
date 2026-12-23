// 材料小区的独立浏览页：相机、导览、讲解面板。3D 小区本身在 district.js 里，可以单独挂到主城。
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createMaterialsDistrict } from './district.js';
import { OVERVIEW, MATERIALS, LOCAL_BARS, LOCAL_BARS_NOTE, SOURCES } from './data.js';

const $ = (id) => document.getElementById(id);
const isMobile = () => window.innerWidth <= 760;

/* ---------- 渲染器 ---------- */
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
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
Object.assign(labelRenderer.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: '5' });
$('app').insertBefore(labelRenderer.domElement, $('scene').nextSibling);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f2ee);
scene.fog = new THREE.Fog(0xf4f2ee, 90, 190);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;

const camera = new THREE.PerspectiveCamera(isMobile() ? 58 : 45, window.innerWidth / window.innerHeight, 0.5, 400);
camera.position.set(0, 70, 80);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.09;
controls.rotateSpeed = 0.6;
controls.maxPolarAngle = Math.PI * 0.46;
controls.minDistance = 6;
controls.maxDistance = 130;
controls.screenSpacePanning = true;

scene.add(new THREE.HemisphereLight(0xffffff, 0xe6dfd3, 0.95));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(30, 60, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(isMobile() ? 1024 : 2048, isMobile() ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 160 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.04;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xfff4e6, 0.45);
fill.position.set(-40, 20, -20);
scene.add(fill);

/* ---------- 小区 ---------- */
const district = createMaterialsDistrict({ materials: MATERIALS, onPick: (id) => { stopPlay(); go(indexOf(id)); } });
scene.add(district.group);
// 小区外的一圈浅色地面，让边缘不突兀
const outer = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: 0xf1eee8, roughness: 1 }));
outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; outer.receiveShadow = true;
scene.add(outer);

const STOPS = district.stations;   // 0 = 总览，1..8 = 各材料
const indexOf = (id) => Math.max(0, STOPS.findIndex((s) => s.id === id));
const matOf = (id) => MATERIALS.find((m) => m.id === id);

/* ---------- 相机移动 ---------- */
let tween = null;
function flyTo(stop, dur = 1.4) {
  const toTarget = stop.target.clone();
  let view = stop.view.clone();
  if (isMobile()) view.multiplyScalar(stop.id === 'overview' ? 1.35 : 1.25);
  else {
    // 电脑上右边有讲解面板：把看的点往右挪一点，让建筑落在画面左侧空处
    const right = new THREE.Vector3().crossVectors(view.clone().negate(), new THREE.Vector3(0, 1, 0)).normalize();
    toTarget.add(right.multiplyScalar(view.length() * 0.17));
  }
  const toPos = toTarget.clone().add(view);
  tween = { t: 0, dur, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos, toTarget };
}
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/* ---------- 讲解面板 ---------- */
const panel = $('panel'), body = $('panelBody');
function openPanel(html) {
  body.innerHTML = html;
  body.scrollTop = 0;
  panel.classList.remove('hidden');
  document.body.classList.add('panel-open');
}
function closePanel() {
  panel.classList.add('hidden');
  document.body.classList.remove('panel-open');
}
$('panelClose').onclick = closePanel;

const row = (k, v, cls = '') => `<tr class="${cls}"><td class="k">${k}</td><td>${v}</td></tr>`;

function barsHtml() {
  return `<div>${LOCAL_BARS.map(([n, v]) => `<div class="bar ${v < 20 ? 'low' : ''}"><div class="lbl"><span>${n}</span><span>约 ${v}%</span></div><div class="track"><div class="fill" style="width:${v * 2}%"></div></div></div>`).join('')}</div><div class="note">${LOCAL_BARS_NOTE}</div>`;
}

function overviewHtml() {
  return `<span class="tag">${OVERVIEW.tag}</span>
  <h2><span class="no">${OVERVIEW.no}</span>${OVERVIEW.name}</h2>
  <p class="lead">${OVERVIEW.lead}</p>
  <table>${OVERVIEW.facts.map(([k, v]) => row(k, v)).join('')}</table>
  <h3>八种材料，一句话结论</h3>
  <ul class="conclude">${MATERIALS.map((m) => `<li data-go="${m.id}"><span class="cn">${m.no} ${m.name}</span><span>${m.oneLine}</span></li>`).join('')}</ul>
  <h3>国产化率大致对比</h3>${barsHtml()}
  <h3>投资视角</h3><div class="stepbox"><p>${OVERVIEW.invest}</p></div>
  <h3>数据出处</h3><ul class="src">${SOURCES.map((s) => `<li>${s}</li>`).join('')}</ul>`;
}

function materialHtml(m, i) {
  const prev = STOPS[i - 1], next = STOPS[i + 1];
  return `<span class="tag">${m.tag}</span>
  <h2><span class="no">${m.no}</span>${m.name}</h2>
  <div class="oneline">${m.oneLine}</div>
  <h3>它是什么</h3><p class="lead">${m.what}</p>
  <div class="stepbox"><div class="k">喂给哪道工序 · 送到晶圆厂“${m.feedsTo}”</div><p>${m.feeds}</p></div>
  <h3>市场与格局</h3>
  <table>
    ${row('市场规模', m.market)}
    ${row('国产化率', m.local)}
    ${row('海外龙头', m.leaders)}
    ${row('国内代表', m.china)}
  </table>
  <h3>投资人怎么看</h3>
  <table>
    ${row('看点', m.upside)}
    ${row('风险', m.risk, 'risk')}
  </table>
  <h3>出处</h3><ul class="src">${m.sources.map((s) => `<li>${s}</li>`).join('')}</ul>
  <div class="note">国产化率为行业综合估算，不同机构口径（按金额、按品类、按客户）差别很大，看相对高低即可。</div>
  <h3>继续逛</h3><div class="chips">
    ${prev ? `<button class="chip" data-go="${prev.id}">‹ ${prev.name}</button>` : ''}
    ${next ? `<button class="chip" data-go="${next.id}">${next.name} ›</button>` : `<button class="chip" data-go="overview">回到总览</button>`}
  </div>`;
}

body.addEventListener('click', (e) => {
  const t = e.target.closest('[data-go]');
  if (t) { stopPlay(); go(indexOf(t.dataset.go)); }
});

$('btnCompare').onclick = () => {
  stopPlay();
  openPanel(`<span class="tag">对比</span><h2>国产化率大致对比</h2><p class="lead">越“普通”的材料国产越多，越接近最先进制程越少。条越短，替代空间越大，难度也越高。</p>${barsHtml()}
  <h3>八种材料，一句话结论</h3><ul class="conclude">${MATERIALS.map((m) => `<li data-go="${m.id}"><span class="cn">${m.no} ${m.name}</span><span>${m.oneLine}</span></li>`).join('')}</ul>`);
};

/* ---------- 站点菜单 ---------- */
const menu = $('stationMenu');
function buildMenu() {
  menu.innerHTML = STOPS.map((s, i) => {
    const m = matOf(s.id);
    return `<button data-i="${i}" class="${i === cur ? 'on' : ''}"><span class="mno">${s.no}</span>${s.id === 'overview' ? '材料小区总览' : m.name}<span class="mkind">${s.id === 'overview' ? '' : m.building}</span></button>`;
  }).join('');
}
menu.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-i]');
  if (!b) return;
  menu.classList.add('hidden');
  stopPlay();
  go(Number(b.dataset.i));
});
$('btnStations').onclick = () => { buildMenu(); menu.classList.toggle('hidden'); };

/* ---------- 导览 ---------- */
let cur = 0;
function go(i, openInfo = true) {
  cur = (i + STOPS.length) % STOPS.length;
  const s = STOPS[cur];
  flyTo(s);
  district.setActive(s.id === 'overview' ? null : s.id);
  $('stepCount').textContent = `第 ${cur} 站 / 共 ${STOPS.length - 1} 站`;
  $('stepName').textContent = s.id === 'overview' ? '材料小区总览' : matOf(s.id).name;
  $('btnPrev').disabled = false;
  if (openInfo) openPanel(s.id === 'overview' ? overviewHtml() : materialHtml(matOf(s.id), cur));
  hideHint();
}
$('btnPrev').onclick = () => { stopPlay(); go(cur - 1); };
$('btnNext').onclick = () => { stopPlay(); go(cur + 1); };

let playTimer = null;
function stopPlay() {
  if (playTimer) { clearInterval(playTimer); playTimer = null; }
  $('btnPlay').classList.remove('on');
  $('btnPlay').textContent = '▶ 自动导览';
}
$('btnPlay').onclick = () => {
  if (playTimer) return stopPlay();
  $('btnPlay').classList.add('on');
  $('btnPlay').textContent = '❚❚ 暂停';
  go(cur + 1);
  playTimer = setInterval(() => go(cur + 1), 9000);
};

/* ---------- 点击选取 ---------- */
const ray = new THREE.Raycaster();
const ptr = new THREE.Vector2();
let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; menu.classList.add('hidden'); });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  ptr.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(district.pickables, false)[0];
  if (hit) { stopPlay(); go(indexOf(hit.object.userData.stationId)); }
});
// 鼠标移到建筑上时变成手形
renderer.domElement.addEventListener('pointermove', (e) => {
  if (isMobile()) return;
  ptr.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  renderer.domElement.style.cursor = ray.intersectObjects(district.pickables, false).length ? 'pointer' : '';
});

let hintTimer = setTimeout(hideHint, 7000);
function hideHint() { $('hint').classList.add('gone'); clearTimeout(hintTimer); }

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { stopPlay(); go(cur + 1); }
  if (e.key === 'ArrowLeft') { stopPlay(); go(cur - 1); }
  if (e.key === 'Escape') closePanel();
});

/* ---------- 动画循环 ---------- */
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  if (tween) {
    tween.t += dt / tween.dur;
    const k = ease(Math.min(tween.t, 1));
    camera.position.lerpVectors(tween.fromPos, tween.toPos, k);
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
    if (tween.t >= 1) tween = null;
  }
  district.update(t);
  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  requestAnimationFrame(frame);
}
flyTo(STOPS[0], 0.01);
frame();
// 首次打开：飞到总览并显示讲解
setTimeout(() => {
  $('loading').classList.add('done');
  go(0, !isMobile());
}, 300);
