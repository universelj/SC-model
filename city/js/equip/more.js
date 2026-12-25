// 设备园区后加的三个展位：炉管和退火、电镀铜、零部件陈列台
import * as THREE from 'three';
import { M, rbox, box, cyl, tube, screen, lightTower, vents, doorPanel, tag, nameplate, loadFront } from './base.js';

const V3 = (...a) => new THREE.Vector3(...a);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, ...o });
const COPPER = std(0xc07a4a, { roughness: 0.3, metalness: 0.75 });
const QUARTZ = new THREE.MeshPhysicalMaterial({ color: 0xdcebf0, roughness: 0.05, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });
const BRICK = std(0xe9dfcc, { roughness: 0.95, side: THREE.DoubleSide });
const LIQ = new THREE.MeshPhysicalMaterial({ color: 0x3f86b8, roughness: 0.08, transparent: true, opacity: 0.78 });
const CERAMIC = std(0xf4efe4, { roughness: 0.35 });
// 只留后半圈的圆筒：正面敞开，看得见里面
const halfTube = (r, h, mat, y, open = 1.9) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true, open / 2, Math.PI * 2 - open), mat); m.position.y = y; return m; };

/* ---------- 炉管和退火 ---------- */
export function buildFurnace() {
  const g = new THREE.Group(); tag(g, { machineId: 'furnace' });
  const FX = -0.9; // 炉管中心
  // 底部装卸区：玻璃门里能看到炉门和升降架
  g.add(rbox(2.5, 0.3, 2.3, M.body, FX, 0.15, -0.6, 0.05));
  for (const [x, z] of [[-1.18, 0.5], [1.18, 0.5], [-1.18, -1.7], [1.18, -1.7]]) g.add(rbox(0.12, 3.9, 0.12, M.panel, FX + x, 2.1, z, 0.02));
  g.add(rbox(2.5, 3.8, 0.08, M.body, FX, 2.1, -1.74, 0.03));
  g.add(rbox(2.5, 0.12, 2.3, M.body, FX, 1.62, -0.6, 0.03));
  g.add(rbox(2.56, 0.26, 2.36, M.body, FX, 4.1, -0.6, 0.05)); g.add(box(2.58, 0.06, 2.38, M.tan, FX, 3.94, -0.6));
  g.add(box(2.28, 1.24, 0.02, M.glass, FX, 0.96, 0.52));
  g.add(cyl(0.5, 0.5, 0.09, M.steel, 40, FX, 1.5, -0.6)); g.add(cyl(0.07, 0.07, 1.15, M.chrome, 16, FX - 0.85, 0.9, -0.9)); g.add(rbox(0.9, 0.08, 0.2, M.steel, FX - 0.45, 1.42, -0.8, 0.02));
  // 保温砖和加热丝：剖开正面
  const heater = new THREE.Group(); tag(heater, { partId: 'heater' }); heater.position.set(FX, 0, -0.6);
  heater.add(halfTube(0.92, 2.1, BRICK, 2.78)); heater.add(halfTube(0.98, 2.14, M.steel, 2.78));
  const coil = std(0xf08a3c, { emissive: 0xe8641e, emissiveIntensity: 0.8, roughness: 0.6 });
  for (let i = 0; i < 15; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.026, 8, 48, Math.PI * 2 - 1.9), coil); t.rotation.set(Math.PI / 2, 0, -Math.PI / 2 + 0.95 + Math.PI); t.position.y = 1.86 + i * 0.13 + Math.floor(i / 5) * 0.05; heater.add(t); }
  g.add(heater);
  // 石英管：带圆顶的透明罩
  const quartz = new THREE.Group(); tag(quartz, { partId: 'quartz' }); quartz.position.set(FX, 0, -0.6);
  quartz.add(cyl(0.6, 0.6, 1.7, QUARTZ, 48, 0, 2.55, 0)); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.6, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), QUARTZ); dome.scale.y = 0.6; dome.position.y = 3.4; quartz.add(dome);
  quartz.add(cyl(0.68, 0.68, 0.06, M.steel, 48, 0, 1.7, 0)); quartz.add(tube([[0.5, 1.72, 0.2], [0.52, 2.4, 0.2], [0.5, 3.3, 0.18]], 0.022, QUARTZ));
  g.add(quartz);
  // 石英舟：四根立柱，一层层插着晶圆
  const boat = new THREE.Group(); tag(boat, { partId: 'boat' }); boat.position.set(FX, 0, -0.6);
  boat.add(cyl(0.44, 0.44, 0.05, CERAMIC, 40, 0, 1.92, 0), cyl(0.44, 0.44, 0.05, CERAMIC, 40, 0, 3.3, 0), cyl(0.36, 0.36, 0.2, CERAMIC, 40, 0, 1.79, 0));
  for (let i = 0; i < 4; i++) { const a = 0.5 + (i * (Math.PI * 2 - 1)) / 3 + Math.PI / 2; boat.add(cyl(0.025, 0.025, 1.4, CERAMIC, 8, Math.cos(a) * 0.43, 2.61, Math.sin(a) * 0.43)); }
  for (let i = 0; i < 21; i++) boat.add(cyl(0.4, 0.4, 0.014, M.silicon, 40, 0, 1.98 + i * 0.063, 0));
  g.add(boat);
  // 顶上的气体管路和排气
  g.add(tube([[FX + 1.0, 4.2, -1.4], [FX + 1.0, 4.6, -1.4], [FX + 0.3, 4.62, -1.4]], 0.06, M.chrome)); g.add(cyl(0.14, 0.14, 0.7, M.steel, 20, FX - 0.7, 4.5, -1.2));
  const tw = lightTower(0.4); tw.position.set(FX + 1.1, 4.2, 0.3); g.add(tw);
  const np = nameplate('立式炉管', 0.62, 0.15); np.position.set(FX - 0.7, 1.62, 0.56); g.add(np);
  // 装载口
  const front = loadFront(2, 1.5, 'furnLoad'); front.position.set(-3.05, 0, -0.2); g.add(front);
  g.add(rbox(1.5, 2.5, 1.2, M.body, -3.05, 1.25, -1.3, 0.05)); g.add(box(1.52, 0.06, 1.22, M.tan, -3.05, 2.3, -1.3));
  // 快速退火：灯头掀起来，看得见一排排灯
  const rtp = new THREE.Group(); tag(rtp, { partId: 'rtp' }); rtp.position.set(2.35, 0, -0.5);
  rtp.add(rbox(2.0, 0.95, 1.9, M.body, 0, 0.48, 0, 0.05)); for (let i = 0; i < 2; i++) rtp.add(doorPanel(0.86, 0.72, -0.47 + i * 0.94, 0.5, 0.955)); rtp.add(box(2.02, 0.05, 1.92, M.tan, 0, 0.93, 0));
  rtp.add(cyl(0.72, 0.76, 0.22, M.steel, 48, 0, 1.06, 0.1), cyl(0.62, 0.62, 0.02, M.dark, 48, 0, 1.175, 0.1), cyl(0.5, 0.5, 0.05, CERAMIC, 48, 0, 1.2, 0.1));
  const hot = std(0xf0a070, { emissive: 0xe06a28, emissiveIntensity: 0.55, roughness: 0.4 }); rtp.add(cyl(0.44, 0.44, 0.02, hot, 48, 0, 1.24, 0.1));
  const lid = new THREE.Group(); lid.position.set(0, 1.35, -0.72); lid.rotation.x = -1.02; rtp.add(lid);
  lid.add(cyl(0.72, 0.72, 0.3, M.body, 48, 0, 0.12, 0.8), cyl(0.66, 0.66, 0.03, M.chrome, 48, 0, -0.04, 0.8));
  const lamp = std(0xfff0c8, { emissive: 0xffd58a, emissiveIntensity: 0.9 });
  for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) { const x = (q + r / 2) * 0.18, z = r * 0.156; if (Math.hypot(x, z) < 0.58) lid.add(cyl(0.055, 0.055, 0.08, lamp, 12, x, -0.09, 0.8 + z)); }
  for (const x of [-0.8, 0.8]) rtp.add(cyl(0.035, 0.035, 0.95, M.chrome, 12, x, 1.4, -0.55));
  rtp.add(rbox(1.9, 1.7, 0.12, M.body, 0, 1.75, -0.9, 0.03)); const sc = screen(0.42, 0.28); sc.position.set(0.72, 1.32, 0.72); sc.rotation.set(-0.35, -0.25, 0); rtp.add(sc);
  const np2 = nameplate('快速退火', 0.56, 0.14); np2.position.set(-0.6, 0.86, 0.98); rtp.add(np2);
  g.add(rtp);
  const parts = {
    quartz: { obj: quartz, label: V3(FX, 3.72, -0.3) }, heater: { obj: heater, label: V3(FX + 0.9, 3.1, 0.0) }, boat: { obj: boat, label: V3(FX, 2.45, -0.1) },
    rtp: { obj: rtp, label: V3(2.35, 1.6, 0.1) }, furnLoad: { obj: front, label: V3(-3.05, 1.45, 0.6) },
  };
  return { group: g, parts, anim: { coil, hot, lamp, boat } };
}

