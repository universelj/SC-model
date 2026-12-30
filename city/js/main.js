// 入口：管地址栏、管“现在在哪”、把界面和 3D 世界接起来。讲解内容（ui/panel.js 那一包）和 3D 分开加载，谁先到谁先用
import { DISTRICTS, ORDER, byId, stationOf } from './content/map.js';
import { PLACES, KINDS, CHIPLIST, MACHINES, placeOf } from './content/town.js';
import { store } from './store.js';
import { onPop, leave, depth as dialogs } from './ui/dialog.js';

const $ = (s) => document.querySelector(s), root = document.documentElement, body = document.body, panel = $('#panel'), rail = $('#rail');
const narrow = matchMedia('(max-width: 760px), (orientation: portrait) and (max-width: 1024px)');
const S = { did: null, i: 0, beat: 0, tour: null, town: null, road: false, open: false, tab: 'talk' }; // road 看一颗芯片的制造路线；open 芯片是不是拆开着； 在哪个小区、第几站、第几个看点、参观第几步（从 0 数）、新城的哪颗芯片或哪台机器（chip/hbm、machine/pc）、哪个页签
const inside = () => !!(S.did || S.town || S.tour != null);
let P = null, world = null, voice = null, fold = false, auto = false, list = false, sheet = 'half';

/* ---------- 内容包：正文、清单、图、公司表。首页先出来，它随后就到 ---------- */
let packing = null;
const pack = () => (packing ||= Promise.all([import('./ui/panel.js'), import('./ui/find.js'), import('./ui/tear.js'), import('./ui/bom.js'), import('./content/glossary.js'), import('./ui/speech.js')]).then(([panelMod, find, tear, bom, glossary, speech]) => {
  P = { ...panelMod, ...find, ...tear, bomCSV: bom.bomCSV, GLOSSARY: glossary.GLOSSARY }; voice = speech; voice.onSpeakState(paintSay); return P;
}).catch((e) => { packing = null; toast('讲解没有加载出来，请检查网络后刷新页面。'); throw e; }));

/* ---------- 地址 ---------- */
const hashOf = (s) => (s.tour != null ? `tour/${s.tour + 1}` : s.town ? s.town + (s.road ? '/road' : s.beat ? `/${s.beat}` : '') : !s.did ? '' : !s.i && !s.beat ? s.did : `${s.did}/${byId[s.did].stations[s.i].id}${s.beat ? '/' + s.beat : ''}`);
const TOWN = /^(tour|chip|machine)(\/|$)/; // 这几种地址，上一层都是全城
const levelOf = (h) => (!h ? 0 : TOWN.test(h) ? Math.max(1, h.split('/').length - 1) : h.split('/').length);
const parentOf = (h) => (TOWN.test(h) ? h.split('/').slice(0, -1).filter((x, i, l) => l.length > 1).join('/') : h.split('/').slice(0, -1).join('/'));
const OVER = /^(find|topic|co|term)(\/|$)/, OLD = { 'packaging/bond': 'packaging/bonding', 'equip/anneal': 'equip/furnace' };
function parse(h) {
  h = OLD[h] || h; const [a, b, c] = h.split('/');
  if (a === 'tour') return { tour: Math.max(0, (parseInt(b, 10) || 1) - 1) };
  if (!byId[a]) { const p = placeOf(h), chip = p && a === 'chip'; return { did: null, i: 0, beat: chip ? Math.max(0, parseInt(c, 10) || 0) : 0, road: chip && c === 'road', tour: null, town: p ? `${a}/${b}` : null }; }
  const s = b && (stationOf(a, b) || byId[a].stations[+b]); return { did: a, i: s ? s.index : 0, beat: s ? Math.max(0, parseInt(c, 10) || 0) : 0, road: false, tour: null, town: null };
}
/* 往里走才新增历史记录，每次补齐中间的层级：这样浏览器后退永远是“退回上一层” */
let after = null;
const H = () => history.state?.n || 0;
const url = (h) => (h ? '#' + h : location.pathname + location.search);
// jump：从“查一查”、公司页跳过来的，后退要回到原来的地方，所以另记一条，不顶掉原来那条
function visit(h, jump) {
  const from = hashOf(S), a = levelOf(from), b = levelOf(h);
  if (h === from) return apply();
  if (jump && a) { history.pushState({ n: H() + 1, jump: 1 }, '', url(h)); return enter(h); }
  if (b > a) { const chain = [h]; for (let p = parentOf(h); levelOf(p) > a; p = parentOf(p)) chain.unshift(p); if (a && b > a && parentOf(chain[0]) !== from) history.replaceState({ n: H() }, '', '#' + parentOf(chain[0])); for (const x of chain) history.pushState({ n: H() + 1 }, '', '#' + x); return enter(h); }
  if (b < a && H() >= a - b && !history.state?.jump) { after = h; history.go(b - a); return undefined; }
  history.replaceState(history.state?.jump ? history.state : { n: Math.min(H(), b) }, '', url(h)); return enter(h);
}
addEventListener('popstate', () => {
  if (onPop()) return; let h = location.hash.slice(1);
  if (after !== null) { h = after; after = null; history.replaceState(history.state, '', url(h)); return enter(h); }
  if (OVER.test(h)) return openOver(h);
  if (OLD[h]) { h = OLD[h]; history.replaceState(history.state, '', url(h)); }
  const from = hashOf(S); if (!jumped && levelOf(h) === levelOf(from) - 1 && h !== parentOf(from)) { h = parentOf(from); history.replaceState(history.state, '', url(h)); } // 同级换过站，上一层要跟着换
  enter(h);
});
// 新城和老城之间点过来点过去，也另记一条：后退能回到刚才那一页
const cross = (h) => S.tour == null && !!h && !h.startsWith('tour') && (S.town ? !placeOf(h) : !!S.did && !!placeOf(h));
const go = (h, tab) => { const jump = dialogs() > 0 || cross(h); leave(() => { if (tab) S.tab = tab; visit(h, jump); }); };
const goBack = () => { if (list) return setList(false); if (S.tour != null && S.beat) { S.beat = 0; return apply(); } if (inside()) visit(parentOf(hashOf(S))); };
const openOver = (h, o) => pack().then(() => (h.startsWith('term') ? P.openFind('find/term', o) : P.openFind(h, o)));

