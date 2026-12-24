// 封装测试小区（重做）：北边一条传统封装产线（逐台机器），南边五座先进封装展台（倒装、晶圆级、2.5D、3D/HBM、SiP）
// 讲解沿用 districts/packaging/data/stations.js 的文字；新增的倒装、晶圆级封装、SiP 只写公认事实，不写没核实的数字。
// 页面上出现的数字都在下面 SOURCES 里有出处。
import * as THREE from 'three';
import '../../districts/packaging/data/stations.js';
import { C, box, cyl, mat, textPlane, tagAll, tree, person } from './kit.js';

export const info = {
  id: 'packaging', tier: '下游', name: '封装测试小区', tagline: '出厂前的最后一站',
  plot: { x: 82, z: 0, w: 66, d: 46 },
  gaps: [{ side: 'w', at: 0, w: 8 }, { side: 'e', at: 0, w: 8 }],
  oldPage: '../districts/packaging/',
};

const SOURCES = [
  '证券之星：长电科技：低毛利困境待解，加码先进封装隐忧尚存（2026-07-12，2025 年主营业务毛利率 13.95%）',
  '日月光投控：2025 年第四季及全年未经审计合并财务结果（2026-02-05，2025 年合并毛利率 17.7%）',
  'TrendForce：台积电 CoWoS 供需缺口有望在 2026 年底收窄，转引台湾《经济日报》（2026-06-15）',
  'TrendForce：业界考虑把 HBM 厚度标准放宽到 825～900 微米（2026-03-06，HBM3E 为止标准 720 微米）',
  'EE Times Japan：SK 海力士“业界首家”量产 12 层 HBM3E，与 8 层产品同厚、容量增 50%（2024-09-27）',
  '台积电 3DFabric 官网：CoWoS-S / CoWoS-R / CoWoS-L 技术介绍（2026-12 查阅）',
  '台积电官网：HPC 晶圆级系统整合（SoIC）介绍（2026-12 查阅）',
  'AnandTech：TSMC’s 3D Stacked SoIC Packaging Making Quick Progress（2024-05-31）',
  'IT之家：长电科技 XDFOI Chiplet 高密度多维异构集成系列工艺实现稳定量产（2023-01-05）',
  '证券之星：通富微电在投资者互动平台介绍 VISIONS 平台（2026-09-12）',
  '迪思科（DISCO）官网：DAD3351 划片机规格（主轴最高 60,000 转/分钟，2026-12 查阅）',
  '维基百科：Wafer backgrinding（晶圆背面研磨）词条（晶圆约 750 微米，常见减薄到 50～75 微米，2026-12 查阅）',
];

const EXTRA = {
  fc: {
    name: '倒装封装（FC）', sub: '把芯片翻过来，用一排小凸点“按”在基板上',
    oneLine: '芯片正面朝下，用一大片微小的焊料凸点直接接到封装基板上，取代一根根引线。',
    analogy: '打线像用电线把台灯接到插座；倒装像把插头直接插进插座，路更短、接口更多。',
    points: ['展台上芯片悬在基板上方，就是为了让你看清下面那排小凸点（Bump）。', '凸点在晶圆阶段就做好（凸块工艺），再切割、翻转、贴到基板上，最后在缝隙里灌“底部填充胶”加固。', '电脑 CPU、显卡、手机处理器大多用倒装，常见形式叫 FC-BGA、FC-CSP。'],
    money: '倒装离不开高端封装基板（ABF 载板），基板是这类封装里最贵的材料之一。',
    gear: '凸块（电镀、植球）设备、倒装贴片机、回流焊炉、底部填充胶、ABF 载板',
    players: '封测：日月光、安靠、长电科技、通富微电、华天科技；载板：揖斐电、欣兴、深南电路、兴森科技',
  },
  wlp: {
    name: '晶圆级封装（WLP / 扇出）', sub: '不先切开，整片晶圆一起封装',
    oneLine: '传统做法是先切成小块再一颗颗封装；晶圆级封装是在整片晶圆上一次把所有芯片的“外包装”做好，再切开。',
    analogy: '像整板饼干先统一刷好糖霜再掰开，比一块块单独刷快得多。',
    points: ['做出来的芯片几乎和裸芯片一样大，手机里大量的小芯片用它（叫 WLCSP）。', '扇出型（Fan-out）把引线“扇”到芯片外面更大的面积上，能接更多脚；苹果手机处理器用的 InFO 就是一种扇出封装。', '核心工艺是重布线层（RDL）：在芯片表面再“印”几层细铜线，把接点重新排位置。'],
    money: '晶圆级封装要用到光刻、电镀等类似晶圆厂的设备，晶圆厂和封测厂在这里交叉竞争。',
    gear: '光刻机（封装用）、电镀设备、植球机、塑封料',
    players: '台积电（InFO）、日月光、安靠、长电科技、华天科技、晶方科技',
  },
  sip: {
    name: '系统级封装（SiP）', sub: '把一整套小电路装进一个封装',
    oneLine: '把处理器、内存、射频、电容电感等好几种芯片和元件，一起装进一个封装，做成一个“迷你系统”。',
    analogy: '不是一个零件，而是一个装好的“小模块”，像把一整块小电路板压缩进指甲盖大小。',
    points: ['智能手表、无线耳机、手机射频前端模组大量使用 SiP，省空间。', '展台上那块金属罩叫屏蔽罩，挡住无线信号的互相干扰。', '难点是把各家不同的芯片放在一起还要都良好，测试也更复杂。'],
    money: 'SiP 把封测厂从“加工一颗芯片”推向“做一个模组”，附加值更高；苹果供应链是最大客户之一。',
    gear: '贴片机（SMT）、塑封、屏蔽溅射、系统级测试',
    players: '日月光（含环旭电子）、安靠、长电科技、立讯精密',
  },
};

