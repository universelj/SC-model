// 文字小工具：转义、名词解释的虚线、出处链接、公司牌、图标
import { GLOSSARY } from '../content/glossary.js';
import { REF } from '../content/refs.js';
import { CO, venue } from '../content/companies.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const I = (d, o = '') => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" ${o}><path d="${d}"/></svg>`;
export const ICON = {
  back: I('M15 5l-7 7 7 7'), next: I('M9 5l7 7-7 7'), up: I('M5 15l7-7 7 7'), close: I('M6 6l12 12M18 6L6 18'), search: I('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5'),
  say: I('M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11'), stop: I('M7 7h10v10H7z'), side: I('M4 5h16v14H4zM14.5 5v14'), ok: I('M5 12.5l4.5 4.5L19 7.5'), out: I('M9 6H6v12h12v-3M13 5h6v6M19 5l-9 9'),
};
/* 名词：正文里第一次出现的术语加虚线，点开看解释 */
const WORDS = GLOSSARY.flatMap((g, i) => [g.term, ...(g.aka || [])].filter((w) => w.length > 1).map((w) => [w, i, g.d]));
const cache = new Map();
function matcher(did) {
  if (cache.has(did)) return cache.get(did);
  const l = WORDS.filter(([, , d]) => d === 'all' || d === did || did === 'town').sort((a, b) => b[0].length - a[0].length);
  const m = { map: new Map(l.map(([w, i]) => [w, i]).reverse()), re: new RegExp(l.map(([w]) => (/^[\w.]/.test(w) ? '(?<![A-Za-z0-9])' : '') + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (/[\w.]$/.test(w) ? '(?![A-Za-z0-9])' : '')).join('|'), 'g') };
  cache.set(did, m); return m;
}
export function linker(did) {
  const seen = new Set(), { map, re } = matcher(did);
  return (text) => {
    let out = '', at = 0; const t = String(text ?? '');
    for (const m of t.matchAll(re)) {
      const i = map.get(m[0]); if (i === undefined || seen.has(i)) continue; seen.add(i);
      const end = m.index + m[0].length, open = /[（(“‘《]*$/.exec(t.slice(at, m.index))[0], shut = /^[，。、；：！？）)”’》]*/.exec(t.slice(end))[0], b = `<button type="button" class="term" data-g="${i}">${esc(m[0])}</button>`; // 标点跟着名词走，不会单独掉到下一行开头
      out += esc(t.slice(at, m.index - open.length)) + (open || shut ? `<span class="nb">${esc(open)}${b}${esc(shut)}</span>` : b); at = end + shut.length;
    }
    return out + esc(t.slice(at));
  };
}
/* 出处：refs.js 里的短名 → 能点开的链接 */
export const refs = (keys, word = '出处') => { const l = [keys].flat().filter((k) => REF[k]); return l.map((k, i) => `<a class="ref" href="${esc(REF[k][1])}" target="_blank" rel="noopener" title="${esc(REF[k][0])}">${word}${l.length > 1 ? i + 1 : ''}</a>`).join(''); };
export const refText = (keys) => [keys].flat().filter((k) => REF[k]).map((k) => `<a href="${esc(REF[k][1])}" target="_blank" rel="noopener">${esc(REF[k][0])}</a>${REF[k][2] ? `<i>${esc(REF[k][2])}</i>` : ''}`);
/* 公司：上市地和代码只从公司表里取 */
export const venues = (id) => CO[id].codes.length ? CO[id].codes.map((c) => { const [v, n] = venue(c); return `<span class="ven">${esc(v)} <b>${esc(n)}</b></span>`; }).join('') : '<span class="ven no">未单独上市</span>';
export const coRow = (id, note) => `<li><button type="button" class="co" data-co="${id}"><b>${esc(CO[id].name)}</b>${note ? `<span>${esc(note)}</span>` : ''}</button><p>${venues(id)}</p></li>`;
/* 第一句当结论，后面当解释；括号里的句号不算 */
export function splitLead(text) {
  const t = String(text ?? ''); let dep = 0;
  for (let i = 0; i < t.length; i++) { if ('（(“'.includes(t[i])) dep++; else if ('）)”'.includes(t[i])) dep = Math.max(0, dep - 1); else if ('。！？'.includes(t[i]) && !dep) return [t.slice(0, i + 1), t.slice(i + 1).trim()]; }
  return [t, ''];
}
export const FOOT = '<p class="legal">只作行业学习用，不构成投资建议。</p>';