/* ---------- 换地方 ---------- */
let jumped = false; // 现在这一页是不是跳过来的
function enter(h) {
  jumped = !!history.state?.jump;
  const t = parse(h), was = { ...S }; if (t.tour != null) { S.tour = t.tour; S.beat = 0; S.road = false; S.tab = 'talk'; } else Object.assign(S, t); list = false; stopVoice();
  if (S.did !== was.did || S.i !== was.i || S.tour !== was.tour || S.town !== was.town) { if (narrow.matches && sheet === 'full') setSheet('half'); }
  if (S.town !== was.town || was.tour != null) S.open = false; // 换一颗，先看完整的
  if ((S.beat && S.beat !== was.beat) || S.road !== was.road) S.tab = 'talk'; return apply();
}
// 参观中点了圆点：只换讲解，不换步
function toBeat(n) { if (S.tour != null) { S.beat = n === P.stepBeat(S.tour) ? 0 : n; S.tab = 'talk'; list = false; stopVoice(); return apply(); } S.tab = 'talk'; return visit(hashOf({ ...S, beat: n })); }
let turn = 0;
async function apply(dur) {
  const my = ++turn; body.classList.toggle('in', inside()); body.classList.toggle('touring', S.tour != null);
  if (inside() && !P) { wait(); await pack(); if (my !== turn) return; }
  if (S.tour != null) { S.tour = Math.min(S.tour, P.TOUR.length - 1); const T = P.TOUR[S.tour]; S.town = T.town || null; S.did = T.d || null; S.road = false; S.i = T.d ? stationOf(T.d, T.s).index : 0; store.set('sc-tour', S.tour); }
  if (S.town) { S.beat = S.tour == null && S.town.startsWith('chip') ? Math.min(S.beat, P.beatsIn(S.town.slice(5))) : 0; if (S.beat) S.open = true; store.see(S.town); }
  if (S.did) { S.beat = Math.min(S.beat, P.beatsOf(S.did, S.i).length - 1); if (S.i) store.see(`${S.did}/${byId[S.did].stations[S.i].id}`); }
  render(); world?.sync(dur); if (auto) runAuto();
}
function advance(k) {
  if (!inside()) return k > 0 ? (visit(ORDER[0]), true) : false;
  if (S.tour != null) { if (S.beat) { S.beat = 0; apply(); return true; } const n = S.tour + k; if (n < 0) return false; if (n >= P.TOUR.length) { setAuto(false); visit('machine/server'); toast('走完了。接下来可以点别的芯片，或者去“查一查”看专题。'); return false; } visit(`tour/${n + 1}`); return true; }
  if (S.town) { const L = S.town.startsWith('chip') && !S.road && S.tab === 'talk' ? P.beatsIn(S.town.slice(5)) : 0; if (k > 0 ? S.beat < L : S.beat && L) { visit(hashOf({ ...S, beat: S.beat + k })); return true; }
    const n = PLACES.indexOf(S.town) + k; if (n < 0 || n >= PLACES.length) { if (k > 0) visit(''); return false; } visit(PLACES[n] + (S.road && PLACES[n].startsWith('chip') ? '/road' : '')); return true; }
  const B = P.beatsOf(S.did, S.i).length - 1, d = byId[S.did];
  if (S.tab === 'talk' && k > 0 && S.beat < B) { visit(hashOf({ ...S, beat: S.beat + 1 })); return true; }
  if (S.tab === 'talk' && k < 0 && S.beat) { visit(hashOf({ ...S, beat: S.beat - 1 })); return true; }
  let i = S.i + k, did = S.did; if (i >= d.stations.length || i < 0) { const n = ORDER.indexOf(did) + k; if (n < 0 || n >= ORDER.length) { if (k > 0) visit(''); return false; } did = ORDER[n]; i = k > 0 ? 0 : byId[did].stations.length - 1; }
  visit(hashOf({ did, i, beat: 0, tour: null })); return true;
}

