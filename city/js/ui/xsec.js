// “现在变成什么样”：参观每一步的示意图（SVG）。做之前 → 做之后并排放，变化一眼能看到。
const c = { si: '#9b9ea3', ox: '#bcd3d8', seed: '#e6b48c', film: '#7f93a6', resist: '#d9b77e', hit: '#f3e2bb', metal: '#c07a4a', dope: '#8c6fa8', ink: '#5b5145', red: '#B22E29', tan: '#B09673', sub: '#cbb994', mold: '#3c3c3c', gold: '#c8a457' };
const R = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
const HOLES = [[34, 16], [72, 16], [110, 16]];
const holes = (y, h, f) => HOLES.map(([x, w]) => R(x, y, w, h, f)).join('');
const arrow = (x, y0, y1, col) => `<path d="M${x} ${y0}V${y1}M${x - 3} ${y1 - 5}L${x} ${y1}L${x + 3} ${y1 - 5}" stroke="${col}" stroke-width="1.6" fill="none"/>`;
const BG = '#fbf9f5';

// 晶圆截面：硅 + 氧化膜 + 薄膜 + 光刻胶
function wafer({ ox, film, open, resist, exposed, dope, seed, fill, over, extra = '' }) {
  let s = R(10, 72, 140, 30, c.si);
  if (dope) s += dope > 1 ? HOLES.map(([x, w]) => R(x - 2.5, 72, w + 5, 11, c.dope, 'rx="3"')).join('') : holes(72, 9, c.dope);
  if (ox) s += R(10, 67.5, 140, 4.5, c.ox);
  if (film) s += R(10, 56, 140, 11.5, c.film);
  if (seed) s += R(10, 53, 140, 3, c.seed);
  if (open) s += holes(seed && !fill ? 52.5 : 55.5, seed && !fill ? 19.5 : 16.5, fill ? c.metal : BG);
  if (over) s += R(10, 46, 140, 7, c.metal) + holes(52.5, 3.5, c.metal);
  if (seed || fill) s += HOLES.map(([x, w]) => R(x, 53 + (over || !fill ? 0 : 3), 2.2, 19 - (over || !fill ? 0 : 3), c.seed) + R(x + w - 2.2, 53 + (over || !fill ? 0 : 3), 2.2, 19 - (over || !fill ? 0 : 3), c.seed) + R(x, 69.6, w, 2.4, c.seed)).join('');
  if (resist) { s += R(10, 38, 140, 18, c.resist); if (exposed) s += holes(38, 18, c.hit); if (resist === 'open') s += holes(37.5, 18.5, BG); }
  return s + extra;
}
const plasma = Array.from({ length: 16 }, (_, i) => `<circle cx="${16 + ((i * 37) % 128)}" cy="${10 + ((i * 13) % 18)}" r="1.9" fill="#b58ac6"/>`).join('');
// 晶圆俯视图
function disc({ bad, cut, plain } = {}) {
  let s = `<circle cx="80" cy="55" r="47" fill="${c.si}"/>`;
  if (!plain) for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) {
    const x = i * 9.6, y = k * 9.6; if (Math.hypot(x, y) > 40) continue;
    const isBad = bad && ((Math.hypot(x, y) > 33 && (i * 7 + k * 3) % 3 === 0) || (i === 2 && k === -1));
    const g = cut ? 1.12 : 1; s += R((80 + x * g - 4).toFixed(1), (55 + y * g - 4).toFixed(1), cut ? 7.4 : 8.2, cut ? 7.4 : 8.2, isBad ? c.red : c.tan);
  }
  return s;
}
const base = R(14, 84, 132, 10, c.sub), die = R(56, 66, 48, 18, c.si) + R(56, 66, 48, 4, c.tan);
const wires = [[60, 30], [66, 40], [94, 120], [100, 130]].map(([a, b]) => `<path d="M${a} 66Q${(a + b) / 2} 40 ${b} 84" stroke="${c.gold}" stroke-width="1.8" fill="none"/>`).join('');
const legs = [22, 44, 66, 88, 110, 132].map((x) => R(x, 94, 7, 5, '#a9adb1')).join('');
const blocks = (fine) => {
  const b = [[14, 14, 62, 40, 'AI 计算'], [82, 14, 30, 40, 'CPU'], [118, 14, 28, 40, '接口'], [14, 60, 64, 36, '缓存'], [84, 60, 62, 36, '内存接口']];
  return b.map(([x, y, w, h, t], i) => {
    let s = R(x, y, w, h, i ? c.sub : c.tan, 'rx="3"');
    if (fine) for (let k = 4; k < w - 2; k += 5) s += R(x + k, y + 3, 1.6, h - 6, [c.film, c.metal, c.dope][(k + i) % 3], 'opacity=".75"');
    else s += `<text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="12.5" fill="#313131">${t}</text>`;
    return s;
  }).join('');
};
const txt = (x, y, t, s = 13, f = '#313131') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" fill="${f}">${t}</text>`;