/* ---------- 电镀铜 ---------- */
export function buildPlating() {
  const g = new THREE.Group(); tag(g, { machineId: 'plating' });
  // 底柜
  g.add(rbox(4.6, 0.86, 2.5, M.body, 0.2, 0.45, -0.7, 0.05)); for (let i = 0; i < 5; i++) g.add(doorPanel(0.84, 0.66, -1.62 + i * 0.91, 0.46, 0.555)); g.add(box(4.62, 0.05, 2.52, M.tan, 0.2, 0.86, -0.7)); g.add(box(4.4, 0.06, 0.02, M.dark, 0.2, 0.06, 0.56));
  g.add(rbox(4.6, 2.3, 0.1, M.body, 0.2, 2.0, -1.92, 0.03)); g.add(rbox(4.66, 0.16, 2.5, M.panel, 0.2, 3.1, -0.7, 0.04)); for (const x of [-2.06, 2.46]) for (const z of [-1.9, 0.5]) g.add(rbox(0.09, 2.2, 0.09, M.panel, x, 1.98, z, 0.02));
  g.add(box(3.6, 0.03, 0.08, std(0xfff4dc, { emissive: 0xffeccc, emissiveIntensity: 0.8 }), 0.2, 3.0, -1.7));
  // 四个电镀槽：杯子 + 蓝色药水 + 底下的铜阳极
  const cells = new THREE.Group(); tag(cells, { partId: 'platingCell' }); const anode = new THREE.Group(); tag(anode, { partId: 'anode' }); const heads = new THREE.Group(); tag(heads, { partId: 'clamshell' }); const spins = [];
  [[-1.2, 0.05], [-0.1, 0.05], [1.0, 0.05]].forEach(([x, z], i) => {
    cells.add(cyl(0.5, 0.46, 0.62, QUARTZ, 48, x, 1.2, z), cyl(0.47, 0.44, 0.44, LIQ, 48, x, 1.12, z), cyl(0.53, 0.53, 0.05, M.steel, 48, x, 1.52, z), cyl(0.53, 0.53, 0.06, M.dark, 48, x, 0.92, z));
    anode.add(cyl(0.36, 0.36, 0.07, COPPER, 48, x, 0.99, z)); anode.add(cyl(0.42, 0.42, 0.015, M.lensGlass, 48, x, 1.12, z));
    const h = new THREE.Group(), up = i === 1 ? 0.62 : 0; h.position.set(x, 1.46 + up, z); if (i === 1) h.rotation.x = 0.42; // 中间这只抬起来，看得见镀了铜的一面
    const sp = new THREE.Group(); sp.add(cyl(0.44, 0.44, 0.06, M.body, 48, 0, 0.06, 0), cyl(0.41, 0.41, 0.012, COPPER, 48, 0, 0.02, 0), cyl(0.45, 0.45, 0.02, M.dark, 48, 0, 0.09, 0)); for (let k = 0; k < 8; k++) sp.add(box(0.05, 0.03, 0.03, M.tan, Math.cos(k * 0.785) * 0.43, 0.11, Math.sin(k * 0.785) * 0.43));
    h.add(sp); spins.push(sp); h.add(cyl(0.1, 0.1, 0.34, M.steel, 20, 0, 0.28, 0), rbox(0.34, 0.22, 0.34, M.body, 0, 0.54, 0, 0.04), box(0.36, 0.03, 0.36, M.tan, 0, 0.6, 0)); heads.add(h);
    heads.add(rbox(0.14, 1.5, 0.12, M.panel, x, 2.2, -0.95, 0.02), rbox(0.16, 0.1, 0.9, M.steel, x, 2.06 + up, -0.5, 0.02));
    g.add(tube([[x + 0.2, 0.9, -0.5], [x + 0.25, 1.3, -1.2], [x + 0.2, 2.2, -1.75]], 0.03, M.chrome));
  });
  g.add(cells, anode, heads);
  // 清洗甩干和退火：右边上下两层
  const rinse = new THREE.Group(); tag(rinse, { partId: 'rinse' }); rinse.position.set(1.98, 0, -0.1);
  for (const y of [0.92, 1.72]) { rinse.add(rbox(0.8, 0.68, 0.95, M.glassPanel, 0, y + 0.36, 0, 0.03), cyl(0.33, 0.28, 0.16, M.steel, 40, 0, y + 0.2, 0), cyl(0.27, 0.27, 0.012, COPPER, 40, 0, y + 0.31, 0), box(0.02, 0.22, 0.02, M.chrome, 0.22, y + 0.5, 0.1)); }
  rinse.add(box(0.84, 0.05, 1.0, M.tan, 0, 2.48, 0)); g.add(rinse);
  // 药液和添加剂柜
  const dosing = new THREE.Group(); tag(dosing, { partId: 'dosing' }); dosing.position.set(3.35, 0, -0.55);
  dosing.add(rbox(1.3, 2.3, 0.08, M.body, 0, 1.15, -0.72, 0.02), rbox(1.3, 0.5, 1.5, M.body, 0, 0.25, 0, 0.04), rbox(1.34, 0.12, 1.54, M.body, 0, 2.32, 0, 0.03), box(1.36, 0.05, 1.56, M.tan, 0, 2.24, 0)); for (const x of [-0.62, 0.62]) dosing.add(rbox(0.06, 1.8, 1.5, M.panel, x, 1.38, 0, 0.02));
  dosing.add(cyl(0.3, 0.3, 0.78, QUARTZ, 32, -0.24, 0.92, 0.1), cyl(0.28, 0.28, 0.6, LIQ, 32, -0.24, 0.84, 0.1), cyl(0.31, 0.31, 0.04, M.dark, 32, -0.24, 1.32, 0.1)); dosing.add(rbox(1.2, 0.04, 0.7, M.steel, 0, 1.46, 0.05, 0.01));
  [0xd9b56a, 0x8fae7a, 0xb98a9c].forEach((c, i) => { dosing.add(cyl(0.12, 0.12, 0.36, std(c, { roughness: 0.25, transparent: true, opacity: 0.85 }), 24, -0.36 + i * 0.36, 1.66, 0.1), cyl(0.06, 0.06, 0.08, M.dark, 16, -0.36 + i * 0.36, 1.88, 0.1)); dosing.add(tube([[-0.36 + i * 0.36, 1.92, 0.1], [-0.36 + i * 0.36, 2.08, 0], [0.4, 2.12, -0.4]], 0.014, M.chrome)); });
  for (let i = 0; i < 2; i++) dosing.add(rbox(0.2, 0.2, 0.24, M.midGray, 0.18 + i * 0.26, 0.62, 0.2, 0.03), cyl(0.06, 0.06, 0.1, M.tan, 20, 0.18 + i * 0.26, 0.62, 0.36).rotateX(Math.PI / 2));
  const np = nameplate('电镀液和添加剂', 0.72, 0.13); np.position.set(0, 2.34, 0.78); dosing.add(np); g.add(dosing);
  g.add(tube([[2.8, 0.7, -0.4], [2.6, 0.62, -1.2], [1.2, 0.72, -1.4]], 0.05, M.chrome));
  // 装载口
  const front = loadFront(2, 1.5, 'plateLoad'); front.position.set(-2.95, 0, -0.35); g.add(front);
  g.add(rbox(0.5, 1.9, 1.5, M.body, -2.4, 0.95, -1.3, 0.04)); const sc = screen(0.42, 0.28); sc.position.set(-1.95, 1.2, 0.66); sc.rotation.set(-0.3, 0.2, 0); g.add(sc);
  const tw = lightTower(0.4); tw.position.set(2.3, 3.18, 0.3); g.add(tw); const np2 = nameplate('铜电镀机', 0.62, 0.15); np2.position.set(-1.5, 3.1, 0.57); g.add(np2);
  const parts = {
    platingCell: { obj: cells, label: V3(-1.2, 1.62, 0.5) }, clamshell: { obj: heads, label: V3(-0.1, 2.35, 0.45) }, anode: { obj: anode, label: V3(1.0, 1.08, 0.5) },
    dosing: { obj: dosing, label: V3(3.35, 1.75, 0.3) }, rinse: { obj: rinse, label: V3(1.98, 2.3, 0.4) }, plateLoad: { obj: front, label: V3(-2.95, 1.45, 0.45) },
  };
  return { group: g, parts, anim: { spins } };
}

