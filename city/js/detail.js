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
// 把一段话拆成“第一句（结论）”和“后面的解释”；括号里的句号不算
export function splitLead(text) {
  const t = String(text ?? ''); let dep = 0;
  for (let i = 0; i < t.length; i++) {
    if ('（(“'.includes(t[i])) dep++; else if ('）)”'.includes(t[i])) dep = Math.max(0, dep - 1);
    else if ('。！？'.includes(t[i]) && !dep) return [t.slice(0, i + 1), t.slice(i + 1).trim()];
  }
  return [t, ''];
}
// 括号里的出处、年份调淡，正文更好读
const dim = (html) => html.replace(/（[^（）]*(?:20\d\d|财报|估算|公告|SEMI|TrendForce)[^（）]*）/g, (m) => `<small>${m}</small>`);

// “代表公司与上市地”：英伟达、博通（纳斯达克）；寒武纪（科创板）→ 按上市地分组的公司牌。拆不干净就原样显示，不丢字
const VENUE = /科创板|创业板|主板|北交所|新三板|深交所|上交所|港交所|港股|纳斯达克|纽交所|东京|台湾|巴黎|阿姆斯特丹|韩国|首尔|法兰克福|伦敦|米兰|瑞士|新加坡|德国/;
function companies(text) {
  const out = []; let names = [], buf = '', ok = true;
  const flush = () => { const n = buf.trim().replace(/^[和及、]/, '').replace(/^[^：]{1,5}：/, ''); buf = ''; if (n) { if (n.length > 16 || /[0-9]{3}|是|的|有|在/.test(n)) ok = false; names.push(n); } };
  const t = String(text).replace(/。$/, '');
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '（') {
      const j = t.indexOf('）', i); if (j < 0) return null;
      const v = t.slice(i + 1, j);
      if (VENUE.test(v)) { // （抛光液，科创板）→ 上市地是科创板，“抛光液”记在公司名后面
        const seg = v.split(/[，,、]/), ven = seg.filter((x) => VENUE.test(x)).join('、'), note = seg.filter((x) => !VENUE.test(x)).join('、');
        if (note) buf += ` · ${note}`; flush(); out.push([ven, names]); names = []; } else buf += `（${v}）`;
      i = j;
    } else if ('、；，。'.includes(t[i])) flush(); else buf += t[i];
    if (/（/.test(buf) && buf.length > 24) ok = false;
  }
  flush(); if (names.length) out.push(['', names]);
  return ok && out.length > 1 ? out : null;
}
const PCT = /^(?:约|超|近)?\s?(\d+(?:\.\d+)?)\s?[%％](?:\s?[–—~-]\s?(\d+(?:\.\d+)?)\s?[%％])?/;
const CACHE = new Map();
// 资料册分成几页：看懂它 / 数字 / 公司 / 投资 / 测验；没内容的页不出现
export function bookTabs(d, s) {
  const key = d.info.id + '/' + s.id; if (CACHE.has(key)) return CACHE.get(key);
  const hl = glossLinker(d.info.id);
  const plus = getPlus(d.info.id, s.id) || {};
  const good = (r) => r && r[0] && r[1];
  const rows = (s.rows || []).filter(good), ptech = (plus.tech || []).filter(good), pinv = (plus.invest || []).filter(good);
  const ana = rows.find((r) => r[0] === '打个比方') || ptech.find((r) => r[0] === '打个比方');
  const rest = rows.filter((r) => r !== ana && !isSrc(r[0]));
  const inv = [...rest.filter((r) => isInv(r[0])), ...pinv.filter((r) => !isCo(r[0]) && !isSrc(r[0]))];
  const co = [...rest.filter((r) => !isInv(r[0]) && isCo(r[0])), ...ptech.filter((r) => isCo(r[0])), ...pinv.filter((r) => isCo(r[0]))];
  const fig = rest.filter((r) => !isInv(r[0]) && !isCo(r[0]) && isFig(r[0]));
  const what = rest.filter((r) => !isInv(r[0]) && !isCo(r[0]) && !fig.includes(r));
  const tech = ptech.filter((r) => r[0] !== '打个比方' && !isCo(r[0]) && !isSrc(r[0]));
  const text = (v) => {
    const [a, b] = splitLead(v);
    if (!b) return `<p class="r one">${dim(hl(a))}</p>`; // 只有一句就不加粗，满屏粗体等于没有重点
    if (a.length > 60) return `<p class="r one">${dim(hl(a + b))}</p>`;
    const long = b.length > 90;
    return `<p class="t">${dim(hl(a))}</p><p class="r${long ? ' long' : ''}">${dim(hl(b))}</p>${long ? '<button class="b-more">展开全部</button>' : ''}`;
  };
  const item = ([k, v], cls = '') => `<div class="it ${cls}"><h4>${esc(k)}</h4>${text(v)}</div>`;
  const list = (l) => l.map((r) => item(r, /风险/.test(r[0]) ? 'risk' : /机会|上行/.test(r[0]) ? 'plus' : '')).join('');

  const learn = (ana ? `<blockquote class="b-ana"><span>打个比方</span>${dim(hl(ana[1]))}</blockquote>` : '')
    + (s.lead ? `<div class="b-lead">${text(s.lead)}</div>` : '') + list(tech) + list(what);
  const figs = (plus.figures || []).filter((f) => f && f.value);
  const num = figs.map((f) => {
    const p = PCT.exec(f.value), lo = p ? Math.min(100, +p[1]) : null, hi = p?.[2] ? Math.min(100, +p[2]) : null; // “10%–35%”画成一段区间
    return `<div class="b-num"><b>${esc(f.value)}</b><span>${esc(f.label)}</span>${lo != null ? `<i class="bar"><i style="${hi ? `margin-left:${lo}%;width:${hi - lo}%` : `width:${lo}%`}"></i></i>` : ''}<em>${esc([f.year, f.note].filter(Boolean).join(' · '))}</em></div>`;
  }).join('');
  const coHTML = co.map(([k, v]) => {
    const g = VENUE.test(v) ? companies(v) : null;
    if (!g) return item([k, v]);
    return `<div class="it"><h4>${esc(k)}</h4>${g.map(([ven, ns]) => `<div class="b-co"><span>${esc(ven || '其他')}</span><div>${ns.map((n) => `<b>${esc(n)}</b>`).join('')}</div></div>`).join('')}</div>`;
  }).join('');
  const quiz = s.index === d.stations.length - 1 ? QUIZ[d.info.id] : null;
  const quizHTML = quiz?.length ? `<div class="quiz">${quiz.map((q, qi) => `<div class="qz" data-q="${qi}"><div class="qq">${qi + 1}. ${esc(q.q)}</div><div class="qo">${q.options.map((o, oi) => `<button data-o="${oi}">${esc(o)}</button>`).join('')}</div><div class="qe" hidden></div></div>`).join('')}</div>` : '';
  const tabs = [
    { id: 'learn', name: '看懂它', html: learn }, { id: 'num', name: '数字', html: (num ? `<div class="b-nums">${num}</div>` : '') + list(fig) },
    { id: 'co', name: '谁在做', html: coHTML }, { id: 'inv', name: '投资', html: list(inv) }, { id: 'quiz', name: '小测验', html: quizHTML },
  ].filter((t) => t.html);
  CACHE.set(key, tabs); return tabs;
}
export function sourcesHTML(d, s) {
  const plus = getPlus(d.info.id, s.id) || {}, pick = (l) => (l || []).filter((r) => r && r[1] && isSrc(r[0] || '')).map((r) => r[1]);
  const all = [...pick(s.rows), ...(plus.figures || []).filter((f) => f?.source).map((f) => `${f.label}：${f.source}`), ...pick(plus.tech), ...pick(plus.invest)];
  if (s.index === 0) for (const x of d.sources || []) all.push(Array.isArray(x) ? x.join('：') : typeof x === 'string' ? x : x.title || x.name || '');
  const uniq = [...new Set(all.filter(Boolean))];
  return (uniq.length ? `<details class="src"><summary>数据来源（${uniq.length} 条）</summary><ul>${uniq.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '')
    + (s.index === 0 && d.info.oldPage ? `<a class="oldlink" href="${esc(d.info.oldPage)}">打开这个小区原来的单独页面 ›</a>` : '');
}
