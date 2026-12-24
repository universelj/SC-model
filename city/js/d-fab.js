// 晶圆制造小区：按产品线分成几座晶圆厂（先进逻辑、成熟逻辑、DRAM、3D NAND、特色工艺、化合物半导体）
// 讲解里带数字的段落沿用 districts/fab/fab-data.js（每个数字都有来源）；新加的产品线文字只写公认事实，不写没核实的数字。
// 返回的 sources 只列本页实际用到的来源（见 build() 末尾）。
import * as THREE from 'three';
import { STATIONS as FAB, SOURCES } from '../../districts/fab/fab-data.js';
import { C, box, cyl, mat, textPlane, tagAll, tree } from './kit.js';
import { fabInside, device, lineColor, FLOOR } from './fab-inside.js';

export const info = {
  id: 'fab', tier: '中游', name: '晶圆制造小区', tagline: '芯片在这里被“印”出来',
  plot: { x: 0, z: 0, w: 66, d: 46 },
  gaps: [{ side: 'w', at: 0, w: 8 }, { side: 'e', at: 0, w: 8 }, { side: 'n', at: 0, w: 8 }, { side: 's', at: 0, w: 8 }],
  oldPage: '../districts/fab/',
};

const get = (id) => FAB.find((s) => s.id === id) || {};
const rowsOf = (s) => [...(s.blocks || []), ...(s.investor ? [['投资人看什么', s.investor]] : [])];

// 一座晶圆厂：主厂房 + 棕金腰线 + 屋顶空调机组 + 排气烟囱 + 屋顶晶圆尺寸标志
function fabBuilding({ w, d, h, wafer = 12, label, accent = C.tan }) {
  const g = new THREE.Group();
  g.add(box(w, h, d, C.white, 0, 0, 0, { r: 0.18 }));
  g.add(box(w + 0.06, 0.4, d + 0.06, accent, 0, h * 0.62, 0, { cast: false }));
  // 玻璃门厅（朝南）
  g.add(box(w * 0.32, h * 0.45, 1.4, C.glass, -w * 0.22, 0, d / 2 + 0.5, { m: { roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.85 } }));
  g.add(box(w * 0.34, 0.2, 1.6, C.tan, -w * 0.22, h * 0.45, d / 2 + 0.5, { cast: false }));
  // 屋顶机组
  const nx = Math.max(2, Math.floor(w / 4)), nz = Math.max(1, Math.floor(d / 5));
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    if (i === nx - 1 && k === 0) continue;
    g.add(box(1.8, 0.7, 1.6, C.wallDark, -w / 2 + 2 + i * ((w - 4) / Math.max(1, nx - 1)), h, -d / 2 + 2.2 + k * ((d - 4.4) / Math.max(1, nz - 1 || 1)), { r: 0.08 }));
  }
  for (const s of [-1, 1]) g.add(cyl(0.35, 0.4, 3.2, C.metal, w / 2 - 1.2, h, s * (d / 2 - 1.4), { seg: 12 }));
  // 屋顶的晶圆标志：12 英寸大、8 英寸小、6 英寸更小
  const r = wafer === 12 ? 2.1 : wafer === 8 ? 1.45 : 1.1;
  const disc = cyl(r, r, 0.12, C.wafer, w / 2 - r - 1.4, h + 0.05, -d / 2 + r + 0.9, { m: { metalness: 0.6, roughness: 0.25 }, seg: 40 });
  g.add(disc);
  g.add(cyl(r * 0.92, r * 0.92, 0.02, C.tanLight, w / 2 - r - 1.4, h + 0.17, -d / 2 + r + 0.9, { seg: 40, cast: false }));
  const t = textPlane(label, Math.min(w * 0.8, label.length * 1.05 + 1), 1.0, { bg: '#ffffff' });
  t.position.set(w * 0.12, h * 0.8, d / 2 + 0.02);
  g.add(t);
  return g;
}

