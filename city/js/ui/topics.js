// 专题页：产业链图、行业周期、出口管制时间线、看晶圆厂项目、设计毛利对比、国产化对比、五年走势
import { DISTRICTS, byId, stationOf } from '../content/map.js';
import { TOPICS, CHAIN, CYCLE, CONTROL, CONTROL_READ, FABS, MARGIN, LOCAL_READ } from '../content/topics.js';
import { TRENDS } from '../content/trends.js';
import { CO, CHECKED } from '../content/companies.js';
import { PAGES } from './panel.js';
import { trendChart } from './chart.js';
import { esc, refs, ICON, FOOT } from './text.js';

export { TOPICS };
const coBtn = (id) => `<button type="button" class="chip" data-co="${id}">${esc(CO[id].name)}</button>`;
const read = (l) => l.map(([t, x, src]) => `<h4>${esc(t)}</h4><p>${esc(x)}${src ? refs(src) : ''}</p>`).join('');
const placeName = (k) => { const [d, s] = k.split('/'); return stationOf(d, s).index ? stationOf(d, s).name : byId[d].name; };
const go = (k, t) => `<button type="button" class="link" data-go="${k}">${esc(t || placeName(k))}</button>`;

const chain = () => `<div class="chain">${CHAIN.rows.map((r) => `<section><h3>${esc(r.t)}</h3><p>${esc(r.x)}</p><div class="cells">${r.cells.map((c) => `<div class="cell"><button type="button" class="link" data-go="${c.go}">${esc(c.n)}</button><p>${esc(c.x)}</p>${c.v ? `<b>${esc(c.v)}${refs(c.src)}</b>` : ''}${c.co ? `<div class="chipsrow">${c.co.map(coBtn).join('')}</div>` : ''}</div>`).join('')}</div></section>`).join('<div class="arrow" aria-hidden="true"></div>')}</div><p class="note">${esc(CHAIN.idm)}</p>${read(CHAIN.read)}`;
const cycle = () => `<ol class="ring">${CYCLE.steps.map(([t, x]) => `<li><b>${esc(t)}</b><p>${esc(x)}</p></li>`).join('')}</ol><p>${esc(CYCLE.last)}</p><div class="charts">${CYCLE.charts.map((id) => trendChart(TRENDS.find((t) => t.id === id))).join('')}</div><h3>看哪几个信号</h3>${read(CYCLE.signs)}`;
const WHO = { 美: '美国', 日: '日本', 荷: '荷兰', 中: '中国' };
const control = () => `${read(CONTROL_READ)}<ol class="tl">${CONTROL.map(([d, who, t, x, at, src]) => `<li class="w-${who === '中' ? 'cn' : 'f'}"><time datetime="${d}">${d.replace('-', '.')}</time><div><b><i>${WHO[who]}</i>${esc(t)}</b><p>${esc(x)}${refs(src)}</p><p class="at">和这一站有关：${go(at)}</p></div></li>`).join('')}</ol>`;
const HEAD = ['公司', '定位', '收入', '毛利率或盈亏', '位置', '看点'];
const fabs = () => `<h3>十个必问的问题</h3><ol class="ask">${FABS.ask.map(([q, x]) => `<li><b>${esc(q)}</b><p>${esc(x)}</p></li>`).join('')}</ol><h3>七家工厂放在一起</h3><div class="tbl" tabindex="0" role="region" aria-label="七家晶圆厂对比表，可以左右滑动"><table><thead><tr>${HEAD.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${FABS.rows.map(([id, pos, rev, gm, at, see, src]) => `<tr><th scope="row"><button type="button" class="link" data-co="${id}">${esc(CO[id].name)}</button></th>${[pos, rev, gm, at, see].map((x, i) => `<td data-h="${HEAD[i + 1]}">${esc(x)}${i === 1 ? refs(src) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="note">${esc(FABS.note)}</p>`;
const margin = () => `<ul class="bars tall">${MARGIN.rows.map(([n, v, x, src]) => `<li><span>${esc(n)}</span><i><b style="width:${v}%"></b></i><em>${v}%</em><p>${esc(x)}${refs(src)}</p></li>`).join('')}</ul>${read(MARGIN.read)}`;
/* 国产化率：从各站“数字”页的文字里取出区间，画成一段条。改数字只改那一处 */
export function localRows() {
  const out = []; for (const d of DISTRICTS) for (const s of d.stations.slice(1)) for (const f of PAGES[d.id][s.id].figs || []) {
    if (!f.value || !/国产化率/.test(f.label)) continue; const base = f.label.replace(/国产化率|整体/g, '').trim();
    for (const part of f.value.split('，')) { const m = /^(.*?)\s*(约|不足)?\s*([\d.]+)%(?:–([\d.]+)%)?(\s*或更低)?$/.exec(part); if (!m) continue; const name = m[1].trim(), low = m[2] === '不足' || m[5]; out.push({ g: d.id, key: `${d.id}/${s.id}`, n: [base || s.name, /^(整体|前道|$)/.test(name) ? '' : name].filter(Boolean).join(' · '), lo: low ? 0 : +m[3], hi: +(m[4] || m[3]), t: part.slice(m[1].length).trim(), y: f.year, src: f.src }); }
  } return out;
}
function local() {
  const l = localRows(), G = [['materials', '材料'], ['equip', '设备'], ['packaging', '封测设备']];
  return `${read(LOCAL_READ)}${G.map(([g, n]) => `<h3>${n}</h3><ul class="bars rng">${l.filter((x) => x.g === g).sort((a, b) => b.lo + b.hi - a.lo - a.hi).map((x) => `<li><button type="button" class="link" data-go="${x.key}" data-tab="num">${esc(x.n)}</button><i><b style="margin-left:${x.lo === x.hi ? 0 : x.lo}%;width:${Math.max(0.8, x.lo === x.hi ? x.hi : x.hi - x.lo)}%"${x.lo && x.lo !== x.hi ? ' class="seg"' : ''}></b></i><em>${esc(x.t)}</em><small>${esc(x.y)}</small></li>`).join('')}</ul>`).join('')}<p class="note">条从左边 0 画到右边 100%。给出区间的，只画出那一段。没有列出的，是没找到能核对的公开数字。</p>`;
}
const SETS = [['全行业', ['chip', 'eqw', 'eqcn', 'mat', 'warea', 'wrev']], ['中国的产量和进出口', ['cnout', 'cnin', 'cnex']], ['晶圆制造', ['tsrev', 'tsgm', 'tscap', 'smrev', 'smgm', 'smut', 'hhut', 'hhgm', 'hyop']], ['设备', ['asml', 'naura', 'amec']], ['设计和封测', ['snps', 'emp', 'veri', 'jcet']]];
const trends = () => SETS.map(([n, ids]) => `<h3>${n}</h3><div class="charts">${ids.map((id) => trendChart(TRENDS.find((t) => t.id === id))).join('')}</div>`).join('');
const VIEW = { chain, cycle, control, fabs, margin, local, trends };
export function topicHTML(id) {
  const t = TOPICS.find((x) => x.id === id); if (!t) return '<p class="note">没有这个专题。</p>';
  return `<button type="button" class="link up" data-view="find/topic">${ICON.back}全部专题</button><h3 class="big" tabindex="-1">${esc(t.name)}</h3><p class="lead">${esc(t.one)}</p>${VIEW[id]()}<p class="note">数字核对于 ${CHECKED}，每个都能点开出处。</p>${FOOT}`;
}
