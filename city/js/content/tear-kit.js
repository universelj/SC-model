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