// 状态 → [图, 图下说明, 图例]
const S = {
  idea: ['<rect x="44" y="12" width="72" height="88" rx="4" fill="#fff" stroke="#B09673" stroke-width="1.5"/>' + ['算多快？', '多省电？', '卖多少？'].map((t, i) => txt(80, 36 + i * 24, t)).join(''), '一页规格', ''],
  blocks: [blocks(false), '功能模块图', ''],
  code: [R(12, 8, 136, 94, '#1f2328', 'rx="4"') + [['#7f8a96', 74], ['#c792ea', 52], ['#e8e2d6', 88], ['#e8e2d6', 80], ['#f0a45d', 60], ['#c792ea', 96], ['#8fc7a2', 70], ['#e8e2d6', 84]].map(([f, w], i) => R(20 + (i > 0 && i < 7 ? 8 : 0), 17 + i * 10, w, 4, f, 'rx="2"')).join(''), '描述电路的代码', ''],
  layout: [blocks(true), '晶体管和连线版图', ''],
  gds: ['<path d="M34 10h72l20 20v70H34z" fill="#fff" stroke="#B09673" stroke-width="1.5"/>' + `<g transform="translate(44 36) scale(.45)">${blocks(true)}</g>` + txt(80, 95, 'GDSII 文件', 12.5, '#7a6446'), '定稿的图纸文件', ''],
  mask: [R(24, 12, 112, 86, '#dfe9ec', 'rx="4" stroke="#8fa5ad"') + Array.from({ length: 9 }, (_, i) => R(34 + (i % 3) * 32, 20 + Math.floor(i / 3) * 24, 26, 16, '#3f4850') + R(38 + (i % 3) * 32, 24 + Math.floor(i / 3) * 24, 18, 3, '#dfe9ec') + R(38 + (i % 3) * 32, 30 + Math.floor(i / 3) * 24, 10, 3, '#dfe9ec')).join(''), '玻璃底片（掩膜版）', ''],
  bare: [wafer({}), '光秃秃的硅片', 'si'],
  dirty: [wafer({ extra: [18, 41, 63, 86, 109, 137].map((x, i) => `<circle cx="${x}" cy="${70 - (i % 2) * 1.5}" r="${2 + (i % 3) * 0.8}" fill="#6b4f3a"/>`).join('') }), '有灰尘和金属杂质', 'si'],
  clean: [wafer({ extra: [30, 78, 126].map((x) => `<path d="M${x} 44v14M${x - 7} 51h14M${x - 4} 47l8 8M${x + 4} 47l-8 8" stroke="#8fb6d0" stroke-width="1.6"/>`).join('') }), '表面干干净净', 'si'],
  oxide: [wafer({ ox: 1, extra: [30, 63, 96, 129].map((x) => `<path d="M${x} 30c-5 5 5 9 0 14s5 9 0 14" stroke="#e08a4a" stroke-width="1.8" fill="none"/>`).join('') }), '自己长出一层氧化膜', 'si ox'],
  film: [wafer({ ox: 1, film: 1 }), '再盖上一层薄膜', 'si ox film'],
  resist: [wafer({ ox: 1, film: 1, resist: 1 }), '再盖一层光刻胶', 'si film resist'],
  exposed: [wafer({ ox: 1, film: 1, resist: 1, exposed: 1, extra: R(10, 6, 140, 5, '#313131') + HOLES.map(([x, w]) => R(x, 5, w, 7, '#dfe9ec') + arrow(x + w / 2, 14, 35, '#7d8fd6')).join('') }), '光照到的胶变性', 'si film resist hit'],
  developed: [wafer({ ox: 1, film: 1, resist: 'open' }), '变性的胶被冲掉', 'si film resist'],
  etched: [wafer({ ox: 1, film: 1, open: 1, resist: 'open', extra: plasma + HOLES.map(([x, w]) => arrow(x + w / 2, 32, 66, '#a472b8')).join('') }), '薄膜被刻出孔', 'si film resist'],
  stripped: [wafer({ ox: 1, film: 1, open: 1 }), '胶去掉，图案留下', 'si film'],
  implant: [wafer({ ox: 1, film: 1, open: 1, dope: 1, extra: HOLES.map(([x, w]) => arrow(x + w / 2, 14, 66, c.dope)).join('') }), '孔底的硅被掺杂', 'si film dope'],
  anneal: [wafer({ ox: 1, film: 1, open: 1, dope: 2, extra: [20, 44, 68, 92, 116, 140].map((x) => `<circle cx="${x}" cy="10" r="5" fill="#ffd98f" stroke="#e08a4a"/>` + arrow(x, 18, 40, '#e08a4a')).join('') }), '晶体修好，杂质站稳', 'si film dope'],
  seed: [wafer({ ox: 1, film: 1, open: 1, dope: 2, seed: 1 }), '孔壁铺好一层薄底子', 'film dope seed'],
  fill: [wafer({ ox: 1, film: 1, open: 1, dope: 2, seed: 1, fill: 1, over: 1 }), '铜把孔灌满，还多出一层', 'dope seed metal'],
  cmp: [wafer({ ox: 1, film: 1, open: 1, dope: 2, fill: 1 }), '磨平，只留孔里的', 'film dope metal'],
  inspect: [wafer({ ox: 1, film: 1, open: 1, dope: 2, fill: 1, extra: '<circle cx="80" cy="60" r="21" fill="none" stroke="#B22E29" stroke-width="2.2"/><path d="M95 75l15 15" stroke="#B22E29" stroke-width="4"/>' }), '合格，一层做完', 'film dope metal'],
  stack: [R(10, 92, 140, 12, c.si) + HOLES.map(([x, w]) => R(x, 92, w, 5, c.dope)).join('') + [0, 1, 2, 3, 4].map((l) => { const y = 78 - l * 15.5, w = 6 + l * 3.2; return R(10, y, 140, 13.5, c.film, 'opacity=".45"') + Array.from({ length: 7 - l }, (_, i) => R(14 + i * (138 / (7 - l)), y, w, 7, c.metal) + R(14 + i * (138 / (7 - l)) + w / 2 - 1.5, y + 7, 3, 8.5, c.metal)).join(''); }).join(''), '几十层叠在一起', 'si film dope metal'],
  map: [disc({ bad: 1 }), '一片上几十颗大芯片', 'good bad'],
  probe: [disc({ bad: 1 }) + '<path d="M80 2V34M66 2L76 34M94 2L84 34" stroke="#313131" stroke-width="1.6"/>', '坏的已标出', 'good bad'],
  thin: [R(10, 50, 140, 5, c.tan) + R(10, 55, 140, 7, c.si) + '<path d="M10 62H150V96H10z" fill="none" stroke="#b9b2a6" stroke-dasharray="4 3"/>' + txt(80, 83.5, '磨掉的部分', 12.5, '#7a6446'), '只剩薄薄一片', 'si'],
  diced: [disc({ bad: 1, cut: 1 }), '一颗颗分开了', 'good bad'],
  attach: [base + die, '芯片粘在底座上', 'si sub'],
  bond: [base + die + wires, '金线接好', 'si sub gold'],
  mold: [base + legs + R(18, 32, 124, 52, c.mold, 'rx="4"') + `<g opacity=".38">${die}${wires}</g>`, '黑色外壳包好', 'sub mold'],
  cowos: [R(6, 92, 148, 12, c.sub) + R(16, 73, 128, 17, '#b4bdc7') + R(56, 51, 48, 20, c.si) + R(56, 51, 48, 4, c.tan) + [24, 110].map((x) => Array.from({ length: 6 }, (_, i) => R(x, 67 - i * 5, 26, 3.8, i % 2 ? c.tan : c.film)).join('')).join('') + txt(80, 45, 'GPU', 12.5) + txt(37, 35, 'HBM', 12.5) + txt(123, 35, 'HBM', 12.5) + txt(80, 86, '中介层', 12.5), '芯片和内存拼在一起', ''],
  test: [R(12, 34, 44, 34, c.mold, 'rx="4"') + [16, 27, 38, 47].map((x) => R(x, 26, 5, 8, '#a9adb1') + R(x, 68, 5, 8, '#a9adb1')).join('') + '<path d="M23 51l8 8 14-15" stroke="#e8d3ad" stroke-width="4" fill="none"/>'
    + R(72, 60, 78, 10, c.sub, 'rx="1.5"') + R(80, 32, 62, 28, '#c6cacd', 'rx="3"') + [78, 88, 98, 108, 118, 128, 138, 146].map((x) => `<circle cx="${x - 1}" cy="73" r="2.6" fill="#a9adb1"/>`).join('') + '<path d="M99 46l9 9 16-17" stroke="#5b5145" stroke-width="4" fill="none"/>' + txt(34, 96, '普通芯片', 12.5) + txt(111, 96, 'AI 芯片', 12.5), '两种都测过，合格', ''],
  ship: [R(6, 10, 148, 38, '#e9e2d5', 'rx="3"') + [0, 1, 2, 3].map((i) => R(16 + i * 35, 19, 24, 24, c.mold, 'rx="2"')).join('') + Array.from({ length: 12 }, (_, i) => `<circle cx="${13 + i * 12.2}" cy="14.5" r="1.7" fill="#a89a84"/>`).join('')
    + R(14, 58, 132, 44, '#5a554d', 'rx="4"') + [0, 1, 2].map((i) => R(21 + i * 42, 63, 34, 34, c.sub, 'rx="1.5"') + R(26 + i * 42, 68, 24, 24, '#c6cacd', 'rx="2"')).join(''), '装好，发给客户', ''],
};
// —— 新城的几步 ——
Object.assign(S, {
  gate: [R(0, 84, 160, 14, '#d9d4ca') + ['#6d8fae', '#5f9d8c', '#c98a55'].map((f, i) => R(0, 87 + i * 3.4, 160, 1.8, f)).join('') + [[4, 40], [68, 14]].map(([x, w]) => R(x, 50, w, 34, '#f2efe9') + R(x, 47, w, 3.5, c.tan)).join('') + Array.from({ length: 5 }, (_, i) => R(5 + i * 8.4, 42.5, 5, 5, '#f2efe9')).join('') + R(38, 30, 48, 15, '#f8f7f4') + '<path d="M32 30h60L76 16H48z" fill="#b09673"/>' + R(108, 62, 36, 20, c.sub, 'rx="2"') + R(114, 57, 24, 6, c.si) + txt(126, 50, 'AI 芯片', 12.5) + '<path d="M90 72h12M98 68l4 4-4 4" stroke="#5b5145" stroke-width="1.8" fill="none"/>', '出了城门就是新城', ''],
  rack: [R(6, 8, 148, 94, '#56735a', 'rx="4"') + [[14, 16, 46, 38, '#6d8fae', 'AI 芯片'], [64, 16, 34, 38, '#5f9d8c', 'HBM'], [14, 60, 46, 34, '#c6cacd', 'CPU'], [64, 60, 38, 34, '#5f9d8c', '内存'], [106, 60, 40, 34, '#55616c', '硬盘'], [102, 16, 44, 38, '#c98a55', '供电']].map(([x, y, w, h, f, t]) => R(x, y, w, h, f, 'rx="2.5"') + txt(x + w / 2, y + h / 2 + 4.5, t, 12.5, t === 'CPU' ? '#313131' : '#fff')).join(''), '一台机器里各司其职', ''],
  near: [[['HBM', 34, '#5f9d8c'], ['内存条', 72, '#7fb3a4'], ['固态硬盘', 128, '#a9c9bf']].map(([t, w, f], i) => R(24, 14 + i * 30, w, 22, f, 'rx="3"') + (i ? txt(24 + w / 2, 29.5 + i * 30, t, 12.5) : txt(76, 29.5, t, 12.5))).join('') + '<path d="M12 98V16M8 22l4-6 4 6" stroke="#5b5145" stroke-width="1.8" fill="none"/>', '越往上越近越快，越往下装得越多', ''],
  loop: [[[80, 20, '设计'], [128, 56, '制造'], [80, 94, '机器'], [32, 56, '新要求']].map(([x, y, t]) => R(x - 24, y - 12, 48, 21, t === '机器' ? c.tan : '#efe6d8', 'rx="10"') + txt(x, y + 3.5, t, 12.5, t === '机器' ? '#fff' : '#313131')).join('') + ['M106 22Q124 26 128 41', 'M128 68Q124 86 107 92', 'M54 92Q36 86 32 68', 'M32 41Q36 26 54 22'].map((p) => `<path d="${p}" stroke="#5b5145" stroke-width="1.8" fill="none"/>`).join('') + ['M124 36l4 6 3-7', 'M113 87l-7 5 7 4', 'M29 74l3-7 5 5', 'M47 18l8 4-7 5'].map((p) => `<path d="${p}" stroke="#5b5145" stroke-width="1.8" fill="none"/>`).join(''), '用出来的要求，推着下一代往前走', ''],
});
const LEG = { si: ['硅', c.si], ox: ['氧化膜', c.ox], seed: ['打底的金属', c.seed], film: ['薄膜', c.film], resist: ['光刻胶', c.resist], hit: ['感光的胶', c.hit], dope: ['掺杂区', c.dope], metal: ['铜', c.metal], good: ['好芯片', c.tan], bad: ['坏芯片', c.red], sub: ['底座', c.sub], gold: ['金线', c.gold], mold: ['外壳', c.mold] };
const fig = (id, cls, cap) => `<figure class="${cls}"><figcaption>${cap}</figcaption><svg viewBox="0 0 160 110" role="img" aria-label="${S[id][1]}">${S[id][0]}</svg><span>${S[id][1]}</span></figure>`;
export function xsec(prev, now) {
  if (!S[now]) return '';
  const legend = S[now][2].split(' ').filter(Boolean).map((k) => `<i><b style="background:${LEG[k][1]}"></b>${LEG[k][0]}</i>`).join('');
  const two = prev && S[prev] && prev !== now;
  return `<div class="xsec${two ? '' : ' one'}">${two ? fig(prev, 'was', '之前') + '<em aria-hidden="true">→</em>' : ''}${fig(now, 'now', two ? '之后' : '现在')}</div>${legend ? `<div class="xleg">${legend}</div>` : ''}`;
}
export const STATES = Object.keys(S);
