// 半导体城 · 整城 3D 地图：五个小区放在同一个场景里
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { C, box, road, plotFrame, tree } from './kit.js';
import * as Design from './d-design.js';
import * as Fab from './d-fab.js';
import * as Equip from './d-equip.js';
import * as Materials from './d-materials.js';
import * as Packaging from './d-packaging.js';

const MODS = [Design, Fab, Equip, Materials, Packaging];
const $ = (s) => document.querySelector(s);
const isMobile = () => innerWidth <= 760;
const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

/* ---------- 渲染器、场景 ---------- */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile() ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
const SHADOWS = !isMobile();
renderer.shadowMap.enabled = SHADOWS;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const labels = new CSS2DRenderer();
labels.domElement.className = 'labels';
canvas.after(labels.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(C.bg);
scene.fog = new THREE.Fog(C.bg, 230, 420);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
scene.add(new THREE.HemisphereLight(0xffffff, 0xe4ddd1, 1.0));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(60, 110, 70);
sun.castShadow = SHADOWS;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 110, bottom: -110, near: 10, far: 360 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xfff3e2, 0.4);
fill.position.set(-60, 40, -40);
scene.add(fill);

const camera = new THREE.PerspectiveCamera(isMobile() ? 55 : 42, 1, 0.3, 900);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.09, rotateSpeed: 0.6, zoomSpeed: 0.9, minDistance: 4, maxDistance: 330, maxPolarAngle: Math.PI * 0.46, screenSpacePanning: true });

/* ---------- 城市底图：大地、主路、支路、树 ---------- */
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 500), new THREE.MeshStandardMaterial({ color: C.ground, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);
// 主路从西往东：设计 → 制造 → 封测；南北支路接设备园区和材料园区
scene.add(road(-175, 0, -131, 0, 7));
scene.add(road(-65, 0, -33, 0, 7));
scene.add(road(33, 0, 65, 0, 7));
scene.add(road(131, 0, 175, 0, 7));
scene.add(road(0, -23, 0, -40, 7));
scene.add(road(0, 23, 0, 31, 7));
// 主路两端的路名
function roadSign(text, x, z, cls = '') {
  const d = document.createElement('div');
  d.className = 'roadsign ' + cls; d.innerHTML = text;
  const o = new CSS2DObject(d); o.position.set(x, 0.5, z); scene.add(o); return d;
}
roadSign('芯片大道 · 上游 →', -158, -6);
roadSign('中游 →', -49, -6);
roadSign('下游 →', 49, -6);
roadSign('↑ 设备园区', 6.5, -32, 'v');
roadSign('↓ 材料园区', 6.5, 27, 'v');
// 小区之间的绿化带和树
const rng = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
for (let i = 0; i < 140; i++) {
  const x = -175 + rng() * 350, z = -90 + rng() * 190;
  if (Math.abs(z) < 6) continue;
  const inPlot = MODS.some(({ info: { plot: p } }) => Math.abs(x - p.x) < p.w / 2 + 3 && Math.abs(z - p.z) < p.d / 2 + 3);
  if (inPlot || (Math.abs(x) < 6 && z > -45 && z < 35)) continue;
  scene.add(tree(x, z, 1 + rng() * 0.6));
}

/* ---------- 搭五个小区 ---------- */
const D = {}; // id -> { info, group, stations, update, signEl, pills }
const pickables = [];
const loading = $('#loading');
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
  // 原页面的 2D 文字标签在整城里不用，统一去掉，由这里的标签代替
  const css = []; g.traverse((o) => { if (o.isCSS2DObject) css.push(o); });
  css.forEach((o) => o.parent.remove(o));
  g.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.cityDistrict = info.id;
    pickables.push(o);
    if (SHADOWS && o.castShadow && o.geometry) {
      o.geometry.computeBoundingSphere?.();
      if ((o.geometry.boundingSphere?.radius || 1) * Math.max(o.scale.x, 1) < 0.18) o.castShadow = false;
    }
  });
  frame.traverse((o) => { if (o.isMesh) { o.userData.cityDistrict = info.id; pickables.push(o); } });
  const stations = res.stations.map((s, i) => {
    const f = new THREE.Vector3(...s.focus).applyMatrix4(g.matrixWorld);
    const dir = new THREE.Vector3(...(s.dir || [0.3, 0.7, 1])).normalize();
    return { ...s, no: s.no || String(i).padStart(2, '0'), index: i, world: f, dir };
  });
  // 小区名牌（全城视角时显示）
  const sd = document.createElement('div');
  sd.className = 'dsign';
  sd.innerHTML = `<span class="tier">${info.tier}</span><b>${info.name}</b><span class="tag">${info.tagline}</span>`;
  sd.addEventListener('pointerdown', (e) => e.stopPropagation());
  sd.addEventListener('click', (e) => { e.stopPropagation(); go(info.id, 0); });
  const so = new CSS2DObject(sd);
  so.position.set(p.x, 13, p.z + (info.id === 'materials' ? -6 : 0));
  scene.add(so);
  // 站点小牌（进入小区后显示）
  const pills = stations.map((s) => {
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
    return { o, d };
  }).filter(Boolean);
  D[info.id] = { info, group: g, stations, update: res.update, setActive: res.setActive, sources: res.sources || [], signEl: sd, signObj: so, pills };
}
const ORDER = ['design', 'fab', 'equip', 'materials', 'packaging'].filter((id) => D[id]);

