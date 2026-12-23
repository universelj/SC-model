import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildFactory, makeHeroWafer, STATION_ORDER, VIEW_DIR, RAIL } from './factory.js';
import { OVERVIEW, STEPS, MACHINES, PARTS, SOURCES } from './data.js';
import { machineSay, partSay, overviewSay } from './narration.js';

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
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.inset = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
labelRenderer.domElement.style.zIndex = '5';
$('app').insertBefore(labelRenderer.domElement, $('scene').nextSibling);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f2ee);
scene.fog = new THREE.Fog(0xf4f2ee, 45, 110);
// 环境反射：让金属、玻璃有真实的高光
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(isMobile() ? 60 : 48, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(4, 24, 30);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.09;
controls.rotateSpeed = 0.6;
controls.zoomSpeed = 0.8;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 1.5;
controls.maxDistance = 60;
controls.screenSpacePanning = true;

// 灯光
scene.add(new THREE.HemisphereLight(0xffffff, 0xe6dfd3, 0.9));
// 主光：跟着镜头看的地方移动，只给当前展位打阴影，手机上也流畅
const sun = new THREE.DirectionalLight(0xffffff, 1.7);
sun.castShadow = true;
sun.shadow.mapSize.set(isMobile() ? 1024 : 2048, isMobile() ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xfff4e6, 0.5);
fill.position.set(-15, 8, 10);
scene.add(fill);

/* ---------- 搭建工厂 ---------- */
const factory = buildFactory(scene, {
  machines: MACHINES,
  onPickMachine: (id) => { stopPlay(); focusMachine(id, true); },
  onPickPart: (id) => { stopPlay(); showPart(id); },
});

// 离子注入机、CMP 的部件讲解：data.js 里还没有时用这里的（data.js 补上后自动以 data.js 为准）
const EXTRA_PARTS = {
  ionSource: { title: '离子源', of: 'implant', lead: '把含硼、磷、砷的气体通进一个小腔体，用灯丝放电把它们电离成带电的离子，再用电场把离子“吸”出来，形成一束离子流。', extra: '灯丝等部件在高温下会慢慢损耗，是要定期更换的耗材。' },
  analyzerMagnet: { title: '质量分析磁铁', of: 'implant', lead: '离子束经过一块大电磁铁时会拐弯，越重的离子拐得越少。只有想要的那一种离子刚好拐过弯道，其他杂质撞到管壁被挡掉，保证打进硅里的是“纯”的。' },
  accelTube: { title: '加速管', of: 'implant', lead: '一节节电极和绝缘环叠成的管子，沿途加上高电压，把离子加速到需要的能量。能量越高，离子打进硅里越深；高能注入机就是加速本领最强的那一类，技术也最难。' },
  beamline: { title: '扫描与束流线', of: 'implant', lead: '细细的离子束先被扫描板来回快速扫开，像扇子一样铺开；再经过平行磁铁，理成一条又宽又平行的“束流带”，让晶圆每个位置挨到的离子一样多。' },
  endStation: { title: '靶室（晶圆台）', of: 'implant', lead: '真空腔里，晶圆竖着夹在台子上，一边上下移动一边穿过束流带，整片被均匀地“喷”到。台子还能倾斜角度、控制温度。打进去多少个离子（剂量）要控制得非常准。' },
  implantLoad: { title: '装载口', of: 'implant', lead: '晶圆盒放在这里，机械手把晶圆经过“过渡舱”送进真空靶室，注入完再取回来。' },
  cmpPlaten: { title: '抛光台和抛光垫', of: 'cmp', lead: '大圆盘一直在转，上面贴着一层带沟槽的抛光垫，像一张很细的砂纸。沟槽让抛光液均匀铺开。抛光垫用久了会磨损，是消耗品。', extra: '抛光垫、抛光液都属于半导体材料赛道，国内代表有鼎龙股份（抛光垫）、安集科技（抛光液）。' },
  cmpHead: { title: '抛光头', of: 'cmp', lead: '把晶圆正面朝下吸住，压在转动的抛光垫上，自己也在转，同时来回摆动。头里分成几圈气囊，可以分区调压力，让整片晶圆磨得一样平。' },
  slurryArm: { title: '研磨液滴管', of: 'cmp', lead: '把抛光液（研磨液）滴到抛光垫上。抛光液里有纳米级的磨粒和化学药剂：药剂先把表面“软化”，磨粒再把它磨掉，“化学 + 机械”的名字就是这么来的。' },
  conditioner: { title: '修整器', of: 'cmp', lead: '一块镶着金刚石颗粒的小盘，在抛光垫上来回扫，把被磨平、堵住的垫子重新“打毛”，让抛光速度保持稳定。' },
  cmpClean: { title: '清洗干燥模块', of: 'cmp', lead: '抛完的晶圆沾满抛光液和磨粒，先用海绵滚刷和兆声波清洗，再高速甩干，干干净净地放回晶圆盒，业内叫“干进干出”。' },
  cmpLoad: { title: '装载口', of: 'cmp', lead: '晶圆盒放在这里，机械手把晶圆送去抛光，洗干净、甩干后再放回来。' },
};
const partInfo = (pid) => PARTS[pid] || EXTRA_PARTS[pid];
const sayPart = (pid) => (PARTS[pid] ? partSay(pid) : (() => { const p = EXTRA_PARTS[pid]; return p.title + '。' + p.lead + (p.extra || ''); })());
// 这台设备有没有 3D 部件（离子注入、CMP 已做成真机，即使 data.js 里还标着“仅文字介绍”）
const has3D = (id) => Object.keys(factory.stations[id]?.parts || {}).length > 0;
const isWip = (id) => !!MACHINES[id]?.placeholder && !has3D(id);
const partsOf = (id) => (MACHINES[id]?.parts?.length ? MACHINES[id].parts : Object.keys(factory.stations[id]?.parts || {})).filter((p) => partInfo(p));
const tagOf = (id) => (MACHINES[id].placeholder && has3D(id) ? '可拆看部件' : MACHINES[id].tag);

// 主角晶圆和每一步的停靠位置
const hero = makeHeroWafer();
scene.add(hero);
// 统一的站点编号（和墙上编号牌、站牌一致）
const STATION_NO = { entry: '00', clean: '01', depo: '02', track: '03', scanner: '04', etch: '05', strip: '06', metro: '07', implant: '08', cmp: '09' };
// “你的晶圆”标签
const heroTagDiv = document.createElement('div');
heroTagDiv.className = 'herowrap';
heroTagDiv.innerHTML = '<span class="herotag">你的晶圆</span><span class="heroline"></span>';
const heroTag = new CSS2DObject(heroTagDiv);
heroTag.position.set(0, 0.01, 0);
hero.add(heroTag);
const ANCH = factory.anchors;
// 晶圆在两站之间：先退到设备前方，升到天车轨道高度，平移，再降下来进入下一台设备
const TRAVEL_Y = RAIL.y - 0.75, FRONT_Z = -0.4;
function approachOf(id) {
  const a = ANCH[id];
  if (a.approach) return [new THREE.Vector3(a.approach[0].x, a.approach[0].y, FRONT_Z), ...a.approach.map((p) => p.clone())];
  return [new THREE.Vector3(a.pos.x, a.pos.y, FRONT_Z)];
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
  // 曝光：掩膜和光线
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
    g.fillText('掩膜版', x0, 11);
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


/* ---------- 语音讲解（浏览器自带的语音合成，不需要音频文件） ---------- */
const voice = { on: false, supported: 'speechSynthesis' in window, zh: null, token: 0, rate: 1.0 };
const RATES = [1.0, 1.2, 0.85];
function pickVoice() {
  if (!voice.supported) return;
  const vs = window.speechSynthesis.getVoices();
  // 优先挑更自然的普通话声音：Edge 的在线神经语音、iPhone 下载的“增强/优化”语音
  const zh = vs.filter((v) => /zh[-_]CN/i.test(v.lang));
  const good = /Natural|Neural|Online|Xiaoxiao|Yunxi|Enhanced|Premium|增强|优化/i;
  voice.zh = zh.find((v) => good.test(v.name)) || zh.find((v) => /Tingting|婷婷|Lili/i.test(v.name)) || zh[0]
    || vs.find((v) => /^zh/i.test(v.lang) && !/HK|TW/i.test(v.lang)) || null;
}
if (voice.supported) {
  pickVoice();
  window.speechSynthesis.onvoiceschanged = pickVoice;
}
function stopSpeak() {
  voice.token++;
  if (voice.supported) window.speechSynthesis.cancel();
}
// 把讲解词按句子切开排队朗读（太长的一句在部分浏览器里会被截断）
function speak(text, onDone) {
  if (!voice.on || !voice.supported || !text) return;
  const my = ++voice.token;
  const synth = window.speechSynthesis;
  if (synth.speaking || synth.pending) synth.cancel();
  const parts = text.split(/(?<=[。！？；])/).map((x) => x.trim()).filter(Boolean);
  parts.forEach((t, i) => {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'zh-CN';
    if (voice.zh) u.voice = voice.zh;
    u.rate = voice.rate;
    if (i === parts.length - 1) u.onend = () => { if (my === voice.token && onDone) onDone(); };
    synth.speak(u);
  });
}
function setVoice(on) {
  voice.on = on && voice.supported;
  const b = $('btnVoice');
  b.classList.toggle('on', voice.on);
  b.setAttribute('aria-pressed', String(voice.on));
  b.textContent = voice.on ? '讲解中' : '语音讲解';
  if (!voice.on) stopSpeak();
}
let lastSay = () => STEPS[currentStep].say;
$('btnVoice').onclick = () => {
  if (!voice.supported) {
    alert('这个浏览器不支持语音朗读，可以换用 Safari 或 Chrome 试试。');
    return;
  }
  if (voice.on) { setVoice(false); return; }
  setVoice(true);
  // iPhone 要求在点击时开始第一次朗读
  speak(lastSay(), playing ? onStepSpoken : null);
};

/* ---------- 面板 ---------- */
const panel = $('panel');
const body = $('panelBody');
const foot = $('panelFoot');
// 卡片底部固定的“上一步 / 下一步 / 结束”：只在跟着晶圆走的讲解里出现，手机上也始终点得到
function setFoot(html) {
  foot.innerHTML = html || '';
  foot.classList.toggle('hidden', !html);
  foot.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { stopPlay(); goStep(currentStep + Number(b.dataset.go)); }));
  foot.querySelectorAll('[data-act="end"]').forEach((b) => (b.onclick = endTour));
}
function endTour() {
  stopPlay();
  stopSpeak();
  highlight(null);
  focusStation(null);
  closePanel();
  flyTo(...overviewView());
}