/* ---------- 画面板 ---------- */
const wait = () => { const t = S.did ? byId[S.did] : null; panel.dataset.at = 'wait'; panel.innerHTML = `<header class="p-head"><h2 id="pTitle">${t ? t.stations[S.i].name : S.town ? placeOf(S.town).name : '参观路线'}</h2></header><div class="p-body"><p class="loading">讲解正在加载……</p></div>`; };
const homeHTML = panel.innerHTML; // 首页文字写在 index.html 里，打开就有
function render() {
  const at = hashOf(S), same = panel.dataset.at === `${at}|${S.tab}`; panel.dataset.at = `${at}|${S.tab}`;
  if (!inside()) { panel.innerHTML = homeHTML; paintHome(); } else {
    const keep = same ? panel.querySelector('.p-body')?.scrollTop : 0; P.render(panel, S, { voice: voice?.TTS }); panel.querySelector('.p-body').scrollTop = keep || 0; if (list) paintList();
  }
  const s = S.did && byId[S.did].stations[S.i]; document.title = S.tour != null ? `${P.TOUR[S.tour].t} · 参观半导体城` : S.town ? `${placeOf(S.town).name} · 半导体城` : s ? `${s.name}${S.i ? ` · ${byId[S.did].name}` : ''} · 半导体城` : '半导体城：在 3D 城市里看懂一颗芯片';
  $('#back').hidden = !inside(); $('#back span').textContent = S.tour != null ? (S.beat ? '回到这一步' : '退出参观') : S.town ? (S.beat || S.road ? placeOf(S.town).name : '全城') : S.beat ? byId[S.did].stations[S.i].name : S.i ? byId[S.did].short + '总览' : '全城'; $('#back').setAttribute('aria-label', `返回：${$('#back span').textContent}`);
  for (const b of $('#dnav').children) { const on = (b.dataset.d || null) === S.did; // 新城没有单独的按钮，亮“全城”
    b.classList.toggle('on', on); if (on) { b.setAttribute('aria-current', 'page'); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else b.removeAttribute('aria-current'); }
  paintKit(); renderRail(); paintSay(voice?.isSpeaking()); mini?.render(); body.style.setProperty('--go', S.tour != null ? `${((S.tour + 1) / P.TOUR.length) * 100}%` : '0%');
}
function paintHome() {
  const n = store.get('sc-tour', null), all = DISTRICTS.reduce((a, d) => a + d.stations.length - 1, 0), seen = DISTRICTS.reduce((a, d) => a + d.stations.slice(1).filter((s) => store.seen(`${d.id}/${s.id}`)).length, 0), b = panel.querySelector('[data-tour="last"]');
  if (b) { b.hidden = !n; b.textContent = `接着上次，从第 ${n + 1} 步走`; } const p = panel.querySelector('.h-prog'); if (p) { p.hidden = !seen; p.innerHTML = `<span>看过 <b>${seen}</b> / ${all} 站</span><i class="meter"><i style="width:${(seen / all) * 100}%"></i></i>`; }
}
/* 拆开、合上、再放大、看制造路线。只在看一颗芯片时出来：电脑上收进底下那一条，手机上贴着讲解的上沿 */
const kit = $('#kit');
function paintKit() {
  const id = S.town?.startsWith('chip') && S.tour == null ? S.town.slice(5) : null; kit.hidden = !id || !world; if (kit.hidden) return; const n = P.layersOf(id), z = S.beat > n;
  kit.innerHTML = S.road ? `<button type="button" class="btn main" data-hash="chip/${id}">回到芯片</button>` : `${z ? `<button type="button" class="btn" data-hash="chip/${id}">看整颗</button>` : `<button type="button" class="btn" data-k="open" aria-pressed="${S.open}">${S.open ? '合上' : '拆开'}</button><button type="button" class="btn" data-hash="chip/${id}/${n + 1}">再放大</button>`}<button type="button" class="btn" data-hash="chip/${id}/road">看制造路线</button>`;
}
kit.addEventListener('click', (e) => { if (!e.target.closest('[data-k="open"]')) return; S.open = !S.open; if (!S.open && S.beat) return visit(S.town); render(); world?.sync(); });
/* 新城的 18 种芯片和三台机器，按类分好 */
const townGroups = () => [...KINDS.map((k) => [k.name, CHIPLIST.filter((c) => c.kind === k.id).map((c) => ({ key: `chip/${c.id}`, name: c.name, css: k.css }))]), ['机器', MACHINES.map((m) => ({ key: `machine/${m.id}`, name: m.name }))]];
/* 站点单子、参观目录：盖在面板里，不另开窗 */
function setList(v) { list = v; panel.querySelector('.p-list')?.remove(); if (v) paintList(); else panel.querySelector('.where')?.focus({ preventScroll: true }); }
function paintList() {
  const d = byId[S.did], T = S.tour != null, el = document.createElement('div'); el.className = 'p-list'; el.tabIndex = -1; if (narrow.matches && sheet === 'peek') setSheet('half');
  el.innerHTML = T ? P.CHAPTERS.map((c, n) => `<h3>${c}</h3><ol>${P.TOUR.map((x, k) => (x.ch === n ? `<li><button type="button" data-hash="tour/${k + 1}"${k === S.tour ? ' aria-current="step"' : ''}><i>${k + 1}</i>${x.t}</button></li>` : '')).join('')}</ol>`).join('')
    : S.town ? townGroups().map(([name, l]) => `<h3>${name}</h3><ol>${l.map((p) => `<li><button type="button" data-hash="${p.key}"${p.key === S.town ? ' aria-current="page"' : ''}><i></i>${p.name}${store.seen(p.key) ? '<em>看过</em>' : ''}</button></li>`).join('')}</ol>`).join('')
    : `<ol>${d.stations.map((s) => `<li><button type="button" data-go="${d.id}/${s.id}"${s.index === S.i ? ' aria-current="page"' : ''}><i>${s.no}</i>${s.name}${s.index && store.seen(`${d.id}/${s.id}`) ? '<em>看过</em>' : ''}</button></li>`).join('')}</ol>`;
  panel.append(el); (el.querySelector('[aria-current]') || el.querySelector('button')).focus({ preventScroll: true }); el.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}
panel.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const { a, tab, beat, q, retry, tour } = b.dataset;
  if (a === 'prev') advance(-1); else if (a === 'next') advance(1); else if (a === 'fold') setFold(true); else if (a === 'list') setList(!list); else if (a === 'say') toggleSay();
  else if (tab && !b.dataset.go) { S.tab = tab; list = false; render(); panel.querySelector(`#tab-${tab}`).focus({ preventScroll: true }); if (narrow.matches && sheet === 'peek') setSheet('half'); }
  else if (beat !== undefined) toBeat(+beat);
  else if (q !== undefined) { const k = panel.querySelector('.quiz').dataset.key; store.answer(k, +q, +b.dataset.k); render(); panel.querySelectorAll('.quiz fieldset')[q]?.querySelector('p')?.scrollIntoView({ block: 'nearest' }); }
  else if (retry) { store.retry(panel.querySelector('.quiz').dataset.key); render(); }
  else if (tour) go(tour === 'last' ? `tour/${store.get('sc-tour', 0) + 1}` : 'tour/1');
});
panel.addEventListener('keydown', (e) => { // 页签用左右键切换
  if (e.target.getAttribute('role') !== 'tab' || !/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); e.stopPropagation();
  const l = [...panel.querySelectorAll('[role="tab"]')], n = (l.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length; l[n].click();
});
/* 全页通用的几种按钮：去哪一站、哪家公司、哪张拆解图、哪个名词 */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-go],[data-co],[data-tear],[data-g],[data-hash],[data-csv]'); if (!e.target.closest('#tip')) hideTip(); if (!t) return; const d = t.dataset;
  if (d.g !== undefined) return showTip(t, +d.g);
  if (d.go) { const [a, b] = d.go.split('/'), s = b ? stationOf(a, b) : null; return go((s && s.index ? `${a}/${b}` : a) + (d.beat ? `/${d.beat}` : ''), d.tab); }
  if (d.co) return openOver('co/' + d.co); if (d.tear) return pack().then(() => P.openTear(d.tear, S.did && !t.closest('#find') ? `${S.did}/${byId[S.did].stations[S.i].id}` : P.TEAR_AT?.(d.tear)));
  if (d.csv) return pack().then(() => P.bomCSV()); if (d.hash !== undefined) return OVER.test(d.hash) ? openOver(d.hash, { type: d.type }) : go(d.hash, d.tab);
});

