// “现在变成什么样”：参观每一步的示意图（SVG）。做之前 → 做之后并排放，变化一眼能看到。
const c = { si: '#9b9ea3', film: '#7f93a6', resist: '#d9b77e', hit: '#f3e2bb', metal: '#c07a4a', dope: '#8c6fa8', ink: '#5b5145', red: '#B22E29', tan: '#B09673', sub: '#cbb994', mold: '#3c3c3c', gold: '#c8a457' };
const R = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
const HOLES = [[34, 16], [72, 16], [110, 16]];
const holes = (y, h, f) => HOLES.map(([x, w]) => R(x, y, w, h, f)).join('');
const arrow = (x, y0, y1, col) => `<path d="M${x} ${y0}V${y1}M${x - 3} ${y1 - 5}L${x} ${y1}L${x + 3} ${y1 - 5}" stroke="${col}" stroke-width="1.6" fill="none"/>`;
const BG = '#fbf9f5';

// 晶圆截面：硅 + 薄膜 + 光刻胶
function wafer({ film, open, resist, exposed, dope, fill, over, extra = '' }) {
  let s = R(10, 72, 140, 30, c.si);
  if (dope) s += holes(72, 9, c.dope);
  if (film) { s += R(10, 56, 140, 16, c.film); if (open) s += holes(55.5, 16.5, fill ? c.metal : BG); }
  if (over) s += R(10, 48, 140, 8.5, c.metal);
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
  const b = [[14, 14, 62, 40, 'AI 计算'], [82, 14, 30, 40, 'CPU'], [118, 14, 28, 40, '接口'], [14, 60, 84, 36, '缓存'], [104, 60, 42, 36, '内存接口']];
  return b.map(([x, y, w, h, t], i) => {
    let s = R(x, y, w, h, i ? c.sub : c.tan, 'rx="3"');
    if (fine) for (let k = 4; k < w - 2; k += 5) s += R(x + k, y + 3, 1.6, h - 6, [c.film, c.metal, c.dope][(k + i) % 3], 'opacity=".75"');
    else s += `<text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="10.5" fill="#313131">${t}</text>`;
    return s;
  }).join('');
};
const txt = (x, y, t, s = 11, f = '#313131') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" fill="${f}">${t}</text>`;