let panelOpen = false;
// 手机上讲解卡片是可拖动的底部抽屉：收起 / 半屏 / 全屏三档
let sheet = 'half';
const sheetPx = () => ({ peek: 118, half: Math.round(window.innerHeight * 0.45), full: Math.round(window.innerHeight * 0.88) });
function panelCover() {
  if (!isMobile() || !panelOpen) return 0;
  return panel.getBoundingClientRect().height || sheetPx()[sheet];
}
function setSheet(state) {
  sheet = state;
  panel.dataset.sheet = state;
  document.body.classList.toggle('sheet-peek', state === 'peek');
  if (isMobile()) panel.style.height = sheetPx()[state] + 'px';
  else panel.style.height = '';
  applyViewOffset();
}
// 拖动抽屉把手：松手后吸附到最近的一档；轻点则在三档之间切换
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
    const hpx = Math.min(window.innerHeight * 0.9, Math.max(90, h0 - dy));
    panel.style.height = hpx + 'px';
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    panel.classList.remove('dragging');
    if (moved < 6) { setSheet(sheet === 'peek' ? 'half' : sheet === 'half' ? 'full' : 'half'); return; }
    const hNow = panel.getBoundingClientRect().height;
    const opts = sheetPx();
    const best = Object.keys(opts).reduce((a, b) => (Math.abs(opts[a] - hNow) < Math.abs(opts[b] - hNow) ? a : b));
    setSheet(best);
  };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', end);
})();
// 讲解卡片挡住一块画面时，把画面往没被挡住的地方挪
function applyViewOffset() {
  const w = window.innerWidth, h = window.innerHeight;
  if (isMobile() && panelOpen) camera.setViewOffset(w, h, 0, Math.min(panelCover(), h * 0.6) / 2, w, h);
  // 电脑上讲解卡片在右边，把画面往左挪半个卡片宽
  else if (!isMobile() && panelOpen) camera.setViewOffset(w, h, (panel.offsetWidth + 14) / 2, 0, w, h);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
function openPanel() {
  const wasOpen = panelOpen;
  panel.classList.remove('hidden');
  document.body.classList.add('panel-open');
  panelOpen = true;
  if (!wasOpen || sheet === 'peek') setSheet(isMobile() ? 'half' : sheet);
  else applyViewOffset();
}
function closePanel() {
  panel.classList.add('hidden');
  document.body.classList.remove('panel-open');
  panelOpen = false;
  applyViewOffset();
  // 卡片收起后重新取景，让设备占满画面
  if (focused && !move) flyToStation(focused, 0.8);
}
$('panelClose').onclick = closePanel;
$('panelRecenter').onclick = () => { if (focused) flyToStation(focused, 0.9); else flyTo(...overviewView()); };

function esc(s) { return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

function machineHTML(id) {
  const m = MACHINES[id];
  let h = `<span class="tag${isWip(id) ? ' wip' : ''}">${esc(tagOf(id))}</span><h2>${esc(m.title)}</h2><p class="lead">${esc(m.lead)}</p>`;
  if (m.sections?.length) {
    h += '<table>';
    for (const [k, v] of m.sections) h += `<tr class="${k === '投资人视角' ? 'invest' : ''}"><td class="k">${esc(k)}</td><td>${esc(v)}</td></tr>`;
    h += '</table>';
  }
  const ps = partsOf(id);
  if (ps.length) {
    h += '<h3>点开看关键部件</h3><div class="chips">';
    for (const p of ps) h += `<button class="chip" data-part="${p}">${esc(partInfo(p).title)}</button>`;
    h += '</div>';
  }
  if (isWip(id)) h += '<p class="note">这一站目前只有文字介绍，3D 设备会在后续版本补上。</p>';
  return h;
}

function bindChips() {
  body.querySelectorAll('[data-part]').forEach((b) => (b.onclick = () => { stopPlay(); showPart(b.dataset.part); }));
  body.querySelectorAll('[data-machine]').forEach((b) => (b.onclick = () => focusMachine(b.dataset.machine, true)));
  body.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { stopPlay(); goStep(currentStep + Number(b.dataset.go)); }));
  body.querySelectorAll('[data-act="rate"]').forEach((b) => (b.onclick = () => {
    voice.rate = RATES[(RATES.indexOf(voice.rate) + 1) % RATES.length];
    b.textContent = `语速 ${voice.rate.toFixed(2).replace(/0$/, '')}×`;
    if (voice.on) speak(lastSay(), playing ? onStepSpoken : null);
  }));
  body.querySelectorAll('[data-act="play"]').forEach((b) => (b.onclick = () => {
    if (playing) { stopPlay(); stopSpeak(); } else startPlay();
    showStepPanel(currentStep);
  }));
}

