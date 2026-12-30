// 新城的讲解：一颗芯片、一台机器各一页，页签和老城的站点一样。内容在 content/chips.js
import { CHIPS, MACH, NEAR, madeAt, usedIn } from '../content/chips.js';
import { KINDS, CHIPLIST, MACHINES, placeOf } from '../content/town.js';
import { stationOf } from '../content/map.js';
import { esc, linker, refs, refText, splitLead } from './text.js';
import { figure } from './chart.js';

export { CHIPS, usedIn };
const kindOf = (c) => KINDS.find((k) => k.id === c.kind), name = (id) => CHIPLIST.find((c) => c.id === id).name, dot = (id) => `<i class="dot" style="background:${kindOf(placeOf(`chip/${id}`)).css}"></i>`;
const chipBtn = (id) => `<button type="button" data-hash="chip/${id}">${dot(id)}${esc(name(id))}</button>`, stop = (k) => { const [d, s] = k.split('/'); return stationOf(d, s).name; };
const dataOf = (key) => { const [k, id] = key.split('/'); return k === 'chip' ? CHIPS[id] : MACH[id]; };
const WHOLE = { calc: ['design/digital', '数字芯片'], store: ['design/memchip', '存储芯片'], power: ['design/analogline', '模拟、功率和传感器'] };
/* 数字：新写的一条，或者借老城某一站现成的一条（'fab/dram:0'） */
const figsOf = (o, pages) => o.figs.map((f) => { if (typeof f !== 'string') return f; const [k, n] = f.split(':'), [d, s] = k.split('/'); return pages[d][s].figs[+n]; });
export const tabsOf = (key) => { const o = dataOf(key); return [['talk', '讲解'], ['list', key.startsWith('chip') ? '怎么造' : '芯片清单'], ...(o.figs.length ? [['num', '数字']] : []), ...(o.co ? [['co', '公司']] : [])]; };

