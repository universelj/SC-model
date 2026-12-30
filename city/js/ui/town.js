// 新城的讲解：一颗芯片、一台机器各一页，页签和老城的站点一样。内容在 content/chips.js
import { CHIPS, MACH, NEAR, madeAt, usedIn } from '../content/chips.js';
import { KINDS, CHIPLIST, MACHINES, placeOf } from '../content/town.js';
import { stationOf } from '../content/map.js';
import { PARTS, layersOf, beatsIn, partAt } from '../content/parts.js';
import { esc, linker, refs, refText, splitLead } from './text.js';
import { figure } from './chart.js';

export { CHIPS, usedIn, PARTS, layersOf, beatsIn, partAt };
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
const first = (x) => splitLead(x)[0], roadBtn = (id, word = '看制造路线') => `<button type="button" class="btn" data-hash="chip/${id}/road">${word}（${CHIPS[id].path.length} 站）</button>`;
/* 拆开以后的单子：点一层，模型和讲解一起换 */
const layerList = (id, beat = 0) => { const { parts, zoom } = PARTS[id], n = parts.length, z = beat > n + 1, row = (l, from) => `<ol class="layers">${l.map(([, t, x], i) => `<li><button type="button" data-beat="${from + i}"${from + i === beat ? ' class="on" aria-current="true"' : ''}><i>${i + 1}</i><b>${esc(t)}</b><span>${esc(first(x).replace(/。$/, ''))}</span></button></li>`).join('')}</ol>`; return z || beat === n + 1 ? row(zoom.parts, n + 2) : row(parts, 1); };
const zoomCard = (id) => `<button type="button" class="zoomin" data-beat="${layersOf(id) + 1}"><b>再放大：${esc(PARTS[id].zoom.name)}</b><span>${esc(first(PARTS[id].zoom.lead))}</span></button>`;
/* 讲某一层，或者再放大的那一处 */
function layerTalk(id, beat, hl) {
  const { zoom, p } = partAt(id, beat); if (!p) return `${say(zoom.lead, hl)}<p class="note">放大示意，不按真实比例。它长在“${esc(PARTS[id].parts.find(([k]) => k === zoom.at)[1])}”这一层。</p><h3>一样样看</h3>${layerList(id, beat)}<p class="acts"><button type="button" class="btn" data-hash="chip/${id}">看整颗芯片</button>${roadBtn(id)}</p>`;
  const [, , x, why, src] = p, on = zoom ? null : PARTS[id].zoom.at === p[0];
  return `${say(x, hl)}<div class="hard"><h3>为什么重要，难在哪</h3><p>${hl(why)}${src ? refs(src) : ''}</p></div>${on ? zoomCard(id) : ''}<h3>${zoom ? esc(zoom.name) : '从上到下每一层'}</h3>${layerList(id, beat)}<p class="note">${zoom ? '放大示意，不按真实比例。' : '模型是示意，厚度放大过。'}</p>`;
}
/* 制造路线：全城亮着它走过的那几站 */
const roadTalk = (id, hl) => `<p class="key">城里亮着的这条线，就是${esc(name(id))}走过的路。</p><p>从画图纸开始，经过 ${CHIPS[id].path.length} 站做好，再出城门，装进机器。</p><p class="acts"><button type="button" class="btn main" data-hash="chip/${id}">回到芯片</button></p><h3>按先后走过这几站</h3>${steps(id, hl)}`;
const steps = (id, hl) => `<ol class="steps">${CHIPS[id].path.map(([k, x], n) => `<li><button type="button" data-go="${k}" data-tab="talk"><i>${n + 1}</i>${esc(stop(k))}</button><p>${hl(x)}</p></li>`).join('')}</ol>`;
function chipTalk(id, hl) {
  const c = CHIPS[id], kind = placeOf(`chip/${id}`).kind, on = usedIn(id);
  return `${say(c.lead, hl)}<h3>拆开看，从上到下 ${layersOf(id)} 层</h3><p class="note">点一下模型就拆开，再点哪一层就讲哪一层。拖动能转着看，滚轮或双指能放大。</p>${layerList(id)}${zoomCard(id)}<p class="note">${esc(PARTS[id].by)}模型是示意，厚度放大过，不对应哪一家的具体型号。</p><p class="acts">${roadBtn(id)}</p>
  ${c.learn.map(([t, x, src]) => `<h3>${esc(t)}</h3><p>${hl(x)}${src ? refs(src) : ''}</p>`).join('')}
  <h3>和谁配合</h3><ul class="mates">${c.mates.map(([m, x]) => `<li>${chipBtn(m)}<p>${hl(x)}</p></li>`).join('')}</ul>
  <h3>装在哪台机器里</h3><ul class="mates">${on.map((m) => `<li><button type="button" data-hash="machine/${m}">${esc(MACHINES.find((x) => x.id === m).name)}</button><p>${esc(MACH[m].uses.find(([x]) => x === id)[1])}。</p></li>`).join('')}</ul>
  <div class="rel"><b>这一整类芯片</b><button type="button" data-go="${WHOLE[kind][0]}" data-tab="talk">老城的“${WHOLE[kind][1]}”</button></div>`;
}
const chipMade = (id, hl) => `<p class="note">按先后排。点一站就过去看。</p><p class="acts">${roadBtn(id, '在城里看这条路')}</p>${steps(id, hl)}<h3>材料、工艺、封装有什么不一样</h3><p>${hl(CHIPS[id].made)}</p>`;
const machTalk = (id, hl) => `${say(MACH[id].lead, hl)}<h3>芯片在里面怎么配合</h3><ol class="steps">${MACH[id].steps.map(([t, x, l], n) => `<li><h4><i>${n + 1}</i>${esc(t)}</h4><p>${hl(x)}</p><div class="chipset">${l.map(chipBtn).join('')}</div></li>`).join('')}</ol>${MACH[id].near ? near(id) : ''}`;
const machList = (id) => `<p class="note">点一颗，看它是什么、怎么造出来。</p>${KINDS.map((k) => { const l = MACH[id].uses.filter(([c]) => placeOf(`chip/${c}`).kind === k.id); return l.length ? `<h3>${esc(k.name)}</h3><ul class="mates">${l.map(([c, x]) => `<li>${chipBtn(c)}<p>${esc(x)}。</p></li>`).join('')}</ul>` : ''; }).join('')}`;
function nums(key, pages) {
  const f = figsOf(dataOf(key), pages), keys = [...new Set(f.flatMap((x) => x.src || []))];
  return `<ul class="figs">${f.map(figure).join('')}</ul><details class="srcs"><summary>出处（${keys.length} 处，点开能看原文）</summary><ul>${refText(keys).map((x) => `<li>${x}</li>`).join('')}</ul></details>`;
}
export function townBody(key, tab, { pages, cos, beat = 0, road = false }) {
  const [k, id] = key.split('/'), chip = k === 'chip', hl = linker('town');
  return tab === 'list' ? (chip ? chipMade(id, hl) : machList(id)) : tab === 'num' ? nums(key, pages) : tab === 'co' ? cos(CHIPS[id], hl) : chip ? (road ? roadTalk(id, hl) : beat ? layerTalk(id, beat, hl) : chipTalk(id, hl)) : machTalk(id, hl);
}
export const townHead = (key, beat = 0, road = false) => { const p = placeOf(key), q = p.kind && partAt(p.id, beat); if (q) return { where: `${p.name} · ${q.zoom ? '再放大' : '拆开看'}`, no: q.no, title: q.p ? q.p[1] : q.zoom.name, sub: q.zoom && q.p ? q.zoom.name : `${p.name}：${CHIPS[p.id].full}` }; if (road) return { where: `新城 · ${kindOf(p).name}`, title: `${p.name}的制造路线`, sub: CHIPS[p.id].full }; return p.kind ? { where: `新城 · ${kindOf(p).name}`, title: p.name, sub: CHIPS[p.id].full } : { where: '新城 · 机器', title: p.name, sub: MACH[p.id].full }; };
/* 参观走到新城：这一步说到的芯片 */
export const townChips = (l) => `<div class="chipset">${l.map(chipBtn).join('')}</div>`;
/* 反过来：老城的一站造出来的芯片，装进了哪台机器 */
export function intoHTML(key) {
  const l = madeAt(key).map(([id]) => id); if (!l.length) return '';
  return `<h3>从这里出去的芯片，装进了哪台机器</h3><ul class="into">${MACHINES.map((m) => { const on = l.filter((id) => usedIn(id).includes(m.id)); return on.length ? `<li><button type="button" data-hash="machine/${m.id}">${esc(m.name)}</button><div class="chipset">${on.map(chipBtn).join('')}</div></li>` : ''; }).join('')}</ul>`;
}
/* 查一查用：每颗芯片、每台机器一条 */
export const TOWNPOOL = [...CHIPLIST.flatMap((c) => { const { parts, zoom } = PARTS[c.id], n = parts.length, row = (p, i) => ({ g: '芯片里的零件', n: p[1], x: c.name, a: `data-hash="chip/${c.id}/${i}"`, t: p[2] }); return [...parts.map((p, i) => row(p, i + 1)), { g: '芯片里的零件', n: zoom.name, x: c.name, a: `data-hash="chip/${c.id}/${n + 1}"`, t: zoom.lead }]; }), ...CHIPLIST.map((c) => ({ g: '芯片', n: c.name, x: CHIPS[c.id].full, a: `data-hash="chip/${c.id}"`, t: CHIPS[c.id].lead })), ...MACHINES.map((m) => ({ g: '机器', n: m.name, x: MACH[m.id].full, a: `data-hash="machine/${m.id}"`, t: MACH[m.id].lead }))];
export const chipCos = () => CHIPLIST.flatMap((c) => CHIPS[c.id].co.flatMap(([g, ...l]) => l.map((x) => [Array.isArray(x) ? x[0] : x, `chip/${c.id}`, Array.isArray(x) ? x[1] : g])));
