// 新城的三台机器，拆开了看：每颗芯片都是真实的样子，底下垫一块自己那一类的颜色
import * as THREE from 'three';
import { C, box, cyl, mat, roundBox, FONT } from '../kit.js';
import { b, inst, text, dieTex, grid, die, caps } from '../products.js';
import { chip, gull, stack, put, group } from './chips.js';

const metal = { roughness: 0.32, metalness: 0.65 }, soft = { roughness: 0.55, metalness: 0.15 }, PCB = 0x56735a, SILVER = 0xc9ced2, EPOXY = 0x3a3c40, CASE = 0xdedbd4, COPPER = 0xc07a4a, GOLD = 0xd8ae52;
const bx = (w, h, d, c, x, y, z, r = 0, m) => box(w, h, d, c, x, y, z, { r, m });
const real = (id, k, x, y, z, ry = 0, rx = 0) => { const o = chip(id); o.scale.setScalar(k); return put(o, x, y, z, ry, rx); }; // 芯片广场上的同一颗，按比例放进机器
const pad = (w, d, c, x, y, z) => box(w, 0.35, d, c, x, y, z, { r: 0.12 }); // 垫在芯片底下的颜色
const rodZ = (r, l, c, x, y, z, m, seg = 28) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg), mat(c, m)); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rodX = (r, l, c, x, y, z, m, seg = 28) => { const o = rodZ(r, l, c, x, y, z, m, seg); o.rotation.set(0, 0, Math.PI / 2); return o; };
const fins = (w, h, d, n, x, y, z, c = SILVER) => inst(new THREE.BoxGeometry(w / n / 2.2, h, d), mat(c, metal), Array.from({ length: n }, (_, i) => [x - w / 2 + ((i + 0.5) * w) / n, y + h / 2, z]));
const shade = (o) => { o.castShadow = o.receiveShadow = true; return o; };
const dimms = (n, gap, h, l, x, y, z, k) => group(...Array.from({ length: n }, (_, i) => group(b(0.55, 0.7, l + 0.8, k, x + i * gap, y, z), b(0.28, h, l, PCB, x + i * gap, y + 0.3, z), ...[-0.36, -0.12, 0.12, 0.36].map((t) => b(0.55, h * 0.5, l * 0.17, EPOXY, x + i * gap, y + 0.3 + h * 0.3, z + t * l)))));