// 传统产线上每台机器的样子
function machine(kind) {
  const g = new THREE.Group();
  const body = (w, h, d, x = 0, z = 0) => g.add(box(w, h, d, C.white, x, 0, z, { r: 0.1 }));
  const band = (w, d, y, x = 0, z = 0) => g.add(box(w + 0.04, 0.12, d + 0.04, C.tan, x, y, z, { cast: false }));
  const screen = (x, y, z) => { const s = box(0.7, 0.45, 0.05, 0x2f3338, x, y, z, { cast: false }); s.rotation.x = -0.2; g.add(s); };
  const waferAt = (x, y, z, r = 0.75) => g.add(cyl(r, r, 0.05, C.wafer, x, y, z, { m: { metalness: 0.6, roughness: 0.25 }, seg: 32 }));
  const anim = {};
  if (kind === 'prober') {
    body(3.2, 1.1, 2.2); band(3.2, 2.2, 1.1); waferAt(-0.4, 1.22, 0.1);
    g.add(box(2.2, 0.5, 0.6, C.white, -0.4, 1.9, -0.8, { r: 0.08 }));
    const card = cyl(0.9, 0.9, 0.1, C.tan, -0.4, 1.7, 0.1, { seg: 32 }); g.add(card);
    g.add(box(0.12, 0.5, 0.12, C.steel, -0.4, 1.8, 0.1));
    g.add(box(1, 1.8, 1.8, C.wallDark, 1.6, 0, 0, { r: 0.08 })); screen(1.0, 1.4, 1.0);
    anim.head = card;
  } else if (kind === 'grinder') {
    body(3, 1.1, 2.2); band(3, 2.2, 1.1); waferAt(-0.3, 1.22, 0.2, 0.8);
    const wheel = cyl(0.55, 0.55, 0.25, C.steel, -0.3, 1.32, 0.2, { seg: 24 }); g.add(wheel);
    g.add(box(0.4, 1.4, 0.4, C.white, -0.3, 1.5, -0.7, { r: 0.06 }));
    g.add(box(1.2, 0.3, 0.4, C.white, -0.3, 2.6, -0.4, { r: 0.06 }));
    screen(1.0, 1.4, 1.1); anim.spin = wheel;
  } else if (kind === 'dicer') {
    body(3, 1.1, 2.2); band(3, 2.2, 1.1);
    g.add(cyl(0.95, 0.95, 0.04, C.tanLight, -0.3, 1.12, 0.2, { seg: 32 })); waferAt(-0.3, 1.16, 0.2, 0.75);
    for (let i = -3; i <= 3; i++) { g.add(box(1.4, 0.012, 0.02, 0x6b7076, -0.3, 1.215, 0.2 + i * 0.2, { cast: false })); g.add(box(0.02, 0.012, 1.4, 0x6b7076, -0.3 + i * 0.2, 1.215, 0.2, { cast: false })); }
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 24), mat(C.steel, { metalness: 0.7, roughness: 0.3 }));
    blade.rotation.x = Math.PI / 2; blade.position.set(-0.3, 1.55, 0.2); g.add(blade);
    g.add(box(1.6, 0.3, 0.4, C.white, -0.3, 1.9, 0.2, { r: 0.06 }));
    screen(1.0, 1.4, 1.1); anim.blade = blade;
  } else if (kind === 'attacher') {
    body(3.2, 1.1, 2.2); band(3.2, 2.2, 1.1);
    g.add(box(2.6, 0.06, 0.7, C.substrate, 0, 1.12, 0.3, { cast: false }));
    for (let i = 0; i < 5; i++) g.add(box(0.32, 0.07, 0.32, C.die, -1 + i * 0.5, 1.18, 0.3));
    g.add(box(0.12, 1.3, 0.12, C.steel, -1.4, 1.1, -0.6)); g.add(box(0.12, 1.3, 0.12, C.steel, 1.4, 1.1, -0.6));
    g.add(box(3, 0.18, 0.25, C.white, 0, 2.3, -0.6, { r: 0.04 }));
    const head = box(0.3, 0.6, 0.3, C.tan, 0, 1.7, -0.2); g.add(head);
    screen(1.2, 1.4, 1.1); anim.slide = head;
  } else if (kind === 'bonder') {
    body(3, 1.1, 2.2); band(3, 2.2, 1.1);
    g.add(box(2.4, 0.05, 0.8, C.copper, 0, 1.12, 0.3, { cast: false, m: { metalness: 0.5, roughness: 0.4 } }));
    g.add(box(0.5, 0.08, 0.5, C.die, 0, 1.17, 0.3));
    // 金线：芯片边缘到引脚的一根根小弧线
    for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) {
      const a = new THREE.Vector3(i * 0.06, 1.25, 0.3 + s * 0.22), b = new THREE.Vector3(i * 0.12, 1.17, 0.3 + s * 0.42);
      const mid = a.clone().lerp(b, 0.5); mid.y += 0.18;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.008, 4), mat(C.gold, { metalness: 0.8, roughness: 0.3 })));
    }
    const head = new THREE.Group();
    head.add(box(0.5, 0.8, 0.5, C.white, 0, 0, 0, { r: 0.06 })); head.add(box(0.06, 0.4, 0.06, C.steel, 0, -0.4, 0));
    head.position.set(0, 1.75, 0.3); g.add(head);
    g.add(box(0.5, 1.4, 0.5, C.white, 0, 1.1, -0.6, { r: 0.06 }));
    screen(1.0, 1.4, 1.1); anim.bob = head;
  } else if (kind === 'molder') {
    body(3.2, 1.0, 2.2); band(3.2, 2.2, 1.0);
    for (const x of [-1.2, 1.2]) for (const z of [-0.7, 0.7]) g.add(cyl(0.1, 0.1, 1.6, C.steel, x, 1.0, z, { seg: 10 }));
    g.add(box(2.8, 0.35, 1.8, C.wallDark, 0, 1.05, 0, { r: 0.05 }));
    const top = box(2.8, 0.4, 1.8, C.wallDark, 0, 1.9, 0, { r: 0.05 }); g.add(top);
    g.add(box(2.4, 0.08, 0.6, C.mold, 0, 1.4, 0, { cast: false }));
    g.add(box(3.2, 0.3, 2.2, C.white, 0, 2.6, 0, { r: 0.08 })); band(3.2, 2.2, 2.9);
    anim.press = top;
  } else if (kind === 'tester') {
    g.add(box(1.4, 2.6, 1.6, C.wallDark, -1.1, 0, 0, { r: 0.08 }));
    for (let i = 0; i < 5; i++) g.add(box(1.2, 0.08, 0.02, C.tan, -1.1, 0.5 + i * 0.4, 0.81, { cast: false }));
    body(2.2, 1.2, 2, 0.8); band(2.2, 2, 1.2, 0.8);
    for (let i = 0; i < 4; i++) g.add(box(0.36, 0.1, 0.36, C.mold, 0.2 + (i % 2) * 0.5, 1.25, -0.3 + Math.floor(i / 2) * 0.5));
    g.add(box(0.8, 0.6, 0.8, C.white, 1.3, 1.2, 0.3, { r: 0.06 }));
    screen(0.6, 1.5, 1.05);
  } else if (kind === 'shipping') {
    g.add(box(5, 3.2, 4, C.white, 0, 0, 0, { r: 0.12 }));
    g.add(box(5.04, 0.3, 4.04, C.tan, 0, 3.2, 0, { cast: false }));
    g.add(box(2.2, 2.2, 0.05, C.wallDark, -1, 0, 2.02, { cast: false }));
    // 卷盘、托盘和一辆货车
    for (let i = 0; i < 3; i++) { const r = cyl(0.45, 0.45, 0.1, C.mold, 1.2, 0.1 + i * 0.12, 2.8, { seg: 24 }); g.add(r); }
    const truck = new THREE.Group();
    truck.add(box(2.6, 1.6, 1.4, C.white, -0.4, 0.3, 0, { r: 0.08 }));
    truck.add(box(1, 1.2, 1.4, C.tan, 1.4, 0.3, 0, { r: 0.1 }));
    for (const x of [-1.3, 0.4, 1.4]) for (const z of [-0.7, 0.7]) { const w = cyl(0.3, 0.3, 0.2, C.dark, x, 0, z, { seg: 14 }); w.rotation.x = Math.PI / 2; w.position.y = 0.3; truck.add(w); }
    truck.position.set(0.5, 0, 5.2); g.add(truck);
    anim.truck = truck;
  }
  return { g, anim };
}

