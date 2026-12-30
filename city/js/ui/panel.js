// 右侧（手机在下方）的讲解面板：固定五个页签 —— 讲解｜拆解图｜清单｜数字｜公司
import { byId } from '../content/map.js';
import { BEATS } from '../content/beats.js';
import { depthOf } from '../content/depth.js';
import { TOUR, CHAPTERS } from '../content/tour-data.js';
import { TRENDS, trendsOf } from '../content/trends.js';
import { CHECKED } from '../content/companies.js';
import { QUIZ } from '../content/quiz.js';
import { KPI } from '../content/kpi.js';
import { topicsOf } from '../content/topics.js';
import design from '../content/pages-design.js';
import fab from '../content/pages-fab.js';
import equip from '../content/pages-equip.js';
import materials from '../content/pages-materials.js';
import packaging from '../content/pages-packaging.js';
import { tearSVG } from '../content/teardown.js';
import { store } from '../store.js';
import { esc, linker, refs, refText, coRow, splitLead, ICON, FOOT } from './text.js';
import { bomHTML, tearsOf } from './bom.js';
import { trendChart, figure } from './chart.js';
import { xsec } from './xsec.js';
import { CHIPS, usedIn, tabsOf, townBody, townHead, townChips, intoHTML, PARTS, layersOf, beatsIn, partAt } from './town.js';

export { TOUR, CHAPTERS, CHIPS, usedIn, PARTS, layersOf, beatsIn };
export const PAGES = { design, fab, equip, materials, packaging };
export const TABS = [['talk', '讲解'], ['tear', '拆解图'], ['list', '清单'], ['num', '数字'], ['co', '公司']];
const NONE = [];
export const beatsOf = (did, i) => { const s = byId[did].stations[i]; return [{ t: s.name }, ...(BEATS[did]?.[s.id] || NONE)]; };
// 参观第 n 步讲的是这一站的第几个看点（0 = 整站）
export function stepBeat(n) { const T = TOUR[n]; if (T.at === undefined) return 0; return typeof T.at === 'string' ? BEATS[T.d][T.s].findIndex((b) => b.id === T.at) + 1 : T.at + 1; }
const stepOf = (did, sid) => TOUR.findIndex((T) => T.d === did && T.s === sid);
const drawing = (n) => xsec(TOUR[n].from === undefined ? TOUR[n - 1]?.st : TOUR[n].from, TOUR[n].st);

const related = (key) => { const l = topicsOf(key); return l.length ? `<div class="rel"><b>相关专题</b>${l.map((t) => `<button type="button" data-hash="topic/${t.id}">${esc(t.name)}</button>`).join('')}</div>` : ''; };