function showStepPanel(i) {
  const s = STEPS[i];
  let h = `<div class="stepbox"><div class="k">第 ${i + 1} 步 / 共 ${STEPS.length} 步 · ${esc(s.name)} · 在 ${STATION_NO[s.station]} 号站</div><p>${esc(s.what)}</p><canvas class="section"></canvas></div>`;
  h += `<div class="chips" style="margin:10px 0 4px">`;
  h += `<button class="chip" data-act="play">${playing ? '❚❚ 暂停自动讲解' : '▶ 自动讲解'}</button>`;
  h += `<button class="chip" data-act="rate">语速 ${voice.rate.toFixed(2).replace(/0$/, '')}×</button>`;
  h += `</div>`;
  h += `<h3>这一步用的设备</h3>` + machineHTML(s.station).replace('<h2>', '<h2 style="font-size:17px">');
  body.innerHTML = h;
  let f = `<button class="fbtn" data-go="-1"${i === 0 ? ' disabled' : ''}>‹ 上一步</button>`;
  f += i < STEPS.length - 1
    ? `<button class="fbtn primary" data-go="1">下一步：${esc(STEPS[i + 1].name)} ›</button>`
    : `<button class="fbtn primary" data-act="end">走完了 ✓</button>`;
  f += `<button class="fbtn" data-act="end">结束</button>`;
  setFoot(f);
  drawSection(body.querySelector('canvas.section'), s.state);
  bindChips();
  body.scrollTop = 0;
  openPanel();
}

