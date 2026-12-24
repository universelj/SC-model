// 资料册正文：按标题分组、关键数字、名词解释、小测验、出处
import { getPlus, GLOSSARY, QUIZ } from './content/index.js';
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const NUM_RE = /(约\s?)?\d[\d,.]*(?:\s?[–~～-]\s?\d[\d,.]*)?\s?(?:%|％|万亿美元|亿美元|万亿元|亿元|万亿|亿|万片|万颗|层|nm|纳米|英寸|微米|美元|倍)/g;
export const isSrc = (k) => /出处|来源/.test(k);
const isInv = (k) => /投资|机会|风险|看什么|钱/.test(k);
const isCo = (k) => /谁在做|厂商|龙头|代表|玩家|公司|国内|海外|谁/.test(k);
const isFig = (k) => /规模|份额|国产化|市场|产能|营收|收入|毛利|占设备投资|多少/.test(k);
// 名词表：正文里第一次出现的术语可以点开看解释
const GLS = GLOSSARY.map((g, i) => ({ ...g, i, words: [g.term, ...(g.aka || [])].filter((w) => w && w.length >= 2) }));
export function glossLinker(did) {
  const seen = new Set();
  const list = [];
  for (const g of GLS) if (g.d === 'all' || g.d === did) for (const w of g.words) list.push([w, g.i]);
  list.sort((a, b) => b[0].length - a[0].length);
  const re = list.length ? new RegExp(list.map(([w]) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g') : null;
  const map = new Map(list);
  return (text) => {
    const marks = [];
    let t = String(text ?? '');
    if (re) t = t.replace(re, (m) => { const gi = map.get(m); if (gi == null || seen.has(gi)) return m; seen.add(gi); marks.push([gi, m]); return `\u0001${marks.length - 1}\u0002`; });
    let h = esc(t).replace(NUM_RE, (m) => `<span class="num">${m}</span>`);
    return h.replace(/\u0001(\d+)\u0002/g, (_, k) => { const [gi, m] = marks[+k]; return `<button class="term" data-g="${gi}">${esc(m)}</button>`; });
  };
}
export function bodyHTML(d, s, GL) {
  const hl = glossLinker(d.info.id);
  const plus = getPlus(d.info.id, s.id) || {};
  const rows = (s.rows || []).filter((r) => r && r[0] && r[1]);
  const ptech = (plus.tech || []).filter((r) => r && r[0] && r[1]);
  const pinv = (plus.invest || []).filter((r) => r && r[0] && r[1]);
  const ana = rows.find((r) => r[0] === '打个比方') || ptech.find((r) => r[0] === '打个比方');
  const rest = rows.filter((r) => r !== ana);
  const src = rest.filter((r) => isSrc(r[0]));
  const inv = [...rest.filter((r) => !isSrc(r[0]) && isInv(r[0])), ...pinv.filter((r) => !isCo(r[0]) && !isSrc(r[0]))];
  const co = [...rest.filter((r) => !isSrc(r[0]) && !isInv(r[0]) && isCo(r[0])), ...ptech.filter((r) => isCo(r[0])), ...pinv.filter((r) => isCo(r[0]))];
  const fig = rest.filter((r) => !isSrc(r[0]) && !isInv(r[0]) && !isCo(r[0]) && isFig(r[0]));
  const what = rest.filter((r) => !src.includes(r) && !isInv(r[0]) && !isCo(r[0]) && !fig.includes(r));
  const tech = ptech.filter((r) => r[0] !== "打个比方" && !isCo(r[0]));
  const items = (list) => list.map(([k, v]) => `<div class="item"><div class="k">${esc(k)}</div><div class="v">${hl(v)}</div></div>`).join('');
  const grp = (title, list, cls = '', extra = '') => (list.length || extra ? `<section class="grp ${cls}"><h3>${title}</h3>${extra}${items(list)}</section>` : '');
  const figs = (plus.figures || []).filter((f) => f && f.value);
  const tiles = figs.length ? `<div class="figs">${figs.map((f) => `<div class="fig"><b>${esc(f.value)}</b><span>${esc(f.label)}${f.year ? ' · ' + esc(f.year) : ''}</span>${f.note ? `<em>${esc(f.note)}</em>` : ''}</div>`).join('')}</div>` : '';
  let h = '';
  if (!GL) h += `<div class="nogl-note">这台设备显示不了 3D 画面，这里是文字版，内容一样。也可以看 <a href="cards.html">小区目录</a>。</div>`;
  if (ana) h += `<div class="analogy"><span class="lbl">打个比方</span>${hl(ana[1])}</div>`;
  if (s.lead) h += `<p class="lead">${hl(s.lead)}</p>`;
  h += grp('产品与技术', tech, 'tech');
  h += grp(tech.length ? '在产业链里' : '它做什么', what);
  h += grp('关键数字', fig, '', tiles);
  h += grp('主要公司', co);
  h += grp('投资视角', inv, 'invest');
  const total = d.stations.length - 1;
  const quiz = QUIZ[d.info.id];
  if (s.index === total && quiz && quiz.length) {
    h += `<section class="grp quiz"><h3>小测验 · ${quiz.length} 题</h3>${quiz.map((q, qi) => `<div class="qz" data-q="${qi}"><div class="qq">${qi + 1}. ${esc(q.q)}</div><div class="qo">${q.options.map((o, oi) => `<button data-o="${oi}">${esc(o)}</button>`).join('')}</div><div class="qe" hidden></div></div>`).join('')}</section>`;
  }
  const srcList = [...src.map((r) => r[1]), ...figs.filter((f) => f.source).map((f) => `${f.label}：${f.source}`), ...[...ptech, ...pinv].filter((r) => isSrc(r[0])).map((r) => r[1])];
  if (s.index === 0) for (const x of d.sources || []) srcList.push(Array.isArray(x) ? x.join('：') : typeof x === 'string' ? x : x.title || x.name || '');
  const uniq = [...new Set(srcList.filter(Boolean))];
  if (uniq.length) h += `<details class="src"><summary>数据来源（${uniq.length} 条）</summary><ul>${uniq.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
  if (s.index === 0 && d.info.oldPage) h += `<a class="oldlink" href="${esc(d.info.oldPage)}">打开这个小区原来的单独页面 ›</a>`;
  return h;
}