/* ---------- 讲解 ---------- */
const deep = (d, hl, H = 'h3') => (d ? `<section class="deep"><${H}>工作原理</${H}><p>${hl(d.how)}</p><${H}>怎么操作</${H}><ol>${d.steps.map((x) => `<li>${hl(x)}</li>`).join('')}</ol><div class="hard"><${H}>难在哪</${H}><p>${hl(d.hard)}</p></div></section>` : '');
const item = ([t, x, src], hl) => `<h3>${esc(t)}</h3><p>${hl(x)}${src ? refs(src) : ''}</p>`;
// 选项按题目固定地转几格，免得正确答案总在第一个
const turn = (q, n) => [...q].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) % n;
function quizHTML(key) {
  const Q = QUIZ[key]; if (!Q) return ''; const a = store.answers(key), done = Q.filter((_, n) => a[n] != null).length, right = Q.filter((q, n) => a[n] === q[2]).length;
  return `<section class="quiz" data-key="${key}"><h3>考考自己${done ? `<i>答对 ${right} / ${Q.length}</i>` : ''}</h3>${Q.map(([q, opts, ok, why], n) => { const c = a[n], over = c != null, r = turn(q, opts.length); return `<fieldset${over ? ' class="over"' : ''}><legend>${esc(q)}</legend>${opts.map((_, j) => (j + r) % opts.length).map((k) => `<button type="button" data-q="${n}" data-k="${k}"${over ? ' disabled' : ''} class="${over ? (k === ok ? 'right' : k === c ? 'wrong' : '') : ''}">${esc(opts[k])}</button>`).join('')}${over ? `<p>${c === ok ? '答对了。' : '再想想。'}${esc(why)}</p>` : ''}</fieldset>`; }).join('')}${done === Q.length ? '<button type="button" class="link" data-retry="1">重做一遍</button>' : ''}</section>`;
}
function stations(did) {
  return `<h3>这里有 ${byId[did].stations.length - 1} 站</h3><ul class="stops">${byId[did].stations.slice(1).map((s) => `<li><button type="button" data-go="${did}/${s.id}"><i>${s.no}</i><b>${esc(s.name)}</b><span>${esc(s.tag)}</span>${store.seen(`${did}/${s.id}`) ? `<em title="看过了">${ICON.ok}</em>` : ''}</button></li>`).join('')}</ul>`;
}
function talk({ did, i, beat, tour }) {
  const s = byId[did].stations[i], pg = PAGES[did][s.id], hl = linker(did), B = beatsOf(did, i);
  if (tour != null && !beat) { const T = TOUR[tour], b = stepBeat(tour); return `<p class="key">${hl(T.x)}</p>${drawing(tour)}${deep(depthOf(did, s.id, b) || depthOf(did, s.id, 0), hl)}`; }
  if (beat) { const [a, rest] = splitLead(B[beat].x); return `<p class="key">${hl(a)}</p>${rest ? `<p>${hl(rest)}</p>` : ''}${B[beat].more ? `<p>${hl(B[beat].more)}</p>` : ''}${deep(depthOf(did, s.id, beat), hl)}`; }
  const [a, rest] = splitLead(pg.lead), k = stepOf(did, s.id), pic = i && k >= 0 && (did === 'equip' || did === 'packaging') ? drawing(k) : '';
  return `<p class="key">${hl(a)}</p>${rest ? `<p>${hl(rest)}</p>` : ''}${pg.like ? `<blockquote><b>打个比方</b>${hl(pg.like)}</blockquote>` : ''}${pic}${pg.learn.map((r) => item(r, hl)).join('')}${deep(depthOf(did, s.id, 0), hl)}${i ? intoHTML(`${did}/${s.id}`) : stations(did)}${quizHTML(`${did}/${s.id}`)}${related(`${did}/${s.id}`)}`;
}
/* ---------- 拆解图 ---------- */
const card = ({ id, t }) => `<li><button type="button" data-tear="${id}"><span aria-hidden="true">${tearSVG(id)}</span><b>${esc(t.name)}</b><i>${esc(t.one)}</i></button></li>`;
function tear({ did, i }) {
  if (i) return `<p class="note">点开看里面有哪些零件、各干什么、为什么关键、谁在做。</p><ul class="tcards">${tearsOf(did, byId[did].stations[i].id).map(card).join('')}</ul>`;
  const seen = new Set(); return byId[did].stations.slice(1).map((s) => { const l = tearsOf(did, s.id).filter((x) => !seen.has(x.id) && seen.add(x.id)); return l.length ? `<h3>${esc(s.name)}</h3><ul class="tcards small">${l.map(card).join('')}</ul>` : ''; }).join('');
}
/* ---------- 数字 ---------- */
function nums({ did, i }) {
  const s = byId[did].stations[i], f = PAGES[did][s.id].figs || NONE, tr = trendsOf(`${did}/${s.id}`), keys = [...new Set([...f.flatMap((x) => x.src || []), ...tr.flatMap((x) => x.src)])];
  return `${f.length ? `<ul class="figs">${f.map(figure).join('')}</ul>` : ''}${KPI[`${did}/${s.id}`] ? `<h3>比好坏看什么</h3><p>${linker(did)(KPI[`${did}/${s.id}`])}</p>` : ''}${tr.length ? `<h3>五年走势</h3><div class="trs">${tr.map((t) => trendChart(t)).join('')}</div>` : ''}${keys.length ? `<details class="srcs"><summary>出处（${keys.length} 处，点开能看原文）</summary><ul>${refText(keys).map((x) => `<li>${x}</li>`).join('')}</ul></details>` : ''}<p class="more">${i ? `<button type="button" class="link" data-go="${did}/${byId[did].stations[0].id}" data-tab="num">看${esc(byId[did].name)}的整体数字</button>` : ''}<button type="button" class="link" data-hash="topic/trends">看全部 ${TRENDS.length} 条五年走势</button></p>`;
}
/* ---------- 公司 ---------- */
const coList = (pg, hl, more = '') => `${(pg.co || NONE).map(([g, ...l]) => `<h3>${esc(g)}</h3><ul class="cos">${l.map((c) => (Array.isArray(c) ? coRow(c[0], c[1]) : coRow(c))).join('')}</ul>`).join('')}<p class="note">上市地和代码核对于 ${CHECKED}。按谁在做来列，不是排名。点公司名看它出现在哪几站。</p>${pg.inv?.length ? `<section class="inv"><h3>投资怎么看</h3>${pg.inv.map(([t, x, src]) => `<h4>${esc(t)}</h4><p>${hl(x)}${src ? refs(src) : ''}</p>`).join('')}</section>` : ''}${more}${FOOT}`;
function cos({ did, i }) { const k = byId[did].stations[i].id; return coList(PAGES[did][k], linker(did), related(`${did}/${k}`)); }
const VIEW = { talk, tear, list: ({ did, i }) => bomHTML(did, byId[did].stations[i]), num: nums, co: cos };