// 状态 → [图, 图下说明, 图例]
const S = {
  idea: ['<rect x="44" y="12" width="72" height="88" rx="4" fill="#fff" stroke="#B09673" stroke-width="1.5"/>' + ['算多快？', '多省电？', '卖多少？'].map((t, i) => txt(80, 36 + i * 24, t)).join(''), '一页规格', ''],
  blocks: [blocks(false), '功能模块图', ''],
  layout: [blocks(true), '晶体管和连线版图', ''],
  gds: ['<path d="M34 10h72l20 20v70H34z" fill="#fff" stroke="#B09673" stroke-width="1.5"/>' + `<g transform="translate(44 36) scale(.45)">${blocks(true)}</g>` + txt(80, 96, 'GDSII 文件', 10.5, '#8a7354'), '定稿的图纸文件', ''],
  mask: [R(24, 12, 112, 86, '#dfe9ec', 'rx="4" stroke="#8fa5ad"') + Array.from({ length: 9 }, (_, i) => R(34 + (i % 3) * 32, 20 + Math.floor(i / 3) * 24, 26, 16, '#3f4850') + R(38 + (i % 3) * 32, 24 + Math.floor(i / 3) * 24, 18, 3, '#dfe9ec') + R(38 + (i % 3) * 32, 30 + Math.floor(i / 3) * 24, 10, 3, '#dfe9ec')).join(''), '玻璃底片（掩膜版）', ''],
  bare: [wafer({}), '光秃秃的硅片', 'si'],
  clean: [wafer({ extra: [22, 50, 78, 106, 134].map((x, i) => `<circle cx="${x}" cy="${40 + (i % 2) * 12}" r="3.4" fill="#9fc3dc"/>`).join('') }), '表面洗干净', 'si'],
  film: [wafer({ film: 1 }), '多了一层薄膜', 'si film'],
  resist: [wafer({ film: 1, resist: 1 }), '再盖一层光刻胶', 'si film resist'],
  exposed: [wafer({ film: 1, resist: 1, exposed: 1, extra: R(10, 6, 140, 5, '#313131') + HOLES.map(([x, w]) => R(x, 5, w, 7, '#dfe9ec') + arrow(x + w / 2, 14, 35, '#7d8fd6')).join('') }), '光照到的胶变性', 'si film resist hit'],
  developed: [wafer({ film: 1, resist: 'open' }), '变性的胶被冲掉', 'si film resist'],
  etched: [wafer({ film: 1, open: 1, resist: 'open', extra: plasma + HOLES.map(([x, w]) => arrow(x + w / 2, 32, 66, '#a472b8')).join('') }), '薄膜被刻出孔', 'si film resist'],
  stripped: [wafer({ film: 1, open: 1 }), '胶去掉，图案留下', 'si film'],
  implant: [wafer({ film: 1, open: 1, dope: 1, extra: HOLES.map(([x, w]) => arrow(x + w / 2, 14, 66, c.dope)).join('') }), '孔底的硅被掺杂', 'si film dope'],
  fill: [wafer({ film: 1, open: 1, dope: 1, fill: 1, over: 1 }), '金属填孔，表面多一层', 'si film dope metal'],
  cmp: [wafer({ film: 1, open: 1, dope: 1, fill: 1 }), '磨平，只留孔里的', 'si film dope metal'],
  inspect: [wafer({ film: 1, open: 1, dope: 1, fill: 1, extra: '<circle cx="80" cy="60" r="21" fill="none" stroke="#B22E29" stroke-width="2.2"/><path d="M95 75l15 15" stroke="#B22E29" stroke-width="4"/>' }), '合格，一层做完', 'si film dope metal'],
  stack: [R(10, 92, 140, 12, c.si) + HOLES.map(([x, w]) => R(x, 92, w, 5, c.dope)).join('') + [0, 1, 2, 3, 4].map((l) => { const y = 78 - l * 15.5, w = 6 + l * 3.2; return R(10, y, 140, 13.5, c.film, 'opacity=".45"') + Array.from({ length: 7 - l }, (_, i) => R(14 + i * (138 / (7 - l)), y, w, 7, c.metal) + R(14 + i * (138 / (7 - l)) + w / 2 - 1.5, y + 7, 3, 8.5, c.metal)).join(''); }).join(''), '几十层叠在一起', 'si film dope metal'],
  map: [disc({ bad: 1 }), '一片上几百颗芯片', 'good bad'],
  probe: [disc({ bad: 1 }) + '<path d="M80 2V34M66 2L76 34M94 2L84 34" stroke="#313131" stroke-width="1.6"/>', '坏的已标出', 'good bad'],
  thin: [R(10, 50, 140, 5, c.tan) + R(10, 55, 140, 7, c.si) + '<path d="M10 62H150V96H10z" fill="none" stroke="#b9b2a6" stroke-dasharray="4 3"/>' + txt(80, 83, '磨掉的部分', 11, '#8a7354'), '只剩薄薄一片', 'si'],
  diced: [disc({ bad: 1, cut: 1 }), '一颗颗分开了', 'good bad'],
  attach: [base + die, '芯片粘在底座上', 'si sub'],
  bond: [base + die + wires, '金线接好', 'si sub gold'],
  mold: [base + legs + R(18, 32, 124, 52, c.mold, 'rx="4"') + `<g opacity=".38">${die}${wires}</g>`, '黑色外壳包好', 'sub mold'],
  cowos: [R(8, 88, 144, 12, c.sub) + R(18, 76, 124, 9, '#a9b3be') + R(56, 54, 48, 20, c.si) + R(56, 54, 48, 4, c.tan) + [24, 110].map((x) => Array.from({ length: 6 }, (_, i) => R(x, 70 - i * 5, 26, 3.8, i % 2 ? c.tan : c.film)).join('')).join('') + txt(80, 45, 'GPU', 10.5) + txt(37, 38, 'HBM', 10) + txt(123, 38, 'HBM', 10) + txt(80, 84, '中介层', 8.5), '芯片和内存拼在一起', ''],
  test: [R(30, 30, 100, 56, c.mold, 'rx="5"') + [38, 54, 70, 86, 102, 118].map((x) => R(x, 86, 6, 9, '#a9adb1') + R(x, 21, 6, 9, '#a9adb1')).join('') + '<path d="M62 58l12 12 24-26" stroke="#e8d3ad" stroke-width="5" fill="none"/>', '测试通过', ''],
  ship: [R(6, 34, 148, 42, '#e9e2d5', 'rx="3"') + [0, 1, 2, 3].map((i) => R(14 + i * 35, 42, 26, 26, c.mold, 'rx="2"')).join('') + Array.from({ length: 12 }, (_, i) => `<circle cx="${13 + i * 12.2}" cy="38" r="1.7" fill="#a89a84"/>`).join(''), '装带，发给客户', ''],
};
const LEG = { si: ['硅', c.si], film: ['薄膜', c.film], resist: ['光刻胶', c.resist], hit: ['感光的胶', c.hit], dope: ['掺杂区', c.dope], metal: ['金属', c.metal], good: ['好芯片', c.tan], bad: ['坏芯片', c.red], sub: ['底座', c.sub], gold: ['金线', c.gold], mold: ['外壳', c.mold] };
const fig = (id, cls, cap) => `<figure class="${cls}"><figcaption>${cap}</figcaption><svg viewBox="0 0 160 110" role="img" aria-label="${S[id][1]}">${S[id][0]}</svg><span>${S[id][1]}</span></figure>`;
export function xsec(prev, now) {
  if (!S[now]) return '';
  const legend = S[now][2].split(' ').filter(Boolean).map((k) => `<i><b style="background:${LEG[k][1]}"></b>${LEG[k][0]}</i>`).join('');
  const two = prev && S[prev] && prev !== now;
  return `<div class="xsec${two ? '' : ' one'}">${two ? fig(prev, 'was', '之前') + '<em aria-hidden="true">→</em>' : ''}${fig(now, 'now', two ? '之后' : '现在')}</div>${legend ? `<div class="xleg">${legend}</div>` : ''}`;
}
export const STATES = Object.keys(S);