/* ---------- 零部件陈列台：把关键零件拆出来摆在台子上 ---------- */
export function buildParts() {
  const g = new THREE.Group(); tag(g, { machineId: 'parts' });
  g.add(rbox(8.2, 0.12, 1.5, M.body, 0, 0.94, 0, 0.03), box(8.24, 0.05, 1.54, M.tan, 0, 0.87, 0)); for (const x of [-3.9, -1.3, 1.3, 3.9]) g.add(rbox(0.12, 0.86, 1.3, M.panel, x, 0.43, 0, 0.02)); g.add(rbox(8.0, 0.05, 1.2, M.panel, 0, 0.3, 0, 0.02));
  g.add(rbox(8.2, 1.7, 0.08, M.panel, 0, 1.85, -0.72, 0.02), box(8.24, 0.05, 0.1, M.tan, 0, 2.7, -0.72));
  const pod = (id, x, name) => { const p = new THREE.Group(); tag(p, { partId: id }); p.position.set(x, 1.0, 0); p.add(cyl(0.52, 0.56, 0.1, M.tanMatte, 48, 0, 0.05, 0)); const n = nameplate(name, 0.86, 0.2); n.position.set(0, -0.06, 0.79); p.add(n); g.add(p); return p; };
  // 1 静电卡盘：斜着支起来，露出盘面的小凸点和加热分区
  const esc = pod('escPart', -3.3, '静电卡盘'), e = new THREE.Group(); e.position.set(0, 0.72, -0.02); e.rotation.x = 0.95; esc.add(e);
  e.add(cyl(0.6, 0.6, 0.12, M.steel, 64, 0, -0.1, 0), cyl(0.54, 0.54, 0.03, std(0xd8c49a), 64, 0, -0.02, 0), cyl(0.52, 0.52, 0.07, CERAMIC, 64, 0, 0.03, 0));
  for (const r of [0.14, 0.28, 0.42]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 60), M.tan); t.rotation.x = Math.PI / 2; t.position.y = 0.068; e.add(t); }
  for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) if (Math.hypot(i, k) < 5.4) e.add(cyl(0.01, 0.01, 0.012, M.tanMatte, 8, i * 0.092, 0.072, k * 0.092));
  for (let i = 0; i < 3; i++) e.add(cyl(0.02, 0.02, 0.02, M.dark, 12, Math.cos(i * 2.09) * 0.2, 0.07, Math.sin(i * 2.09) * 0.2)); esc.add(rbox(0.12, 0.62, 0.1, M.steel, 0, 0.36, -0.32, 0.02));
  // 2 分子泵：外壳剖开，叶片慢慢转
  const tb = pod('turboPart', -1.95, '涡轮分子泵'); tb.add(halfTube(0.46, 0.95, M.steel, 0.68, 2.2), cyl(0.5, 0.46, 0.18, M.midGray, 40, 0, 0.2, 0)); const fl = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.05, 10, 48), M.chrome); fl.rotation.x = Math.PI / 2; fl.position.y = 1.16; tb.add(fl);
  const rotor = new THREE.Group(); rotor.position.y = 0.3; tb.add(rotor); rotor.add(cyl(0.13, 0.13, 0.9, M.chrome, 24, 0, 0.42, 0), cyl(0.05, 0.13, 0.1, M.chrome, 24, 0, 0.92, 0));
  const blade = new THREE.BoxGeometry(0.27, 0.012, 0.075); for (let s = 0; s < 6; s++) { const im = new THREE.InstancedMesh(blade, M.steel, 20), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; q.setFromEuler(new THREE.Euler(s % 2 ? -0.6 : 0.6, -a, 0, 'YXZ')); m4.compose(V3(Math.cos(a) * 0.26, 0.14 + s * 0.125, Math.sin(a) * 0.26), q, V3(1, 1, 1)); im.setMatrixAt(i, m4); } rotor.add(im); }
  tb.add(cyl(0.12, 0.12, 0.36, M.steel, 20, 0.5, 0.24, -0.1).rotateZ(Math.PI / 2));
  // 3 射频电源和匹配器
  const rf = pod('rfPart', -0.6, '射频电源'); rf.add(rbox(0.84, 0.42, 0.7, M.body, 0, 0.32, 0, 0.03), box(0.86, 0.03, 0.72, M.tan, 0, 0.52, 0)); const rs = screen(0.3, 0.2); rs.position.set(-0.2, 0.34, 0.37); rf.add(rs); const v1 = vents(0.26, 0.24, 6); v1.position.set(0.22, 0.34, 0.36); rf.add(v1);
  rf.add(rbox(0.7, 0.44, 0.5, M.glassPanel, 0, 0.82, 0, 0.02), rbox(0.72, 0.03, 0.52, M.steel, 0, 0.6, 0, 0.01), rbox(0.72, 0.03, 0.52, M.steel, 0, 1.05, 0, 0.01)); for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 24), COPPER); t.rotation.y = Math.PI / 2; t.position.set(-0.22 + i * 0.05, 0.82, 0); rf.add(t); } rf.add(cyl(0.09, 0.09, 0.26, CERAMIC, 24, 0.22, 0.8, 0), cyl(0.1, 0.1, 0.02, COPPER, 24, 0.22, 0.94, 0), tube([[0.4, 0.3, -0.2], [0.55, 0.5, -0.25], [0.4, 0.78, -0.15]], 0.03, M.dark));
  // 4 流量计：放大的一排
  const mf = pod('mfcPart', 0.75, '气体流量计'); for (let i = 0; i < 3; i++) { const x = -0.3 + i * 0.3; mf.add(rbox(0.2, 0.18, 0.66, M.steel, x, 0.22, 0, 0.02), rbox(0.19, 0.42, 0.4, [M.body, M.tanMatte, M.body][i], x, 0.52, 0.02, 0.02), box(0.12, 0.07, 0.01, M.dark, x, 0.6, 0.225), box(0.03, 0.02, 0.012, M.green, x, 0.7, 0.226)); mf.add(cyl(0.05, 0.05, 0.16, M.chrome, 16, x, 0.22, 0.4).rotateX(Math.PI / 2), cyl(0.05, 0.05, 0.16, M.chrome, 16, x, 0.22, -0.4).rotateX(Math.PI / 2)); }
  // 5 真空阀门：门板上下开关
  const vv = pod('valvePart', 2.05, '真空阀门'); vv.add(rbox(0.96, 0.14, 0.3, M.steel, 0, 0.2, 0, 0.02), rbox(0.96, 0.14, 0.3, M.steel, 0, 0.98, 0, 0.02), rbox(0.16, 0.7, 0.3, M.steel, -0.4, 0.58, 0, 0.02), rbox(0.16, 0.7, 0.3, M.steel, 0.4, 0.58, 0, 0.02)); for (let i = 0; i < 8; i++) vv.add(cyl(0.022, 0.022, 0.02, M.chrome, 8, i % 2 ? 0.42 : -0.42, 0.3 + Math.floor(i / 2) * 0.19, 0.155).rotateX(Math.PI / 2));
  const gate = new THREE.Group(); gate.position.y = 0.62; gate.add(rbox(0.62, 0.3, 0.06, M.tan, 0, 0, 0, 0.02), box(0.58, 0.02, 0.07, M.dark, 0, 0.12, 0), box(0.58, 0.02, 0.07, M.dark, 0, -0.12, 0)); vv.add(gate); vv.add(cyl(0.12, 0.12, 0.42, M.body, 24, 0, 1.26, 0), cyl(0.025, 0.025, 0.3, M.chrome, 12, 0, 1.0, 0));
  // 6 耗材：硅环、石英环、喷淋头
  const cs = pod('consumPart', 3.35, '硅环 石英件'); const ringOf = (r, t, m, x, y, z, rx = 0.2) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 56), m); o.position.set(x, y, z); o.rotation.x = -rx; o.scale.z = 0.6; cs.add(o); return o; };
  ringOf(0.4, 0.06, M.silicon, -0.12, 0.62, 0.02); ringOf(0.5, 0.045, new THREE.MeshPhysicalMaterial({ color: 0xcfe2ea, roughness: 0.08, transparent: true, opacity: 0.6 }), 0.1, 0.72, -0.22);
  const sh = new THREE.Group(); sh.position.set(0.26, 0.24, 0.3); sh.rotation.x = 0.75; cs.add(sh); sh.add(cyl(0.26, 0.26, 0.05, M.chrome, 48, 0, 0, 0)); for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (Math.hypot(i, k) < 4.4) sh.add(cyl(0.008, 0.008, 0.004, M.dark, 6, i * 0.054, 0.027, k * 0.054));
  const parts = {
    escPart: { obj: esc, label: V3(-3.3, 2.0, 0.2) }, turboPart: { obj: tb, label: V3(-1.95, 2.1, 0.2) }, rfPart: { obj: rf, label: V3(-0.6, 2.0, 0.2) },
    mfcPart: { obj: mf, label: V3(0.75, 1.95, 0.2) }, valvePart: { obj: vv, label: V3(2.05, 2.4, 0.2) }, consumPart: { obj: cs, label: V3(3.35, 2.1, 0.2) },
  };
  return { group: g, parts, anim: { rotor, gate } };
}
