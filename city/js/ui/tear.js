// 设备拆解图：左边剖面图，右边零部件；点哪个讲哪个
import { TEAR, tearSVG } from '../content/teardown.js';
import { tearsOf, whoHTML, srcHTML, NOTE } from './bom.js';
import { openDialog, closeDialog } from './dialog.js';
import { esc, ICON } from './text.js';

const box = document.querySelector('#tear'); let at = 0;
const list = (t) => t.parts.map(([name, what, why, who, worn], i) => `<div class="td-p" data-tp="${i + 1}"><button type="button"><i>${i + 1}</i>${esc(name)}${worn ? '<em>易耗件</em>' : ''}</button><p>${esc(what)}</p><p class="why">为什么关键：${esc(why)}</p>${who ? `<p class="who">谁在做：${whoHTML(who)}</p>` : ''}</div>`).join('');
export function openTear(id, where) {
  const t = TEAR[id]; if (!t) return;
  // 同一站的几张图可以切换；从别处点开的图，也带上本站的
  const sib = where ? tearsOf(...where.split('/')) : [], tabs = sib.some((x) => x.id === id) ? sib : [{ id, t }, ...sib];
  box.innerHTML = `<div class="td"><header><div><h2 id="tdT">拆开看：${esc(t.name)}</h2><p>${esc(t.one)}</p>${t.make ? `<p class="td-make">整机厂商：${whoHTML(t.make)}</p>` : ''}</div><button type="button" class="ico x" aria-label="关闭">${ICON.close}</button></header>${tabs.length > 1 ? `<nav class="td-tabs" aria-label="换一张图">${tabs.map((x) => `<button type="button" data-t="${x.id}"${x.id === id ? ' aria-current="true"' : ''}>${esc(x.t.name)}</button>`).join('')}</nav>` : ''}
    <div class="td-main"><div class="td-pic">${tearSVG(id)}<div class="td-nav"><button type="button" data-step="-1">${ICON.back}<span class="vh">上一个零件</span></button><span aria-live="polite"></span><button type="button" class="on" data-step="1">下一个零件${ICON.next}</button></div></div><div class="td-list" tabindex="0" aria-label="零件清单">${list(t)}<p class="note">图是示意，不按比例，也不对应哪一家的具体型号。${NOTE}</p>${srcHTML([t.make, ...t.parts.map((p) => p[3])], t.ref)}</div></div></div>`;
  box.dataset.where = where || ''; pick(0); openDialog(box, { first: box.querySelector('.x') });
}
function pick(n, roll = true) {
  const N = box.querySelectorAll('.td-p').length; at = n = (n + N + 1) % (N + 1); box.querySelector('.td').classList.toggle('sel', n > 0);
  box.querySelectorAll('[data-tp]').forEach((e) => e.classList.toggle('on', +e.dataset.tp === n));
  box.querySelector('.td-nav > span').textContent = n ? `${n} / ${N}` : `共 ${N} 个，点图上的名字也行`;
  const on = box.querySelector('.td-p.on'), l = box.querySelector('.td-list'); if (roll) l.scrollTo({ top: on ? on.offsetTop - l.offsetTop - 8 : 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
box.addEventListener('click', (e) => {
  if (e.target === box || e.target.closest('.x')) return closeDialog(); if (e.target.closest('a, .srcs')) return;
  const tb = e.target.closest('[data-t]'); if (tb) { openTear(tb.dataset.t, box.dataset.where); return box.querySelector('.td-tabs [aria-current]')?.focus(); }
  const st = e.target.closest('[data-step]'); if (st) return pick(at + +st.dataset.step);
  const p = e.target.closest('[data-tp]'); if (p) pick(+p.dataset.tp === at ? 0 : +p.dataset.tp, !p.classList.contains('td-p')); else if (e.target.closest('svg')) pick(0);
});
box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); pick(at + (e.key === 'ArrowRight' ? 1 : -1)); } });
