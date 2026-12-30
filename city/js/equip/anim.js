// 设备园区的动画：机器内部的运动，以及参观路线里那片“你的晶圆”。
// 全部写成时间 t 的函数，方便暂停和合并模型。
import * as THREE from 'three';
import { makeHeroWafer, RAIL, HALL, ROWS } from './factory.js';

export function machineUpdater(factory) {
  const A = factory.anim;
  const cBase = A.cmp.cArm.rotation.y;
  const cart0 = factory.carts.map((c) => c.position.x);
  const wrap = (x, a, b) => { const L = b - a; return a + ((((x - a) % L) + L) % L); };
  // active：只有正在看的那台机器会动（'*' = 全部，只在加载时用来找出会动的零件）
  return (t, active) => {
    const on = (id) => active === '*' || active === id;
    if (on('track')) {
      A.track.coater.userData.spinner.rotation.y = t * 1.8;
      A.track.developer.userData.spinner.rotation.y = t * 1.2;
      A.track.robot.position.x = Math.sin(t * 0.6) * 2.2;
      A.track.robot.userData.arm.rotation.y = Math.sin(t * 1.3) * 1.2;
    }
    if (on('scanner')) {
      const [sa, sb] = A.scanner.waferStage.userData.stages;
      sa.position.x = -0.6 + Math.sin(t * 0.8) * 0.12; sa.position.z = 0.35 + Math.sin(t * 0.7) * 0.08;
      sb.position.x = 0.95 + Math.sin(t * 1.1) * 0.1;
      A.scanner.reticleStage.userData.reticle.position.x = -Math.sin(t * 0.8) * 0.25;
      A.scanner.beam.material.opacity = 0.18 + 0.12 * Math.sin(t * 1.2);
    }
    if (on('etch')) {
      A.etch.robotArm.rotation.y = t * 0.3;
      for (const p of A.etch.plasmas) {
        p.material.opacity = 0.3 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.2 + p.userData.phase));
        p.scale.y = 0.9 + 0.15 * Math.sin(t * 1.4 + p.userData.phase);
      }
    }
    if (on('clean')) {
      for (const sp of A.clean.spinners) sp.rotation.y = t * 1.6;
      const bot = A.clean.robot.userData.bot;
      bot.position.z = -0.6 + Math.sin(t * 0.7) * 0.9; bot.userData.arm.rotation.y = Math.sin(t * 1.4) * 1.5;
    }
    if (on('depo')) {
      A.depo.robotArm.rotation.y = -t * 0.25;
      for (const h of A.depo.heaters) h.material.emissiveIntensity = 0.7 + 0.3 * Math.sin(t * 2);
    }
    if (on('strip')) {
      A.strip.glows.forEach((g, i) => { g.material.opacity = 0.28 + 0.2 * (0.5 + 0.5 * Math.sin(t * 3.2 + i)); });
    }
    if (on('metro')) {
      A.metro.xy.position.x = Math.sin(t * 0.9) * 0.35; A.metro.xy.position.z = Math.cos(t * 0.6) * 0.25;
      A.metro.beam.material.opacity = 0.35 + 0.3 * Math.sin(t * 1.2);
    }
    if (on('implant')) {
      const I = A.implant;
      I.beamMat.opacity = 0.6 + 0.2 * Math.sin(t * 1.2);
      I.arc.scale.setScalar(0.85 + 0.25 * (0.5 + 0.5 * Math.sin(t * 1.5)));
      const sw = Math.sin(t * 1.1);
      I.sweep.rotation.y = sw * 0.5; I.par.position.z = -0.2 - sw * 0.3;
      I.fanMat.opacity = 0.14 + 0.06 * Math.sin(t * 3);
      I.platen.position.y = 1.3 + Math.sin(t * 0.9) * 0.22;
    }
    if (on('cmp')) {
      const M = A.cmp;
      M.turn.rotation.y = t * 0.6; M.spin.rotation.y = t * 0.8;
      M.swing.rotation.y = Math.sin(t * 0.8) * 0.13; M.cArm.rotation.y = cBase + Math.sin(t * 0.55) * 0.3;
      M.disk.rotation.y = t * 0.9; M.dryer.rotation.y = t * 1.6;
      for (const d of M.drops) {
        const f = (t * 0.9 + d.userData.phase) % 1;
        d.position.y = d.userData.top - (d.userData.top - d.userData.bottom) * f * f; d.visible = f < 0.96;
      }
      for (const r of M.rollers) r.rotation.x = t * 1.2;
    }
    if (on('furnace')) {
      const F = A.furnace, k = 0.5 + 0.5 * Math.sin(t * 0.8);
      F.coil.emissiveIntensity = 0.6 + 0.35 * k; F.hot.emissiveIntensity = 0.35 + 0.4 * k; F.lamp.emissiveIntensity = 0.7 + 0.4 * k; F.boat.rotation.y = t * 0.25;
    }
    if (on('plating')) A.plating.spins.forEach((s, i) => { s.rotation.y = t * (i === 1 ? 0.3 : 0.9); });
    if (on('parts')) { A.parts.rotor.rotation.y = t * 0.8; A.parts.gate.position.y = 0.56 + 0.12 * (0.5 + 0.5 * Math.sin(t * 0.7)); }
    factory.carts.forEach((c, i) => { c.position.x = wrap(cart0[i] + c.userData.speed * t * 0.5, HALL.x0 + 2, HALL.x1 - 2); });
  };
}