function showMachinePanel(id) {
  lastSay = () => machineSay(id);
  speak(machineSay(id));
  setFoot('');
  body.innerHTML = machineHTML(id);
  bindChips();
  body.scrollTop = 0;
  openPanel();
}

// 点部件：镜头拉近到这个部件
function flyToPart(stationId, obj) {
  const b = new THREE.Box3();
  obj.traverse((o) => { if (o.isMesh && o.geometry.type !== 'PlaneGeometry') b.expandByObject(o); });
  if (b.isEmpty()) return;
  const c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
  const dir = new THREE.Vector3(...(VIEW_DIR[stationId] || [0.25, 0.42, 1])).normalize();
  const { fy } = visibleFrac();
  const r = Math.max(sz.x, sz.y * 1.2, sz.z * 0.8);
  const d = Math.max(2.2, r / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * fy * 1.6) + 1.0);
  flyTo(c.clone().add(dir.multiplyScalar(d)).toArray(), c.toArray(), 1.0, { mode: 'guided', dist: d });
}
function showPart(pid) {
  const p = partInfo(pid);
  if (!p) return;
  lastSay = () => sayPart(pid);
  speak(sayPart(pid));
  const m = MACHINES[p.of];
  focusStation(p.of);
  const partObj = factory.stations[p.of]?.parts?.[pid]?.obj;
  highlight(partObj || factory.stations[p.of].group);
  if (isMobile() && sheet === 'full') setSheet('half');
  if (partObj) flyToPart(p.of, partObj);
  let h = `<button class="back" data-machine="${p.of}">‹ 返回 ${esc(m.title)}</button>`;
  h += `<span class="tag">${esc(m.title.replace(/（.*）/, ''))} 的部件</span><h2>${esc(p.title)}</h2><p class="lead">${esc(p.lead)}</p>`;
  if (p.extra) h += `<table><tr class="invest"><td class="k">投资人视角</td><td>${esc(p.extra)}</td></tr></table>`;
  const others = partsOf(p.of).filter((x) => x !== pid);
  h += '<h3>同一台设备的其他部件</h3><div class="chips">' + others.map((x) => `<button class="chip" data-part="${x}">${esc(partInfo(x).title)}</button>`).join('') + '</div>';
  setFoot('');
  body.innerHTML = h;
  bindChips();
  body.scrollTop = 0;
  openPanel();
}

function showOverview() {
  const o = OVERVIEW;
  lastSay = () => overviewSay();
  speak(overviewSay());
  let h = `<span class="tag">${o.tag}</span><h2>${o.title}</h2><p class="lead">${o.lead}</p>`;
  h += '<h3>设备投资大致怎么分</h3><div class="bars">';
  const max = Math.max(...o.shares.map((s) => s[1]));
  for (const [k, v] of o.shares) {
    const built = ['薄膜沉积', '刻蚀', '光刻', '量检测', '清洗'].includes(k);
    const label = built ? `${k}<em class="can">可拆看</em>` : k;
    h += `<div class="bar"><div class="lbl"><span>${label}</span><span>约 ${v}%</span></div><div class="track"><div class="fill" style="width:${(v / max) * 100}%"></div></div></div>`;
  }
  h += `</div><p class="note">${o.sharesNote}</p><table>`;
  for (const [k, v] of o.sections) h += `<tr><td class="k">${k}</td><td>${v}</td></tr>`;
  h += '</table>';
  h += '<div class="chips" style="margin-top:14px"><button class="chip" data-go-start="1" style="background:#B09673;color:#fff">从第 1 步开始跟着晶圆走 ›</button></div>';
  h += '<h3>数据来源（均为公开报道，数字为大致范围）</h3><ul class="src">' + SOURCES.map((s) => `<li>${s}</li>`).join('') + '</ul>';
  setFoot('');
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
  let h = '<div class="group">按参观顺序</div>';
  for (const id of STATION_ORDER) {
    const m = MACHINES[id];
    h += `<button data-st="${id}"><span><b class="mno">${STATION_NO[id]}</b>${m.title.replace(/（.*）/, '')}</span><span class="badge${isWip(id) ? ' wip' : ''}">${isWip(id) ? '文字介绍' : '可拆看'}</span></button>`;
  }
  menu.innerHTML = h;
  menu.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => { menu.classList.add('hidden'); stopPlay(); focusMachine(b.dataset.st, true); }));
}
buildMenu();
$('btnStations').onclick = (e) => { e.stopPropagation(); menu.classList.toggle('hidden'); };
$('btnOverview').onclick = () => { stopPlay(); menu.classList.add('hidden'); showOverview(); };
document.addEventListener('click', (e) => { if (!menu.contains(e.target) && e.target !== $('btnStations')) menu.classList.add('hidden'); });

