// 全城目录：小区、站点的编号和名字都从这里来（只有数据，很小，首页先加载它）
// plot 地块中心和大小；k 整个小区放大几倍（不写就是 1）；at 小区模型的原点（不写就等于地块中心）；gaps 围墙留的门；stations 每行 [id, 名字, 小标签, 手机上的短名字（不写就去掉括号里的字）]，第一行是总览
const D = (o) => ({ ...o, at: o.at || [o.plot.x, o.plot.z], stations: o.stations.map(([id, name, tag, short = name.replace(/（.+?）/g, '')], i) => ({ id, no: String(i).padStart(2, '0'), name, tag, short, index: i })) });
const gate = (side, at = 0) => ({ side, at, w: 9.2 });
export const DISTRICTS = [
  D({ id: 'design', tier: '中游', name: '芯片设计小区', short: '设计', tagline: '从一个想法到一份图纸', plot: { x: -83, z: 0, w: 66, d: 46 }, gaps: [gate('w'), gate('e')], stations: [
    ['gate', '设计小区总览', '先看全局'], ['fabless', '芯片设计公司', '小区的主角', '设计公司'], ['ip', 'IP 授权公司', '卖现成的模块', 'IP 授权'], ['rnd', '前端设计', '写代码、查错', '前端'], ['eda', 'EDA 软件', '把代码变成版图', 'EDA'], ['asic', '设计服务公司', '替人设计芯片', '设计服务'], ['tapeout', '流片', '图纸交给工厂'],
    ['digital', '数字芯片', '芯片品类街 ①'], ['memchip', '存储芯片', '芯片品类街 ②'], ['analogline', '模拟、功率和传感器', '芯片品类街 ③', '模拟、功率'],
  ] }),
  D({ id: 'fab', tier: '中游', name: '晶圆制造小区', short: '制造', tagline: '芯片在这里被“印”出来', plot: { x: 0, z: -4, w: 66, d: 54 }, at: [0, 0], gaps: [gate('w', 4), gate('e', 4), gate('n')], stations: [
    ['overview', '晶圆制造小区总览', '先看全局'], ['adv', '先进逻辑晶圆厂', '7 纳米及以下', '先进逻辑'], ['mature', '成熟逻辑晶圆厂', '28 纳米及以上', '成熟逻辑'], ['dram', '内存（DRAM）晶圆厂', '存储', '内存厂'], ['nand', '闪存（3D NAND）晶圆厂', '存储', '闪存厂'], ['special', '特色工艺晶圆厂', '8 英寸为主', '特色工艺'], ['compound', '化合物半导体产线', '碳化硅、氮化镓', '化合物'], ['utility', '厂务', '水、气、空调、环保、供电'], ['yield', '良率和生产周期', '所有产线都看', '良率'],
  ] }),
  D({ id: 'equip', tier: '上游', name: '半导体设备园区', short: '设备', tagline: '晶圆厂里每台机器是什么', plot: { x: -50, z: -110, w: 132, d: 73 }, k: 2.1, gaps: [gate('s', -48)], stations: [
    ['overview', '设备园区总览', '先看全局'], ['clean', '清洗机', '每一步前后都要洗', '清洗'], ['furnace', '炉管和退火', '长氧化膜、修晶体', '炉管'], ['depo', '薄膜沉积设备', '一层层镀膜', '沉积'], ['track', '涂胶显影机', '光刻机的搭档', '涂胶'], ['scanner', '光刻机', '最贵的一台', '光刻'], ['etch', '刻蚀机', '按图案挖掉', '刻蚀'], ['strip', '去胶机', '把胶烧掉', '去胶'],
    ['implant', '离子注入机', '打进杂质', '注入'], ['plating', '电镀铜设备', '灌导线', '电镀'], ['cmp', 'CMP 抛光机', '磨平', '抛光'], ['metro', '量测检测设备', '找毛病', '检测'], ['parts', '设备零部件', '机器里的关键零件', '零部件'],
  ] }),
  D({ id: 'materials', tier: '上游', name: '半导体材料园区', short: '材料', tagline: '八类材料怎么送进晶圆厂', plot: { x: 77, z: -110, w: 78, d: 73 }, k: 1.3, gaps: [gate('s', 22)], stations: [
    ['overview', '材料园区总览', '先看全局'], ['wafer', '硅片', '芯片的地基'], ['mask', '掩膜版', '光刻的“底片”'], ['resist', '光刻胶', '感光的胶'], ['gas', '电子特气', '工厂的空气和调料'], ['wet', '湿电子化学品', '清洗和腐蚀用的药水', '湿化学品'], ['cmp', 'CMP 抛光材料', '抛光液和抛光垫', '抛光材料'], ['target', '溅射靶材', '镀金属用的原料饼', '靶材'], ['pack', '封装材料', '出厂之后用的'],
  ] }),
  D({ id: 'packaging', tier: '中游', name: '封装测试小区', short: '封测', tagline: '出厂前的最后一站', plot: { x: 83, z: 0, w: 66, d: 46 }, gaps: [gate('w'), gate('e')], stations: [
    ['overview', '封测小区总览', '先看全局'], ['incoming', '来料测试（CP）', '传统封装线 ①'], ['thinning', '减薄', '传统封装线 ②'], ['dicing', '切割', '传统封装线 ③'], ['attach', '贴片', '传统封装线 ④'], ['bonding', '键合（打线）', '传统封装线 ⑤'], ['molding', '塑封', '传统封装线 ⑥'], ['final-test', '成品测试（FT）', '传统封装线 ⑦'],
    ['fc', '倒装封装', '先进封装 ①', '倒装'], ['wlp', '晶圆级封装', '先进封装 ②', '晶圆级'], ['cowos', 'CoWoS（2.5D）', '先进封装 ③'], ['hbm', 'HBM 堆叠（3D）', '先进封装 ④', 'HBM'], ['sip', '系统级封装', '先进封装 ⑤', '系统级'], ['shipping', '出货', '走完全程'],
  ] }),
];
export const ORDER = DISTRICTS.map((d) => d.id);
export const byId = Object.fromEntries(DISTRICTS.map((d) => [d.id, d]));
export const stationOf = (did, sid) => byId[did]?.stations.find((s) => s.id === sid);
// 前排从西往东是主路：设计 → 制造 → 封测。后排是供货的：设备、材料。两排之间一条小河、一条环路，过桥送进制造小区；环路和出城的路在 town/index.js
export const ROADS = [[-50, 0, -33, 0], [33, 0, 50, 0]];
export const RIVER = { z: -39.5, w: 6 }, RING = -51; // 小河；环路靠北那一段
