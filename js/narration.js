// 讲解词：语音朗读统一从这里取，改讲解只需改 data.js
import { OVERVIEW, STEPS, MACHINES, PARTS } from './data.js';

export function machineSay(id) {
  const m = MACHINES[id];
  const get = (k) => (m.sections || []).find((x) => x[0] === k)?.[1] || '';
  return [m.title.replace(/（.*）/, '') + '。', m.lead, get('国产化程度'), get('投资人视角')].join('');
}
export function partSay(pid) {
  const p = PARTS[pid];
  return p.title + '。' + p.lead + (p.extra || '');
}
export function overviewSay() {
  return OVERVIEW.lead;
}
