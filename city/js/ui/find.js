// “查一查”：站点目录、公司、名词、专题，外加一个搜索框
import { DISTRICTS, byId } from '../content/map.js';
import { GLOSSARY } from '../content/glossary.js';
import { CO, NAME, CHECKED, venue } from '../content/companies.js';
import { BOM } from '../content/bom.js';
import { vendors } from '../content/sources.js';
import { TEAR } from '../content/teardown.js';
import { QUIZ } from '../content/quiz.js';
import { store } from '../store.js';
import { PAGES, beatsOf } from './panel.js';
import { TOPICS, topicHTML } from './topics.js';
import { TOWNPOOL, chipCos } from './town.js';
import { placeOf } from '../content/town.js';
import { openDialog, closeDialog, turnTo } from './dialog.js';
import { esc, ICON, venues, FOOT } from './text.js';

const box = document.querySelector('#find'), body = box.querySelector('.f-body'), input = box.querySelector('input'), tabs = box.querySelector('.tabs');
const DN = { all: '通用', ...Object.fromEntries(DISTRICTS.map((d) => [d.id, d.name])), town: '新城' };

/* ---------- 公司出现在哪几站：正文里的公司页、设备材料清单、拆解图，三处一起算 ---------- */
let where = null;
function index() {
  if (where) return where; where = new Map(); const put = (id, did, sid, text) => { const k = `${did}/${sid}`, m = where.get(id) || where.set(id, new Map()).get(id), l = m.get(k) || m.set(k, []).get(k); if (text && !l.includes(text)) l.push(text); };
  for (const d of DISTRICTS) for (const s of d.stations) {
    for (const [g, ...l] of PAGES[d.id][s.id].co || []) for (const c of l) put(Array.isArray(c) ? c[0] : c, d.id, s.id, Array.isArray(c) ? c[1] : g);
    const b = BOM[`${d.id}/${s.id}`]; for (const r of [...(b?.dev || []), ...(b?.mat || [])]) for (const v of vendors(r[2])) { const id = NAME.get(v.v); if (id) put(id, d.id, s.id, r[0]); }
  }
  for (const t of Object.values(TEAR)) { const [d, s] = t.at[0].split('/'); for (const [spec, n] of [[t.make, t.name], ...t.parts.map((p) => [p[3], `${t.name}里的${p[0]}`])]) for (const v of vendors(spec)) { const id = NAME.get(v.v); if (id) put(id, d, s, n); } }
  for (const [id, k, text] of chipCos()) { const m = where.get(id) || where.set(id, new Map()).get(id); m.set(k, [text]); }
  return where;
}
const kind = (c) => { const x = c.codes.map((k) => k.split(':')[0]); return [x.some((k) => /S[HZ]|BJ/.test(k)) && 'a', x.includes('HK') && 'hk', x.some((k) => k === 'OQ' || k === 'N') && 'us', x.some((k) => /TPE|TWO/.test(k)) && 'tw', x.some((k) => /TYO|K[SQ]/.test(k)) && 'jk', x.some((k) => /AMS|ETR|EPA|BIT|SWX|STO|LON/.test(k)) && 'eu', !x.length && 'no'].filter(Boolean); };
const KIND = { all: '全部', a: 'A 股', hk: '港股', us: '美股', tw: '台湾', jk: '日韩', eu: '欧洲', no: '未单独上市' }; let pick = 'all';
const coItem = (c) => { const n = index().get(c.id)?.size || 0; return `<li><button type="button" data-co="${c.id}"><b>${esc(c.name)}</b><span>${c.codes.length ? esc(c.codes.map((k) => venue(k).join(' ')).join('，')) : '未单独上市'}</span><i>${n ? `${n} 处` : ''}</i></button></li>`; };