/* ---------- 相机飞行 ---------- */
// 画面上真正露出来的部分（讲解卡片会挡住一块）
function visibleFrac() {
  const w = window.innerWidth;
  if (isMobile()) return panelOpen ? { fx: 0.9, fy: Math.max(0.35, 1 - (sheetPx().half + 70) / window.innerHeight) } : { fx: 0.9, fy: 0.7 };
  return panelOpen ? { fx: (w - 420) / w, fy: 0.7 } : { fx: 0.92, fy: 0.72 };
}
// 总览视角
// 手机上按屏幕大小算镜头距离，让整条产线（x -34.5..41）都入画：竖屏从产线一头斜着看，横屏从正面看
const LINE_BOX = { x: [-34.5, 41], y: [0, 3.2], z: [-6.6, 0.5] };
let ovDist = 0;
function fitLineView(dirArr, target) {
  const dir = new THREE.Vector3(...dirArr).normalize();
  const f = dir.clone().negate();
  const u = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  const v = new THREE.Vector3().crossVectors(u, f);
  const { fx, fy } = visibleFrac();
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), th = tv * camera.aspect;
  const r = new THREE.Vector3();
  let d = 0;
  for (const x of LINE_BOX.x) for (const y of LINE_BOX.y) for (const z of LINE_BOX.z) {
    r.set(x, y, z).sub(target);
    const a = r.dot(dir);
    d = Math.max(d, a + Math.abs(r.dot(u)) / (th * fx), a + Math.abs(r.dot(v)) / (tv * fy));
  }
  d *= 1.04;
  ovDist = d;
  return [target.clone().add(dir.multiplyScalar(d)).toArray(), target.toArray()];
}
function overviewView() {
  if (isMobile()) {
    const portrait = window.innerHeight > window.innerWidth;
    return fitLineView(portrait ? [-1, 0.6, 0.12] : [0.05, 0.8, 1], new THREE.Vector3(3, 0.8, -3));
  }
  ovDist = 0;
  return [[0, 15, 18], [-2, 0.5, -3.5]];
}
// 导览视角：按设备的大小自动算镜头距离，让设备刚好占满画面
const _box = new THREE.Box3(), _size = new THREE.Vector3(), _ctr = new THREE.Vector3();
function viewFor(id) {
  const g = factory.stations[id].group;
  _box.makeEmpty();
  g.traverse((o) => { if (o.isMesh && o.geometry.type !== 'PlaneGeometry') _box.expandByObject(o); });
  _box.getSize(_size);
  _box.getCenter(_ctr);
  const dir = new THREE.Vector3(...(VIEW_DIR[id] || [0.25, 0.42, 1])).normalize();
  const { fx, fy } = visibleFrac();
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const th = tv * camera.aspect;
  const wApparent = _size.x * Math.abs(dir.z) + _size.z * Math.abs(dir.x) * 0.6;
  const hApparent = _size.y * 0.85 + _size.z * Math.abs(dir.y) * 0.45;
  let dist = Math.max(wApparent / 2 / (th * fx), hApparent / 2 / (tv * fy)) * 1.45 + _size.z * 0.15;
  // 有的设备单独调一下远近，让设备占可见区六七成
  dist *= ({ track: 0.78, metro: 0.82, entry: 0.9, clean: 0.92, strip: 0.95 })[id] || 1;
  // 只有文字介绍的站：镜头停远一点，看全貌
  if (isWip(id)) dist *= 1.5;
  const target = new THREE.Vector3(_ctr.x, Math.min(_ctr.y, 1.4), _ctr.z + _size.z * 0.12);
  const pos = target.clone().add(dir.multiplyScalar(dist));
  return { pos: pos.toArray(), target: target.toArray(), dist };
}

// 镜头范围：导览时只能在设备前面小范围转动，不会转丢；总览时放开
const INF = Infinity;
let limitPending = null;
function applyLimits(mode, dist) {
  if (mode === 'free') {
    Object.assign(controls, { minAzimuthAngle: -INF, maxAzimuthAngle: INF, minDistance: 1.5, maxDistance: Math.max(45, ovDist * 1.15), enablePan: false, minPolarAngle: 0, maxPolarAngle: Math.PI * 0.47 });
    return;
  }
  const az = controls.getAzimuthalAngle();
  Object.assign(controls, {
    minAzimuthAngle: az - 0.8, maxAzimuthAngle: az + 0.8,
    minDistance: dist * 0.45, maxDistance: dist * 1.6,
    minPolarAngle: Math.PI * 0.12, maxPolarAngle: Math.PI * 0.48,
    enablePan: false,
  });
}
let fly = null;
function flyTo(pos, target, dur = 1.5, after = { mode: 'free' }) {
  applyLimits('free');
  controls.enabled = false;
  limitPending = after;
  fly = {
    start: performance.now(), dur,
    p0: camera.position.clone(), p1: new THREE.Vector3(...pos),
    t0: controls.target.clone(), t1: new THREE.Vector3(...target),
  };
}
function flyToStation(id, dur = 1.6) {
  const v = viewFor(id);
  flyTo(v.pos, v.target, dur, { mode: 'guided', dist: v.dist });
}