/* ---------- 名词解释小窗 ---------- */
const tip = $('#tip'); let tipFor = null;
function showTip(t, g) {
  if (tipFor === t) return hideTip(); tipFor = t; const { term, plain } = P.GLOSSARY[g]; tip.innerHTML = `<b></b><i></i><p></p>`; tip.children[0].textContent = term; tip.children[1].textContent = P.akaOf(P.GLOSSARY[g]); tip.children[2].textContent = plain; tip.hidden = false; t.setAttribute('aria-describedby', 'tip');
  const r = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight; Object.assign(tip.style, { left: `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`, top: `${r.top - h - 8 > 8 ? r.top - h - 8 : r.bottom + 8}px` });
}
function hideTip() { if (tipFor) tipFor.removeAttribute('aria-describedby'); tipFor = null; tip.hidden = true; }
document.addEventListener('scroll', hideTip, true);
/* 图表上的提示：跟上一年比多了多少 */
const hint = $('#hint');
document.addEventListener('pointerover', (e) => { const t = e.target.closest?.('[data-tip]'); hint.hidden = !t; if (!t) return; hint.textContent = t.dataset.tip; const r = t.getBoundingClientRect(), w = hint.offsetWidth; Object.assign(hint.style, { left: `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`, top: `${Math.max(8, r.top - hint.offsetHeight - 4)}px` }); });

