// 设备和材料清单怎么显示、怎么导出成表格（内容在 content/bom.js）
import { bomOf } from './content/bom.js';
import { esc } from './detail.js';

const row = ([name, use, who, to], on) => `<li><div><b>${esc(name)}</b><span>${esc(use || '')}</span>${who ? `<em>${esc(who)}</em>` : ''}</div>${to && to !== on ? `<button data-go="${to}" aria-label="去看${esc(name)}">去看 ›</button>` : ''}</li>`;
const CSV_BTN = '<button class="bm-csv" data-csv="1">下载全城清单（表格）</button>';
export function bomHTML(D, did, s) {
  const here = `${did}/${s.id}`, b = bomOf(did, s.id);
  if (b) {
    const [h1, h2] = b.h || ['用到的设备', '用到的材料'];
    return `<div class="bm">${[[h1, b.dev], [h2, b.mat]].map(([h, l]) => `<h3>${h}<i>${l.length} 项</i></h3><ul>${l.map((r) => row(r, here)).join('')}</ul>`).join('')}<p class="bm-note">代表厂商只列业内常见的几家，不是排名。</p>${CSV_BTN}</div>`;
  }
  if (s.index) return '';
  // 小区总览：每一站一行，点进去看明细
  const list = D[did].stations.map((x) => [x, bomOf(did, x.id)]).filter(([, y]) => y);
  if (!list.length) return '';
  return `<div class="bm">${list.map(([x, y]) => `<div class="bm-s"><button data-go="${did}/${x.id}">${esc(x.name)} ›</button><p><i>${esc((y.h || ['用到的设备'])[0])}</i>${esc(y.dev.map((r) => r[0]).join('、'))}</p><p><i>${esc((y.h || [0, '用到的材料'])[1])}</i>${esc(y.mat.map((r) => r[0]).join('、'))}</p></div>`).join('')}${CSV_BTN}</div>`;
}
export function bomCSV(D) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`, out = [['小区', '环节', '类别', '名称', '用来干什么', '代表厂商']];
  for (const [did, d] of Object.entries(D)) for (const s of d.stations) {
    const b = bomOf(did, s.id); if (!b) continue;
    const h = b.h || ['用到的设备', '用到的材料'];
    [b.dev, b.mat].forEach((l, i) => l.forEach((r) => out.push([d.info.name, s.name, h[i], r[0], r[1], r[2]])));
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + out.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }));
  a.download = '半导体城-设备和材料清单.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