/* ---------- 你的晶圆：参观时跟着走 ---------- */
const COL = { si: '#9b9ea3', ox: '#a9c3c9', film: '#7f93a6', resist: '#d9b77e', exposed: '#f1dfb8', metal: '#c07a4a' };
function waferTexture(base, lines) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  if (lines) {
    g.fillStyle = lines;
    for (let x = 0; x < 256; x += 32) for (let y = 0; y < 256; y += 32) for (let k = 0; k < 4; k++) g.fillRect(x + 5 + k * 6, y + 5, 3, 22);
    g.strokeStyle = 'rgba(0,0,0,.14)';
    for (let x = 0; x <= 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.moveTo(0, x); g.lineTo(256, x); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 每一步晶圆表面的样子 [底色, 图案颜色]
const LOOK = {
  bare: [COL.si], clean: ['#b4b8bd'], oxide: [COL.ox], film: [COL.film], resist: [COL.resist], exposed: [COL.resist, COL.exposed], developed: [COL.resist, COL.film],
  etched: [COL.resist, COL.si], stripped: [COL.film, COL.si], implant: [COL.film, '#8c6fa8'], anneal: [COL.film, '#a07cc0'], seed: ['#dcb795', '#c89468'], fill: [COL.metal], cmp: [COL.film, COL.metal], inspect: [COL.film, COL.metal],
};
// 参观步骤 → factory.js 里晶圆的停靠点；没列的停在那台机器的装片口
const ANCHOR = { bare: 'start', clean: 'clean', film: 'film', resist: 'coat', exposed: 'expose', developed: 'develop', etched: 'etch', stripped: 'strip', inspect: 'inspect' };

export function heroWafer(factory, group) {
  const hero = makeHeroWafer(); hero.visible = false; hero.userData.dynamic = true; hero.scale.setScalar(1.3);
  group.add(hero);
  const tex = {}, A = factory.anchors;
  const on = (id, x, y, z) => ({ pos: factory.stations[id].group.localToWorld(new THREE.Vector3(x, y, z)) }); // 机器自己的坐标 → 小区坐标
  // 炉管：晶圆躺在炉口下面的石英舟上；种子层：机械手正把它从传送腔送进镀膜腔；都放在看得见的地方
  const MORE = { oxide: on('furnace', -0.9, 2.64, -0.22), anneal: on('furnace', 2.35, 1.28, -0.4), seed: on('depo', 0.95, 1.45, -0.75), fill: on('plating', -0.1, 1.56, 0.05), implant: on('implant', 0, 1.35, 1.9), cmp: on('cmp', 0, 1.35, 1.9) };
  const place = (st) => (ANCHOR[st] ? A[ANCHOR[st]] : MORE[st]);
  let state = null, move = null; const tmp = new THREE.Vector3();
  const Y = RAIL.y - 0.55, aisle = (z) => 2.1 + ROWS[z > 0.5 ? 1 : 0].z; // 这一排的参观通道
  function show(st, animate) {
    if (!st || !LOOK[st]) { hero.visible = false; state = null; move = null; return; }
    if (state === st && hero.visible) return;
    const a = place(st), from = hero.visible ? hero.position.clone() : null;
    state = st; hero.visible = true;
    tex[st] ||= waferTexture(...LOOK[st]);
    hero.userData.topMat.map = tex[st]; hero.userData.topMat.needsUpdate = true;
    if (!from || !animate) { hero.position.copy(a.pos); move = null; return; }
    const entry = a.approach ? a.approach.map((p) => p.clone()) : [];
    const Z0 = aisle(from.z), Z = aisle(a.pos.z), pts = [from, new THREE.Vector3(from.x, from.y, Z0), new THREE.Vector3(from.x, Y, Z0), new THREE.Vector3(a.pos.x, Y, Z), new THREE.Vector3(entry[0]?.x ?? a.pos.x, entry[0]?.y ?? a.pos.y, Z), ...entry, a.pos.clone()];
    const lens = pts.slice(1).map((p, i) => p.distanceTo(pts[i]));
    move = { pts, lens, total: lens.reduce((x, y) => x + y, 0), start: performance.now(), dur: 2600 };
  }
  function tick(t) {
    if (!hero.visible) return;
    if (move) {
      const k = Math.min(1, (performance.now() - move.start) / move.dur);
      let d = move.total * (k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2);
      for (let i = 0; i < move.lens.length; i++) {
        if (d <= move.lens[i] || i === move.lens.length - 1) { hero.position.lerpVectors(move.pts[i], move.pts[i + 1], Math.min(1, d / (move.lens[i] || 1))); break; }
        d -= move.lens[i];
      }
      if (k >= 1) move = null;
    } else {
      const a = place(state);
      if (a.follow) { a.follow.getWorldPosition(tmp); group.worldToLocal(tmp); hero.position.set(tmp.x, tmp.y + (a.followDy ?? 0.125), tmp.z); }
    }
    hero.userData.ring.material.opacity = 0.45 + 0.3 * Math.sin(t * 1.5);
  }
  return { show, tick, hero, moving: () => !!move };
}