/* ---------- 镜头飞行 ---------- */
let fly = null;
function flyTo(pos, target, dur = 1.1) {
  fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), start: performance.now(), dur: dur * 1000 };
}
function stationView(s) {
  const k = isMobile() ? 1.35 : 1;
  return s.world.clone().add(s.dir.clone().multiplyScalar(s.dist * k));
}
const CITY_VIEW = () => ({ pos: new THREE.Vector3(10, isMobile() ? 300 : 210, isMobile() ? 250 : 175), target: new THREE.Vector3(0, 0, 6) });

/* ---------- 状态与界面 ---------- */
let cur = null; // 当前小区 id；null = 全城
let idx = 0;
let expanded = false;
const dock = $('#dock'), card = $('#card'), sheet = $('#sheet');

function renderChips() {
  $('#chips').innerHTML = ORDER.map((id) => {
    const i = D[id].info;
    return `<button class="chip${cur === id ? ' on' : ''}" data-d="${id}"><span>${i.tier}</span>${i.name}</button>`;
  }).join('');
}
$('#chips').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) go(b.dataset.d, 0); });

function rowsHTML(rows) {
  return rows.filter((r) => r && r[1]).map(([k, v]) => `<div class="row"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`).join('');
}
function sourcesHTML(list) {
  if (!list || !list.length) return '';
  const items = list.map((s) => `<li>${esc(Array.isArray(s) ? s.join('：') : typeof s === 'string' ? s : s.title || s.name || '')}</li>`).join('');
  return `<details class="src"><summary>本小区数据来源</summary><ul>${items}</ul></details>`;
}

function render() {
  document.body.classList.toggle('in-district', !!cur);
  renderChips();
  // 名牌和站点小牌
  for (const id of ORDER) {
    const d = D[id];
    d.signEl.classList.toggle('dim', !!cur && cur !== id);
    d.signObj.visible = !cur || cur !== id;
    d.pills.forEach((p, i) => { p.o.visible = cur === id; p.d.classList.toggle('on', cur === id && idx === i + 1); });
    if (d.setActive) d.setActive(cur === id ? d.stations[idx]?.id : null);
  }
  if (!cur) {
    $('#crumb').textContent = '全城俯瞰';
    card.innerHTML = `<div class="ttl">五个小区，一条主路</div><div class="lead">从西往东：设计 → 制造 → 封测；设备园区在晶圆厂北边，材料园区在南边。点名牌或下面的按钮进小区。</div>`;
    $('#prev').disabled = true; $('#next').disabled = false;
    setExpanded(false);
    $('#expand').hidden = true;
    return;
  }
  const d = D[cur], s = d.stations[idx];
  $('#crumb').textContent = d.info.name;
  $('#expand').hidden = false;
  $('#prev').disabled = false; $('#next').disabled = false;
  card.innerHTML = `<div class="meta"><b>${esc(s.no)}</b> / ${d.stations.length - 1} · ${esc(s.tag || d.info.name)}</div><div class="ttl">${esc(s.name)}</div><div class="lead">${esc(s.lead)}</div>`;
  sheet.innerHTML = `<div class="sh-head"><span class="meta">${esc(d.info.tier)} · ${esc(d.info.name)} · ${esc(s.no)}</span><h2>${esc(s.name)}</h2><p class="lead">${esc(s.lead)}</p></div>${rowsHTML(s.rows || [])}${idx === 0 ? sourcesHTML(d.sources) + `<a class="oldlink" href="${d.info.oldPage}">打开这个小区原来的单独页面 ›</a>` : ''}`;
  sheet.scrollTop = 0;
}
function setExpanded(v) {
  expanded = v;
  document.body.classList.toggle('expanded', v);
  $('#expand').textContent = v ? '收起讲解' : '展开讲解';
  resize();
}
$('#expand').addEventListener('click', () => setExpanded(!expanded));
card.addEventListener('click', () => { if (cur) setExpanded(!expanded); });