/* ---------- 高亮：选中的部件微微发出棕金色的光 ---------- */
let glowed = [];
function highlight(obj) {
  for (const [m, orig] of glowed) m.material = orig;
  glowed = [];
  if (!obj) return;
  obj.traverse((o) => {
    if (!o.isMesh || o.material?.transparent || Array.isArray(o.material) || !o.material?.isMeshStandardMaterial) return;
    const c = o.material.clone();
    c.emissive = new THREE.Color(0xB09673);
    c.emissiveIntensity = 0.32;
    glowed.push([o, o.material]);
    o.material = c;
  });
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
  highlight(null);
  // 底部步骤条跟着同步：跳到这台设备对应的那一步
  const si = STEPS.findIndex((x) => x.station === id);
  if (si >= 0 && !move) {
    currentStep = si;
    setWaferAt(STEPS[si].id);
    setWaferState(STEPS[si].state);
  }
  updateBar(si >= 0 ? currentStep : null, id);
  if (showInfo) showMachinePanel(id);
  followWafer = null;
  flyToStation(id);
}
function updateBar(i, viewing) {
  if (i === null) {
    $('stepCount').textContent = `正在看 ${STATION_NO[viewing] || ''} 号站`;
    $('stepName').textContent = MACHINES[viewing].title.replace(/（.*）/, '');
    return;
  }
  const s = STEPS[i];
  $('stepCount').textContent = isMobile() ? `${i + 1}/${STEPS.length} 步 · ${STATION_NO[s.station]} 号站` : `第 ${i + 1} 步 / 共 ${STEPS.length} 步 · ${STATION_NO[s.station]} 号站`;
  $('stepName').textContent = s.name;
  $('btnPrev').disabled = i === 0;
  $('btnNext').disabled = i === STEPS.length - 1;
}

/* ---------- 晶圆的旅程 ---------- */
let currentStep = 0;
let move = null; // 晶圆移动的路径
let followWafer = null; // 镜头跟随晶圆
function setWaferAt(stepId) {
  hero.position.copy(ANCH[stepId].pos);
}
function moveWafer(fromId, toId) {
  const a = ANCH[fromId].pos.clone();
  const b = ANCH[toId].pos.clone();
  const outA = approachOf(fromId).reverse();
  const inB = approachOf(toId);
  const pts = [a, ...outA, new THREE.Vector3(outA[outA.length - 1].x, TRAVEL_Y, FRONT_Z), new THREE.Vector3(inB[0].x, TRAVEL_Y, FRONT_Z), ...inB, b]
    .filter((p, i, arr) => i === 0 || p.distanceTo(arr[i - 1]) > 1e-4);
  const lens = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); lens.push(l); total += l; }
  move = { pts, lens, total, d: 0, speed: Math.max(7, total / 1.7) };
}

function goStep(i, opts = {}) {
  i = Math.max(0, Math.min(STEPS.length - 1, i));
  const prev = STEPS[currentStep];
  const s = STEPS[i];
  // 晶圆还在路上时又点了下一步：直接跳过去，不用等动画
  if (opts.instant || i === currentStep || (move && !playing)) { move = null; setWaferAt(s.id); }
  else moveWafer(prev.id, s.id);
  currentStep = i;
  setWaferState(s.state);
  updateBar(i);
  focusStation(s.station);
  const st = factory.stations[s.station];
  highlight(s.part ? st.parts[s.part]?.obj : null);
  if (!opts.noPanel) showStepPanel(i);
  // 晶圆在路上时，镜头跟着晶圆走；到站后再对准设备
  if (move) { fly = null; controls.enabled = false; applyLimits('free'); followWafer = { station: s.station }; }
  else { followWafer = null; flyToStation(s.station, 1.8); }
  lastSay = () => STEPS[currentStep].say;
  if (!opts.silent) speak(s.say, playing ? onStepSpoken : null);
  if (playing) scheduleNext(s.say);
}

$('btnPrev').onclick = () => { stopPlay(); goStep(currentStep - 1); };
$('btnNext').onclick = () => { stopPlay(); goStep(currentStep + 1); };