/* ---------- 底部导轨（电脑上） ---------- */
function renderRail() {
  rail.hidden = !inside() || narrow.matches; if (rail.hidden) { $('#side').before(kit); rail.innerHTML = ''; return; } const T = S.tour != null, d = byId[S.did];
  const head = `<button type="button" class="btn r-auto${auto ? ' on' : ''}" data-r="auto" aria-pressed="${auto}">${auto ? '停止自动讲解' : '自动讲解'}</button>`;
  rail.innerHTML = T ? `${head}<div class="r-ch">${P.CHAPTERS.map((c, n) => { const now = n === P.TOUR[S.tour].ch; return `<div class="${now ? 'on' : ''}"><button type="button" data-hash="tour/${P.TOUR.findIndex((x) => x.ch === n) + 1}"${now ? ' aria-current="step"' : ''}>${c}</button><p aria-hidden="true">${P.TOUR.map((x, k) => (x.ch === n ? `<i data-hash="tour/${k + 1}" class="${k === S.tour ? 'on' : k < S.tour ? 'done' : ''}" title="第 ${k + 1} 步：${x.t}"></i>` : '')).join('')}</p></div>`; }).join('')}</div><button type="button" class="btn r-exit" data-r="exit">退出参观</button>`
    : `${head}<button type="button" class="r-arrow l" data-r="l" aria-label="往左看更多站点"></button><div class="r-st" tabindex="-1">${S.town ? townGroups().flatMap(([, l]) => l).map((p) => `<button type="button" data-hash="${p.key}" class="${p.key === S.town ? 'on' : ''}${store.seen(p.key) ? ' seen' : ''}"${p.key === S.town ? ' aria-current="page"' : ''}>${p.css ? `<i class="dot" style="background:${p.css}"></i>` : ''}${p.name}</button>`).join('') : d.stations.map((s) => `<button type="button" data-go="${d.id}/${s.id}" class="${s.index === S.i ? 'on' : ''}${s.index && store.seen(`${d.id}/${s.id}`) ? ' seen' : ''}"${s.index === S.i ? ' aria-current="page"' : ''}><i>${s.no}</i>${s.index ? s.name : '总览'}</button>`).join('')}</div><button type="button" class="r-arrow r" data-r="r" aria-label="往右看更多站点"></button>`;
  rail.querySelector('.r-auto').after(kit); const st = rail.querySelector('.r-st'); if (!st) return; const on = st.querySelector('.on'); if (on) st.scrollLeft = on.offsetLeft - st.offsetLeft - st.clientWidth / 2 + on.offsetWidth / 2; st.addEventListener('scroll', fade, { passive: true }); fade();
}
function fade() { const s = rail.querySelector('.r-st'); if (!s) return; const l = s.scrollLeft > 4, r = s.scrollLeft < s.scrollWidth - s.clientWidth - 4; rail.classList.toggle('ml', l); rail.classList.toggle('mr', r); }
rail.addEventListener('click', (e) => { const r = e.target.closest('[data-r]')?.dataset.r; if (r === 'auto') setAuto(!auto); else if (r === 'exit') visit(''); else if (r) rail.querySelector('.r-st').scrollBy({ left: (r === 'l' ? -1 : 1) * 320, behavior: 'smooth' }); });