/* ---------- 四页 ---------- */
export function stationsHTML() {
  const all = DISTRICTS.flatMap((d) => d.stations.slice(1).map((s) => `${d.id}/${s.id}`)), seen = all.filter(store.seen).length, qs = Object.entries(QUIZ), total = qs.reduce((a, [, q]) => a + q.length, 0), right = qs.reduce((a, [k, q]) => a + q.filter((x, n) => store.answers(k)[n] === x[2]).length, 0);
  return `<p class="prog"><span>看过 <b>${seen}</b> / ${all.length} 站</span><i class="meter"><i style="width:${(seen / all.length) * 100}%"></i></i><span>小测验答对 <b>${right}</b> / ${total} 题</span>${seen || right ? '<button type="button" class="link" data-reset="1">清空记录</button>' : ''}</p>
  <div class="dirs">${DISTRICTS.map((d) => `<section><h3><button type="button" data-go="${d.id}/${d.stations[0].id}">${esc(d.name)}${ICON.next}</button></h3><ul>${d.stations.slice(1).map((s) => { const k = `${d.id}/${s.id}`, Q = QUIZ[k], a = Q && Q.filter((x, n) => store.answers(k)[n] === x[2]).length; return `<li><button type="button" data-go="${k}"><i>${s.no}</i><b>${esc(s.name)}</b><span>${esc(s.tag)}</span>${store.seen(k) ? `<em title="看过了${a ? `，小测验答对 ${a} 题` : ''}">${ICON.ok}</em>` : ''}</button></li>`; }).join('')}</ul></section>`).join('')}</div>`;
}
function companiesHTML() {
  const w = index(), l = Object.values(CO).filter((c) => pick === 'all' || kind(c).includes(pick)).sort((a, b) => (w.get(b.id)?.size || 0) - (w.get(a.id)?.size || 0) || a.name.localeCompare(b.name, 'zh'));
  return `<div class="chips" role="group" aria-label="按上市地筛选">${Object.entries(KIND).map(([k, n]) => `<button type="button" data-pick="${k}" aria-pressed="${k === pick}">${n}</button>`).join('')}</div><p class="note">共 ${l.length} 家，出现得多的排前面。上市地和代码核对于 ${CHECKED}。</p><ul class="colist">${l.map(coItem).join('')}</ul>`;
}
function companyHTML(id) {
  const c = CO[id]; if (!c) return '<p class="note">没有这家公司。</p>'; const m = index().get(id) || new Map();
  return `<button type="button" class="link up" data-view="find/co">${ICON.back}全部公司</button><h3 class="big" tabindex="-1">${esc(c.name)}</h3><p class="c-v">${venues(id)}</p><dl>${c.aka.length ? `<dt>也叫</dt><dd>${esc(c.aka.join('、'))}</dd>` : ''}${c.land ? `<dt>国家/地区</dt><dd>${esc(c.land)}</dd>` : ''}${c.note ? `<dt>说明</dt><dd>${esc(c.note)}</dd>` : ''}<dt>核对日期</dt><dd>${CHECKED}</dd></dl><h4>出现在 ${m.size} 处</h4><ul class="hits">${[...m].map(([k, l]) => { const [d, s] = k.split('/'), st = byId[d]?.stations.find((x) => x.id === s) || { name: `新城：${placeOf(k).name}` }; return `<li><button type="button" ${byId[d] ? 'data-go' : 'data-hash'}="${k}" data-tab="co"><b>${esc(st.name)}</b><span>${esc(l.slice(0, 4).join('；'))}${l.length > 4 ? '……' : ''}</span></button></li>`; }).join('')}</ul>${FOOT}`;
}
export const akaOf = (g) => (g.aka || []).filter((a) => !g.term.includes(a)).join('、');
const termItem = (g) => `<li id="t-${GLOSSARY.indexOf(g)}"><b>${esc(g.term)}</b>${akaOf(g) ? `<i>${esc(akaOf(g))}</i>` : ''}<p>${esc(g.plain)}</p></li>`;
const termsHTML = () => Object.keys(DN).map((d) => { const l = GLOSSARY.filter((g) => g.d === d); return l.length ? `<h3>${esc(DN[d])}</h3><ul class="terms">${l.map(termItem).join('')}</ul>` : ''; }).join('');
const topicsHTML = () => `<ul class="topics">${TOPICS.map((t) => `<li><button type="button" data-view="topic/${t.id}"><b>${esc(t.name)}</b><span>${esc(t.one)}</span></button></li>`).join('')}</ul>`;