/* ---------- 自动播放：开了语音就讲完再走，没开语音就每 7 秒走一步 ---------- */
let playing = false;
let playTimer = null;
function nextAuto() {
  clearTimeout(playTimer);
  if (!playing) return;
  if (currentStep >= STEPS.length - 1) { stopPlay(); return; }
  goStep(currentStep + 1);
}
function onStepSpoken() {
  if (!playing) return;
  clearTimeout(playTimer);
  playTimer = setTimeout(nextAuto, 1200);
}
function scheduleNext(text) {
  clearTimeout(playTimer);
  // 开了语音时这是保底计时（万一浏览器没有报告“读完了”）
  const ms = voice.on ? Math.max(12000, (text || '').length * 330 + 4000) : 7000;
  playTimer = setTimeout(nextAuto, ms);
}
function stopPlay() {
  playing = false;
  clearTimeout(playTimer);
  $('btnPlay').classList.remove('on');
  $('btnPlay').textContent = '▶ 跟着晶圆走';
}
function startPlay() {
  playing = true;
  $('btnPlay').classList.add('on');
  $('btnPlay').textContent = '❚❚ 暂停';
  // 跟着晶圆走时默认打开语音讲解（必须在这次点击里开，iPhone 才会出声）
  if (voice.supported && !voice.on) setVoice(true);
  if (currentStep >= STEPS.length - 1) goStep(0, { instant: true });
  else goStep(currentStep, { instant: true });
}
$('btnPlay').onclick = () => {
  if (playing) { stopPlay(); stopSpeak(); } else startPlay();
};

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
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  const mdt = Math.min(rawDt, 0.25); // 晶圆移动、镜头跟随按真实时间走，卡顿时也不会拖慢
  const t = clock.elapsedTime;

  // 相机飞行
  if (fly) {
    // 按真实时间计算，手机卡顿时也能准时到位
    const f = Math.min((performance.now() - fly.start) / 1000 / fly.dur, 1);
    const k = ease(f);
    camera.position.lerpVectors(fly.p0, fly.p1, k);
    controls.target.lerpVectors(fly.t0, fly.t1, k);
    if (f >= 1) {
      fly = null;
      controls.enabled = true;
      controls.update();
      applyLimits(limitPending?.mode || 'free', limitPending?.dist);
    }
  }
  // 晶圆在路上：镜头跟着它走
  if (followWafer) {
    const k = 1 - Math.exp(-mdt * 3.5);
    const want = hero.position.clone().add(new THREE.Vector3(1.2, 2.6, 6.5));
    camera.position.lerp(want, k);
    controls.target.lerp(hero.position, k);
    if (!move) {
      const id = followWafer.station;
      followWafer = null;
      controls.enabled = true;
      flyToStation(id, 1.2);
    }
  }
  controls.update();
  // 镜头拉得很远（手机总览）时，雾也跟着推远，免得远处的设备被雾吞掉
  const camD = camera.position.distanceTo(controls.target);
  scene.fog.near = Math.max(45, camD);
  scene.fog.far = Math.max(110, camD * 2.6);
  // 晶圆在路上放大一些，进到设备里缩回一点，免得穿模
  const nearEnd = move && hero.position.distanceTo(move.pts[move.pts.length - 1]) < 2.2;
  const wantScale = move && !nearEnd ? 2.2 : 1.3;
  hero.scale.setScalar(THREE.MathUtils.lerp(hero.scale.x, wantScale, 1 - Math.exp(-dt * 6)));
  // 主光跟着镜头看的地方走
  sun.target.position.copy(controls.target);
  sun.position.copy(controls.target).add(new THREE.Vector3(5, 11, 7));

  const A = factory.anim;
  // 涂胶/显影：晶圆旋转
  A.track.coater.userData.spinner.rotation.y += dt * 18;
  A.track.developer.userData.spinner.rotation.y += dt * 6;
  // 涂胶显影机的机械手：来回走、转动
  A.track.robot.position.x = Math.sin(t * 0.6) * 2.2;
  A.track.robot.userData.arm.rotation.y = Math.sin(t * 1.3) * 1.2;
  // 光刻机：两个晶圆台来回移动，掩膜台反向扫描，光束闪烁
  const [sa, sb] = A.scanner.waferStage.userData.stages;
  sa.position.x = -0.6 + Math.sin(t * 2.2) * 0.12;
  sa.position.z = 0.35 + Math.sin(t * 0.7) * 0.08;
  sb.position.x = 0.95 + Math.sin(t * 1.1) * 0.1;
  A.scanner.reticleStage.userData.reticle.position.x = -Math.sin(t * 2.2) * 0.25;
  A.scanner.beam.material.opacity = 0.18 + 0.12 * Math.sin(t * 8);
  // 刻蚀机：机械手转、等离子体呼吸
  A.etch.robotArm.rotation.y = t * 0.8;
  for (const p of A.etch.plasmas) {
    p.material.opacity = 0.3 + 0.22 * (0.5 + 0.5 * Math.sin(t * 3 + p.userData.phase));
    p.scale.y = 0.9 + 0.15 * Math.sin(t * 5 + p.userData.phase);
  }
  // 清洗机：晶圆旋转、机械手来回
  for (const sp of A.clean.spinners) sp.rotation.y += dt * 14;
  A.clean.robot.userData.bot.position.z = -0.6 + Math.sin(t * 0.7) * 0.9;
  A.clean.robot.userData.bot.userData.arm.rotation.y = Math.sin(t * 1.4) * 1.5;
  // 薄膜沉积：机械手转、加热盘发光呼吸
  A.depo.robotArm.rotation.y = -t * 0.6;
  for (const h of A.depo.heaters) h.material.emissiveIntensity = 0.7 + 0.3 * Math.sin(t * 2);
  // 去胶：等离子体辉光
  A.strip.glows.forEach((g, i) => { g.material.opacity = 0.28 + 0.2 * (0.5 + 0.5 * Math.sin(t * 3.2 + i)); });
  // 量检测：载台扫描、镜筒的光束闪烁
  A.metro.xy.position.x = Math.sin(t * 0.9) * 0.35;
  A.metro.xy.position.z = Math.cos(t * 0.6) * 0.25;
  A.metro.beam.material.opacity = 0.35 + 0.3 * Math.sin(t * 9);
  // 离子注入：束流微微闪、细束来回扫、晶圆上下穿过束流带
  if (A.implant) {
    const I = A.implant;
    I.beamMat.opacity = 0.6 + 0.2 * Math.sin(t * 7);
    I.arc.scale.setScalar(0.85 + 0.25 * (0.5 + 0.5 * Math.sin(t * 11)));
    const sw = Math.sin(t * 5);
    I.sweep.rotation.y = sw * 0.5;
    I.par.position.z = -0.2 - sw * 0.3;
    I.fanMat.opacity = 0.14 + 0.06 * Math.sin(t * 3);
    I.platen.position.y = 1.3 + Math.sin(t * 0.9) * 0.22;
  }
  // CMP：抛光台转、抛光头自转并来回摆、修整器来回扫、研磨液一滴滴落下、清洗刷转
  if (A.cmp) {
    const C = A.cmp;
    C.turn.rotation.y += dt * 2.4;
    C.spin.rotation.y += dt * 3.2;
    C.swing.rotation.y = Math.sin(t * 0.8) * 0.13;
    C.cArm.userData.base ??= C.cArm.rotation.y;
    C.cArm.rotation.y = C.cArm.userData.base + Math.sin(t * 0.55) * 0.3;
    C.disk.rotation.y += dt * 4;
    for (const d of C.drops) {
      const f = (t * 0.9 + d.userData.phase) % 1;
      d.position.y = d.userData.top - (d.userData.top - d.userData.bottom) * f * f;
      d.visible = f < 0.96;
    }
    for (const r of C.rollers) r.rotation.x += dt * 6;
    C.dryer.rotation.y += dt * 16;
  }
  // 天车小车
  for (const c of factory.carts) {
    c.position.x += c.userData.speed * dt;
    if (c.position.x > 48) c.position.x = -46;
    if (c.position.x < -46) c.position.x = 48;
  }

  // 主角晶圆移动
  if (move) {
    move.d += move.speed * mdt;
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
  } else if (ANCH[STEPS[currentStep].id]?.follow) {
    // 曝光、检测时晶圆跟着载台一起动
    const an = ANCH[STEPS[currentStep].id];
    an.follow.getWorldPosition(tmp);
    hero.position.set(tmp.x, tmp.y + (an.followDy ?? 0.125), tmp.z);
  }
  hero.userData.ring.material.opacity = 0.45 + 0.3 * Math.sin(t * 4);
  hero.userData.ring.scale.setScalar((1 + 0.06 * Math.sin(t * 4)) * 1.3 / hero.scale.x);

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  if (t - lastCull > 0.15) { lastCull = t; cullLabels(); }
  requestAnimationFrame(animate);
}