/* ---------- 朗读和自动讲解：念完（没有语音就按字数等）自动往下走 ---------- */
let autoT = 0;
function paintSay(on) { const b = panel.querySelector('.say'); if (b) { b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', !!on); b.setAttribute('aria-label', on ? '停止朗读' : '朗读这一页'); b.title = on ? '停止朗读' : '朗读这一页'; b.innerHTML = on ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v10H7z"/></svg>' : '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg>'; } }
function stopVoice() { clearTimeout(autoT); if (voice?.isSpeaking()) voice.stopSpeak(); }
function toggleSay() { if (voice.isSpeaking()) return voice.stopSpeak(); if (!voice.hasVoice()) toast('这台设备没有中文语音，读不出来。'); else voice.speak(P.plain(panel)); }
function setAuto(v) { auto = v; clearTimeout(autoT); if (!v) stopVoice(); renderRail(); if (v) { S.tab = 'talk'; render(); runAuto(); } }
function runAuto() {
  clearTimeout(autoT); if (!auto) return; const text = `${panel.querySelector('h2').textContent}。${panel.querySelector('.key')?.textContent || ''}`, next = () => { autoT = setTimeout(() => { if (auto && !advance(1)) setAuto(false); }, 900); };
  if (voice.hasVoice()) voice.speak(text, next); else autoT = setTimeout(next, Math.min(30000, 3000 + text.length * 190));
}

