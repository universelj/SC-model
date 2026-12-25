// 全城目录：小区、站点的编号和名字都从这里来（只有数据，很小，首页先加载它）
// plot 地块中心和大小；at 小区模型的原点（不写就等于地块中心）；gaps 围墙留的门；stations 每行 [id, 名字, 小标签]，第一行是总览
const D = (o) => ({ ...o, at: o.at || [o.plot.x, o.plot.z], stations: o.stations.map(([id, name, tag], i) => ({ id, no: String(i).padStart(2, '0'), name, tag, index: i })) });
const gate = (side, at = 0) => ({ side, at, w: 8 });
export const DISTRICTS = [
  D({ id: 'design', tier: '上游', name: '芯片设计小区', short: '设计', tagline: '从一个想法到一份图纸', plot: { x: -82, z: 0, w: 66, d: 46 }, gaps: [gate('w'), gate('e')], stations: [
    ['gate', '设计小区总览', '先看全局'], ['fabless', '芯片设计公司', '小区的主角'], ['ip', 'IP 授权公司', '卖现成的模块'], ['rnd', '前端设计', '写代码、查错'], ['eda', 'EDA 软件', '把代码变成版图'], ['asic', '设计服务公司', '替人设计芯片'], ['tapeout', '流片', '图纸交给工厂'],
    ['digital', '数字芯片', '芯片品类街 ①'], ['memchip', '存储芯片', '芯片品类街 ②'], ['analogline', '模拟、功率和传感器', '芯片品类街 ③'],
  ] }),
  D({ id: 'fab', tier: '中游', name: '晶圆制造小区', short: '制造', tagline: '芯片在这里被“印”出来', plot: { x: 0, z: -4, w: 66, d: 54 }, at: [0, 0], gaps: [gate('w', 4), gate('e', 4), gate('n'), gate('s')], stations: [
    ['overview', '晶圆制造小区总览', '先看全局'], ['adv', '先进逻辑晶圆厂', '7 纳米及以下'], ['mature', '成熟逻辑晶圆厂', '28 纳米及以上'], ['dram', '内存（DRAM）晶圆厂', '存储'], ['nand', '闪存（3D NAND）晶圆厂', '存储'], ['special', '特色工艺晶圆厂', '8 英寸为主'], ['compound', '化合物半导体产线', '碳化硅、氮化镓'], ['utility', '厂务', '水、气、空调、环保、供电'], ['yield', '良率和生产周期', '所有产线都看'],
  ] }),
  D({ id: 'equip', tier: '中游', name: '半导体设备园区', short: '设备', tagline: '晶圆厂里每台机器是什么', plot: { x: 0, z: -53, w: 114, d: 22 }, gaps: [gate('s')], stations: [
    ['overview', '设备园区总览', '先看全局'], ['clean', '清洗机', '每一步前后都要洗'], ['furnace', '炉管和退火', '长氧化膜、修晶体'], ['depo', '薄膜沉积设备', '一层层镀膜'], ['track', '涂胶显影机', '光刻机的搭档'], ['scanner', '光刻机', '最贵的一台'], ['etch', '刻蚀机', '按图案挖掉'], ['strip', '去胶机', '把胶烧掉'],
    ['implant', '离子注入机', '打进杂质'], ['plating', '电镀铜设备', '灌导线'], ['cmp', 'CMP 抛光机', '磨平'], ['metro', '量测检测设备', '找毛病'], ['parts', '设备零部件', '机器里的关键零件'],
  ] }),
  D({ id: 'materials', tier: '中游', name: '半导体材料园区', short: '材料', tagline: '八类材料怎么送进晶圆厂', plot: { x: 0, z: 62, w: 64, d: 62 }, gaps: [gate('n')], stations: [
    ['overview', '材料园区总览', '先看全局'], ['wafer', '硅片', '芯片的地基'], ['mask', '掩膜版', '光刻的“底片”'], ['resist', '光刻胶', '感光的胶'], ['gas', '电子特气', '工厂的空气和调料'], ['wet', '湿电子化学品', '清洗和腐蚀用的药水'], ['cmp', 'CMP 抛光材料', '抛光液和抛光垫'], ['target', '溅射靶材', '镀金属用的原料饼'], ['pack', '封装材料', '出厂之后用的'],
  ] }),
  D({ id: 'packaging', tier: '下游', name: '封装测试小区', short: '封测', tagline: '出厂前的最后一站', plot: { x: 82, z: 0, w: 66, d: 46 }, gaps: [gate('w'), gate('e')], stations: [
    ['overview', '封测小区总览', '先看全局'], ['incoming', '来料测试（CP）', '传统封装线 ①'], ['thinning', '减薄', '传统封装线 ②'], ['dicing', '切割', '传统封装线 ③'], ['attach', '贴片', '传统封装线 ④'], ['bonding', '键合（打线）', '传统封装线 ⑤'], ['molding', '塑封', '传统封装线 ⑥'], ['final-test', '成品测试（FT）', '传统封装线 ⑦'],
    ['fc', '倒装封装', '先进封装 ①'], ['wlp', '晶圆级封装', '先进封装 ②'], ['cowos', 'CoWoS（2.5D）', '先进封装 ③'], ['hbm', 'HBM 堆叠（3D）', '先进封装 ④'], ['sip', '系统级封装', '先进封装 ⑤'], ['shipping', '出货', '走完全程'],
  ] }),
];
export const ORDER = DISTRICTS.map((d) => d.id);
export const byId = Object.fromEntries(DISTRICTS.map((d) => [d.id, d]));
export const stationOf = (did, sid) => byId[did]?.stations.find((s) => s.id === sid);
// 主路从西往东：设计 → 制造 → 封测；南北支路接设备园区和材料园区
export const ROADS = [[-127, 0, -115, 0], [-49, 0, -33, 0], [33, 0, 49, 0], [115, 0, 127, 0], [0, -31, 0, -42], [0, 23, 0, 31]];