export function build() {
  const group = new THREE.Group();
  const add = (o) => (group.add(o), o);
  // 内部十字路
  add(box(66, 0.05, 6, C.road, 0, 0.16, 0, { cast: false }));
  add(box(6, 0.05, 46, C.road, 0, 0.16, 0, { cast: false }));
  const plaza = cyl(5.2, 5.2, 0.08, C.tanPale, 0, 0.17, 0, { seg: 48, cast: false });
  add(plaza);
  // 中心广场：一片巨大的晶圆雕塑（展示一片晶圆上几百颗芯片）
  const sculpt = new THREE.Group();
  const w = cyl(2.6, 2.6, 0.14, C.wafer, 0, 0, 0, { m: { metalness: 0.65, roughness: 0.2 }, seg: 64 });
  sculpt.add(w);
  const grid = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.03, 0.34), mat(0xffffff), 200);
  let n = 0; const m4 = new THREE.Matrix4();
  const cGood = new THREE.Color(C.tan), cBad = new THREE.Color(C.red);
  for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) {
    const x = i * 0.38, z = k * 0.38, r = Math.hypot(x, z);
    if (r < 2.3) {
      m4.setPosition(x, 0.15, z); grid.setMatrixAt(n, m4);
      // 良率地图示意：边缘坏芯片（红格）多一些，中间少
      const bad = (r > 1.9 && (i * 7 + k * 3) % 3 === 0) || (i === 2 && k === -1);
      grid.setColorAt(n++, bad ? cBad : cGood);
    }
  }
  grid.count = n; sculpt.add(grid);
  sculpt.rotation.x = 0.6; sculpt.position.set(0, 2.2, 0);
  add(sculpt);
  add(cyl(0.25, 0.4, 1.9, C.tan, 0, 0.16, 0.6, { seg: 12 }));
  tagAll(sculpt, 'overview');

  // 六座厂房：外壳是能掀开的“盖子”，进站时升起，露出里面的产线和一个放大的器件模型
  const FABS = {}, anchors = {}, SIZE = {};
  const B = (opts, x, z, id) => {
    const b = new THREE.Group(); b.position.set(x, 0.16, z); add(b);
    const lid = fabBuilding({ ...opts, accent: lineColor(id) }); lid.userData.dynamic = true; b.add(lid);
    const inside = fabInside(id, opts); inside.g.visible = false; inside.g.userData.dynamic = true; b.add(inside.g);
    // 放大的器件模型：摆在后墙前面的展台上，和产线在同一个画面里
    const dev = device(id), s = opts.w > 15 ? 0.78 : opts.w > 10 ? 0.62 : 0.46, dx = opts.w * 0.24, ped = opts.w > 15 ? 1.7 : 1.5, dy = FLOOR + ped + 0.3 * s, dz = -opts.d / 2 + 0.4 + 2.8 * s;
    inside.g.add(box(9.2 * s, ped, 5.8 * s, C.white, dx, FLOOR, dz, { r: 0.05 }));
    dev.g.scale.setScalar(s); dev.g.position.set(dx, dy, dz); dev.g.visible = false; dev.g.userData.dynamic = true; b.add(dev.g);
    tagAll(b, id);
    const at = { lobby: [x - opts.w * 0.22, 2, z + opts.d / 2], subfab: [x, 0.9, z + opts.d / 2 - 0.9] };
    for (const [k, v] of Object.entries(inside.at)) at[k] = [x + v[0], v[1] + 0.16, z + v[2]];
    for (const [k, v] of Object.entries(dev.at)) at['dev.' + k] = [x + dx + v[0] * s, dy + 0.16 + v[1] * s, z + dz + v[2] * s];
    at.dev = [x + dx, dy + 0.16 + 2 * s, z + dz];
    anchors[id] = at; SIZE[id] = [x, z, opts.w, opts.d];
    FABS[id] = { lid, inside, dev: dev.g, dy, k: 0 };
    return lid;
  };
  const adv = B({ w: 24, d: 14, h: 6.5, wafer: 12, label: '先进逻辑 12英寸' }, -16.5, -12.5, 'adv');
  const mature = B({ w: 22, d: 14, h: 5.2, wafer: 12, label: '成熟逻辑 12英寸' }, 17, -12.5, 'mature');
  const dram = B({ w: 13, d: 12, h: 5.6, wafer: 12, label: 'DRAM' }, -23.5, 13, 'dram');
  const nand = B({ w: 13, d: 12, h: 6.2, wafer: 12, label: '3D NAND' }, -9, 13, 'nand');
  const special = B({ w: 13, d: 12, h: 4.2, wafer: 8, label: '特色工艺 8英寸' }, 10.5, 13, 'special');
  const compound = B({ w: 9, d: 10, h: 3.6, wafer: 6, label: 'SiC/GaN' }, 25, 13.5, 'compound');

  // 屋顶上的小记号（跟着屋顶一起升起）：EUV 光刻机、DRAM 一格格、NAND 一摞层
  const mark = (lid, id, m) => { tagAll(m, id); lid.add(m); };
  const euv = new THREE.Group();
  euv.add(box(4.2, 1.4, 2.2, C.white, 0, 0, 0, { r: 0.2 })); euv.add(box(4.25, 0.25, 2.25, C.red, 0, 0.9, 0, { cast: false }));
  euv.position.set(-4.5, 6.5, -1.5); mark(adv, 'adv', euv);
  for (let i = 0; i < 9; i++) mark(nand, 'nand', box(3.2, 0.16, 3.2, i % 2 ? C.tan : C.tanLight, -1.5, 6.2 + i * 0.2, -1.5, { cast: i === 8 }));
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) mark(dram, 'dram', box(0.6, 0.3, 0.6, (i + k) % 2 ? C.tan : C.die, -2 + i * 0.8, 5.6, -2 + k * 0.8));
  for (let i = 0; i < 3; i++) mark(mature, 'mature', cyl(0.8, 0.8, 1.6, 0x9a7f63, -5 + i * 2.2, 5.2, 0, { seg: 24 })); // 炉管
  for (let i = 0; i < 9; i++) mark(special, 'special', box(0.8, 0.3, 0.8, [0xb5442f, 0x5f9150, 0x4a78a8][(i + Math.floor(i / 3)) % 3], -2.5 + (i % 3) * 0.95, 4.2, -1.5 + Math.floor(i / 3) * 0.95)); // 滤镜
  mark(compound, 'compound', cyl(1, 1, 0.9, 0x8c6fa8, -1.2, 3.6, -1, { seg: 6 })); // 碳化硅晶锭
  // 厂务：变电站和纯水罐
  for (let i = 0; i < 3; i++) add(cyl(0.9, 0.9, 2.8, C.white, 16 + i * 2.2, 0.16, -4.3, { seg: 20 }));
  // 树
  for (const [x, z] of [[-30, -4], [-26, -4], [-30, 4], [-4.5, -20], [4.5, -20], [-4.5, 21], [4.5, 21], [30, 4.5], [30, -4.5], [-14, 4], [14, 4]]) add(tree(x, z, 1.1));

  const ov = get('overview'), stock = get('stocker'), litho = get('litho'), metro = get('metro'), loop = get('loop');
  const stations = [
    { id: 'overview', no: '00', name: '晶圆制造小区总览', tag: '先看全局', lead: ov.lead,
      rows: [['打个比方', (ov.blocks || [])[0]?.[1]], ['正式名称', (ov.blocks || [])[1]?.[1]],
        ['怎么逛', '小区按产品线分成六座晶圆厂：北边两座做逻辑芯片（先进、成熟），南边是存储（DRAM、3D NAND）、特色工艺和化合物半导体。厂房里面的机器在北边的设备园区，原料在南边的材料园区。'],
        ['投资人看什么', ov.investor]].filter((r) => r[1]),
      focus: [0, 0, 1], dist: 60, dir: [0, 0.95, 0.8] },
    { id: 'adv', no: '01', name: '先进逻辑晶圆厂', tag: '产品线 · 7nm 及以下', lead: '做手机 SoC、电脑 CPU、GPU 和 AI 芯片的地方，全是 12 英寸晶圆。屋顶掀开后，黄色地面那一格就是光刻区，先进工艺最花钱的地方。',
      rows: [...(litho.blocks || []).filter((b) => ['制程节点', '真实数据'].includes(b[0])),
        ['晶体管结构', '早年是平面晶体管；英特尔从 22nm、台积电从 16nm 起改用鳍式（FinFET），晶体管像竖起来的鱼鳍；三星从 3nm、台积电从 2nm 起换成环绕栅极（GAA），控制电流更精准。'],
        ['谁在做', '全球能量产最先进工艺的只有台积电、三星、英特尔几家。国内中芯国际在追赶，但先进光刻设备受出口管制限制。'],
        ['投资人看什么', litho.investor]].filter((r) => r[1]),
      focus: [-16.5, 4.2, -12.5], dist: 27, dir: [0.12, 0.5, 1] },
    { id: 'mature', no: '02', name: '成熟逻辑晶圆厂', tag: '产品线 · 28nm 及以上', lead: '大部分芯片其实不需要最先进的工艺：单片机、显示驱动、电源管理、图像传感器、物联网芯片，多在 28nm 及以上的成熟工艺生产。',
      rows: [['做什么', '单片机（MCU）、显示驱动、电源管理、射频、图像传感器等，用在家电、汽车、工业设备。'],
        ['谁在做', '台积电、联电、格芯、中芯国际、华虹、晶合集成等。'],
        ['特点', '设备多已折旧完，成本低、需求稳；但国内近年扩产多，要留意价格竞争。'],
        ['投资人看什么', '看产能利用率、平均售价走势和客户结构。成熟工艺比的是成本和稳定交付，不是工艺有多先进。']],
      focus: [17, 4.2, -12.5], dist: 26, dir: [0.12, 0.5, 1] },
    { id: 'dram', no: '03', name: 'DRAM 内存晶圆厂', tag: '产品线 · 存储', lead: 'DRAM 就是内存：电脑、手机运行程序时临时放数据的地方，断电就清空。',
      rows: [['怎么做', '每个存储单元由一个晶体管加一个电容组成，靠电容里有没有电荷记 0 和 1。工艺特点是要把电容做得又深又窄。'],
        ['HBM', 'AI 服务器里贴在 GPU 旁边的“高带宽内存”，是把多层 DRAM 芯片叠起来做成的，封测小区的 3D 堆叠展台有讲。'],
        ['谁在做', '三星、SK 海力士、美光三家占全球绝大部分；国内是长鑫存储。存储大厂一般自己设计、自己制造（IDM）。'],
        ['投资人看什么', '存储是典型的强周期行业：缺货时价格猛涨，过剩时大跌。看扩产节奏和价格周期所处位置。']],
      focus: [-23.5, 4, 13], dist: 20, dir: [0.12, 0.5, 1] },
    { id: 'nand', no: '04', name: '3D NAND 闪存晶圆厂', tag: '产品线 · 存储', lead: 'NAND 闪存是“仓库”：固态硬盘、手机存储都是它，断电数据也不丢。平面放不下了，就把存储单元一层层往上叠。',
      rows: [['怎么做', '平面做不下了就往上盖楼：把存储单元一层层竖着叠起来，所以叫 3D NAND。叠的层数是各家比拼的重点：SK 海力士 2024 年 11 月宣布量产 321 层产品（公司公告，经 TrendForce 转述）。'],
        ['工艺特点', '要在很厚的叠层里打又深又直的孔，刻蚀和薄膜沉积设备用得特别多。'],
        ['谁在做', '三星、SK 海力士、铠侠、美光、闪迪等；国内是长江存储。'],
        ['投资人看什么', '和 DRAM 一样周期性强；层数和单位成本决定竞争力。']],
      focus: [-9, 4, 13], dist: 20, dir: [0.12, 0.5, 1] },
    { id: 'special', no: '05', name: '特色工艺晶圆厂', tag: '产品线 · 8 英寸为主', lead: '功率、模拟、传感器这些芯片比的不是“线有多细”，而是耐高压、低噪声、能感光等特殊本领，所以叫特色工艺，很多用 8 英寸晶圆。',
      rows: [['打个比方', '普通工艺像标准户型，特色工艺像“定制房”：在常规工艺上加装耐高压、存数据、感光、收发无线电等“特殊房间”，满足不同芯片的特殊需要。下面按“房间”逐个看。'],
        ['BCD（电源管理用）', '一颗芯片上同时做出三种晶体管：管模拟信号的（Bipolar）、管计算的（CMOS）、管大电流的（DMOS），电源管理芯片多用它。代表厂：华虹、世界先进、高塔半导体，国内还有芯联集成。'],
        ['高压工艺（显示驱动用）', '让芯片能输出屏幕需要的较高电压，显示驱动芯片靠它。代表厂：世界先进、晶合集成（以显示驱动代工为主）。'],
        ['嵌入式存储（MCU 用）', '在芯片里“嵌”一小块断电不丢的存储（如嵌入式闪存），单片机 MCU 靠它存程序。代表厂：华虹是国内这块的主力，台积电等大厂也提供。'],
        ['CIS 图像传感器', '在硅片上做出能感光的像素，就是摄像头的“底片”。代表厂：华虹、高塔半导体、台积电；索尼、三星自己有厂。'],
        ['RF-SOI（射频用）', '把晶体管做在一层绝缘层上面的薄硅里，漏电少、信号互相干扰小，手机射频开关和前端模组多用它。代表厂：格芯、高塔半导体，华虹也有射频平台。'],
        ['MEMS', '在硅片上“雕”出会动的微小机械结构，做成麦克风、加速度计、陀螺仪、压力传感器。代表厂：芯联集成、赛微电子（专做 MEMS 代工）、世界先进新加坡厂；意法、博世自己有厂。'],
        ['硅光', '用硅片做“光的电路”，用光代替电来传数据，用在数据中心光模块和 AI 集群互联。代表厂：高塔半导体、格芯（Fotonix 平台），国内粤芯也在布局。'],
        ['功率器件', 'IGBT、MOSFET 这类“电力开关”要耐高压、过大电流，也在特色工艺厂生产。代表厂：华虹、芯联集成，以及华润微、士兰微这类自己有厂的公司。'],
        ...(stock.blocks || []).filter((b) => ['正式名称', '现状'].includes(b[0])).map(([k, v]) => [k === '正式名称' ? '晶圆尺寸' : '8 英寸还在用吗', v]),
        ['谁在做', '纯代工：海外有世界先进、高塔半导体、格芯，国内有华虹、晶合集成、芯联集成（原中芯集成）、粤芯等；另有英飞凌、意法、华润微、士兰微这类自己设计、自己造的 IDM。'],
        ['投资人看什么', stock.investor]].filter((r) => r[1]),
      focus: [10.5, 4, 13], dist: 20, dir: [0.12, 0.5, 1] },
    { id: 'compound', no: '06', name: '化合物半导体产线', tag: '产品线 · 碳化硅 / 氮化镓', lead: '不用硅，改用碳化硅（SiC）、氮化镓（GaN）这类“化合物”材料做芯片，更耐高压、高温，开关更快。晶圆小一些，主流是 6 英寸，正往 8 英寸走。',
      rows: [['用在哪', '碳化硅：电动车的主驱逆变器、充电桩、光伏逆变器。氮化镓：手机快充、5G 基站射频、数据中心电源。'],
        ['难点', '衬底（晶圆本身）难长、贵，是成本大头；良率爬坡慢。'],
        ['谁在做', '海外：Wolfspeed、英飞凌、意法、安森美、罗姆；国内：天岳先进、天科合达（衬底），三安光电、斯达半导等。'],
        ['投资人看什么', '看衬底自给能力、车规认证进度和电动车需求；扩产快的赛道要防价格战。']],
      focus: [25, 3.8, 13.5], dist: 18, dir: [0.12, 0.5, 1] },
    { id: 'yield', no: '07', name: '良率与生产周期', tag: '所有产线都看', lead: metro.lead,
      rows: [...(metro.blocks || []), ...(loop.blocks || []).filter((b) => b[0] !== '看屏幕左上角'), ['投资人看什么', metro.investor]].filter((r) => r[1]),
      focus: [0, 2, 0], dist: 16, dir: [0.4, 0.8, 1] },
  ];
  // 来源只列本页真正用到的：fab-data.js 里只用了台积电 3Q26 节点占比那条，另加本页新写内容的出处
  const sources = [
    ...SOURCES.filter(([k]) => k.includes('节点占比')),
    ['3D NAND 层数', 'SK 海力士宣布量产 321 层 NAND，TrendForce 转述（2024-11-21）'],
    ['特色工艺各厂平台', '高塔半导体官网工艺平台页；华虹无锡厂工艺平台（投资界，2023-07）；芯联集成业务（投资界，2024-03）；世界先进代工产品（数位时代）；格芯 Fotonix 与 RF-SOI 平台（格芯官网）'],
  ];
  for (const s of stations) s.at = anchors[s.id] || {};
  for (const s of stations) if (SIZE[s.id]) { const [x, z, w, d] = SIZE[s.id]; s.fit = { mid: [x, 3.2, z], half: [w / 2, 3.1, d / 2] }; } // 进厂时整座厂都要在画面里
  Object.assign(stations.find((s) => s.id === 'yield').at, { good: [0.4, 2.25, 0.36], bad: [1.9, 1.85, 0.94] });
  // 进哪座厂，哪座厂的屋顶升起；moving() 为真时主程序会刷新阴影
  let open = null, last = 0;
  const step = (F, k) => {
    F.k = k; const e = k * k * (3 - 2 * k);
    F.lid.position.y = e * 13; F.lid.visible = k < 0.97;
    F.inside.g.visible = k > 0.01; F.dev.visible = k > 0.75; F.dev.position.y = F.dy;
  };
  return {
    group, stations, sources,
    setActive(id) { open = FABS[id] ? id : null; },
    moving: () => Object.entries(FABS).some(([id, F]) => F.k !== (id === open ? 1 : 0)),
    update(t) {
      sculpt.rotation.y = 0;
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
      for (const [id, F] of Object.entries(FABS)) {
        const want = id === open ? 1 : 0;
        if (F.k !== want) step(F, want ? Math.min(1, F.k + dt * 1.1) : Math.max(0, F.k - dt * 1.8));
        if (F.k > 0) F.inside.update(t);
      }
    },
  };
}
