// 小图表：五年走势（柱或线）、排名条、数字卡片。每张图只有一个系列，所以只用一种颜色；数值都直接写在图上，不用猜
import { YEARS } from '../content/trends.js';
import { esc, refs } from './text.js';

const num = (v) => (Math.abs(v) >= 10000 ? Math.round(v).toLocaleString('en-US') : v.toLocaleString('en-US', { maximumFractionDigits: 2 }));
const change = (t, i) => { const a = t.v[i - 1], b = t.v[i]; if (a == null || b == null) return ''; if (t.unit === '%') return `，比上一年${b >= a ? '高' : '低'} ${num(Math.abs(+(b - a).toFixed(1)))} 个百分点`; if (a <= 0 || b <= 0) return b < 0 ? '，亏损' : '，扭亏为盈'; const p = ((b - a) / a) * 100; return `，比上一年${p >= 0 ? '多' : '少'} ${Math.abs(p).toFixed(1)}%`; };
const W = 340, H = 128, TOP = 20, BOT = 20;
// 金额、数量用柱子（从 0 起）；百分比用折线（看高低变化）
export function trendChart(t) {
  const has = t.v.filter((v) => v != null), pct = t.unit === '%', x = (i) => 34 + i * ((W - 68) / 4), hi = Math.max(...has, pct ? -1e9 : 0), lo = pct ? Math.min(...has) : Math.min(0, ...has), pad = pct ? (hi - lo || 1) * 0.35 : 0, y = (v) => TOP + ((hi + pad * 0.3 - v) / (hi - lo + pad)) * (H - TOP - BOT - (lo < 0 ? 14 : 0));
  const y0 = pct ? H - BOT : y(0), say = `${t.name}，单位${t.unit}：${YEARS.map((n, i) => `${n} 年 ${t.v[i] == null ? '没有可比的数' : num(t.v[i])}`).join('，')}`;
  let s = `<line class="base" x1="4" x2="${W - 4}" y1="${y0}" y2="${y0}"/>`;
  if (pct) { const p = t.v.map((v, i) => (v == null ? null : [x(i), y(v)])); s += `<path class="ln" d="${p.map((q, i) => (q ? `${i && p[i - 1] ? 'L' : 'M'}${q[0]} ${q[1].toFixed(1)}` : '')).join('')}"/>`; }
  t.v.forEach((v, i) => {
    const last = i === 4 ? ' last' : ''; if (v == null) { s += `<text class="lb" x="${x(i)}" y="${y0 - 6}">—</text>`; } else {
      const yy = y(v), neg = v < 0, w = 24, h = Math.max(1.5, Math.abs(yy - y0)), r = Math.min(4, h);
      s += pct ? `<circle class="dot${last}" cx="${x(i)}" cy="${yy}" r="4.5"/>` : `<path class="bar${last}" d="${neg ? `M${x(i) - w / 2} ${y0}h${w}v${h - r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}z` : `M${x(i) - w / 2} ${y0}v${r - h}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`}"/>`;
      s += `<text class="v${last}" x="${x(i)}" y="${neg ? yy + 14 : yy - 7}">${num(v)}</text><rect class="hit" x="${x(i) - 32}" y="0" width="64" height="${H}" data-tip="${esc(`${YEARS[i]} 年：${num(v)} ${t.unit}${change(t, i)}`)}"/>`;
    }
    s += `<text class="lb" x="${x(i)}" y="${H - 4}">${YEARS[i]}</text>`;
  });
  return `<figure class="ch"><figcaption><b>${esc(t.name)}</b><span>${esc(t.unit)}</span></figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(say)}">${s}</svg><p>${t.note ? esc(t.note) + '。' : ''}${refs(t.src)}</p></figure>`;
}
/* 排名条：[名字, 数值, 前缀?, 说明?]。百分数按满格 = 100% 画，浅色底槽就是那 100%；金额这类没有“满格”，只比长短，不画底槽 */
const bars = (rows, unit = '%', max = unit === '%' ? 100 : Math.max(...rows.map((x) => x[1]))) => `<ul class="bars${unit === '%' ? '' : ' amt'}">${rows.map(([n, v, pre, x]) => `<li><span>${esc(n)}</span><i><b style="width:${Math.max(0.6, (v / max) * 100).toFixed(1)}%"></b></i><em>${pre || ''}${num(v)}${unit}</em>${x ? `<p>${esc(x)}</p>` : ''}</li>`).join('')}</ul>`;
/* 一个关键数字 */
const ONE = /^(?:约|超过|超|近|不到)?\s?(\d+(?:\.\d+)?)\s?%(?:\s?[–—~-]\s?(\d+(?:\.\d+)?)\s?%)?$/, LIST = /^(?:[^\d、，/]+\s?\d+(?:\.\d+)?%(?:、|$)){3,}$/;
export function figure(f) {
  const foot = `<p>${esc([f.year && `${f.year}${/^\d{4}$/.test(f.year) ? ' 年' : ''}`, f.note].filter(Boolean).join('，'))}${refs(f.src)}</p>`, row = f.bars || (LIST.test(f.value) && f.value.split('、').map((x) => { const m = /^(.*?)\s?([\d.]+)%$/.exec(x); return [m[1], +m[2]]; }));
  if (row) return `<li class="wide"><span>${esc(f.label)}</span>${bars(row, f.unit)}${foot}</li>`;
  const m = ONE.exec(f.value), lo = m && Math.min(100, +m[1]), hi = m?.[2] && Math.min(100, +m[2]); // “10%–35%”画成一段区间
  return `<li><span>${esc(f.label)}</span><b${f.value.length > 11 ? ' class="long"' : ''}>${esc(f.value)}</b>${m ? `<i class="meter"><i style="${hi ? `margin-left:${lo}%;width:${Math.max(2, hi - lo)}%` : `width:${lo}%`}"></i></i>` : ''}${foot}</li>`;
}