/* ---------- 整块面板 ---------- */
export const title = ({ did, i, beat, tour, town, road }) => (tour != null && !beat ? TOUR[tour].t : town ? townHead(town, beat, road).title : beatsOf(did, i)[beat].t);
const head = (S, where, sub, tabs, tab, voice, nt = 0) => `<button type="button" class="grab" data-a="grab" aria-label="拉高或放低讲解"><i></i></button>
  <header class="p-head"><div class="p-top"><button type="button" class="where" data-a="list" title="${S.tour != null ? '看全部步骤' : S.town ? '看全部芯片和机器' : '看全部站点'}">${esc(where)}${ICON.next}</button>${voice ? '<button type="button" class="ico say" data-a="say"></button>' : ''}<button type="button" class="ico fold" data-a="fold" aria-label="收起讲解" title="收起讲解，看完整画面">${ICON.side}</button></div>
  <h2 id="pTitle" tabindex="-1">${S.town ? (townHead(S.town, S.beat).no ? `<i>${townHead(S.town, S.beat).no}</i>` : '') : S.beat ? `<i>${S.beat}</i>` : ''}${esc(title(S))}</h2>${sub ? `<p class="p-sub">${esc(sub)}</p>` : ''}
  <div class="tabs" role="tablist" aria-label="${S.town ? '这一页的资料' : '这一站的资料'}">${tabs.map(([id, name]) => `<button type="button" role="tab" id="tab-${id}" aria-controls="pBody" aria-selected="${id === tab}" tabindex="${id === tab ? 0 : -1}" data-tab="${id}">${name}${id === 'tear' && nt > 1 ? `<sup>${nt}</sup>` : ''}</button>`).join('')}</div></header>`;
