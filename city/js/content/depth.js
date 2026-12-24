// 每个部件的“工作原理 / 怎么操作 / 难在哪”。i = 第几个看点，0 = 整站
import equip from './depth-equip.js';
import rest from './depth-rest.js';
export const depthOf = (did, sid, i) => (did === 'equip' ? equip[`${sid}/${i}`] : rest[`${did === 'materials' && sid === 'cmp' ? 'cmpmat' : sid}/${i}`]) || null;