// 先进封装展台上的放大模型
function hero(kind) {
  const g = new THREE.Group();
  const balls = (w, d, step, y, r, color = C.metal, parent = g) => {
    const nx = Math.floor(w / step), nz = Math.floor(d / step);
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), mat(color, { metalness: 0.7, roughness: 0.3 }), nx * nz);
    const m4 = new THREE.Matrix4(); let n = 0;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { m4.setPosition(-w / 2 + step / 2 + i * step, y, -d / 2 + step / 2 + k * step); im.setMatrixAt(n++, m4); }
    im.castShadow = true; parent.add(im); return im;
  };
  if (kind === 'fc') {
    balls(4.4, 4.4, 0.45, 0.16, 0.13);
    g.add(box(4.6, 0.3, 4.6, C.substrate, 0, 0.3, 0, { r: 0.04 }));
    g.add(box(2.4, 0.06, 2.4, C.tanLight, 0, 0.6, 0, { cast: false }));
    const die = new THREE.Group();
    balls(2.2, 2.2, 0.22, 0.0, 0.07, C.metal, die);
    die.add(box(2.4, 0.4, 2.4, C.silicon, 0, 0.07, 0, { r: 0.03 }));
    die.position.y = 1.25; g.add(die);
    return { g, float: die, baseY: 1.25 };
  }
  if (kind === 'wlp') {
    const w = cyl(2.8, 2.8, 0.12, C.wafer, 0, 0.3, 0, { m: { metalness: 0.6, roughness: 0.25 }, seg: 64 }); g.add(w);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), mat(C.die), 120);
    const m4 = new THREE.Matrix4(); let n = 0;
    for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) { const x = i * 0.5, z = k * 0.5; if (Math.hypot(x, z) < 2.5 && n < 120) { m4.setPosition(x, 0.45, z); im.setMatrixAt(n++, m4); } }
    im.count = n; g.add(im);
    // 一颗放大拎出来：芯片 + 扇出的铜线 + 焊球
    const one = new THREE.Group();
    one.add(box(1.0, 0.2, 1.0, C.silicon, 0, 0, 0));
    one.add(box(2.0, 0.08, 2.0, C.tanLight, 0, 0.2, 0, { cast: false }));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const l = box(0.9, 0.02, 0.06, C.copper, Math.cos(a) * 0.55, 0.29, Math.sin(a) * 0.55, { cast: false }); l.rotation.y = -a; one.add(l); }
    balls(1.8, 1.8, 0.36, 0.38, 0.09, C.metal, one);
    one.position.set(1.4, 2.0, 1.2); g.add(one);
    return { g, float: one, baseY: 2.0 };
  }
  if (kind === 'cowos') {
    g.add(box(5.6, 0.3, 4.6, C.substrate, 0, 0.15, 0, { r: 0.04 }));
    const up = new THREE.Group();
    up.add(box(4.6, 0.16, 3.4, C.wafer, 0, 0, 0, { m: { metalness: 0.4, roughness: 0.35 } }));
    up.add(box(1.9, 0.45, 2.6, C.silicon, 0, 0.16, 0, { r: 0.03 }));
    up.add(box(1.5, 0.02, 2.2, C.tan, 0, 0.62, 0, { cast: false }));
    for (const x of [-1.55, 1.55]) for (const z of [-0.95, 0, 0.95]) for (let i = 0; i < 8; i++) up.add(box(0.75, 0.055, 0.8, i % 2 ? C.tanLight : C.silicon, x, 0.16 + i * 0.058, z, { cast: i === 7 }));
    up.position.y = 0.95; g.add(up);
    return { g, float: up, baseY: 0.95 };
  }
  if (kind === 'hbm') {
    g.add(box(3.6, 0.3, 3.0, C.substrate, 0, 0.15, 0, { r: 0.04 }));
    g.add(box(3.0, 0.3, 2.5, C.silicon, 0, 0.45, 0));
    const stack = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      stack.add(box(2.4, 0.14, 2.0, i % 2 ? C.silicon : C.wafer, 0, i * 0.24, 0, { cast: i === 11 }));
      stack.add(box(2.36, 0.1, 1.96, C.tanLight, 0, i * 0.24 + 0.14, 0, { cast: false }));
    }
    for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) stack.add(cyl(0.04, 0.04, 12 * 0.24, C.copper, x, 0, 1.02, { seg: 8, cast: false, m: { metalness: 0.7, roughness: 0.3 } }));
    stack.position.y = 0.75; g.add(stack);
    const top = box(2.4, 0.14, 2.0, C.wafer, 0, 0, 0); top.position.y = 4.4; g.add(top);
    for (let i = -3; i <= 3; i++) for (let k = -2; k <= 2; k++) g.add(cyl(0.06, 0.06, 0.04, C.copper, i * 0.3, 4.36, k * 0.3, { seg: 8, cast: false }));
    return { g, float: top, baseY: 4.4 };
  }
  if (kind === 'sip') {
    g.add(box(5, 0.22, 4, C.substrate, 0, 0.2, 0, { r: 0.04 }));
    const parts = [[1.4, 0.3, 1.4, C.silicon, -1.2, -0.6], [1.0, 0.25, 0.8, C.wafer, 0.6, -0.9], [0.8, 0.2, 0.8, C.mold, 1.6, 0.6], [0.5, 0.3, 0.3, C.tan, 0.1, 0.8], [0.5, 0.3, 0.3, C.tan, 0.7, 0.8], [0.3, 0.2, 0.2, C.metal, -0.4, 1.2], [0.3, 0.2, 0.2, C.metal, -0.8, 1.2], [1.2, 0.08, 0.3, C.copper, -1.3, 1.4]];
    for (const [w, h, d, c, x, z] of parts) g.add(box(w, h, d, c, x, 0.42, z));
    const shield = box(2.6, 0.6, 2.0, C.metal, 1.0, 0, 0, { m: { metalness: 0.7, roughness: 0.35, transparent: true, opacity: 0.55 } });
    shield.position.set(-1.0, 2.0, 0.2);
    g.add(shield);
    return { g, float: shield, baseY: 2.0 };
  }
  return { g };
}

