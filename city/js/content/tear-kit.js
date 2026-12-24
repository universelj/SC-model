// 画拆解图用的小工具：矩形、圆、线、箭头和统一配色
export const E = (t, a, s = '') => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}>${s}</${t}>`;
export const R = (x, y, w, h, fill, rx = 4, o = {}) => E('rect', { x, y, width: w, height: h, rx, fill, ...o });
export const O = (cx, cy, r, fill, o = {}) => E('circle', { cx, cy, r, fill, ...o });
export const L = (d, stroke, w = 3, o = {}) => E('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o });
export const F = (d, fill, o = {}) => E('path', { d, fill, ...o });
export const T = (x, y, t, o = {}) => E('text', { x, y, 'font-size': 13, fill: '#77716a', 'text-anchor': 'middle', ...o }, t);
export const A = (d, c = '#b22e29', w = 2.5) => L(d, c, w, { 'marker-end': 'url(#arw)' });
export const W = '#e2ddd4', S = '#a4abb0', M = '#c9cdd0', B = '#6f8fa8', G = '#b09673', D = '#4a4f57', P = '#b79be0', Q = '#d9e6ea', H = '#e08a4a', Y = '#e0b85c', V = '#7d9a76', WF = '#8d9cab';
export const coil = (x, y, n, dx, r, c = '#c07a4a') => Array.from({ length: n }, (_, i) => O(x + i * dx, y, r, c, { stroke: '#8a4f28', 'stroke-width': 1.5 })).join('');

// 自动排标注：每个零件只写在左边还是右边、引线指到哪，文字按高低均匀排开
// 输入 [名称, 干什么, 为什么关键, 厂商出处, 易耗, 'l'|'r', [目标 x,y]] → 和手排的格式一样
export const lay = (parts) => {
  const pos = new Map();
  for (const side of ['l', 'r']) {
    const l = parts.filter((p) => p[5] === side).sort((a, b) => a[6][1] - b[6][1]), gap = l.length > 1 ? 410 / (l.length - 1) : 0;
    let y = 0;
    l.forEach((p, i) => { const want = p[6][1], lo = i ? y + 42 : 40, hi = 490 - (l.length - 1 - i) * 42; y = Math.min(hi, Math.max(lo, want * 0.75 + (45 + i * gap) * 0.25)); pos.set(p, [side === 'l' ? 90 : 630, Math.round(y)]); });
  }
  return parts.map((p) => [...p.slice(0, 5), pos.get(p), p[6]]);
};
// 常用小图形：一排东西、等离子体光晕、虚线、水珠
export const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const dash = (d, c = '#b22e29', w = 2) => L(d, c, w, { 'stroke-dasharray': '7 6' });
export const glow = (x, y, w, h, c = '#c9a8ee') => E('ellipse', { cx: x, cy: y, rx: w, ry: h, fill: c, opacity: 0.55 });