/* ---------- 标签整理：出屏、被卡片挡住或互相重叠的标签自动收起 ---------- */
let lastCull = -1;
const _p = new THREE.Vector3();
function cullLabels() {
  const W = window.innerWidth, H = window.innerHeight;
  const top = 64, bottom = H - (isMobile() ? Math.max(panelCover(), 90) : 90);
  const right = !isMobile() && panelOpen ? W - panel.offsetWidth - 24 : W;
  const items = [];
  const add = (obj, pri) => {
    if (!obj || !obj.visible) return;
    obj.getWorldPosition(_p);
    _p.project(camera);
    const el = obj.element;
    const x = (_p.x * 0.5 + 0.5) * W, y = (-_p.y * 0.5 + 0.5) * H;
    const w = el.offsetWidth || 80, h = el.offsetHeight || 22;
    items.push({ el, pri, behind: _p.z > 1, r: [x - w / 2, y - h / 2, x + w / 2, y + h / 2] });
  };
  add(heroTag, 0);
  for (const [sid, st] of Object.entries(factory.stations)) {
    add(st.label, sid === focused ? 1 : isWip(sid) ? 4 : 3);
    for (const pl of st.partLabels) add(pl, 2);
  }
  items.sort((a, b) => a.pri - b.pri);
  const kept = [];
  for (const it of items) {
    const [x0, y0, x1, y1] = it.r;
    let hide = it.behind || x0 < 4 || x1 > right - 4 || y0 < top || y1 > bottom;
    if (!hide) hide = kept.some((k) => !(x1 < k[0] || x0 > k[2] || y1 < k[1] || y0 > k[3]));
    it.el.classList.toggle('culled', hide);
    if (!hide) kept.push(it.r);
  }
}

/* ---------- 回到当前站 ---------- */
$('btnRecenter').onclick = () => {
  if (focused) flyToStation(focused, 1.0);
  else flyTo(...overviewView());
};

/* ---------- 窗口变化 ---------- */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = isMobile() ? 60 : 48;
  if (panelOpen) setSheet(sheet); else applyViewOffset();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------- 启动 ---------- */
goStep(0, { instant: true, noPanel: true, silent: true });
const [ov0, ov1] = overviewView();
camera.position.set(...ov0);
controls.target.set(...ov1);
fly = null;
controls.enabled = true;
applyLimits('free');
focusStation(null);
highlight(null);
if (!isMobile()) showOverview();
$('loading').classList.add('done');
animate();