export function build() {
  const group = new THREE.Group();
  const add = (o) => (group.add(o), o);
  const S = Object.fromEntries((window.PACKAGING_STATIONS || []).map((s) => [s.id, s]));
  Object.assign(S, EXTRA);
  const anims = [];
  // 主路
  add(box(66, 0.05, 6, C.road, 0, 0.16, 0, { cast: false }));

  // 北边：传统封装产线（无顶棚的车间，方便从上往下看）
  const hall = new THREE.Group(); hall.position.set(-4, 0.16, -12.5); add(hall);
  hall.add(box(52, 0.08, 13, C.walk, 0, 0, 0, { cast: false }));
  for (const [x, z, w, d] of [[0, -6.5, 52, 0.25], [-26, 0, 0.25, 13], [26, 0, 0.25, 13]]) hall.add(box(w, 1.6, d, C.wall, x, 0, z, { r: 0.05 }));
  for (const x of [-26, -13, 0, 13, 26]) hall.add(box(0.5, 3.2, 0.5, C.white, x, 0, -6.5, { r: 0.06 }));
  hall.add(box(52.4, 0.25, 0.6, C.tan, 0, 3.2, -6.5, { cast: false }));
  hall.add(box(52, 0.5, 0.06, C.glass, 0, 0.9, 6.5, { cast: false, m: { transparent: true, opacity: 0.5, roughness: 0.1 } }));
  // 传送带
  hall.add(box(48, 0.5, 0.7, C.wallDark, 0, 0, 2.8, { r: 0.05 }));
  hall.add(box(48, 0.04, 0.6, C.tanLight, 0, 0.5, 2.8, { cast: false }));
  const trays = [];
  for (let i = 0; i < 10; i++) { const t = box(0.6, 0.08, 0.45, C.tan, 0, 0.54, 2.8); hall.add(t); trays.push(t); }
  const sign = textPlane('传统封装产线：晶圆进 → 芯片出', 16, 1.2, { bg: '#ffffff', color: '#8a7354' });
  sign.position.set(0, 2.3, -6.35); hall.add(sign);
  const lineIds = [['incoming', 'prober'], ['thinning', 'grinder'], ['dicing', 'dicer'], ['attach', 'attacher'], ['bonding', 'bonder'], ['molding', 'molder'], ['final-test', 'tester']];
  const P = {}, BASE = {};
  lineIds.forEach(([id, kind], i) => {
    const x = -21 + i * 7;
    const { g, anim } = machine(kind);
    g.position.set(x, 0.08, -1.2);
    tagAll(g, id); hall.add(g); anims.push(anim);
    const n = textPlane(String(i + 1).padStart(2, '0') + ' ' + S[id].name.replace('来料晶圆 · ', '').replace(' 成品测试', ''), 5, 0.75, { color: '#313131', size: 0.55 });
    n.rotation.x = -Math.PI / 2; n.position.set(x, 0.1, 4.6); hall.add(n);
    P[id] = [x - 4, 1.4, -13.7]; BASE[id] = [x - 4, 0.24, -13.7];
    if (i % 2 === 0) hall.add(person(x + 2.7, 0.6, 1, 2.6, 0.08));
  });
  // 出货楼（东北角）
  const ship = machine('shipping'); ship.g.position.set(28, 0.16, -13); tagAll(ship.g, 'shipping'); add(ship.g); anims.push(ship.anim);
  P.shipping = [28, 1.6, -11]; BASE.shipping = [28, 0.16, -13];

  // 南边：先进封装展区，一座展台一种产品线
  const adv = [['fc', '倒装 FC'], ['wlp', '晶圆级 / 扇出'], ['cowos', '2.5D · CoWoS'], ['hbm', '3D 堆叠 · HBM'], ['sip', '系统级 SiP']];
  const floats = [];
  adv.forEach(([id, label], i) => {
    const x = -24 + i * 12, z = 13.5;
    const st = new THREE.Group(); st.position.set(x, 0.16, z); add(st);
    st.add(box(10.4, 0.12, 12, C.tanPale, 0, 0, 0, { cast: false, r: 0.05 }));
    st.add(box(10.4, 2.6, 0.4, C.white, 0, 0, 5.6, { r: 0.08 }));
    st.add(box(10.44, 0.22, 0.44, C.tan, 0, 2.6, 5.6, { cast: false }));
    const t = textPlane(label, 7, 1.1, { bg: '#ffffff' });
    t.position.set(0, 1.7, 5.38); t.rotation.y = Math.PI; st.add(t);
    st.add(cyl(3.6, 3.8, 0.5, C.white, 0, 0.12, 0, { seg: 48 }));
    st.add(cyl(3.62, 3.62, 0.06, C.tan, 0, 0.62, 0, { seg: 48, cast: false }));
    const h = hero(id); h.g.position.y = 0.68; st.add(h.g);
    if (h.float) floats.push(h);
    tagAll(st, id);
    P[id] = [x, 2.2, z]; BASE[id] = [x, 0.84, z];
  });
  const advSign = textPlane('先进封装展区：一座展台一种产品线', 18, 1.3, { color: '#8a7354', size: 0.55 });
  advSign.rotation.x = -Math.PI / 2; advSign.position.set(0, 0.22, 5.4); add(advSign);
  for (const [x, z] of [[-31, -4], [31, 4], [-31, 4], [20, -4]]) add(tree(x, z, 1.1));

  const rowsOf = (s) => [
    ['打个比方', s.analogy], ['要点', (s.points || []).filter((p) => !p.includes('待核实')).join(' ')],
    ['投资视角', s.money], ['主要设备和材料', s.gear], ['代表公司', s.players],
    ...(s.extra || []),
  ].filter((r) => r && r[1]);
  const order = ['incoming', 'thinning', 'dicing', 'attach', 'bonding', 'molding', 'final-test', 'fc', 'wlp', 'cowos', 'hbm', 'sip', 'shipping'];
  const stations = [{
    id: 'overview', no: '00', name: '封测小区总览', tag: '先看全局',
    lead: '晶圆厂交来的是一整片晶圆。封测要把它切成一颗颗芯片，装上“外壳”和引脚，再逐颗测试，合格的才出厂。',
    rows: [['怎么逛', '北边是一条传统封装产线，按顺序走 7 台机器：测试、减薄、切割、贴片、键合、塑封、成品测试。南边是先进封装展区，五座展台各讲一种产品线：倒装、晶圆级、2.5D、3D 堆叠、系统级封装。东北角是出货楼。'],
      ['传统和先进的区别', '传统封装用细线把芯片“缝”到底座上，便宜成熟；先进封装把芯片之间的连线做得更多、更短，AI 芯片离不开它。'],
      ['投资人看什么', '封测代工（OSAT）像来料加工的“代工厂”，赚加工费，重资产，毛利率大多在一到两成（如长电科技 2025 年主营业务毛利率约 14%，证券之星 2026-07-12；日月光 2025 年合并毛利率 17.7%，日月光财报 2026-02-05）；先进封装是增长最快、最值钱的部分，晶圆厂和封测厂都在抢。'],
      ['常见封装形式', '传统封装按“腿”怎么长分几种，从老到新：DIP 腿插进板子的孔；SOP 腿在两边、贴在板面上焊；QFN 不长腿，底下一圈焊盘；BGA 底部一整片小锡球；CSP 外壳和芯片差不多大。到第 06 站“塑封”细看。']],
    focus: [0, 0, 1], dist: 60, dir: [0, 0.95, 0.8],
  }];
  order.forEach((id, i) => {
    const s = S[id]; if (!s) return;
    const p = P[id];
    const isAdv = ['fc', 'wlp', 'cowos', 'hbm', 'sip'].includes(id);
    stations.push({
      id, no: String(i + 1).padStart(2, '0'), name: s.name, tag: isAdv ? '先进封装 · 产品线' : id === 'shipping' ? '出厂' : '传统封装产线',
      lead: s.oneLine, rows: rowsOf(s),
      base: BASE[id], focus: p, dist: isAdv ? 14 : id === 'shipping' ? 16 : 10, dir: isAdv ? [0.3, 0.6, -1] : [0.2, 0.75, 1],
    });
  });
  function update(t) {
    trays.forEach((tr, i) => { tr.position.x = -23.5 + ((t * 1.6 + i * 4.8) % 48); });
    for (const a of anims) {
      if (a.spin) a.spin.rotation.y = t * 6;
      if (a.blade) a.blade.rotation.y = t * 10;
      if (a.bob) a.bob.position.y = 1.75 + Math.abs(Math.sin(t * 5)) * 0.18;
      if (a.slide) a.slide.position.x = Math.sin(t * 1.4) * 1.1;
      if (a.press) a.press.position.y = 1.9 + 0.2 + Math.sin(t * 1.2) * 0.15;
      if (a.head) a.head.position.y = 1.65 + Math.abs(Math.sin(t * 1.5)) * 0.15;
      if (a.truck) a.truck.position.x = 0.5 + Math.sin(t * 0.4) * 2.5;
    }
    for (const f of floats) f.float.position.y = f.baseY + Math.sin(t * 1.3) * 0.12;
  }
  return { group, stations, sources: SOURCES, update };
}
