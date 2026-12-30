// 拆解台：把一颗芯片放到跟前，外壳掀起，一层层分开悬着；点哪一层，别的层退成浅色，上面的再抬高一点让出视线。
// 每颗芯片有两台“戏”：stack 是分层，zoom 是再放大的那个小结构。模型在 calc.js、store.js、power.js，名字和讲解在 content/parts.js
import * as THREE from 'three';
import { mergeStatic, run } from '../world/optimize.js';
import { box, C } from '../kit.js';
import { PARTS } from '../content/parts.js';
import { PLINTH } from '../content/town.js';

const LOAD = { calc: () => import('./calc.js'), store: () => import('./store.js'), power: () => import('./power.js') };
export const fetchChip = (c) => LOAD[c.kind]();
const deg = THREE.MathUtils.degToRad, dirOf = (az, el) => { const [a, b] = [deg(az), deg(el)]; return new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); };
const TALL = 15, GAP = [1.15, 3], UP = 4.6, PALE = new THREE.Color(0xe6dfd3), v = new THREE.Vector3();

/* 一台戏：ids 从上到下；defs[id] 是一组模型，或 { g, high 分开后有多高, with 跟着谁走, on(k) 分开时自己怎么动, tip 引线指哪, tipAt 同上但高低写 0 到 1, gap 和下面隔多远, inner 装在透明的东西里, under 名牌放在脚下 } */
function rig(ids, defs, first, edge, spread, more) {
  const root = new THREE.Group(), items = ids.map((id, n) => {
    const raw = defs[id]; if (!raw) throw new Error(`没有 ${id} 的模型`); const d = raw.isObject3D ? { g: raw } : raw, g = new THREE.Group().add(d.g), leaves = d.leaves || []; d.on?.(0); g.updateMatrixWorld(true);
    run(mergeStatic(g, new Set(leaves), { material: edge, test: (o) => !o.isInstancedMesh && !o.material.transparent && (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere.radius > 0.5) }));
    const mats = new Map(), list = []; g.traverse((o) => { if (!o.material) return; if (!mats.has(o.material)) { const m = o.material.clone(); mats.set(o.material, m); m.userData = { c: m.color.clone(), e: m.emissive?.clone(), w: m.metalness, o: m.opacity }; } o.material = mats.get(o.material); o.userData.part = first + n; if (o.material.transparent) o.castShadow = false; list.push(o); });
    const b = new THREE.Box3().setFromObject(g); root.add(g); return { id, n, d, g, b, list, mats: [...mats.values()], open: 0, y: 0, to: 0, f: 0, ft: 0 };
  }), by = Object.fromEntries(items.map((x) => [x.id, x])), high = (x) => x.d.high || x.b.max.y - x.b.min.y;
  if (spread) { const l = items.filter((x) => !x.d.with).reverse(), sum = l.reduce((a, x) => a + high(x), 0), gap = Math.max(GAP[0], Math.min(GAP[1], (TALL - sum) / Math.max(1, l.length - 1))); let y = l[0].b.min.y; l.forEach((x, i) => { if (i) y += l[i].d.gap ?? gap; x.open = Math.max(0, y - x.b.min.y); y = x.b.min.y + x.open + high(x); }); for (const x of items) if (x.d.with) x.open = by[x.d.with].open; }
  // 分开以后，四个角牵着细线，看得出原来是怎么叠的
  const chain = spread ? items.filter((x) => !x.d.with).reverse() : [], wire = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(0, chain.length - 1) * 24), 3)), new THREE.LineBasicMaterial({ color: 0x8a7150, transparent: true, opacity: 0 })); wire.frustumCulled = false; wire.raycast = () => {}; root.add(wire);
  const aside = []; if (more) { more.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.castShadow = false; aside.push(o.material); } }); more.updateMatrixWorld(true); root.add(more); } // 箭头之类的点缀，没有名牌
  const box = new THREE.Box3(); for (const x of items) box.union(x.b); if (more) box.expandByObject(more);
  let k = 0, kt = 0, sel = -1, busy = true;
  const span = (x, y = x.to, o = kt) => ({ min: v.copy(x.b.min).setY(x.b.min.y + y).clone(), max: x.b.max.clone().setY(x.b.min.y + y + (o ? high(x) : x.b.max.y - x.b.min.y)) });
  function place() {
    for (const x of items) { x.g.position.y = x.y; x.d.on?.(k); for (const m of x.mats) { const u = m.userData, f = x.f; if (m.isMeshStandardMaterial) { m.color.copy(u.c).multiplyScalar(1 - 0.78 * f); m.emissive.copy(u.e).lerp(PALE, 0.62 * f); m.metalness = u.w * (1 - f); m.opacity = u.o; } else m.opacity = u.o * (1 - 0.8 * f); } }
    for (const m of aside) m.opacity = 1 - 0.75 * (Math.max(...items.map((x) => x.f)));
    const p = wire.geometry.attributes.position.array; let n = 0; for (let i = 0; i + 1 < chain.length; i++) { const a = chain[i], c = chain[i + 1], x0 = Math.max(a.b.min.x, c.b.min.x), x1 = Math.min(a.b.max.x, c.b.max.x), z0 = Math.max(a.b.min.z, c.b.min.z), z1 = Math.min(a.b.max.z, c.b.max.z), y0 = a.b.min.y + a.y + THREE.MathUtils.lerp(a.b.max.y - a.b.min.y, high(a), k), y1 = c.b.min.y + c.y; for (const [X, Z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { p.set([X, y0, Z, X, Math.max(y0, y1), Z], n); n += 6; } }
    wire.geometry.attributes.position.needsUpdate = true; wire.material.opacity = 0.55 * k * (sel < 0 ? 1 : 0.4);
  }
  return {
    root, items, span, box, body: items.reduce((b, x) => b.union(x.b), new THREE.Box3()), get k() { return k; }, get moving() { return busy; }, get out() { return kt === 1; },
    hint(yes) { const q = yes ? 0.07 : 0; if (kt === 1 || kt === q) return false; kt = q; for (const x of items) x.to = x.open * q; return busy = true; }, // 合着的时候，鼠标放上去，盖子轻轻抬一下
    aim(s, open) { sel = s; kt = open || s >= 0 ? 1 : 0; const top = s < 0 ? null : items[s]; for (const x of items) { const above = spread && top && (x.d.with || x.id) !== (top.d.with || top.id) && x.n < s; x.to = x.open * kt + (above ? UP : 0); x.ft = s >= 0 && x.n !== s ? 1 : 0; } busy = true; },
    step(dt, now) { if (!busy) return false; const q = now ? 1 : 1 - Math.exp(-dt * 5.5); let left = 0; const go = (a, b, e) => { const n = Math.abs(b - a) < e ? b : a + (b - a) * q; left += n === b ? 0 : 1; return n; }; k = go(k, kt, 0.002); for (const x of items) { x.y = go(x.y, x.to, 0.006); x.f = go(x.f, x.ft, 0.01); } place(); busy = left > 0; return true; },
    free() { root.traverse((o) => { o.geometry?.dispose(); }); for (const x of items) for (const m of x.mats) { m.map?.dispose(); m.dispose(); } wire.material.dispose(); },
  };
}

/* host 放名牌的那一层；beat(n) 点了第几层；narrow() 手机；room() 名牌能放的范围 */
export async function createStage(place, color, { host, edge, beat, part, narrow, room }) {
  const def = PARTS[place.id], mod = await fetchChip(place), made = mod.default[place.id](), n1 = def.parts.length, n2 = def.zoom.parts.length;
  const group = new THREE.Group(), body = new THREE.Group(); group.position.set(place.x, 0, place.z); body.position.y = PLINTH; group.add(body);
  const [pw, pd] = made.plinth || [18.4, 14.4]; group.add(box(pw - 1, 0.5, pd - 1, C.wallDark, 0, 0.16, 0, { cast: false }), box(pw, PLINTH - 0.5, pd, C.tanPale, 0, 0.5, 0, { r: 0.4 }), box(pw + 0.3, 0.42, pd + 0.3, color, 0, PLINTH - 1.15, 0, { r: 0.16 }));
  const A = rig(def.parts.map((p) => p[0]), made.stack, 1, edge, true), Z = rig(def.zoom.parts.map((p) => p[0]), made.zoom, n1 + 2, edge, false, made.zoomMore); body.add(A.root, Z.root); let on = A, cur = 0, hot = -1; Z.root.visible = false;
  const list = () => { const l = []; group.traverse((o) => { if (o.isMesh || o.isLine) l.push(o); }); return l; }, all = list();
  /* ---------- 名牌：排成一列，拉一根细线到自己那一层 ---------- */
  const NS = 'http://www.w3.org/2000/svg', layer = document.createElement('div'), svg = document.createElementNS(NS, 'svg'), sets = new Map(); layer.className = 'calls'; svg.setAttribute('aria-hidden', 'true'); layer.append(svg); host.after(layer);
  for (const [r, parts, first] of [[A, def.parts, 1], [Z, def.zoom.parts, n1 + 2]]) sets.set(r, r.items.map((x, i) => {
    const e = document.createElement('button'), l = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle'); e.type = 'button'; e.className = 'call'; e.tabIndex = -1; e.innerHTML = '<i></i><span></span>'; e.firstChild.textContent = i + 1; e.lastChild.textContent = parts[i][1]; e.dataset.part = first + i; c.setAttribute('r', 2.6); e.addEventListener('click', () => beat(cur === first + i ? (r === A ? 0 : n1 + 1) : first + i)); e.addEventListener('pointerenter', () => light(first + i)); e.addEventListener('pointerleave', () => light(-1)); layer.append(e); svg.append(l, c); return { e, l, c, x, no: first + i, w: 0, h: 0 }; }));
  // 合着的时候只有一块小牌子，在芯片头顶上
  const cue = document.createElement('button'), cueL = document.createElementNS(NS, 'path'); let cueW = 0, cueH = 0; cue.type = 'button'; cue.className = 'call cue'; cue.tabIndex = -1; cue.textContent = '点一下芯片，拆开看'; cue.addEventListener('click', part); layer.append(cue); svg.append(cueL);
  const shut = () => on === A && !A.out; const paint = () => { cue.hidden = !shut(); cueL.style.display = shut() ? '' : 'none'; for (const [r, t] of sets) for (const q of t) { const show = r === on && !shut(); q.e.hidden = !show; q.l.style.display = q.c.style.display = show ? '' : 'none'; const k = q.no === cur ? 'on' : q.no === hot ? 'hot' : ''; q.e.className = `call ${k}`; q.l.setAttribute('class', k); q.c.setAttribute('class', k); } };
  function light(no) { if (no === hot) return; hot = no; paint(); }
  const p = new THREE.Vector3();
  function tags(camera, W, H) {
    if (shut()) { cueW ||= cue.offsetWidth; cueH ||= cue.offsetHeight; const f = room(), { min, max } = A.body; let x0 = Infinity, x1 = -Infinity, y = Infinity; for (let j = 0; j < 8; j++) { p.set(j & 1 ? max.x : min.x, j & 2 ? max.y : min.y, j & 4 ? max.z : min.z).add(body.position).add(group.position).project(camera); const X = ((p.x + 1) * W) / 2; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y = Math.min(y, ((1 - p.y) * H) / 2); } p.set((min.x + max.x) / 2, max.y, (min.z + max.z) / 2).add(body.position).add(group.position).project(camera); const cx = Math.max(f.x0 + cueW / 2, Math.min(f.full - cueW / 2, (x0 + x1) / 2)), top = Math.max(f.y0, y - cueH - 12), ty = ((1 - p.y) * H) / 2; cue.style.transform = `translate(${Math.round(cx - cueW / 2)}px, ${Math.round(top)}px)`; cueL.setAttribute('d', `M${cx} ${top + cueH}L${((p.x + 1) * W) / 2} ${ty}`); return; }
    const t = sets.get(on), f = room(), over = on === Z && made.zoomOver, right = narrow(), sign = right ? 1 : -1; let far = right ? -Infinity : Infinity, wide = 0;
    for (const q of t) {
      if (!q.w) { q.w = q.e.offsetWidth; q.h = q.e.offsetHeight; } wide = Math.max(wide, q.w); const { b, d } = q.x, y = on === Z && d.tip ? 0 : (b.min.y + b.max.y) / 2; let best = null;
      const pts = d.tipAt ? [[d.tipAt[0], b.min.y + d.tipAt[1] * THREE.MathUtils.lerp(b.max.y - b.min.y, d.high || b.max.y - b.min.y, on.k), d.tipAt[2]]] : d.tip ? [d.tip] : [[b.min.x, y, b.min.z], [b.max.x, y, b.min.z], [b.min.x, y, b.max.z], [b.max.x, y, b.max.z]]; for (const a of pts) { p.set(a[0], a[1] + q.x.y, a[2]).add(body.position).add(group.position).project(camera); const X = ((p.x + 1) * W) / 2, Y = ((1 - p.y) * H) / 2; if (!best || (X - best[0]) * sign > 0) best = [X, Y]; }
      q.at = best; if (!over) far = right ? Math.max(far, best[0]) : Math.min(far, best[0]);
    }
    if (over) { // 一样样从左排到右的，名牌就放在各自头顶（或脚下），放不下就再挪远一点
      const put = []; for (const q of t.slice().sort((a, b) => a.at[0] - b.at[0])) { const [ax, ay] = q.at, dir = q.x.d.under ? 1 : -1; let x = Math.max(f.x0, Math.min(f.full - q.w, ax - q.w / 2)), y = ay + dir * (right ? 20 : 30) - q.h / 2; for (let i = 0; i < 9; i++) { const u = f.S.find((r) => x < r.right + 6 && x + q.w + 6 > r.left && y < r.bottom && y + q.h > r.top && r.left > f.x0 + 60 && r.top > f.y0); if (u && u.left - q.w - 7 > f.x0) x = u.left - q.w - 7; const c = put.find((r) => x < r[0] + r[2] + 5 && x + q.w + 5 > r[0] && y < r[1] + r[3] + 4 && y + q.h + 4 > r[1]); if (!c) break; y = dir > 0 ? c[1] + c[3] + 4 : c[1] - q.h - 4; } y = Math.max(f.y0, Math.min(f.y1 - q.h, y)); for (const c of put) if (x < c[0] + c[2] + 5 && x + q.w + 5 > c[0] && y < c[1] + c[3] + 4 && y + q.h + 4 > c[1]) x = Math.min(f.full - q.w, c[0] + c[2] + 5); put.push([x, y, q.w, q.h]); const lx = Math.max(x + 12, Math.min(x + q.w - 12, ax)); q.e.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; q.l.setAttribute('d', `M${lx} ${y + q.h / 2}L${ax} ${ay}`); q.c.setAttribute('cx', ax); q.c.setAttribute('cy', ay); }
      return;
    }
    if (on === Z) for (let j = 0; j < 8; j++) { const b = Z.body; p.set(j & 1 ? b.max.x : b.min.x, j & 2 ? b.max.y : b.min.y, j & 4 ? b.max.z : b.min.z).add(body.position).add(group.position).project(camera); const X = ((p.x + 1) * W) / 2; far = right ? Math.max(far, X) : Math.min(far, X); }
    const x = right ? Math.max(f.x0 + wide * 0.5, Math.min(f.x1 - wide, far + 22)) : Math.min(f.x1, Math.max(f.x0 + wide, far - 34)), step = Math.min(t[0].h + 5, (f.y1 - f.y0) / t.length), o = t.slice().sort((a, b) => a.at[1] - b.at[1] || a.no - b.no), Y = o.map((q) => Math.max(f.y0 + step / 2, Math.min(f.y1 - step / 2, q.at[1])));
    for (let i = 1; i < Y.length; i++) Y[i] = Math.max(Y[i], Y[i - 1] + step); const low = Y.at(-1) - (f.y1 - step / 2); if (low > 0) { Y[Y.length - 1] -= low; for (let i = Y.length - 2; i >= 0; i--) Y[i] = Math.min(Y[i], Y[i + 1] - step); }
    o.forEach((q, i) => { const y = Y[i], [ax, ay] = q.at, off = ax < 0 || ax > W || ay < f.y0 - 40 || ay > f.y1 + 60; q.e.style.transform = `translate(${Math.round(right ? x : x - q.w)}px, ${Math.round(y - q.h / 2)}px)`; const mid = x - sign * 12; q.l.setAttribute('d', off ? '' : `M${x} ${y}L${mid} ${y}L${ax} ${ay}`); q.c.setAttribute('cx', off ? -9 : ax); q.c.setAttribute('cy', off ? -9 : ay); });
  }
  const api = {
    id: place.id, group, list: all, n1, n2, get zoom() { return on === Z; }, get wide() { return on === Z && !!made.zoomOver; }, get cur() { return cur; }, get shut() { return shut(); }, hint: (yes) => shut() && A.hint(yes), rigs: { A, Z }, light,
    // 换到第几层。0 整颗；1..n1 分层；n1+1 再放大；再往后是小结构的零件。返回是不是换了一台戏（要淡入淡出）
    set(n, open, now) { cur = n; const r = n > n1 ? Z : A, swap = r !== on; on = r; A.root.visible = on === A; Z.root.visible = on === Z; if (on === A) A.aim(n - 1, open); else { Z.aim(n - n1 - 2, true); } if (now || swap) on.step(0, true); paint(); return swap; },
    step(dt, now) { return on.step(dt, now); }, tags,
    // 取景：要装进画面的点（台座也算）、从哪边看。选中一层时，上面抬起来的那几层可以出画
    view(n, open) {
      const z = n > n1, r = z ? Z : A, i = z ? n - n1 - 2 : n - 1, one = i >= 0, off = v.copy(group.position).add(body.position).clone(), pts = [], add = ({ min, max }, m = 0) => { for (let j = 0; j < 8; j++) pts.push(new THREE.Vector3(j & 1 ? max.x + m : min.x - m, j & 2 ? max.y + m * 0.7 : min.y - m * 0.7, j & 4 ? max.z + m : min.z - m).add(off)); };
      const base = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => new THREE.Vector3(group.position.x + (j & 1 ? pw / 2 : -pw / 2), j & 2 ? PLINTH : 0, group.position.z + (j & 4 ? pd / 2 : -pd / 2)));
      if (one && !z) { add(r.span(r.items[i]), 0.8); for (const x of r.items.slice(i + 1)) add(r.span(x)); } else for (const x of r.items) add(r.span(x, z ? 0 : (open ? x.open : 0), open || z)); if (z && !one) add(r.box); const c = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3()), d = (z ? made.zoomView : made.view) || (z ? [-24, 18] : one ? [-32, 33] : [-32, open ? 25 : 28]); return { pts: [...pts, ...base], sets: [pts, base], c, dir: dirOf(...d) };
    },
    // 点到了第几层；隔着透明的外层，也能点到里面的小东西
    hit(ray) { const l = ray.intersectObjects(all, false).filter((x) => { for (let o = x.object; o; o = o.parent) if (!o.visible) return false; return x.object.isMesh; }), no = (x) => x.object.userData.part || 0, solid = l.findIndex((x) => !x.object.material.transparent), h = l.slice(0, solid < 0 ? l.length : solid + 1).find((x) => on.items.some((q, i) => q.d.inner && no(x) === i + (on === A ? 1 : n1 + 2))) || l[0]; return h ? no(h) : -1; },
    drop() { layer.remove(); A.free(); Z.free(); },
  };
  api.set(0, false, true); A.step(0, true); Z.aim(-1, true); Z.step(0, true); return api;
}