/* ---------- AI 服务器：一整柜，抽出来一层，盖子拿掉 ---------- */
function server(K) {
  const g = new THREE.Group(), rx = 29, rz = -4, W = 21, D = 30, H = 16;
  // 机柜：四根立柱、顶板、底座，前面一层层抽屉
  g.add(bx(W + 1, 1.4, D + 1, C.wallDark, rx, 0, rz, 0.2), bx(W + 1, 1.2, D + 1, CASE, rx, H, rz, 0.3), bx(W + 1.4, 0.5, D + 1.4, C.tan, rx, H + 0.2, rz, 0.15), ...[0, 1, 2, 3, 4, 5, 6].map((k) => b(W - 5, 0.12, 1.3, 0xc9c4ba, rx, H + 1.2, rz - 10.5 + k * 3.5)), bx(W - 1.6, H - 1.4, D - 2.4, 0xeae7e0, rx, 1.4, rz - 0.4), ...[-1, 1].flatMap((a) => [-1, 1].map((c) => bx(1.4, H - 1.5, 1.4, CASE, rx + a * (W / 2 - 0.4), 1.4, rz + c * (D / 2 - 0.4), 0.15))));
  for (let k = 0; k < 3; k++) { const y = 2.2 + k * 4.55, z = rz + D / 2 - 1; g.add(bx(W - 2.6, 3.9, 1.4, k % 3 === 2 ? 0xc6cacd : 0xeceae5, rx, y, z, 0.15), inst(new THREE.BoxGeometry(1.5, 2.2, 0.12), mat(0x7a8086, soft), Array.from({ length: 8 }, (_, i) => [rx - 7.2 + i * 2.05, y + 2.1, z + 0.72])), b(0.5, 2.6, 0.5, C.tan, rx - 8.9, y + 0.6, z + 0.8), b(0.5, 2.6, 0.5, C.tan, rx + 8.9, y + 0.6, z + 0.8), b(0.4, 0.4, 0.14, k % 2 ? K.store : K.calc, rx + 7.9, y + 3.1, z + 0.75)); }
  g.add(...[0, 1, 2, 3, 4, 5].map((k) => b(0.12, H - 7, 2.2, C.tanPale, rx - W / 2 + 0.72, 4, rz - 10 + k * 4)));
  // 抽出来的一层：托在矮台上
  const x = -12, z = 1.5, w = 55, d = 38, y = 3; g.add(bx(w - 3, y, d - 3, C.wallDark, x, 0, z), bx(w + 1, 0.9, d + 1, C.white, x, y - 0.4, z, 0.3), bx(w - 0.2, 0.8, d - 0.2, 0xc3c7ca, x, y + 0.5, z, 0.2, metal), bx(w - 2.4, 0.3, d - 2.4, PCB, x, y + 1.2, z), bx(w, 3.4, 0.7, CASE, x, y + 0.5, z - d / 2 + 0.35), bx(0.7, 3.4, d, CASE, x - w / 2 + 0.35, y + 0.5, z), bx(0.7, 3.4, d, CASE, x + w / 2 - 0.35, y + 0.5, z), bx(w, 1.4, 0.7, CASE, x, y + 0.5, z + d / 2 - 0.35));
  const t = y + 1.5, dt = dieTex([...grid(4, 5, 6, 6, 61, 42, 0), [6, 218, 240, 32, 1]]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { // 八张加速卡：中间是算的，两边一摞摞是 HBM；后排两张还盖着散热片
    const gx = x - 21.4 + i * 10.1, gz = z - 1.4 + j * 10.4, cover = j === 0 && i > 1; g.add(bx(9.4, 0.5, 9.8, PCB, gx, t, gz, 0.15), bx(8.6, 0.35, 8.8, SILVER, gx, t + 0.5, gz, 0.1, metal), pad(4.7, 6.6, K.calc, gx, t + 0.8, gz));
    if (cover) { g.add(bx(8.8, 0.5, 9, SILVER, gx, t + 1.2, gz, 0.1, metal), fins(8.8, 3.4, 9, 13, gx, t + 1.7, gz)); continue; }
    const c = die(1, 1, 0, 0, 0, dt); c.scale.set(4, 5, 5.8); g.add(put(c, gx, t + 1.15, gz)); for (const s of [-1, 1]) for (const q of [-2.1, 0, 2.1]) { g.add(pad(1.75, 2, K.store, gx + s * 3.3, t + 0.8, gz + q), put(stack(5, 1.35, 1.55, 0.24), gx + s * 3.3, t + 1.15, gz + q)); } }
  for (const s of [0, 1]) { const cx = x - 17 + s * 20, cz = z - 12.6; g.add(bx(7.4, 0.6, 7.4, 0xe3ded3, cx, t, cz, 0.12), pad(6.4, 6.4, K.calc, cx, t + 0.5, cz), bx(5.4, 0.9, 5.4, SILVER, cx, t + 0.8, cz, 0.2, metal), text('CPU', 3.4, 1.5, cx, t + 1.72, cz, '#5c6064'), dimms(5, 1.3, 2.6, 8.4, cx + 4.9, t, cz, K.store)); }
  const vr = real('pmic', 2.1, 0, 0.3, 0, -Math.PI / 2); for (let k = 0; k < 3; k++) g.add(pad(6.8, 8.8, K.power, x + 23, t, z - 13.2 + k * 9.6), put(group(vr.clone()), x + 23, t, z - 13.2 + k * 9.6)); // 供电：电源管理芯片、电感、电容，一组一组排在右边
  const ssd = real('nand', 1.95, 0, 0.3, 0); for (let k = 0; k < 5; k++) g.add(pad(8.8, 4.1, K.store, x - 22 + k * 9.2, t, z + 16.2), put(group(ssd.clone()), x - 22 + k * 9.2, t, z + 16.2)); g.add(pad(8.8, 6, K.store, x + 22.6, t, z + 15.2), real('ctrl', 2.05, x + 22.6, t + 0.3, z + 15.2)); // 前排固态硬盘，最右边一块换成主控朝上的
  return g;
}

/* ---------- 电脑：机箱侧板打开，旁边是屏幕和键盘 ---------- */
function screen() { const c = document.createElement('canvas'); c.width = 640; c.height = 380; const g = c.getContext('2d'); const q = g.createLinearGradient(0, 0, 640, 380); q.addColorStop(0, '#e9e2d4'); q.addColorStop(1, '#c9d8dc'); g.fillStyle = q; g.fillRect(0, 0, 640, 380); g.fillStyle = '#fbf9f5'; g.beginPath(); g.roundRect(60, 46, 360, 270, 12); g.fill(); g.fillStyle = '#B09673'; g.fillRect(60, 46, 360, 34); g.fillStyle = '#d9cbb5'; for (let i = 0; i < 6; i++) g.fillRect(84, 104 + i * 32, 300 - (i % 3) * 70, 12); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.roundRect(450, 80, 140, 120, 12); g.fill(); g.fillStyle = '#8fb0bd'; [40, 66, 52, 84].forEach((h, i) => g.fillRect(470 + i * 27, 186 - h, 18, h)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); }
const disc = (r, c, x, y, z, m) => rodZ(r, 0.5, c, x, y, z, m, 32);
function fan(r, x, y, z) { const g = group(shade(new THREE.Mesh(new THREE.TorusGeometry(r, 0.28, 8, 32), mat(CASE, soft))), disc(r * 0.3, 0x6d7276, 0, 0, 0)); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, o = shade(new THREE.Mesh(new THREE.BoxGeometry(r * 0.62, r * 0.36, 0.12), mat(0x9aa1a6, soft))); o.position.set(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, 0); o.rotation.set(0.5, 0, a); g.add(o); } return put(g, x, y, z); }
function pc(K) {
  const all = new THREE.Group(), g = new THREE.Group(), desk = new THREE.Group(), x = 0, z = 0, W = 36, H = 31, D = 15, zb = z - D / 2; // 机箱朝南敞开，主板立在里面
  g.add(...[-1, 1].map((s) => bx(4, 1, D - 2, 0x8b8f93, x + s * 13, 1, z, 0.2)), bx(W, 1, D, CASE, x, 2, z, 0.2), ...[-1, 1].map((s) => bx(W, 0.9, 0.9, CASE, x, 2 + H, z + s * (D / 2 - 0.45), 0.15)), bx(0.9, 0.9, D, CASE, x - W / 2 + 0.45, 2 + H, z, 0.15), bx(0.9, H, 0.9, CASE, x - W / 2 + 0.45, 2.5, z + D / 2 - 0.45, 0.15), bx(1, H, D, CASE, x + W / 2 - 0.5, 2.5, z, 0.2), bx(W - 1, H, 0.7, 0xefece5, x, 2.5, zb + 0.45),);
  const by = 10.5, bh = 21, bz = zb + 1.4, bxx = x - 4.5, bw = 25.5; g.add(bx(bw + 3, bh, 0.5, PCB, bxx + 1.5, by, bz), bx(W - 2, 6.6, D - 1.6, 0xefece5, x, 3, z, 0.2), text('电源', 6, 2.4, 0, 0, 0, '#5c6064').rotateX(Math.PI / 2).translateY(0));
  g.children.at(-1).position.set(x - 10, 6.4, z + D / 2 - 0.72); g.add(bx(13, 0.5, 0.35, K.power, x - 10, 4.2, z + D / 2 - 0.8));
  const F = bz + 0.25; // 主板正面
  g.add(bx(8.8, 8.8, 0.4, K.calc, bxx - 3.4, by + 10.6, F + 0.1), bx(8, 8, 0.4, 0x5b7a5e, bxx - 3.4, by + 11, F + 0.4, 0.1), bx(6.6, 6.6, 0.6, SILVER, bxx - 3.4, by + 11.7, F + 0.7, 0.3, metal), bx(5.4, 5.4, 0.4, SILVER, bxx - 3.4, by + 12.3, F + 1, 0.3, metal), put(text('CPU', 4.4, 1.9, 0, 0, 0, '#5c6064'), bxx - 3.4, by + 15, F + 1.24)); g.add(group(bx(7.4, 0.9, 7.4, COPPER, 0, 0, 0, 0.2, metal), fins(7.2, 5, 7, 11, 0, 0.9, 0), put(fan(3.3, 0, 0, 0), 0, 6.4, 0, 0, -Math.PI / 2)).translateX(7).translateZ(z + 13)); // CPU 露在外面，散热器拿下来放在机箱前面
  for (let k = 0; k < 4; k++) g.add(bx(0.8, 11.2, 0.5, K.store, bxx + 3.4 + k * 1.6, by + 9, F + 0.1), bx(0.34, 10.4, 3.6, PCB, bxx + 3.4 + k * 1.6, by + 9.4, F + 2), ...[0, 1, 2, 3].map((n) => bx(0.6, 1.9, 1.9, EPOXY, bxx + 3.4 + k * 1.6, by + 10 + n * 2.5, F + 2.2))); // 内存
  const wall = (o, w, h, c, px, py) => group(bx(w, h, 0.35, c, px, py - h / 2, F + 0.1), put(o, px, py, F + 0.3, 0, Math.PI / 2)); const vr = real('pmic', 1.25, 0, 0, 0, Math.PI / 2), m2 = real('nand', 2.1, 0, 0, 0, Math.PI / 2); // 躺着的芯片立起来，贴在主板上
  g.add(wall(group(vr), 4, 5.2, K.power, bxx - 10.4, by + 12.6), wall(group(vr.clone()), 4, 5.2, K.power, bxx - 10.4, by + 18), wall(group(m2), 4.4, 9.4, K.store, bxx + 12.9, by + 14.8)); // 供电；固态硬盘
  // 显卡：横插着，风扇罩拿掉一半，露出 GPU 和显存
  const cy = by + 5.6, cz = F + 5; g.add(bx(22, 0.45, 9.6, PCB, bxx - 0.5, cy, cz), pad(4.6, 4.6, K.calc, bxx - 5, cy + 0.4, cz), put(((o) => { o.scale.set(3.6, 5, 3.6); return o; })(die(1, 1, 0, 0, 0, dieTex(grid(5, 5, 6, 6, 49, 49, 0)))), bxx - 5, cy + 0.75, cz), ...[-1, 1].flatMap((s) => [-1.5, 1.5].map((q) => pad(1.9, 2.3, K.store, bxx - 5 + s * 3.9, cy + 0.4, cz + q))), ...[-1, 1].flatMap((s) => [-1.5, 1.5].map((q) => bx(1.5, 0.5, 1.9, EPOXY, bxx - 5 + s * 3.9, cy + 0.7, cz + q))), bx(10.6, 2.6, 9.6, 0xe6e3dc, bxx + 5.2, cy + 0.45, cz, 0.35), bx(0.5, 4, 9.6, SILVER, bxx - 11.6, cy - 0.8, cz, 0.1, metal)); g.add(put(fan(3.6, 0, 0, 0), bxx + 5.2, cy + 3.1, cz, 0, -Math.PI / 2)); for (const q of [0, 1]) g.add(put(fan(4.6, 0, 0, 0), x + W / 2 - 1.4, 15.5 + q * 10.6, z + 0.6, Math.PI / 2));
  // 屏幕、键盘、鼠标，放在一张矮桌上
  const sx = 0, sz = -5; desk.add(bx(30, 2.6, 33, C.white, sx, 0, 2, 0.35), bx(30.6, 0.6, 33.6, C.tanLight, sx, 2.6, 2, 0.2), bx(13, 0.6, 8, SILVER, sx, 3.2, sz - 3.5, 0.25, metal), bx(2.2, 9, 1.4, SILVER, sx, 3.6, sz - 6, 0.3, metal), bx(28, 17.4, 1.5, CASE, sx, 9, sz - 4.6, 0.5), bx(27, 16.4, 0.2, 0x55595d, sx, 9.5, sz - 3.8));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(26, 15.4), screen()); s.position.set(sx, 17.7, sz - 3.66); desk.add(s,bx(18, 0.7, 6.4, CASE, sx - 2.5, 3.2, 11, 0.25), inst(new THREE.BoxGeometry(1.02, 0.3, 0.95), mat(C.white), Array.from({ length: 65 }, (_, i) => [sx - 2.5 - 7.8 + (i % 13) * 1.3, 4.0, 8.7 + Math.floor(i / 13) * 1.15])), bx(2.6, 1, 4, C.white, sx + 10.4, 3.2, 11, 0.45));
  // 机箱转过来，敞开的一面朝着看的人
  all.add(bx(74, 0.5, 42, C.tanPale, 0, 0, 0, 0.2), bx(70, 0.12, 38, C.walk, 0, 0.5, 0)); g.position.set(-15, 0.6, 1.5); g.rotation.y = -0.4; g.scale.setScalar(0.88); desk.position.set(20.5, 0.6, 1.5); desk.rotation.y = -0.14; desk.scale.setScalar(0.92); all.add(g, desk); return all;
}

