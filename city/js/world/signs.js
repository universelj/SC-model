// 说明牌：字不浮在空中，写在模型脚下的斜面石座上，像展馆里的展签；城名铺在地上，城门的字做成匾。
// 镜头转到哪一边，牌子就摆到模型的哪一边脚下，所以永远是正的，不会看到反字。全部并成两块网格：石座一块，字一块
import * as THREE from 'three';
import { C, FONT } from '../kit.js';

const TILT = THREE.MathUtils.degToRad(44), PX = 72, SIZE = 2048; // 斜面往后仰多少；一行字在图上多少像素高；整张字图多大
const INK = '#5f4b34', PALE = '#fbf7ee', TAN = '#8a7150', LINE = '#e0d3bc', TAG = '#ebe1cf'; // 字用棕色、不用黑色，边也淡：牌子退到模型后面去

/* 牌子 it：{ id, key, text, short, tag, css 底色, dot 色点, x, z, a, c 模型半宽半深, y 地面高, h 牌面高, max 最宽, gap 离模型多远, slide 往旁边挪多少（按朝向 0 南 1 东 2 北 3 西）, side 某个朝向单独的 gap 和 slide, lift 底座垫高多少, to / row 机器里的芯片：细线指到哪、和谁排一排, style: 'plate' | 'ground' | 'plaque' } */
export function createSigns(soft) {
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })), body = new THREE.Mesh(new THREE.BufferGeometry(), soft); face.renderOrder = 11; body.castShadow = body.receiveShadow = true;
  const wire = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, side: THREE.DoubleSide, toneMapped: false })); wire.renderOrder = 10; wire.visible = false; // 细线画在最上面，不会被机箱挡断
  const group = new THREE.Group(); group.add(body, face, wire); for (const o of [face, body, wire]) o.frustumCulled = false;
  const cells = new Map(); let sx = 0, sy = 0, row = 0, full = false, list = [], side = -1, stamp = '';
  const font = (px, w = 500) => `${w} ${px}px ${FONT}`;

  // 一块牌面画一次，记住它在图上的位置
  function cell(it) {
    const key = [it.style, it.text, it.tag, it.css, it.dot, it.sub].join('|'); if (cells.has(key)) return cells.get(key);
    const big = it.style === 'ground' ? 2.4 : it.style === 'plaque' ? 1.3 : 1, H = Math.round(PX * big), fs = Math.round(H * (it.style === 'ground' ? 0.86 : 0.66)), ts = Math.round(H * (it.style === 'ground' ? 0.42 : 0.42)), pad = it.style === 'ground' ? 8 : Math.round(H * 0.26), gap = Math.round(H * 0.2);
    const heavy = it.style === 'ground' ? 700 : undefined; g.font = font(fs, heavy); const tw = g.measureText(it.text).width; g.font = font(ts); const gw = it.tag ? g.measureText(it.tag).width + ts * 0.9 : 0; g.font = font(fs * 0.7); const uw = it.sub ? g.measureText(it.sub).width + gap * 1.4 : 0; const dw = it.dot ? fs * 0.42 : 0;
    const w = Math.ceil(pad * 2 + tw + (gw && gw + gap) + (dw && dw + gap * 0.8) + uw); if (sx + w + 6 > SIZE) { sx = 0; sy += row + 6; row = 0; } if (sy + H > SIZE) { if (full) console.warn('字图放不下', it.text); full = true; return { u0: 0, v0: 0, u1: 0, v1: 0, k: w / H }; }
    const X = sx, Y = sy, cy = Y + H / 2; let x = X + pad; g.textBaseline = 'middle'; g.textAlign = 'left';
    if (it.style !== 'ground') { g.fillStyle = it.css || (it.style === 'plaque' ? TAN : PALE); g.fillRect(X - 1, Y - 1, w + 2, H + 2); g.lineWidth = 2; g.strokeStyle = it.css || it.style === 'plaque' ? 'rgba(255,255,255,.4)' : LINE; g.strokeRect(X + 6, Y + 6, w - 12, H - 12); }
    const light = it.css || it.style === 'plaque', main = light ? '#fff' : it.style === 'ground' ? TAN : INK;
    if (dw) { g.fillStyle = it.dot; g.beginPath(); g.roundRect(x, cy - dw / 2, dw, dw, 5); g.fill(); x += dw + gap * 0.8; }
    if (gw) { const soft = it.style === 'plate'; g.fillStyle = soft ? TAG : TAN; g.beginPath(); g.roundRect(x, cy - ts * 0.78, gw, ts * 1.56, ts * 0.4); g.fill(); g.fillStyle = soft ? TAN : '#fff'; g.font = font(ts); g.fillText(it.tag, x + ts * 0.45, cy + ts * 0.06); x += gw + gap; }
    g.fillStyle = main; g.font = font(fs, heavy); g.fillText(it.text, x, cy + fs * 0.05); x += tw; if (uw) { g.font = font(fs * 0.7); g.fillText(it.sub, x + gap * 1.4, cy + fs * 0.1); }
    sx += w + 6; row = Math.max(row, H); tex.needsUpdate = true; const c = { u0: X / SIZE, v0: 1 - (Y + H) / SIZE, u1: (X + w) / SIZE, v1: 1 - Y / SIZE, k: w / H }; cells.set(key, c); return c;
  }

  // 摆：q = 0 南 1 东 2 北 3 西，镜头在哪边就摆哪边
  const col = new THREE.Color(), paint = (h) => col.setHex(h).toArray(), BODY = paint(C.tanPale), TRIM = paint(C.tanLight);
  function lay() {
    let P = [], K = [], I = []; const LP = [], LK = [], LI = [], FP = [], FU = [], FI = [], quad = (a, b, c, d, color) => { const o = P.length / 3; for (const p of [a, b, c, d]) { P.push(p.x, p.y, p.z); K.push(...color); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const lead = (p, e, color) => { const keep = [P, K, I], k = col.setHex(color).toArray(); [P, K, I] = [LP, LK, LI]; for (const w of [new THREE.Vector3(0.13, 0, 0), new THREE.Vector3(0, 0.13, 0), new THREE.Vector3(0, 0, 0.13)]) quad(p.clone().sub(w), p.clone().add(w), e.clone().add(w), e.clone().sub(w), k);
      const at = (x, y, z) => p.clone().add(new THREE.Vector3(x, y, z)), s = 0.62; quad(at(-s, 0, 0), at(0, 0, s), at(s, 0, 0), at(0, 0, -s), k); quad(at(-s, 0, 0), at(0, s, 0), at(s, 0, 0), at(0, -s, 0), k); [P, K, I] = keep; }; // 从芯片连到自己的牌子，一头一个小菱形
    for (const it of list) {
      let c = cell(it), h = it.h, w = h * c.k; if (it.max && w > it.max) { if (it.short && it.short !== it.text && it.max / w < 0.86) { c = cell({ ...it, text: it.short }); w = h * c.k; } if (w > it.max) { h *= Math.max(0.6, it.max / w); w = h * c.k; } }
      const q = it.style === 'plaque' ? (side === 2 ? 2 : 0) : it.style === 'ground' ? (side === 2 ? 2 : 0) : side, th = (q * Math.PI) / 2, n = new THREE.Vector3(Math.round(Math.sin(th)), 0, Math.round(Math.cos(th))), r = new THREE.Vector3(n.z, 0, -n.x), off = it.row ? (() => { const o = it.row.map((t) => [t, t.at.x * r.x + t.at.z * r.z]).sort((a, b) => a[1] - b[1]).findIndex(([t]) => t.at === it.to), W = 2 * (q % 2 ? it.c : it.a), n = it.row.length, step = it.pitch, mid = it.row.reduce((s, t) => s + (t.at.x - it.x) * r.x + (t.at.z - it.z) * r.z, 0) / n, room = (W - step * n) / 2; return Math.max(-room, Math.min(room, mid)) + (o - (n - 1) / 2) * step; })() : it.side?.[q]?.slide ?? it.slide?.[q] ?? 0, at = (s, y, out) => new THREE.Vector3(it.x, y, it.z).addScaledVector(r, s + off).addScaledVector(n, out);
      const reach = (q % 2 ? it.a : it.c) || 0, f = FP.length / 3; let A, B, D, E;
      if (it.style === 'ground') { const y = it.y; [A, B, D, E] = [at(-w / 2, y, h / 2), at(w / 2, y, h / 2), at(w / 2, y, -h / 2), at(-w / 2, y, -h / 2)]; } else {
        const t = it.style === 'plaque' ? 0.2 : TILT, W = w / 2 + 0.22 * h * 0.5, back = reach + (it.side?.[q]?.gap ?? it.gap ?? 0.6), out = back + (h + 0.1 * h) * Math.sin(t), lip = it.style === 'plaque' ? 0 : 0.14 * h + (it.lift || 0), y0 = it.y, y1 = y0 + lip, y2 = y1 + 1.1 * h * Math.cos(t), foot = it.style === 'plaque' ? back - 0.5 : back;
        // 楔形石座：前沿一道边，斜面放字，两侧和背面收住
        const a0 = at(-W, y0, out), b0 = at(W, y0, out), a1 = at(-W, y1, out), b1 = at(W, y1, out), a2 = at(-W, y2, back), b2 = at(W, y2, back), a3 = at(-W, y0, foot), b3 = at(W, y0, foot);
        quad(a0, b0, b1, a1, TRIM); quad(a1, b1, b2, a2, BODY); quad(b0, b3, b2, b1, TRIM); quad(a3, a0, a1, a2, TRIM); quad(b3, a3, a2, b2, TRIM);
        if (it.to) lead(it.to, at(0, y2, back), it.line);
        const u = a2.clone().sub(a1).normalize(), nn = n.clone().multiplyScalar(Math.cos(t)).addScaledVector(new THREE.Vector3(0, 1, 0), Math.sin(t)), m = a1.clone().add(b1).multiplyScalar(0.5).addScaledVector(u, 0.05 * h).addScaledVector(nn, 0.03 * h);
        A = m.clone().addScaledVector(r, -w / 2); B = m.clone().addScaledVector(r, w / 2); D = B.clone().addScaledVector(u, h); E = A.clone().addScaledVector(u, h);
      }
      it.quad = [A, B, D, E]; for (const p of it.quad) FP.push(p.x, p.y, p.z); FU.push(c.u0, c.v0, c.u1, c.v0, c.u1, c.v1, c.u0, c.v1); FI.push(f, f + 1, f + 2, f, f + 2, f + 3);
    }
    const set = (o, p, extra, i) => { o.geometry.dispose(); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); for (const [k, a, s] of extra) G.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); G.setIndex(i); o.geometry = G; o.visible = i.length > 0; };
    set(body, P, [['color', K, 3]], I); body.geometry.computeVertexNormals(); set(wire, LP, [['color', LK, 3]], LI); set(face, FP, [['uv', FU, 2]], FI);
  }
  return {
    group, get list() { return list; },
    set(l) { const k = l.map((x) => [x.id, x.text, x.h, x.gap]).join('|'); if (k === stamp) return false; stamp = k; list = l; if (side >= 0) lay(); return true; },
    // 镜头绕到另一边才换边；留 8 度余量，停在交界处不会来回跳
    turn(camera, target) { const a = Math.atan2(camera.position.x - target.x, camera.position.z - target.z) / (Math.PI / 2), at = ((side % 4) + 4) % 4, d = side < 0 ? 9 : Math.abs(((a - at + 6) % 4) - 2); if (d < 0.59) return false; const q = ((Math.round(a) % 4) + 4) % 4; if (q === side) return false; side = q; lay(); return true; },
  };
}