/* ---------- 面板：电脑上在右边，可以收起、拖宽窄；手机上从底下拉起来 ---------- */
const PEEK = 128, vh = () => innerHeight, topH = () => $('#top').offsetHeight, SNAP = { peek: () => PEEK, half: () => Math.round(vh() * 0.52), full: () => vh() - topH() - 6 };
function setFold(v) { fold = v; body.classList.toggle('folded', v); $('#unfold').hidden = !v; world?.relayout(); (v ? $('#unfold') : panel.querySelector('.fold'))?.focus({ preventScroll: true }); fade(); }
$('#unfold').addEventListener('click', () => setFold(false));
function setSheet(k, move = true) { const was = sheet; sheet = k; root.style.setProperty('--sheet', `${SNAP[k]()}px`); panel.dataset.sheet = k; if (move && narrow.matches && was !== k && (was === 'peek' || k === 'peek')) world?.relayout(); }
{ // 拉高、放低：按住顶上那一条，或者正文滚到头了接着拉
  let y0 = 0, h0 = 0, h = 0, on = false, v = 0, last = 0;
  const start = (y) => { y0 = last = y; h0 = h = SNAP[sheet](); v = 0; }, move = (y) => { on = true; v = y - last; last = y; h = Math.max(PEEK, Math.min(SNAP.full(), h0 + y0 - y)); panel.style.transition = 'none'; root.style.setProperty('--sheet', `${h}px`); };
  const end = () => { if (!on) return; on = false; panel.style.transition = ''; const l = ['peek', 'half', 'full'], near = l.reduce((a, k) => (Math.abs(SNAP[k]() - h) < Math.abs(SNAP[a]() - h) ? k : a)), n = l.indexOf(sheet); setSheet(Math.abs(v) > 4 ? l[Math.max(0, Math.min(2, (h > h0 ? Math.max(n, l.indexOf(near) - (h < SNAP[near]() ? 0 : 0)) : Math.min(n, l.indexOf(near))) + (near === sheet ? (v < 0 ? 1 : -1) : 0)))] : near); };
  panel.addEventListener('touchstart', (e) => { if (narrow.matches && e.touches.length === 1) start(e.touches[0].clientY); }, { passive: true });
  panel.addEventListener('touchmove', (e) => {
    if (!narrow.matches || e.touches.length !== 1) return; const y = e.touches[0].clientY, b = e.target.closest('.p-body, .p-list'), up = y < y0;
    if (on || !b || (up ? sheet !== 'full' : b.scrollTop <= 0)) { if (Math.abs(y - y0) < 6 && !on) return; if (e.cancelable) e.preventDefault(); move(y); }
  }, { passive: false });
  panel.addEventListener('touchend', end); panel.addEventListener('touchcancel', end);
  panel.addEventListener('click', (e) => { if (e.target.closest('.grab')) setSheet(sheet === 'full' ? 'half' : sheet === 'half' ? 'full' : 'half'); });
}
const PW = [340, () => Math.min(720, innerWidth * 0.55)];
const setPW = (w) => { if (w) root.style.setProperty('--pw', `${Math.round(Math.max(PW[0], Math.min(PW[1](), w)))}px`); else root.style.removeProperty('--pw'); const g = $('#grip'); g.setAttribute('aria-valuemax', Math.round(PW[1]())); g.setAttribute('aria-valuenow', panel.offsetWidth); };
{ // 拖左边中间那个小把手改宽窄；双击恢复；键盘左右键也行
  const g = $('#grip'); let x0 = 0, w0 = 0, on = false; setPW(store.get('sc-pw2', 0)); const done = () => { store.set('sc-pw2', panel.offsetWidth); world?.relayout(); fade(); }, stop = () => { if (on) { on = false; body.classList.remove('drag'); done(); } };
  g.addEventListener('pointerdown', (e) => { if (e.button) return; on = true; x0 = e.clientX; w0 = panel.offsetWidth; g.setPointerCapture(e.pointerId); body.classList.add('drag'); });
  g.addEventListener('pointermove', (e) => { if (on && !e.buttons) stop(); else if (on) setPW(w0 + x0 - e.clientX); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'contextmenu']) g.addEventListener(t, stop); addEventListener('blur', stop); // 右键弹菜单、切走窗口时收不到“松手”，也要停下，不然鼠标会一直是拖动的样子
  g.addEventListener('dblclick', () => { setPW(0); store.set('sc-pw2', null); world?.relayout(); }); g.addEventListener('keydown', (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.stopPropagation(); setPW(panel.offsetWidth + (e.key === 'ArrowLeft' ? 24 : -24)); done(); } });
}

