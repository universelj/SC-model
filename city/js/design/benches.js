// 设计小区的工作台：同一颗芯片，在每个工位上变一次样——规格书、模块图、代码、电路图、版图、交付文件
// bench(kind) → { g, screens }；画面是用画布画的示意图，不是真实产品的数据
import * as THREE from 'three';
import { C, box, cyl, mat, FONT } from '../kit.js';

const W = 640, H = 400, cache = {};
const bg = (g, title, dark = false) => { g.fillStyle = dark ? '#1f2328' : '#fbf9f5'; g.fillRect(0, 0, W, H); g.fillStyle = dark ? '#2c323a' : '#e9e1d3'; g.fillRect(0, 0, W, 40); g.fillStyle = dark ? '#d9cbb5' : '#6b583c'; g.font = `600 20px ${FONT}`; g.textBaseline = 'middle'; g.fillText(title, 18, 21); };
// 顶层模块：几张图里位置都一样，看得出是同一颗芯片
const MOD = [[40, 62, 250, 168, 'AI 计算阵列'], [304, 62, 136, 168, '处理器'], [454, 62, 146, 80, '高速接口'], [454, 150, 146, 80, '安全、控制'], [40, 244, 400, 120, '片上缓存'], [454, 244, 146, 120, 'HBM 内存接口']];
const PIC = {
  spec(g) {
    bg(g, '规格书 · AI 芯片 A1（示意）'); g.fillStyle = '#313131'; g.font = `17px ${FONT}`;
    [['做什么用', '数据中心里跑大模型'], ['算多快', '目标：比上一代快一倍'], ['用多少电', '不超过 700 瓦，要能散得掉'], ['用什么工艺', '先进逻辑 + CoWoS 封装'], ['配什么内存', '6 颗 HBM'], ['成本和售价', '先算良率，再算一颗多少钱'], ['什么时候交', '18 个月后流片']].forEach(([k, v], i) => { const y = 72 + i * 45; g.fillStyle = i % 2 ? '#f4efe5' : '#fff'; g.fillRect(18, y - 18, W - 36, 40); g.fillStyle = '#8a7354'; g.fillText(k, 34, y + 2); g.fillStyle = '#313131'; g.fillText(v, 190, y + 2); g.strokeStyle = '#B09673'; g.lineWidth = 2.5; g.strokeRect(W - 62, y - 9, 20, 20); if (i < 5) { g.strokeStyle = '#5b8a6a'; g.lineWidth = 4; g.beginPath(); g.moveTo(W - 58, y + 1); g.lineTo(W - 53, y + 7); g.lineTo(W - 44, y - 6); g.stroke(); } });
  },
  blocks(g) {
    bg(g, '模块图 · 哪些买现成的，哪些自己画'); MOD.forEach(([x, y, w, h, t], i) => { const buy = i === 1 || i === 2 || i === 5; g.fillStyle = buy ? '#d9e6ea' : '#ead9bd'; g.fillRect(x, y, w, h); g.strokeStyle = buy ? '#6f8fa8' : '#B09673'; g.lineWidth = 3; g.strokeRect(x, y, w, h); g.fillStyle = '#313131'; g.font = `600 19px ${FONT}`; g.textAlign = 'center'; g.fillText(t, x + w / 2, y + h / 2 - 10); g.font = `15px ${FONT}`; g.fillStyle = buy ? '#41657f' : '#8a6a3c'; g.fillText(buy ? '买 IP' : '自己做', x + w / 2, y + h / 2 + 14); g.textAlign = 'left'; });
    g.strokeStyle = '#8a7354'; g.lineWidth = 5; for (const [a, b, c, d] of [[290, 146, 304, 146], [440, 102, 454, 102], [165, 230, 165, 244], [372, 230, 372, 244], [440, 304, 454, 304]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  },
  code(g) {
    bg(g, 'mac_unit.v · 乘加单元', true); g.font = '16px ui-monospace, Menlo, Consolas, monospace'; const K = '#c792ea', T = '#e8e2d6', N = '#f0a45d', M = '#7f8a96', S = '#8fc7a2';
    [[['// 一个乘加单元：输入两个数，乘完加到累加器上', M]], [['module ', K], ['mac_unit', S], [' (', T]], [['  input  ', K], ['clk, rst_n, en,', T]], [['  input  ', K], ['signed [', T], ['7', N], [':', T], ['0', N], ['] a, w,', T]], [['  output reg ', K], ['signed [', T], ['31', N], [':', T], ['0', N], ['] acc', T]], [[');', T]], [['  always ', K], ['@(posedge clk ', T], ['or', K], [' negedge rst_n)', T]], [['    if ', K], ['(!rst_n) acc <= ', T], ['32\'d0', N], [';', T]], [['    else if ', K], ['(en) acc <= acc + a * w;', T]], [['endmodule', K]]].forEach((ln, i) => { let x = 58; g.fillStyle = '#56606b'; g.fillText(String(i + 1).padStart(2, ' '), 20, 68 + i * 31); for (const [t, c] of ln) { g.fillStyle = c; g.fillText(t, x, 68 + i * 31); x += g.measureText(t).width; } });
    g.fillStyle = '#3f6b52'; g.fillRect(0, H - 26, W, 26); g.fillStyle = '#e8f3ec'; g.font = `14px ${FONT}`; g.fillText('检查通过 · 0 个错误', 16, H - 12);
  },
  wave(g) {
    bg(g, '仿真波形 · 对的就放过，不对就回去改', true); const rows = ['clk', 'en', 'a', 'w', 'acc'];
    rows.forEach((r, i) => { const y = 82 + i * 62; g.fillStyle = '#c9c2b4'; g.font = '16px ui-monospace, Menlo, monospace'; g.fillText(r, 20, y); g.lineWidth = 2.5; g.strokeStyle = ['#8fc7a2', '#f0a45d', '#7fb2e0', '#c792ea', '#e8c86a'][i]; g.beginPath(); if (i < 2) { for (let x = 90, k = 0; x < 620; k++) { const w = i ? [120, 220, 60, 130][k % 4] : 33, hi = k % 2; g.lineTo(x, y + (hi ? -14 : 14)); x += w; g.lineTo(x, y + (hi ? -14 : 14)); } g.stroke(); } else { for (let x = 90, k = 0; x < 610; k++) { const w = 66; g.moveTo(x, y); g.lineTo(x + 6, y - 14); g.lineTo(x + w - 6, y - 14); g.lineTo(x + w, y); g.lineTo(x + w - 6, y + 14); g.lineTo(x + 6, y + 14); g.closePath(); g.fillStyle = '#c9c2b4'; g.font = '13px ui-monospace, monospace'; g.fillText(String((k * (i + 3) * 7 + 5) % (i === 4 ? 990 : 97)), x + 18, y); x += w; } g.stroke(); } });
    g.strokeStyle = '#B22E29'; g.lineWidth = 2; g.beginPath(); g.moveTo(388, 50); g.lineTo(388, H - 16); g.stroke();
  },
  gates(g) {
    bg(g, '电路图 · 代码变成了一个个门'); g.lineWidth = 3; const wire = (...p) => { g.strokeStyle = '#6f8fa8'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    const and = (x, y, c = '#ead9bd') => { g.fillStyle = c; g.strokeStyle = '#8a6a3c'; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 24, y - 22); g.arc(x + 24, y, 22, -Math.PI / 2, Math.PI / 2); g.lineTo(x, y + 22); g.closePath(); g.fill(); g.stroke(); }, or = (x, y) => { g.fillStyle = '#d9e6ea'; g.strokeStyle = '#41657f'; g.beginPath(); g.moveTo(x - 4, y - 22); g.quadraticCurveTo(x + 30, y - 22, x + 50, y); g.quadraticCurveTo(x + 30, y + 22, x - 4, y + 22); g.quadraticCurveTo(x + 10, y, x - 4, y - 22); g.fill(); g.stroke(); }, ff = (x, y) => { g.fillStyle = '#e7efe2'; g.strokeStyle = '#5b8a6a'; g.fillRect(x, y - 34, 56, 68); g.strokeRect(x, y - 34, 56, 68); g.fillStyle = '#3f6b52'; g.font = `600 17px ${FONT}`; g.fillText('D', x + 8, y - 16); g.fillText('Q', x + 34, y - 16); g.beginPath(); g.moveTo(x, y + 14); g.lineTo(x + 13, y + 21); g.lineTo(x, y + 28); g.stroke(); };
    for (let r = 0; r < 4; r++) { const y = 84 + r * 80; wire([26, y - 11], [110, y - 11]); wire([26, y + 11], [110, y + 11]); and(110, y); wire([156, y], [236, y], [236, y + (r % 2 ? -29 : 29)], [286, y + (r % 2 ? -29 : 29)]); }
    for (let r = 0; r < 2; r++) { const y = 124 + r * 160; or(280, y); wire([330, y], [380, y], [380, y + (r ? -69 : 69)], [424, y + (r ? -69 : 69)]); } and(424, 204, '#ead9bd'); wire([470, 204], [510, 204]); ff(510, 218); wire([566, 204], [620, 204]); wire([470, 246], [490, 246], [490, 239], [510, 239]);
    g.fillStyle = '#77716a'; g.font = `15px ${FONT}`; ['a[0]', 'w[0]', 'a[1]', 'w[1]'].forEach((t, i) => g.fillText(t, 26, 62 + i * 80)); g.fillText('时钟', 452, 268); g.fillText('一颗大芯片里有几十亿个这样的门', 380, 376);
  },
  layout(g) {
    bg(g, '版图 · 每个门摆到哪、线怎么走', true); g.fillStyle = '#11151a'; g.fillRect(24, 50, W - 48, H - 66); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    MOD.forEach(([x, y, w, h, t], i) => { const mem = i === 4; for (let r = 0; r < h - 6; r += mem ? 13 : 9) for (let c = 0; c < w - 6;) { const cw = mem ? 24 : 5 + rnd() * 17; if (c + cw > w - 6) break; g.fillStyle = mem ? '#7a5c9c' : ['#3d7a5a', '#4b8fb8', '#b56b3a', '#8f6fb8', '#c2a04a'][Math.floor(rnd() * 5)]; g.globalAlpha = 0.45 + rnd() * 0.5; g.fillRect(x + 3 + c, y + 3 + r, cw - 1.5, mem ? 11 : 7); c += cw; } g.globalAlpha = 1; });
    for (let i = 0; i < 90; i++) { g.strokeStyle = ['#e0b85c', '#6fc3d8', '#d9705e'][i % 3]; g.globalAlpha = 0.5; g.lineWidth = 1.4; g.beginPath(); const x = 36 + rnd() * 560, y = 60 + rnd() * 300; if (i % 2) { g.moveTo(x, y); g.lineTo(Math.min(606, x + 30 + rnd() * 160), y); } else { g.moveTo(x, y); g.lineTo(x, Math.min(370, y + 20 + rnd() * 120)); } g.stroke(); } g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { g.fillStyle = '#d9cbb5'; g.fillRect(30 + i * 22.6, 50, 12, 7); g.fillRect(30 + i * 22.6, H - 23, 12, 7); }
  },
  gds(g) {
    bg(g, '交付前最后检查'); g.font = `17px ${FONT}`; [['规则检查：线宽、间距都合格', 1], ['对照检查：版图和电路图一致', 1], ['速度检查：每条路都赶得上时钟', 1], ['功耗和发热：在预算内', 1], ['最后改动：冻结，不能再改', 1]].forEach(([t], i) => { const y = 78 + i * 44; g.fillStyle = '#5b8a6a'; g.beginPath(); g.arc(42, y, 13, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(36, y); g.lineTo(41, y + 6); g.lineTo(49, y - 6); g.stroke(); g.fillStyle = '#313131'; g.fillText(t, 68, y + 1); });
    g.save(); g.translate(486, 322); g.rotate(-0.12); g.strokeStyle = '#B22E29'; g.lineWidth = 5; g.strokeRect(-104, -34, 208, 68); g.fillStyle = '#B22E29'; g.font = `700 32px ${FONT}`; g.textAlign = 'center'; g.fillText('可以流片', 0, 2); g.restore(); g.fillStyle = '#77716a'; g.fillText('文件：A1_final.gds', 30, 330);
  },
  plan(g) {
    bg(g, '项目进度 · 从规格到出货一手包办'); g.font = `16px ${FONT}`; [['定规格', 0, 2, '#B09673'], ['前端设计', 1, 4, '#6f8fa8'], ['后端版图', 4, 4, '#7d9a76'], ['流片', 8, 1, '#B22E29'], ['等晶圆', 9, 3, '#a4abb0'], ['封装测试', 11, 2, '#8c6fa8'], ['量产出货', 13, 3, '#5b8a6a']].forEach(([t, a, n, c], i) => { const y = 66 + i * 45; g.fillStyle = '#313131'; g.fillText(t, 20, y + 12); g.fillStyle = '#efe8db'; g.fillRect(118, y, 500, 24); g.fillStyle = c; g.fillRect(118 + a * 31, y, n * 31, 24); });
  },
};
export const picture = (k) => { if (!cache[k]) { const c = document.createElement('canvas'); c.width = W; c.height = H; PIC[k](c.getContext('2d')); cache[k] = c; } return cache[k]; };
const texOf = {};
function face(k) {
  if (!texOf[k]) { const t = new THREE.CanvasTexture(picture(k)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texOf[k] = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); }
  return texOf[k];
}
// 一块带支架的大显示器
function display(k, w, x, y, z, ry = 0) {
  const g = new THREE.Group(), h = (w * H) / W; g.position.set(x, y, z); g.rotation.y = ry;
  g.add(box(w + 0.12, h + 0.12, 0.09, C.dark, 0, 0, -0.05, { r: 0.03 })); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face(k)); p.position.set(0, h / 2 + 0.06, 0.004); g.add(p);
  g.add(box(0.16, 0.5, 0.1, C.steel, 0, -0.45, -0.1), box(0.8, 0.05, 0.4, C.steel, 0, -0.48, -0.06, { r: 0.02 })); return g;
}
const keys = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0.87, z); g.add(box(0.86, 0.04, 0.28, C.white, 0, 0, 0, { r: 0.01 })); for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) g.add(box(0.055, 0.02, 0.05, C.wallDark, -0.38 + c * 0.069, 0.035, -0.09 + r * 0.06, { cast: false })); g.add(box(0.1, 0.035, 0.16, C.white, 0.6, 0, 0, { r: 0.015 })); return g; };
const chair = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(box(0.56, 0.09, 0.54, C.tan, 0, 0.5, 0, { r: 0.04 }), box(0.54, 0.62, 0.08, C.tan, 0, 0.66, 0.26, { r: 0.04 }), cyl(0.04, 0.04, 0.44, C.steel, 0, 0.08, 0, { seg: 10 })); for (let i = 0; i < 5; i++) { const a = i * 1.257; g.add(box(0.07, 0.05, 0.3, C.dark, Math.cos(a) * 0.14, 0.03, Math.sin(a) * 0.14)); } return g; };
// 桌上的小摆件
const PROP = {
  paper(g) { for (let i = 0; i < 3; i++) { const p = box(0.62, 0.012, 0.84, 0xffffff, 1.32 + i * 0.03, 0.865 + i * 0.013, 0.08 - i * 0.02, { cast: false }); p.rotation.y = 0.12 - i * 0.09; g.add(p); } for (let i = 0; i < 7; i++) g.add(box(0.4 - (i % 3) * 0.08, 0.004, 0.03, C.wallDark, 1.34, 0.906, -0.2 + i * 0.09, { cast: false })); const pen = cyl(0.014, 0.014, 0.34, C.red, 1.75, 0.89, 0.2, { seg: 8 }); pen.rotation.z = Math.PI / 2; g.add(pen); },
  bricks(g) { [[C.tan, 1.1, 0, 0.1], [0x9db8c6, 1.46, 0, 0.1], [0x9db8c6, 1.28, 0.23, 0.1], [C.tanLight, 1.82, 0, 0.06], [0xa9b99b, 1.62, 0, -0.26]].forEach(([c, x, y, z]) => { g.add(box(0.32, 0.2, 0.32, c, x, 0.86 + y, z, { r: 0.02 })); for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(cyl(0.045, 0.045, 0.035, c, x + a * 0.08, 1.06 + y, z + b * 0.08, { seg: 14, cast: false })); }); },
  board(g) { g.add(box(1.0, 0.04, 0.72, 0x4f7a62, 1.36, 0.87, 0.04, { r: 0.01 }), box(0.34, 0.06, 0.34, C.dark, 1.3, 0.91, 0.02), box(0.22, 0.02, 0.22, C.metal, 1.3, 0.97, 0.02)); for (let i = 0; i < 6; i++) g.add(box(0.13, 0.05, 0.08, C.dark, 1.66, 0.91, -0.24 + i * 0.1)); for (let i = 0; i < 9; i++) g.add(box(0.035, 0.03, 0.02, C.gold, 0.96 + i * 0.09, 0.91, 0.34, { cast: false })); },
  maskbox(g) { g.add(box(0.74, 0.12, 0.74, 0x3a3f45, 1.34, 0.86, 0.02, { r: 0.03 }), box(0.5, 0.05, 0.5, 0xbcd0d6, 1.34, 0.98, 0.02, { m: { roughness: 0.08, metalness: 0.3 } })); for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) g.add(box(0.07, 0.006, 0.07, 0x3f4850, 1.34 + i * 0.09, 1.031, 0.02 + k * 0.09, { cast: false })); },
};
const KIND = { fabless: [['spec'], 'paper'], ip: [['blocks'], 'bricks'], rnd: [['code', 'wave'], 'board'], eda: [['gates', 'layout'], null], asic: [['plan'], 'board'], tapeout: [['gds'], 'maskbox'] };
export function bench(kind) {
  const g = new THREE.Group(), [scr, prop] = KIND[kind], two = scr.length > 1, w = two ? 4.5 : 3.9;
  g.add(box(w, 0.07, 1.3, C.tanLight, 0, 0.79, 0.05, { r: 0.02 }), box(w - 0.1, 0.05, 1.2, C.white, 0, 0.74, 0.05)); for (const x of [-1, 1]) g.add(box(0.08, 0.74, 1.1, C.steel, x * (w / 2 - 0.14), 0, 0.05), box(0.5, 0.04, 1.14, C.dark, x * (w / 2 - 0.3), 0, 0.05));
  g.add(box(w - 0.5, 0.4, 0.04, C.wall, 0, 0.34, -0.5));
  const at = {}; if (two) { g.add(display(scr[0], 2.06, -1.12, 1.4, -0.16, 0.14), display(scr[1], 2.06, 1.12, 1.4, -0.16, -0.14), keys(-0.9, 0.36), keys(0.75, 0.36), chair(-0.9, 1.15)); at.a = [-1.12, 2.05, 0]; at.b = [1.12, 2.05, 0]; } else { g.add(display(scr[0], 2.3, -0.5, 1.4, -0.16, 0.06), keys(-0.5, 0.36), chair(-0.5, 1.15)); at.a = [-0.5, 2.1, 0]; }
  if (prop) { const p = new THREE.Group(); if (two) { p.scale.setScalar(0.7); p.position.set(-0.95, 0.26, 0.24); } PROP[prop](p); g.add(p); }
  return { g, at };
}