/* 从近到远：缓存、HBM、内存、硬盘 */
function near(id) {
  const rows = NEAR.rows.filter((r) => id !== 'pc' || r[4] !== 'hbm');
  return `<h3>离“算”越近，越快越贵，装得越少</h3><ol class="nearby">${rows.map(([t, at, like, time], n) => `<li style="--n:${n}"><b>${esc(t)}</b><em>${esc(time)}</em><span>${esc(at)}${id === 'pc' ? '' : `，好比${esc(like)}`}</span></li>`).join('')}</ol><p class="note">${esc(NEAR.note)}${refs(NEAR.src)}</p>`;
}
const say = (lead, hl) => { const [a, rest] = splitLead(lead); return `<p class="key">${hl(a)}</p>${rest ? `<p>${hl(rest)}</p>` : ''}`; };
function chipTalk(id, hl) {
  const c = CHIPS[id], kind = placeOf(`chip/${id}`).kind, on = usedIn(id);
  return `${say(c.lead, hl)}<div class="road"><b>制造路线</b>${c.path.map(([k], n) => `<button type="button" data-go="${k}" data-tab="talk"><i>${n + 1}</i>${esc(stop(k))}</button>`).join('')}</div>
  ${c.learn.map(([t, x, src]) => `<h3>${esc(t)}</h3><p>${hl(x)}${src ? refs(src) : ''}</p>`).join('')}
  <h3>和谁配合</h3><ul class="mates">${c.mates.map(([m, x]) => `<li>${chipBtn(m)}<p>${hl(x)}</p></li>`).join('')}</ul>
  <h3>装在哪台机器里</h3><ul class="mates">${on.map((m) => `<li><button type="button" data-hash="machine/${m}">${esc(MACHINES.find((x) => x.id === m).name)}</button><p>${esc(MACH[m].uses.find(([x]) => x === id)[1])}。</p></li>`).join('')}</ul>
  <div class="rel"><b>这一整类芯片</b><button type="button" data-go="${WHOLE[kind][0]}" data-tab="talk">老城的“${WHOLE[kind][1]}”</button></div>`;
}
const chipMade = (id, hl) => `<p class="note">这几站在老城里亮着，按先后排。点一站就过去看。</p><ol class="steps">${CHIPS[id].path.map(([k, x], n) => `<li><button type="button" data-go="${k}" data-tab="talk"><i>${n + 1}</i>${esc(stop(k))}</button><p>${hl(x)}</p></li>`).join('')}</ol><h3>材料、工艺、封装有什么不一样</h3><p>${hl(CHIPS[id].made)}</p>`;
const machTalk = (id, hl) => `${say(MACH[id].lead, hl)}<h3>芯片在里面怎么配合</h3><ol class="steps">${MACH[id].steps.map(([t, x, l], n) => `<li><h4><i>${n + 1}</i>${esc(t)}</h4><p>${hl(x)}</p><div class="chipset">${l.map(chipBtn).join('')}</div></li>`).join('')}</ol>${MACH[id].near ? near(id) : ''}`;
const machList = (id) => `<p class="note">点一颗，看它是什么、怎么造出来。</p>${KINDS.map((k) => { const l = MACH[id].uses.filter(([c]) => placeOf(`chip/${c}`).kind === k.id); return l.length ? `<h3>${esc(k.name)}</h3><ul class="mates">${l.map(([c, x]) => `<li>${chipBtn(c)}<p>${esc(x)}。</p></li>`).join('')}</ul>` : ''; }).join('')}`;
function nums(key, pages) {
  const f = figsOf(dataOf(key), pages), keys = [...new Set(f.flatMap((x) => x.src || []))];
  return `<ul class="figs">${f.map(figure).join('')}</ul><details class="srcs"><summary>出处（${keys.length} 处，点开能看原文）</summary><ul>${refText(keys).map((x) => `<li>${x}</li>`).join('')}</ul></details>`;
}
export function townBody(key, tab, { pages, cos }) {
  const [k, id] = key.split('/'), chip = k === 'chip', hl = linker('town');
  return tab === 'list' ? (chip ? chipMade(id, hl) : machList(id)) : tab === 'num' ? nums(key, pages) : tab === 'co' ? cos(CHIPS[id], hl) : chip ? chipTalk(id, hl) : machTalk(id, hl);
}
export const townHead = (key) => { const p = placeOf(key); return p.kind ? { where: `新城 · ${kindOf(p).name}`, title: p.name, sub: CHIPS[p.id].full } : { where: '新城 · 机器', title: p.name, sub: MACH[p.id].full }; };
/* 参观走到新城：这一步说到的芯片 */
export const townChips = (l) => `<div class="chipset">${l.map(chipBtn).join('')}</div>`;
/* 反过来：老城的一站造出来的芯片，装进了哪台机器 */
export function intoHTML(key) {
  const l = madeAt(key).map(([id]) => id); if (!l.length) return '';
  return `<h3>从这里出去的芯片，装进了哪台机器</h3><ul class="into">${MACHINES.map((m) => { const on = l.filter((id) => usedIn(id).includes(m.id)); return on.length ? `<li><button type="button" data-hash="machine/${m.id}">${esc(m.name)}</button><div class="chipset">${on.map(chipBtn).join('')}</div></li>` : ''; }).join('')}</ul>`;
}
/* 查一查用：每颗芯片、每台机器一条 */
export const TOWNPOOL = [...CHIPLIST.map((c) => ({ g: '芯片', n: c.name, x: CHIPS[c.id].full, a: `data-hash="chip/${c.id}"`, t: CHIPS[c.id].lead })), ...MACHINES.map((m) => ({ g: '机器', n: m.name, x: MACH[m.id].full, a: `data-hash="machine/${m.id}"`, t: MACH[m.id].lead }))];
export const chipCos = () => CHIPLIST.flatMap((c) => CHIPS[c.id].co.flatMap(([g, ...l]) => l.map((x) => [Array.isArray(x) ? x[0] : x, `chip/${c.id}`, Array.isArray(x) ? x[1] : g])));
