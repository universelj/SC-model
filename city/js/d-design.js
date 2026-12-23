// 芯片设计小区：复用 districts/design 的园区模型，另加一条“芯片品类街”细到产品线
import * as THREE from 'three';
import { buildPark, LAYOUT } from '../../districts/design/js/park.js';
import { BUILDINGS, SOURCES } from '../../districts/design/js/data.js';
import { C, box, cyl, mat, textPlane, tagAll } from './kit.js';

export const info = {
  id: 'design', tier: '上游', name: '芯片设计小区', tagline: '从一个想法到一份图纸',
  plot: { x: -98, z: 0, w: 66, d: 46 },
  gaps: [{ side: 'w', at: 0, w: 8 }, { side: 'e', at: 0, w: 8 }],
  oldPage: '../districts/design/',
};

// 芯片品类街：一栋小楼一类芯片（产品线）。只写公认的用途和代表公司，不写没核实的数字。
const LINES = [
  { id: 'cpu', label: 'CPU', name: 'CPU 处理器', color: C.tan },
  { id: 'gpu', label: 'GPU/AI', name: 'GPU 与 AI 芯片', color: C.tan },
  { id: 'soc', label: '手机SoC', name: '手机 SoC', color: C.tan },
  { id: 'mcu', label: 'MCU', name: '单片机 MCU', color: C.tanLight },
  { id: 'mem', label: '存储', name: '存储芯片', color: C.tanLight },
  { id: 'analog', label: '模拟', name: '模拟芯片', color: C.tanLight },
  { id: 'power', label: '功率', name: '功率器件', color: C.tanLight },
  { id: 'rf', label: '射频', name: '射频芯片', color: C.tanLight },
  { id: 'cis', label: '传感器', name: '图像传感器', color: C.tanLight },
];

const LINE_STATIONS = [
  {
    id: 'digital', name: '芯片品类街 · 数字芯片', tag: '产品线 ①',
    lead: '设计公司按“做哪类芯片”分成很多条产品线。第一类是数字芯片：负责计算和控制，晶体管越多越强，最吃先进制程。',
    rows: [
      ['CPU 处理器', '电脑和服务器的“大脑”，什么活都能干。全球主要是英特尔、AMD；Arm 架构的服务器芯片在增多。国内：海光信息、龙芯中科、华为海思（鲲鹏）。'],
      ['GPU 与 AI 芯片', '擅长同时做大量简单计算，是训练和运行大模型的主力。英伟达是绝对龙头，AMD 追赶；谷歌、亚马逊等大厂自研。国内：寒武纪、海光（DCU）、华为（昇腾）、摩尔线程等。'],
      ['手机 SoC', '把 CPU、GPU、通信基带、图像处理等装进一颗芯片，是手机的心脏。代表：苹果、高通、联发科；国内：华为海思、紫光展锐。'],
      ['单片机 MCU', '“小电脑”，控制家电、汽车车窗、电动工具等。量大价低，多用成熟制程。海外：瑞萨、意法、恩智浦、英飞凌、微芯；国内：兆易创新、中颖电子等。'],
      ['投资人看什么', '数字芯片前期研发投入最大，先进制程流片一次就很贵；要看团队是否做过同类芯片量产、能否拿到晶圆厂先进产能、有没有软件生态。'],
    ],
    focus: 'cpu',
  },
  {
    id: 'memchip', name: '芯片品类街 · 存储芯片', tag: '产品线 ②',
    lead: '存储芯片负责“记东西”。它和别的芯片不太一样：龙头大多自己设计、自己造（IDM），所以和中游的存储晶圆厂连在一起看。',
    rows: [
      ['DRAM 内存', '电脑、手机运行时用的“工作台”，断电就忘。AI 服务器用的 HBM 也是 DRAM 的一种。三星、SK 海力士、美光三家占绝大部分；国内长鑫存储。'],
      ['NAND 闪存', '长期存数据的“仓库”，断电不丢，用在固态硬盘、手机存储。三星、SK 海力士、铠侠、美光、闪迪等；国内长江存储。'],
      ['NOR 闪存等利基存储', '容量小、读得快，存开机程序等。国内兆易创新、普冉股份等是 fabless 设计公司。'],
      ['投资人看什么', '存储是周期最强的芯片：价格随供需大起大落。看产能扩张节奏、库存和价格周期，以及技术代差。'],
    ],
    focus: 'mem',
  },
  {
    id: 'analogline', name: '芯片品类街 · 模拟、功率、射频、传感器', tag: '产品线 ③',
    lead: '这几类芯片处理的是真实世界的电、信号、无线电和光，不追求最先进的制程，更看重设计经验和工艺配合，产品生命周期长。',
    rows: [
      ['模拟芯片', '电源管理（给各部分稳定供电）和信号链（把声音、温度等信号放大、转换）。海外：德州仪器、亚德诺（ADI）；国内：圣邦股份、思瑞浦、纳芯微等。'],
      ['功率器件', 'IGBT、MOSFET 等“电力开关”，用在电动车、光伏、充电桩。海外：英飞凌、安森美、意法；国内：斯达半导、士兰微、华润微、比亚迪半导体等。碳化硅、氮化镓是新方向。'],
      ['射频芯片', '手机收发无线信号的部分：滤波器、功率放大器、开关。海外：高通、博通、Qorvo、思佳讯（Skyworks）、村田；国内：卓胜微、唯捷创芯等。'],
      ['图像传感器（CIS）', '手机和汽车摄像头的“眼睛”。索尼领先，三星、豪威集团（原韦尔股份）其后；国内还有格科微、思特威。'],
      ['投资人看什么', '品类多、单品市场小，能做成“多品类平台”的公司更值钱；国产替代较多，但高端车规、工业级仍以海外为主，要看认证进度。'],
    ],
    focus: 'power',
  },
];

