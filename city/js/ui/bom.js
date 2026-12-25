// 设备和材料清单怎么显示、怎么导出成表格（内容在 content/bom.js，厂商出处在 content/sources.js）
import { bomOf } from '../content/bom.js';
import { vendors, cite } from '../content/sources.js';
import { TEAR } from '../content/teardown.js';
import { DISTRICTS, byId } from '../content/map.js';
import { esc } from './text.js';

/* 厂商名：每个都是链接，点开就是写着它的那份文件 */
export const whoHTML = (spec) => vendors(spec).map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener" title="出处：${esc(x.t)}">${esc(x.v)}</a>`).join('、');
/* 出处列表：同一份文件归在一起，写明它证明了哪几家 */
export function srcHTML(specs, refs = []) {
  const by = new Map();
  for (const r of refs) { const c = cite(r); by.set(c.url, { ...c, v: ['图的结构'] }); }
  for (const s of specs) for (const x of vendors(s)) { const o = by.get(x.url) || { ...x, v: [] }; if (!o.v.includes(x.v)) o.v.push(x.v); by.set(x.url, o); }
  return by.size ? `<details class="srcs"><summary>出处（${by.size} 处，点开能看原文）</summary><ul>${[...by.values()].map((o) => `<li><b>${esc(o.v.join('、'))}</b><a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.t)}</a></li>`).join('')}</ul></details>` : '';
}
export const NOTE = '厂商名都查过原文，点名字能看到出处。按“这类产品谁在做”来列，不是排名，也不代表每家都做这一种细分型号。没查到依据的就空着。';

/* 某一站有哪些拆解图：自己的主图在前，相关的在后 */
export function tearsOf(did, sid) {
  const k = `${did}/${sid}`, l = Object.entries(TEAR).filter(([, t]) => t.at.includes(k)).map(([id, t]) => ({ id, t }));
  return l.sort((a, b) => (b.t.at[0] === k) - (a.t.at[0] === k));
}
/* 清单里的一行设备，有没有对应的拆解图：看它的厂商类别和图的整机类别对不对得上 */
const cats = (s) => (s || '').split('+').filter(Boolean).map((x) => x.split(':')[0]);
const tearFor = (name, spec) => {
  if (/CCP|深孔|高深宽比/.test(name)) return 'ccp';
  if (/浸没/.test(name)) return 'scanner';
  const c = cats(spec); return c.length ? Object.keys(TEAR).find((id) => cats(TEAR[id].make).includes(c[0])) : null;
};

const row = ([name, use, who, to], on, dev) => {
  const t = dev && tearFor(name, who);
  return `<li><div><b>${esc(name)}</b><span>${esc(use || '')}</span>${who ? `<em>${whoHTML(who)}</em>` : ''}</div><p>${t ? `<button data-tear="${t}" aria-label="看${esc(name)}的拆解图">看里面</button>` : ''}${to && to !== on ? `<button data-go="${to}" aria-label="去看${esc(name)}">去看 ›</button>` : ''}</p></li>`;
};
const CSV_BTN = '<button class="bm-csv" data-csv="1">下载全城清单（表格，带出处）</button>';
export function bomHTML(did, s) {
  const here = `${did}/${s.id}`, b = bomOf(did, s.id);
  if (b) {
    const [h1, h2] = b.h || ['用到的设备', '用到的材料'];
    return `<div class="bm">${[[h1, b.dev, 1], [h2, b.mat, 0]].map(([h, l, dev]) => `<h3>${h}<i>${l.length} 项</i></h3><ul>${l.map((r) => row(r, here, dev)).join('')}</ul>`).join('')}<p class="bm-note">${NOTE}</p>${srcHTML([...b.dev, ...b.mat].map((r) => r[2]))}${CSV_BTN}</div>`;
  }
  if (s.index) return '';
  // 小区总览：每一站一行，点进去看明细
  const list = byId[did].stations.map((x) => [x, bomOf(did, x.id)]).filter(([, y]) => y);
  if (!list.length) return '';
  return `<div class="bm">${list.map(([x, y]) => `<div class="bm-s"><button data-go="${did}/${x.id}">${esc(x.name)} ›</button><p><i>${esc((y.h || ['用到的设备'])[0])}</i>${esc(y.dev.map((r) => r[0]).join('、'))}</p><p><i>${esc((y.h || [0, '用到的材料'])[1])}</i>${esc(y.mat.map((r) => r[0]).join('、'))}</p></div>`).join('')}${CSV_BTN}</div>`;
}
export function bomCSV() {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`, out = [['小区', '环节', '类别', '名称', '用来干什么', '代表厂商', '厂商出处']];
  for (const { id: did, name, stations } of DISTRICTS) for (const s of stations) {
    const b = bomOf(did, s.id); if (!b) continue;
    const h = b.h || ['用到的设备', '用到的材料'];
    [b.dev, b.mat].forEach((l, i) => l.forEach((r) => { const v = vendors(r[2]); out.push([name, s.name, h[i], r[0], r[1], v.map((x) => x.v).join('、'), v.map((x) => `${x.v}：${x.t} ${x.url}`).join('；')]); }));
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + out.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }));
  a.download = '半导体城-设备和材料清单.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