const foot = (dots, after, full = '') => `<footer class="p-foot"><button type="button" class="btn ico2" data-a="prev" aria-label="上一处">${ICON.back}</button><div class="dots">${dots}</div><button type="button" class="btn main" data-a="next"${full}><span>${esc(after)}</span>${ICON.next}</button></footer>`;
const body = (tab, html) => `<div class="p-body v-${tab}" id="pBody" role="tabpanel" aria-labelledby="tab-${tab}" tabindex="0">${html}</div>`;
const stepNo = (tour) => `第 ${tour + 1} / ${TOUR.length} 步 · ${CHAPTERS[TOUR[tour].ch]}`, stepAfter = (tour) => (tour + 1 < TOUR.length ? '下一步' : '走完了');
/* 新城的一颗芯片、一台机器，或者参观走到新城的一步 */
function renderTown(el, S, voice) {
  const { town, tour, road } = S, beat = tour != null ? 0 : S.beat || 0, h = townHead(town, beat, road), tabs = tabsOf(town), tab = tabs.some(([id]) => id === S.tab) ? S.tab : 'talk', T = tour != null && TOUR[tour], id = town.slice(5), chip = !T && !road && town.startsWith('chip');
  const html = T && tab === 'talk' ? `<p class="key">${linker('town')(T.x)}</p>${drawing(tour)}${T.chips ? townChips(T.chips) : ''}` : townBody(town, tab, { pages: PAGES, cos: coList, beat, road });
  const n = chip ? layersOf(id) : 0, all = chip ? beatsIn(id) : 0, z = beat > n, dot = (k, w, t) => `<button type="button" data-beat="${k}"${k === beat ? ' class="on" aria-current="true"' : ''} title="${esc(t)}" aria-label="${esc(t)}">${w}</button>`, l = z ? PARTS[id]?.zoom.parts : PARTS[id]?.parts;
  const dots = chip ? dot(0, z ? '↑' : '<i></i>', '整颗芯片') + (z ? dot(n + 1, '<i></i>', PARTS[id].zoom.name) : '') + l.map((p, k) => dot((z ? n + 2 : 1) + k, k + 1, p[1])).join('') + (z ? '' : dot(n + 1, '＋', `再放大：${PARTS[id].zoom.name}`)) : '';
  const after = T ? stepAfter(tour) : !chip || tab !== 'talk' || beat === all ? (town.startsWith('chip') ? '下一颗' : '下一台') : beat === n ? '再放大' : z ? '下一样' : '下一层';
  el.innerHTML = head({ ...S, beat }, T ? stepNo(tour) : h.where, T ? h.title : h.sub, tabs, tab, voice) + body(tab, html) + foot(dots, after); if (chip) el.querySelector('.dots').classList.add('many');
}
export function render(el, S, { voice }) {
  if (S.town) return renderTown(el, S, voice);
  const { did, i, beat, tour, tab } = S, d = byId[did], s = d.stations[i], B = beatsOf(did, i), n = B.length - 1, nt = tearsOf(did, s.id).length;
  const where = tour != null ? stepNo(tour) : i ? `${d.short} ${i} / ${d.stations.length - 1} 站` : d.name;
  const nx = d.stations[i + 1]?.name, after = tour != null ? stepAfter(tour) : beat < n && tab === 'talk' ? '下一处' : nx ? '下一站' : '下一个小区', full = after === '下一站' ? ` title="下一站：${esc(nx)}" aria-label="下一站：${esc(nx)}"` : '';
  el.innerHTML = head(S, where, beat || tour != null ? s.name : '', TABS, tab, voice, i ? nt : 0) + body(tab, VIEW[tab](S)) + foot(n ? B.map((b, k) => `<button type="button" data-beat="${k}"${k === beat ? ' class="on" aria-current="true"' : ''} title="${esc(k ? b.t : '整体介绍')}" aria-label="${esc(k ? `看点 ${k}：${b.t}` : '整体介绍')}">${k || '<i></i>'}</button>`).join('') : '', after, full);
  return undefined;
}
export const plain = (el) => { const b = el.querySelector('.p-body').cloneNode(true); b.querySelectorAll('.layers, .acts, .zoomin, .quiz, .stops, .road, .into, .chipset, .xsec, .xleg, .ref, svg').forEach((x) => x.remove()); b.querySelectorAll('h3').forEach((h) => h.append('：')); return `${el.querySelector('h2').textContent}。${b.textContent}`; };
