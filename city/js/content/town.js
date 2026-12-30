// 新城（城墙外面，用芯片的地方）：城墙、路、三类芯片、18 种芯片、三台机器。只有数据
// 老城：方方正正一圈墙，里面只有五个小区。两座城门都开在正前方（南墙）
export const WALL = { x: 125, z0: -115.5, z1: 33.5, gates: [{ id: 'in', x: -115.4, name: '进城门' }, { id: 'out', x: 115.4, name: '出城门' }] };
// 新城：和城墙隔着一条空带，自己一块地台。靠墙一排是芯片，往前一排是机器，中间一条直路
export const TOWN = { x: 125, z0: 47, z1: 178, road: 111 };
// 三类芯片，一类一种颜色：路、台座的腰线、机器里的底托都用它。颜色压低，和老城的木色、绿篱放在一起不跳
export const KINDS = [
  { id: 'calc', name: '算', color: 0x6d8fae, css: '#6d8fae' },
  { id: 'store', name: '存', color: 0x5f9d8c, css: '#5f9d8c' },
  { id: 'power', name: '管电和感知', color: 0xc98a55, css: '#c98a55' },
];
const Z = (kind, x, chips) => ({ kind, x, z: 74.5, w: 69, d: 51, chips: chips.map(([id, name, short = name], i) => ({ id, name, short, kind, x: x + ((i % 3) - 1) * 22.6, z: 74.5 + (i < 3 ? -12.6 : 11.8) })) });
export const ZONES = [
  Z('calc', -70.5, [['cpu', 'CPU'], ['gpu', 'GPU'], ['ai', 'AI 芯片'], ['soc', '手机 SoC', 'SoC'], ['mcu', '单片机'], ['fpga', 'FPGA']]),
  Z('store', 0, [['hbm', 'HBM'], ['dram', '内存 DRAM', 'DRAM'], ['nand', '闪存 NAND', 'NAND'], ['nor', 'NOR 闪存', 'NOR'], ['rcd', '内存接口'], ['ctrl', '存储控制']]),
  Z('power', 70.5, [['pmic', '电源管理'], ['igbt', '硅功率器件', '硅功率'], ['sic', '碳化硅器件', '碳化硅'], ['rf', '射频'], ['signal', '信号链'], ['cis', '图像传感器', '图像传感']]),
];
export const MACHINES = [
  { id: 'server', name: 'AI 服务器', x: -70.5, z: 139.5, w: 68, d: 42, k: 0.78, pins: [['gpu', -21, 6, 15], ['hbm', -7.4, 6, 13], ['cpu', -27.5, 6.5, -10], ['dram', -1.6, 7.5, -10], ['pmic', 12.4, 6, -8], ['nand', -5, 5.5, 18.6], ['ctrl', 12, 5.5, 18.6]] },
  { id: 'pc', name: '电脑', x: 0, z: 139.5, w: 68, d: 42, k: 0.84, pins: [['cpu', -21.5, 24, 1], ['dram', -12, 27, 2], ['gpu', -21, 18.5, 9], ['nand', -13, 11, 3], ['pmic', -30, 22, -2]] },
  { id: 'car', name: '智能电车', x: 70.5, z: 139.5, w: 68, d: 42, k: 0.9, pins: [['soc', -2.4, 11.5, 6], ['dram', 2, 11, 9.5], ['mcu', 6, 11.5, 5], ['sic', -20, 13, 2], ['igbt', 20.5, 13, 2], ['cis', 8.6, 21, -5], ['rf', 32, 8.5, 1], ['signal', -9, 9, 8]] },
];
export const PLINTH = 2.2; // 拆解台多高
// 两座城的名字：铺在地上的大字
export const CITIES = [{ id: 'old', name: '老城', tag: '造芯片', x: -38, z: -98.6, h: 23 }, { id: 'new', name: '新城', tag: '用芯片', tier: '下游', x: 0, z: 171, h: 11.5 }];
// 地址栏里的 chip/hbm、machine/server → 对应的那一条；写错了就是 undefined
export const CHIPLIST = ZONES.flatMap((q) => q.chips);
export const PLACES = [...CHIPLIST.map((c) => `chip/${c.id}`), ...MACHINES.map((m) => `machine/${m.id}`)];
export const placeOf = (h) => { const [k, id] = (h || '').split('/'); return k === 'chip' ? CHIPLIST.find((c) => c.id === id) : k === 'machine' ? MACHINES.find((m) => m.id === id) : undefined; };
