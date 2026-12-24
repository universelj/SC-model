// 半导体城 · 补充讲解内容总入口（只有数据，不含界面）
// 用法见同目录 README.md。界面只要读这里导出的东西即可。
import equip from './plus-equip.js';
import fab from './plus-fab.js';
import design from './plus-design.js';
import materials from './plus-materials.js';
import packaging from './plus-packaging.js';
import { GLOSSARY } from './glossary.js';
import { QUIZ } from './quiz.js';
import { FIGURES } from './figures.js';

// PLUS[小区 id][站点 id] = { tech, invest, figures }
export const PLUS = { design, fab, equip, materials, packaging };
export { GLOSSARY, QUIZ };

// 取某一站的补充内容；没有就返回 null
export function getPlus(districtId, stationId) {
  const p = PLUS[districtId]?.[stationId], f = FIGURES[districtId]?.[stationId];
  if (!p && !f) return null;
  return f ? { ...p, figures: [...(p?.figures || []), ...f] } : p;
}

// 把一站的补充内容变成 [标题, 文字] 行，现有讲解栏能直接显示
// （“领先厂商/代表公司”会归到“主要公司”，“投资要点”归到“投资视角”，数字归到“关键数字”，出处归到“数据来源”）
export function plusRows(districtId, stationId) {
  const p = getPlus(districtId, stationId);
  if (!p) return [];
  const rows = [...(p.tech || []), ...(p.invest || [])];
  for (const f of p.figures || []) {
    rows.push([f.label, f.value + (f.note ? `（${f.note}）` : '')]);
    if (f.source) rows.push(['出处', `${f.label}：${f.source}`]);
  }
  return rows;
}