/* ---------- 搜索 ---------- */
let pool = null;
function search(q) {
  const k = q.trim().toLowerCase();
  pool ||= [
    ...TOWNPOOL,
    ...DISTRICTS.flatMap((d) => d.stations.map((s) => ({ g: '站点', n: s.index ? s.name : d.name, x: `${d.name} · ${s.tag}`, a: `data-go="${d.id}/${s.id}"`, t: PAGES[d.id][s.id].lead }))),
    ...DISTRICTS.flatMap((d) => d.stations.flatMap((s) => beatsOf(d.id, s.index).slice(1).map((b, i) => ({ g: '看点', n: b.t, x: s.name, a: `data-go="${d.id}/${s.id}" data-beat="${i + 1}"`, t: b.x })))),
    ...Object.values(CO).map((c) => ({ g: '公司', n: c.name, x: c.codes.map((v) => venue(v).join(' ')).join('，') || '未单独上市', a: `data-co="${c.id}"`, t: [...c.aka, ...c.codes].join(' ') })),
    ...Object.entries(TEAR).map(([id, t]) => ({ g: '拆解图', n: t.name, x: `${t.parts.length} 个部分`, a: `data-tear="${id}"`, t: t.parts.map((p) => p[0]).join(' ') })),
    ...GLOSSARY.map((g) => ({ g: '名词', n: g.term, x: g.plain, a: '', t: (g.aka || []).join(' ') })),
    ...TOPICS.map((t) => ({ g: '专题', n: t.name, x: t.one, a: `data-view="topic/${t.id}"`, t: t.words || '' })),
  ];
  const score = (o) => { const n = o.n.toLowerCase(); return n === k ? 5 : n.startsWith(k) ? 4 : n.includes(k) ? 3 : o.t.toLowerCase().includes(k) ? 2 : o.x.toLowerCase().includes(k) ? 1 : 0; };
  const hit = pool.map((o) => [score(o), o]).filter(([s]) => s).sort((a, b) => b[0] - a[0]), by = {}; for (const [, o] of hit) (by[o.g] ||= []).push(o);
  const row = (o) => (o.a ? `<li><button type="button" ${o.a}><b>${esc(o.n)}</b><span>${esc(o.x)}</span></button></li>` : `<li class="def"><b>${esc(o.n)}</b><p>${esc(o.x)}</p></li>`);
  return hit.length ? Object.entries(by).sort((a, b) => score(b[1][0]) - score(a[1][0])).map(([g, l]) => `<h3>${g}<i>${l.length} 个</i></h3><ul class="hits">${l.slice(0, 8).map(row).join('')}</ul>${l.length > 8 ? `<details><summary>还有 ${l.length - 8} 个</summary><ul class="hits">${l.slice(8, 60).map(row).join('')}</ul></details>` : ''}`).join('') : `<p class="note">没有找到“${esc(q)}”。可以试试公司名、股票代码、设备名，或者“良率”“HBM”这样的词。</p>`;
}

/* ---------- 打开、翻页 ---------- */
let view = 'find';
function paint(v) {
  view = v; const [a, b] = v.split('/'), on = a === 'topic' ? 'topic' : a === 'co' ? 'co' : ['co', 'term', 'topic'].includes(b) ? b : 'st'; input.value = ''; box.dataset.on = on;
  for (const t of tabs.children) { const sel = t.dataset.view === (on === 'st' ? 'find' : `find/${on}`); t.setAttribute('aria-selected', sel); t.tabIndex = sel ? 0 : -1; }
  body.innerHTML = a === 'topic' ? topicHTML(b) : a === 'co' ? companyHTML(b) : on === 'co' ? companiesHTML() : on === 'term' ? termsHTML() : on === 'topic' ? topicsHTML() : stationsHTML(); body.scrollTop = 0;
}
const start = () => body.querySelector('h3.big') || tabs.querySelector('[aria-selected="true"]'); // 打开一家公司、一个专题：焦点放在标题上，读屏先念标题
const turn = (v) => { paint(v); if (!box.contains(document.activeElement)) start().focus({ preventScroll: true }); };
export const isFind = (h) => /^(find|topic|co)(\/|$)/.test(h);
export function openFind(v = 'find', { type } = {}) {
  if (!box.hidden) { turnTo(v); turn(v); return; }
  paint(v); openDialog(box, { hash: v, onHash: (h) => { if (isFind(h)) turn(h); }, first: type ? input : start() });
}
input.addEventListener('input', () => { if (input.value.trim()) { body.innerHTML = search(input.value); body.scrollTop = 0; box.dataset.on = 'q'; } else paint(view); });
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') body.querySelector('.hits button')?.click(); if (e.key === 'ArrowDown') { e.preventDefault(); body.querySelector('button')?.focus(); } });
box.addEventListener('click', (e) => {
  if (e.target === box || e.target.closest('.x')) return closeDialog();
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.view) { turnTo(d.view); turn(d.view); } else if (d.pick) { pick = d.pick; paint(view); body.querySelector(`[data-pick="${pick}"]`).focus(); } else if (d.reset === '1') { d.reset = '2'; b.textContent = '再点一次，清空看过的站和答题记录'; } else if (d.reset) { store.reset(); paint(view); tabs.children[0].focus(); }
});
tabs.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.stopPropagation(); const l = [...tabs.children], n = (l.indexOf(document.activeElement) + (e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length; l[n].click(); l[n].focus(); });