/* ---------- 智能电车：靠近你的这半边车身切掉 ---------- */
function car(K) {
  const g = new THREE.Group(), PAINT = 0xe9dfcb, z0 = -12, hw = 13; const add = (...o) => g.add(...o);
  add(bx(74, 0.5, 34, C.tanPale, 0, 0, 0, 0.2), bx(70, 0.12, 30, C.walk, 0, 0.5, 0)); const y0 = 1.2;
  // 车身的侧影，往里推出半个车宽
  const S = new THREE.Shape(); S.moveTo(-32, 4.2); S.lineTo(-26.6, 4.2); S.absarc(-20.5, 5.6, 6.2, Math.PI + 0.22, -0.22, true); S.lineTo(14.6, 4.2); S.absarc(20.7, 5.6, 6.2, Math.PI + 0.22, -0.22, true); S.lineTo(32, 4.2); S.quadraticCurveTo(33.6, 6.5, 32.6, 9.6); S.quadraticCurveTo(28, 12.2, 17.5, 13); S.quadraticCurveTo(8, 20.4, -4, 20.6); S.quadraticCurveTo(-17, 20.4, -24.5, 14); S.lineTo(-31.6, 13.2); S.quadraticCurveTo(-33.6, 9, -32, 4.2);
  const W = new THREE.Path(); W.moveTo(-20.4, 13.6); W.quadraticCurveTo(-14, 18.6, -4.6, 19); W.lineTo(-4.6, 13.4); W.closePath(); const W2 = new THREE.Path(); W2.moveTo(-3.2, 13.4); W2.lineTo(-3.2, 19); W2.quadraticCurveTo(7, 18.8, 14, 13.1); W2.closePath(); S.holes.push(W, W2);
  const skin = (d, z, m) => { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: d, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 3, curveSegments: 20 }), m); o.position.set(0, y0, z); return shade(o); };
  add(skin(1.2, z0 - 0.6, mat(PAINT, { roughness: 0.35, metalness: 0.12 })));
  // 车顶、前后舱盖：只留远的一半
  const sheet = (pts, w, z, m) => { const P = pts.map(([x, y]) => new THREE.Vector2(x, y)), sh = new THREE.Shape([...P, ...P.slice().reverse().map((p) => new THREE.Vector2(p.x, p.y - 0.7))]), o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }), m); o.position.set(0, y0, z); return shade(o); }, paint = mat(PAINT, { roughness: 0.35, metalness: 0.12 });
  add(sheet([[-12, 19.6], [-4, 20.7], [4, 20], [8, 18.6]], 12, z0, paint), sheet([[18, 13.1], [26, 12.2], [32.4, 9.8]], 12, z0, paint), bx(1.5, 5.4, 12.4, PAINT, 32, y0 + 4.2, z0 + 6.1, 0.6), bx(1.5, 8.8, 12.4, PAINT, -32, y0 + 4.3, z0 + 6.1, 0.6), bx(0.5, 1.5, 5, C.red, -32.8, y0 + 9.6, z0 + 4, 0.2), sheet([[-31.8, 13.3], [-24.6, 14.1]], 12, z0, paint)); const glass = mat(0xc5d6db, { roughness: 0.08, metalness: 0.2 }); add(sheet([[8, 18.6], [17.6, 13.1]], 11.6, z0 + 0.4, glass), sheet([[-24.4, 14.2], [-12, 19.6]], 11.6, z0 + 0.4, glass));
  // 底盘和电池：两侧加起来是整辆车的宽
  add(bx(60, 1, 21, SILVER, 0, y0 + 3.2, 0, 0.2, metal), bx(28, 2.6, 21.6, 0xd2d5d6, -1, y0 + 3.6, 0, 0.3), bx(27, 0.3, 20.6, K.power, -1, y0 + 6.1, 0)); add(inst(roundBox(2.5, 1.1, 9.4, 0.2), mat(0xf1efe9), Array.from({ length: 18 }, (_, i) => [-1 - 11.9 + (i % 9) * 2.98, y0 + 6.9, i < 9 ? -5 : 5])));
  for (const x of [-20.5, 20.7]) for (const s of [-1, 1]) { const z = s * (hw - 1.4); add(rodZ(5.5, 3.2, 0x4b4d50, x, y0 + 5.2, z, { roughness: 0.8 }, 40), rodZ(3.7, 3.3, SILVER, x, y0 + 5.2, z + s * 0.1, metal, 40), rodZ(1.1, 3.6, C.tan, x, y0 + 5.2, z + s * 0.15, metal, 20)); for (let k = 0; k < 5; k++) { const o = bx(0.8, 2.7, 0.3, 0x9aa1a6, 0, 0, 0); o.position.set(x + Math.cos(k * 1.257) * 2.2, y0 + 5.2 + Math.sin(k * 1.257) * 2.2, z + s * 1.75); o.rotation.z = k * 1.257 + Math.PI / 2; add(o); } }
  // 前后电机，旁边的逆变器打开盖：后面用碳化硅，前面用硅的 IGBT
  for (const [x, s] of [[-20.5, 1], [20.7, -1]]) { add(rodZ(3.5, 9, 0xb4babf, x, y0 + 6.2, -1.6, metal), inst(new THREE.TorusGeometry(3.55, 0.16, 6, 28), mat(0x8f969c, metal), [-4.6, -3, -1.4, 0.2, 1.8].map((z) => [x, y0 + 6.2, z])), rodZ(1, 17, 0x8b9095, x, y0 + 5.2, 0, metal, 14), rodZ(2.6, 0.5, COPPER, x, y0 + 6.2, 3.1, metal)); add(bx(8.6, 1.6, 6.6, CASE, x + s * 0.4, y0 + 9.4, 2.2, 0.25), bx(8.2, 0.3, 6.1, K.power, x + s * 0.4, y0 + 11, 2.2), real(s > 0 ? 'sic' : 'igbt', 1.95, x + s * 0.4, y0 + 11.3, 2.2)); }
  // 座椅、仪表台、方向盘
  for (const x of [-10.5, 0.5]) add(bx(6, 1.8, 7.4, C.tanLight, x, y0 + 7.7, -5.6, 0.6), put(bx(1.7, 7.6, 7.2, C.tanLight, 0, 0, 0, 0.6), x - 3, y0 + 12.2, -5.6).rotateZ(0.2)); add(bx(3, 3.6, 19, 0xcfc6b6, 11.4, y0 + 7.6, -1.4, 0.8)); const wh = shade(new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.26, 8, 24), mat(0x5b5e61))); wh.position.set(8.4, y0 + 12.4, -5.6); wh.rotation.set(0, Math.PI / 2, 0); wh.rotateX(-0.35); add(wh);
  // 智驾电脑：主芯片、内存、单片机，摆在车厢中间最显眼的地方
  const Y = y0 + 8.9; add(bx(18.6, 0.7, 9.8, PCB, 0.2, y0 + 8.2, 6, 0.15), pad(6.8, 6.8, K.calc, -5.4, Y, 6), bx(6.2, 0.4, 6.2, 0x5b7a5e, -5.4, Y + 0.3, 6, 0.1), ...[-1, 1].flatMap((q) => [bx(6, 0.4, 0.5, SILVER, -5.4, Y + 0.6, 6 + q * 2.75, 0, metal), bx(0.5, 0.4, 5, SILVER, -5.4 + q * 2.75, Y + 0.6, 6, 0, metal)]), put(((o) => { o.scale.set(4.2, 5, 4.2); return o; })(die(1, 1, 0, 0, 0, dieTex([[8, 8, 90, 90, 1], [106, 8, 142, 60, 0], [106, 76, 66, 100, 3], [180, 76, 68, 100, 4], [8, 106, 90, 142, 2], [106, 184, 142, 64, 0]]))), -5.4, Y + 0.65, 6));
  const ram = group(pad(3.1, 3.9, K.store, 0, 0, 0), bx(2.6, 0.7, 3.4, EPOXY, 0, 0.35, 0, 0.1), text('内存', 2, 0.95, 0, 1.07, 0)); add(put(ram, -0.1, Y, 3.9), put(ram.clone(), -0.1, Y, 8.1)); add(pad(5.6, 4.4, K.calc, 5.2, Y, 3.6), real('mcu', 1.35, 5.2, Y + 0.3, 3.6), pad(5.6, 4.2, K.power, 5.2, Y, 8.4), real('signal', 1.33, 5.2, Y + 0.3, 8.4));
  // 眼睛：前挡上面的摄像头、车头雷达、车顶激光雷达；车灯
  const eye = (x, y, z) => group(bx(2.2, 0.4, 3, K.power, x, y, z, 0.1), bx(1.9, 2.2, 2.6, EPOXY, x, y + 0.4, z, 0.3), rodX(1, 0.9, 0x55595d, x + 1.2, y + 1.5, z, soft, 20), rodX(0.68, 1, 0x34506b, x + 1.3, y + 1.5, z, { roughness: 0.1, metalness: 0.5 }, 20)); add(eye(8.6, y0 + 18.2, -3.5), eye(8.6, y0 + 18.2, -8), bx(4.4, 1.4, 3.4, K.power, 1.6, y0 + 20.3, -5.6, 0.5), bx(5, 3.4, 4, CASE, 29.6, y0 + 4.2, 4.4, 0.25), bx(6.4, 0.5, 5, K.power, 29.6, y0 + 7.6, 4.4, 0.1), real('rf', 1.5, 29.6, y0 + 8.1, 4.4), bx(1, 1.8, 3.4, 0xfff6e2, 32.2, y0 + 8, -9, 0.4));
  // 高压线：电池接到电机
  const wire = (pts) => shade(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, 0.34, 7), mat(K.power))); add(wire([[13, y0 + 5.4, 7], [16, y0 + 7, 7.6], [18, y0 + 10, 4.6], [18.4, y0 + 10.6, 3]]), wire([[-15, y0 + 5.4, 7], [-17, y0 + 7.4, 7.6], [-18.6, y0 + 10, 4.6], [-19, y0 + 10.6, 3]]));
  g.rotation.y = -0.06; return g;
}
const MAKE = { server, pc, car };
export const machine = (id, K) => MAKE[id](K);