export function build() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  // 园区原点：地块中心在 (1, 1.8)，主干道在 z=1.5；把主干道对齐城市主路 z=0
  inner.position.set(-1, 0.16, -1.5);
  group.add(inner);
  buildPark(inner);
  // 去掉原页面自带的大地面
  const drop = [];
  inner.traverse((o) => { if (o.isMesh && o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters.width >= 100) drop.push(o); });
  drop.forEach((o) => o.parent.remove(o));

  // 芯片品类街：沿地块南侧一排小楼
  const street = new THREE.Group();
  street.position.set(0, 0.16, 17.2);
  group.add(street);
  street.add(box(58, 0.05, 2.2, C.walk, 0, 0, -2.2, { cast: false }));
  const sign = textPlane('芯片品类街 · 按产品线逛', 12, 1.1, { color: '#8a7354', size: 0.6 });
  sign.rotation.x = -Math.PI / 2; sign.position.set(0, 0.07, -2.2);
  street.add(sign);
  const pos = {};
  LINES.forEach((L, i) => {
    const x = -26 + i * 6.5;
    const b = new THREE.Group();
    b.position.set(x, 0, 0.6);
    b.add(box(5, 2.6, 3.4, C.white, 0, 0, 0, { r: 0.12 }));
    b.add(box(5.04, 0.35, 3.44, L.color, 0, 2.6, 0, { r: 0.05 }));
    b.add(box(3.6, 1.5, 0.06, C.glass, 0, 0.4, -1.72, { m: { roughness: 0.2, metalness: 0.2 } }));
    // 屋顶上放一颗“芯片”：深色方块 + 一圈引脚
    const chip = new THREE.Group();
    chip.add(box(1.8, 0.22, 1.8, C.die, 0, 0, 0, { r: 0.04 }));
    chip.add(box(1.5, 0.03, 1.5, C.tan, 0, 0.22, 0, { cast: false }));
    for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) {
      chip.add(box(0.12, 0.06, 0.35, C.metal, k * 0.24, 0.02, s * 1.05, { cast: false }));
      chip.add(box(0.35, 0.06, 0.12, C.metal, s * 1.05, 0.02, k * 0.24, { cast: false }));
    }
    chip.position.set(0, 2.95, 0);
    b.add(chip);
    const t = textPlane(L.label, 4.4, 0.9, { bg: '#ffffff', color: '#313131' });
    t.position.set(0, 1.95, -1.73); t.rotation.y = Math.PI;
    b.add(t);
    const lineId = L.id === 'mem' ? 'memchip' : ['analog', 'power', 'rf', 'cis'].includes(L.id) ? 'analogline' : 'digital';
    tagAll(b, lineId);
    street.add(b);
    pos[L.id] = [x, 1.6, 17.8];
  });

  // 讲解：先走园区原来的 7 站，再走品类街
  const order = ['gate', 'fabless', 'ip', 'rnd', 'eda', 'asic', 'tapeout'];
  const stations = [];
  for (const id of order) {
    const B = BUILDINGS[id]; const L = LAYOUT[id];
    if (!B || !L) continue;
    const rows = [...(B.analogy ? [['打个比方', B.analogy]] : []), ...(B.rows || [])];
    stations.push({
      id, no: B.no, name: B.short || B.title, tag: B.tag, lead: B.lead, rows,
      focus: [L.x - 1, Math.min(L.h, 6) * 0.45, L.z - 1.5], dist: Math.max(14, L.h * 1.7 + L.w), dir: [0.25, 0.75, 1],
    });
  }
  LINE_STATIONS.forEach((s, i) => {
    const p = pos[s.focus];
    stations.push({ ...s, no: String(7 + i).padStart(2, '0'), focus: [p[0] + (s.id === 'digital' ? 6 : s.id === 'analogline' ? 9 : 0), 1.6, p[2]], dist: s.id === 'memchip' ? 16 : 26, dir: [0, 0.75, 1] });
  });
  stations[0] = { ...stations[0], name: '设计小区总览', focus: [0, 0, 2], dist: 64, dir: [0, 0.95, 0.8] };
  // 点园区原来的楼 → 对应讲解
  inner.traverse((o) => { if (o.isMesh && o.userData.bid && BUILDINGS[o.userData.bid]) o.userData.cityStation = o.userData.bid; });
  return { group, stations, sources: SOURCES, update() {} };
}