function go(id, i = 0, fast = false) {
  if (!id) {
    cur = null; idx = 0;
    const v = CITY_VIEW(); flyTo(v.pos, v.target, fast ? 0.01 : 1.3);
    history.replaceState(null, '', '#');
  } else {
    const d = D[id]; if (!d) return;
    cur = id; idx = Math.max(0, Math.min(i, d.stations.length - 1));
    const s = d.stations[idx];
    flyTo(stationView(s), s.world, fast ? 0.01 : 1.2);
    history.replaceState(null, '', `#${id}/${s.id}`);
  }
  render();
}
function step(dlt) {
  if (!cur) { go(ORDER[0], 0); return; }
  const d = D[cur];
  let i = idx + dlt;
  if (i >= d.stations.length) { const n = ORDER.indexOf(cur) + 1; if (n < ORDER.length) return go(ORDER[n], 0); return go(null); }
  if (i < 0) { const n = ORDER.indexOf(cur) - 1; if (n >= 0) return go(ORDER[n], D[ORDER[n]].stations.length - 1); return go(null); }
  go(cur, i);
}
$('#prev').addEventListener('click', () => step(-1));
$('#next').addEventListener('click', () => step(1));
$('#home').addEventListener('click', () => go(null));
addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'Escape') go(null); });

// 站点目录
const menu = $('#menu');
$('#list').addEventListener('click', () => {
  if (!menu.hidden) { menu.hidden = true; return; }
  menu.innerHTML = ORDER.map((id) => {
    const d = D[id];
    return `<div class="grp${cur === id ? ' on' : ''}"><div class="gh">${d.info.tier} · ${d.info.name}</div>${d.stations.map((s) => `<button data-d="${id}" data-i="${s.index}"${cur === id && idx === s.index ? ' class="on"' : ''}><i>${esc(s.no)}</i>${esc(s.name)}</button>`).join('')}</div>`;
  }).join('');
  menu.hidden = false;
  menu.querySelector('.grp.on')?.scrollIntoView({ block: 'start' });
});
menu.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { menu.hidden = true; go(b.dataset.d, +b.dataset.i); } });

/* ---------- 点模型 ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; fly = null; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  menu.hidden = true;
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

/* ---------- 尺寸：讲解展开时把画面中心让出来，模型不被挡 ---------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  labels.setSize(w, h);
  camera.aspect = w / h;
  camera.clearViewOffset();
  if (expanded) {
    if (isMobile()) { const sh = sheet.offsetHeight || h * 0.45; camera.setViewOffset(w, h, 0, (sh + 40) * 0.5, w, h); }
    else { const sw = (sheet.offsetWidth || 420) + 24; camera.setViewOffset(w, h, -sw * 0.5, 0, w, h); }
  }
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

/* ---------- 循环 ---------- */
const clock = new THREE.Clock();
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function loop() {
  const t = clock.getElapsedTime();
  if (fly) {
    const k = Math.min(1, (performance.now() - fly.start) / fly.dur), e = ease(k);
    camera.position.lerpVectors(fly.p0, fly.p1, e);
    controls.target.lerpVectors(fly.t0, fly.t1, e);
    if (k >= 1) fly = null;
  }
  controls.update();
  for (const id of ORDER) {
    const d = D[id];
    if (!d.update) continue;
    // 只动看得见的那个小区，省电
    if (!cur || cur === id) { try { d.update(t); } catch (e) { d.update = null; console.error(e); } }
  }
  renderer.render(scene, camera);
  labels.render(scene, camera);
  requestAnimationFrame(loop);
}

// 起步
resize();
const [hd, hs] = decodeURIComponent(location.hash.slice(1)).split('/');
if (hd && D[hd]) {
  const i = Math.max(0, D[hd].stations.findIndex((s) => s.id === hs));
  const v = CITY_VIEW(); camera.position.copy(v.pos); controls.target.copy(v.target);
  go(hd, i);
} else {
  const v = CITY_VIEW();
  camera.position.copy(v.pos).add(new THREE.Vector3(-60, 40, 60)); controls.target.copy(v.target);
  go(null);
}
loading.remove();
setTimeout(() => $('#hint')?.classList.add('gone'), 6000);
loop();