/* ---------- 3D 世界 ---------- */
let motion = store.get('sc-motion', 1) !== 0, mini = null;
const ui = {
  state: () => ({ did: S.did, i: S.i, beat: S.beat, town: S.town, road: S.road, open: S.open, step: S.tour == null ? null : { st: P.TOUR[S.tour].st, at: P.stepBeat(S.tour), view: P.TOUR[S.tour].view } }),
  beats: (d, i) => P.beatsOf(d, i), route: (id) => P.CHIPS[id].path.map(([k]) => { const [d, s] = k.split('/'); return [d, stationOf(d, s).index]; }), inside: (id) => P.usedIn(id), visit: (h) => go(h), narrow: () => narrow.matches,
  free() { const t = topH(), n = narrow.matches; return n ? { x0: 10, x1: innerWidth - 10, y0: t + 6, y1: innerHeight - (sheet === 'peek' ? PEEK : SNAP.half()) - 8 } : { x0: 20, x1: innerWidth - (fold ? 60 : panel.offsetWidth) - 20, y0: t + 8, y1: innerHeight - (inside() ? 78 : 24) }; },
  solid: () => [$('#top'), panel, rail, $('#zoomer'), $('#mini'), $('#kit')], go: (d, i) => go(hashOf({ did: d, i, beat: 0, tour: null })), beat: toBeat, back: goBack, part() { S.open = true; render(); world?.sync(); },
  flying: (on) => body.classList.toggle('flying', on), busy: (on) => { $('#soon').hidden = !on; }, eye: (p) => mini?.eye(p), failed(e) { console.error(e); toast('这个小区的模型没有加载出来，先看简化的。'); },
};
const paintMotion = () => { const b = $('#zoomer [data-z="motion"]'); b.setAttribute('aria-pressed', motion); b.title = motion ? '机器会动，点一下关掉' : '机器不动，点一下打开'; };
$('#zoomer').addEventListener('click', (e) => {
  const z = e.target.closest('[data-z]')?.dataset.z; if (!z || !world) return; if (z === 'in') world.zoom(0.7); else if (z === 'out') world.zoom(1 / 0.7); else if (z === 'l') world.orbit(-Math.PI / 9); else if (z === 'r') world.orbit(Math.PI / 9); else if (z === 'home') world.home();
  else { motion = !motion; store.set('sc-motion', motion ? 1 : 0); world.setMotion(motion); paintMotion(); }
}); paintMotion();

/* ---------- 顶栏、键盘、提示 ---------- */
$('#back').addEventListener('click', () => (S.tour != null && !S.beat && !list ? visit('') : goBack())); $('#brand').addEventListener('click', () => go(''));
$('#dnav').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) go(b.dataset.d); });
$('#dnav').addEventListener('pointerover', (e) => { const d = e.target.closest('[data-d]')?.dataset.d; if (d) world?.prefetch(d); });
let toastT = 0; function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 5000); }
addEventListener('keydown', (e) => {
  if (dialogs() || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e.key === 'Escape') { if (!tip.hidden) hideTip(); else goBack(); } else if (e.key === 'ArrowRight') advance(1); else if (e.key === 'ArrowLeft') advance(-1);
  else if (e.key === '/') { e.preventDefault(); openOver('find', { type: 1 }); } else if (e.key === '+' || e.key === '=') world?.zoom(0.7); else if (e.key === '-') world?.zoom(1 / 0.7);
});
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { setSheet(sheet, false); renderRail(); world?.relayout(300); }, 120); });
narrow.addEventListener('change', () => { body.classList.toggle('narrow', narrow.matches); setSheet('half', false); if (P || !inside()) render(); });

/* ---------- 开门 ---------- */
const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 200));
async function start() {
  body.classList.toggle('narrow', narrow.matches); setSheet('half', false);
  let h = location.hash.slice(1), over = OVER.test(h) ? h : ''; if (over) h = ''; const t = parse(h); if (t.tour != null) { S.tour = t.tour; } else Object.assign(S, t);
  history.replaceState({ n: 0 }, '', url(hashOf(S)));
  const deep = inside(); body.classList.toggle('in', !!deep); if (deep) wait(); else render();
  const [mod, baked] = await Promise.all([import('./world/world.js'), fetch(new URL('../assets/overview.json', import.meta.url)).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`overview.json ${r.status}`)))), deep ? pack() : null]).catch((e) => { console.error(e); return []; });
  if (deep) await apply();
  world = mod && baked ? mod.createWorld({ canvas: $('#scene'), baked, ui, motion }) : null;
  if (world) { if (!narrow.matches) { const { createMinimap } = await import('./ui/minimap.js'); mini = createMinimap($('#mini'), baked, { state: () => S, go }); mini.render(); } world.start(); } else { body.classList.add('nogl'); await pack(); if (deep) render(); }
  body.classList.add('ready'); window.__city = { S, world, go, advance, setSheet, get P() { return P; } };
  if (over) openOver(over);
  idle(async () => { await pack(); if (!world || navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType || '')) return; for (const d of ORDER) await world.prefetch(d).catch(() => {}); for (const d of ORDER) await world.prebuild(d); });
}
start();
