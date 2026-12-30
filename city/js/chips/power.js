// 六种“管电和感知”的芯片的拆解模型。写法同 store.js
import { K, metal, shiny, dull, satin, clear, domes, G, at, B, Y, lattice, balls, posts, bricks, paint, decal, floor, tiles, chip, board, caps, word, shell, wires, tube, legs, arrow } from './bits.js';

const band = (n, x0, x1) => Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1)), ALU = 0xe4e8ea, both = [-1, 1];
const move = (list, x, z = 0) => list.map(([a, y, b, ...r]) => [a + x, y, b + z, ...r]);
export default {
  /* ---------- 电源管理：四边没有长脚，底下一大块散热铜 ---------- */
  pmic() {
    const X = -3.4, S = 8.4, u = band(7, -3, 3), pad = [0, 1, 2, 3].flatMap((q) => u.map((t) => [...(q === 0 ? [t, 3.7] : q === 1 ? [3.7, t] : q === 2 ? [t, -3.7] : [-3.7, t]), q])), y0 = 0.98;
    return {
      plinth: [20, 14.4],
      stack: {
        shell: { gap: 2.6, g: at(shell(S, 1.75, S, '电源', { y: y0 + 0.28, fs: 1.7 }), X) },
        wire: { tipAt: [-6.9, 0.05, -2.85], g: wires(pad.map(([x, z]) => { const k = Math.max(Math.abs(x), Math.abs(z)); return [[X + (x / k) * 1.65, y0 + 0.86, (z / k) * 1.65], [X + x * 0.95, y0 + 0.3, z * 0.95], 0.6]; }), 0.062) },
        die: chip(4.2, 0.42, 4.2, [[0.03, 0.03, 0.3, 0.45, 'ana', '看电压'], [0.36, 0.03, 0.3, 0.45, 'logic', '指挥'], [0.69, 0.03, 0.28, 0.45, 'sram', '记设定'], [0.03, 0.52, 0.45, 0.45, 'hot', '开关'], [0.52, 0.52, 0.45, 0.45, 'hot', '开关']], X, y0 + 0.44, 0),
        frame: { tipAt: [-7.4, 0.5, -3], g: G(B(5.3, 0.28, 5.3, K.copper, X, y0, 0, metal, 0.08), B(4.1, 0.12, 4.1, K.glue, X, y0 + 0.3, 0, dull), bricks(pad.map(([x, z, q]) => [X + x, y0, z, q % 2 ? Math.PI / 2 : 0]), 0.5, 0.28, 0.95, K.copper, metal, (a) => a[3])) },
        board: { tipAt: [-9.2, 0.1, -6.2], g: G(board(18.4, 0.7, 12.4, K.pcb2, { n: 4 }), B(5.2, 0.05, 5.2, K.tin, X, 0.72, 0, metal), bricks(pad.map(([x, z, q]) => [X + x, 0.72, z, q % 2 ? Math.PI / 2 : 0]), 0.5, 0.05, 0.95, K.tin, metal, (a) => a[3]), B(4.4, 2.7, 4.4, 0x6b7076, 5.2, 0.72, -2.2, dull, 0.35), B(4.5, 0.5, 1.5, K.copper, 5.2, 0.74, -2.2, metal), word('电感', 1.25, 5.2, 3.42, -2.2, '#e8e4dc'), caps(lattice(4, 2, 1.15, 1.2, 0.72).map(([x, y, z]) => [x + 5.2, y, z + 2.9]), 2.1), caps(band(8, -7.6, 1).map((x) => [x, 0.72, 5.3]), 1.1), caps(band(6, -6.4, 0).map((x) => [x, 0.72, -5.4]), 1.1)) },
      },
      zoomView: [-16, 21],
      zoom: (() => {
        const F = 2.8, d = 5.6, z = F - d / 2, top = 6, D = (w, h, c, x, y, m = satin) => B(w, h, 0.12, c, x, y, F, m), run = (w, h, c, x, y, m = metal) => B(w, h, d, c, x, y, z, m, 0.04);
        return {
          bip: { g: G(run(3.6, 4, 0xbdd3ea, -5.1, 2, satin), D(2.5, 1.7, 0xf0c9a8, -4.8, 4.3), D(0.9, 0.7, 0x6d9bd0, -4.4, 5.3), D(0.5, 2.6, 0x6d9bd0, -6.5, 3.4), D(3.2, 0.6, 0x6d9bd0, -5.1, 2.5), [-6.5, -5.5, -4.4].map((x) => run(0.62, 0.95, K.copper, x, top))), tip: [-6.9, 4.4, F] },
          cmos: { g: G(run(4.4, 4, 0xe9dcf0, -0.6, 2, satin), [-1.75, 0.55].flatMap((x, i) => [D(0.5, 0.8, i ? 0xe08a72 : 0x6d9bd0, x - 0.65, 5.2), D(0.5, 0.8, i ? 0xe08a72 : 0x6d9bd0, x + 0.65, 5.2), i && D(2.05, 2.2, 0xcdb9de, x, 3.8), run(0.8, 0.12, 0xf7dc8e, x, top, dull), run(0.7, 0.75, 0x8d7fc0, x, top + 0.12, satin), run(0.3, 0.5, K.copper, x - 0.65, top), run(0.3, 0.5, K.copper, x + 0.65, top)])), tip: [-1.75, 6.6, F] },
          dmos: { g: G(run(5.0, 4, 0xcfe6d8, 4.5, 2, satin), D(1.2, 1.7, 0xf0c9a8, 2.7, 4.3), D(0.55, 0.7, 0x4f9a78, 2.75, 5.3), D(0.7, 0.9, 0x4f9a78, 6.5, 5.1), D(2.3, 0.45, 0xf7dc8e, 4.75, 5.62, dull), run(1.9, 0.7, 0x8d7fc0, 3.95, top + 0.12, satin), run(0.7, 1.9, K.copper, 2.55, top), run(1.0, 1.9, K.copper, 6.4, top)), tip: [6.4, 7.6, F] },
          iso: { g: G([-3.05, 1.8, -7.0, 7.05].map((x) => run(0.42, 4.35, 0xf7dc8e, x, 1.65, dull))), tip: [-3.05, 2.2, F] },
          base: { g: run(14.6, 2, K.si, 0, 0, satin), tip: [-7.3, 0.9, F] },
        };
      })(),
      zoomMore: G(arrow(3.1, 3.1, 5.35, 3.05, K.red, { s: 0.75 })),
    };
  },

  /* ---------- 硅功率器件：一整块模块 ---------- */
  igbt() {
    const cols = [-4.7, 0, 4.7], T = 1.72, die = (w, c, name, x, z) => chip(w, 0.24, w, [[0, 0, 1, 1, c], ...(name ? [[0.07, 0.08, 0.86, 0.18, '#dfe5e8'], [0.07, 0.31, 0.86, 0.18, '#dfe5e8'], [0.07, 0.54, 0.86, 0.18, '#dfe5e8'], [0.38, 0.79, 0.24, 0.15, '#e9c46a']] : [[0.1, 0.1, 0.8, 0.8, '#dfe5e8']])], x, T, z);
    return {
      plinth: [21, 15.4],
      stack: {
        case: { gap: 2.4, g: G([B(17.2, 3.2, 0.9, 0x4c5560, 0, 1.0, 5.55, dull, 0.1), B(17.2, 3.2, 0.9, 0x4c5560, 0, 1.0, -5.55, dull, 0.1), B(0.9, 3.2, 10.2, 0x4c5560, 8.15, 1.0, 0, dull), B(0.9, 3.2, 10.2, 0x4c5560, -8.15, 1.0, 0, dull)], cols.map((x) => G(B(2.4, 0.32, 1.9, K.silver, x, 4.2, 5.5, metal), Y(0.42, 0.05, 0x3f464d, x, 4.52, 5.6, dull), B(2.4, 0.32, 1.9, K.silver, x, 4.2, -5.5, metal), Y(0.42, 0.05, 0x3f464d, x, 4.52, -5.6, dull)))) },
        gel: { high: 1.5, g: B(15.2, 1.5, 10, 0xa9d8e6, 0, 2.2, 0, clear(0.34)) },
        wire: { inner: 1, g: wires(cols.flatMap((x) => [...band(5, -0.85, 0.85).map((d) => [[x - 0.45 + d, T + 0.26, 1.7], [x - 0.45 + d, T + 0.26, -2.1], 0.95]), ...band(5, -0.85, 0.85).map((d) => [[x - 0.45 + d, T + 0.26, -2.7], [x - 0.45 + d, T - 0.05, -4.2], 0.6])]), 0.095, ALU) },
        die: { inner: 1, g: G(cols.map((x) => G(die(2.7, '#aebccb', 1, x - 0.45, 1.7), die(1.9, '#c3ccd6', 0, x - 0.45, -2.3)))) },
        dbc: G(B(14.6, 0.34, 9.6, K.ceramic, 0, 0.94, 0, dull), B(14.2, 0.16, 9.2, K.copper, 0, 0.8, 0, metal), cols.flatMap((x) => [B(4.4, 0.2, 6.6, K.copper, x, 1.28, 1.0, metal, 0.06), B(4.4, 0.2, 1.3, K.copper, x, 1.28, -3.8, metal, 0.06)]), cols.flatMap((x) => [B(2.75, 0.2, 2.75, K.tin, x - 0.45, 1.5, 1.7, metal), B(1.95, 0.2, 1.95, K.tin, x - 0.45, 1.5, -2.3, metal)])),
        base: G(B(18.6, 0.75, 12.6, K.copper, 0, 0, 0, metal, 0.16), both.flatMap((x) => both.map((z) => Y(0.48, 0.04, 0x6c4a30, x * 8.7, 0.74, z * 5.7, dull)))),
      },
      zoomView: [-20, 13],
      zoom: (() => {
        const F = 2.6, d = 5, z = F - d / 2, tx = [-3.4, 3.4];
        return {
          em: { g: G(B(13.2, 0.85, d, ALU, 0, 10.3, z, metal), [-6.1, -1.1, 1.1, 6.1].map((x) => B(0.95, 0.55, d, ALU, x, 9.8, z, metal))), tip: [-6.6, 10.7, F] },
          gate: { g: G(tx.flatMap((x) => [B(1.35, 3.6, d + 0.04, 0xf7dc8e, x, 6.4, z, dull), B(0.95, 3.35, d + 0.1, 0x8d7fc0, x, 6.65, z, satin), B(1.9, 0.32, d, 0xf7dc8e, x, 10.0, z, dull)])), tip: [-3.4, 8.7, F + 0.1] },
          body: { g: G(B(13.2, 2.4, d, 0xf0c9a8, 0, 7.4, z, satin), tx.flatMap((x) => both.map((s) => B(1.0, 0.75, d + 0.08, 0x6d9bd0, x + s * 1.18, 9.06, z, satin)))), tip: [-6.6, 8.3, F] },
          drift: { g: B(13.2, 4.9, d, 0xcfe0f0, 0, 2.5, z, satin), tip: [-6.6, 4.9, F] },
          fs: { g: B(13.2, 0.7, d, 0x8db4da, 0, 1.8, z, satin), tip: [-6.6, 2.15, F] },
          col: { g: G(B(13.2, 0.95, d, 0xe08a72, 0, 0.8, z, satin), B(13.2, 0.75, d, ALU, 0, 0.05, z, metal)), tip: [-6.6, 1.2, F] },
        };
      })(),
      zoomMore: G([-1.6, 1.6].map((x) => arrow(3.6, x, 7.0, 2.95, 0x3f74b8, { rz: -Math.PI / 2, s: 0.85 })), [-5.4, 0, 5.4].map((x) => arrow(4.2, x, 1.3, 2.95, K.red, { rz: Math.PI / 2, s: 0.85 }))),
    };
  },

  /* ---------- 碳化硅：直接泡在冷却液里的模块 ---------- */
  sic() {
    const cols = [-4.4, 4.4], T = 2.98, spot = cols.flatMap((x) => [-1.35, 1.35].flatMap((dx) => [-2.9, -0.5, 1.9].map((z) => [x + dx, z])));
    return {
      plinth: [21, 15.4],
      stack: {
        cover: { gap: 2.4, tipAt: [-8.3, 0.5, -4.6], g: G(shell(16.6, 2.1, 9.6, 'SiC', { y: 3.3, fs: 2.2, c: 0x4e6672 }), both.flatMap((s) => cols.map((x) => B(3, 0.3, 2.0, K.copper, x, 3.7, s * 5.5, metal)))) },
        clip: G(cols.map((x) => G(B(5.4, 0.3, 7.6, K.copper, x, 3.75, -0.9, metal, 0.05), B(5.4, 0.85, 0.32, K.copper, x, 2.92, -4.55, metal), spot.filter((p) => Math.abs(p[0] - x) < 3).map(([a, z]) => B(1.15, 0.45, 1.15, 0xf0b07f, a, 3.32, z, metal))))),
        die: G(spot.map(([x, z]) => G(B(1.75, 0.22, 1.75, 0x7fc4b4, x, T + 0.12, z, shiny), B(1.35, 0.05, 0.95, 0xf1efe6, x, T + 0.34, z - 0.12, metal), B(0.4, 0.05, 0.3, K.gold, x, T + 0.34, z + 0.6, metal)))),
        ag: G(spot.map(([x, z]) => B(1.9, 0.14, 1.9, 0xf2f4f5, x, T, z, metal))),
        amb: G(B(16, 0.34, 10.4, 0xdfe3df, 0, 2.36, 0, dull), B(15.6, 0.2, 10, K.copper, 0, 2.16, 0, metal), cols.flatMap((x) => [B(7.2, 0.28, 7.4, K.copper, x, 2.7, -0.4 + 0.35, metal, 0.06), B(7.2, 0.28, 1.3, K.copper, x, 2.7, -4.5, metal, 0.06)])),
        fin: G(B(18.6, 0.6, 12.6, K.silver, 0, 1.55, 0, metal, 0.14), posts(lattice(18, 12, 0.92, 0.88, 0), 0.23, 1.55, 0xc6ccd0, 10)),
      },
      zoomView: [-18, 14],
      zoom: (() => {
        const F = 2.6, d = 5, z = F - d / 2, W = 7.6, X = -3.2, S = 4.9, w = 4, tx = [X - 1.9, X + 1.9];
        return {
          src: { g: G(B(W, 0.8, d, ALU, X, 7.75, z, metal), [X - 3.3, X, X + 3.3].map((x) => B(0.7, 0.5, d, ALU, x, 7.3, z, metal))), tip: [X - W / 2, 8.2, F] },
          gate: { g: G(tx.flatMap((x) => [B(1.2, 2.5, d + 0.04, 0xf7dc8e, x, 4.85, z, dull), B(0.8, 2.25, d + 0.1, 0x8d7fc0, x, 5.1, z, satin), B(1.7, 0.3, d, 0xf7dc8e, x, 7.45, z, dull)])), tip: [X - 1.9, 6.4, F + 0.1] },
          drift: { g: G(B(W, 1.9, d, 0xa9e0d0, X, 3.6, z, satin), B(W, 1.8, d, 0xf0c9a8, X, 5.5, z, satin), tx.flatMap((x) => both.map((s) => B(0.75, 0.6, d + 0.08, 0x4f9a86, x + s * 0.98, 6.75, z, satin)))), tip: [X - W / 2, 4.5, F] },
          sub: { g: B(W, 2.7, d, 0x6fb5a4, X, 0.8, z, shiny), tip: [X - W / 2, 2.1, F] },
          drain: { g: B(W, 0.75, d, ALU, X, 0, z, metal), tip: [X - W / 2, 0.4, F] },
          si: { g: G(B(w, 0.75, d, ALU, S, 0, z, metal), B(w, 1.4, d, 0x8b99ab, S, 0.78, z, satin), B(w, 9.2, d, 0xcfd9e6, S, 2.2, z, satin), B(w, 1.1, d, 0xf0c9a8, S, 11.4, z, satin), B(w, 0.7, d, ALU, S, 12.5, z, metal), at(word('硅', 1.6, 0, 0, 0, '#5a6a7e', { up: 1 }), S, 7, F + 0.03)), tip: [S - w / 2, 10.4, F] },
        };
      })(),
      zoomMore: G([-3.2].map((x) => arrow(3.6, x, 2.6, 2.95, K.red, { rz: Math.PI / 2, s: 0.8 })), arrow(1.9, 7.6, 3.4, 2.4, 0x8a7150, { rz: -Math.PI / 2, s: 0.7 }), arrow(9.6, 7.6, 1.8, 2.4, 0x8a7150, { rz: Math.PI / 2, s: 0.7 }), arrow(1.2, 1.35, 4.4, 2.4, 0x3f8f7c, { rz: -Math.PI / 2, s: 0.6 }), arrow(2.6, 1.35, 3.2, 2.4, 0x3f8f7c, { rz: Math.PI / 2, s: 0.6 })),
    };
  },

  /* ---------- 射频模组：好几种材料的小芯片装在一起 ---------- */
  rf() {
    const y = 1.42, fil = [[-5.2, 2.3], [-3.2, 2.3], [-1.2, 2.3], [-5.2, 4], [-3.2, 4], [-1.2, 4]];
    return {
      plinth: [19.4, 15.4],
      stack: {
        shield: { gap: 1.5, g: G(B(14.6, 0.24, 11.6, K.silver, 0, 3.72, 0, metal, 0.05), both.flatMap((s) => [B(14.6, 2.3, 0.2, K.silver, 0, 1.42, s * 5.7, metal), B(0.2, 2.3, 11.2, K.silver, s * 7.2, 1.42, 0, metal)]), word('射频', 1.9, 0, 3.96, 0, '#5b6065')) },
        mold: { gap: 3.7, g: B(13.9, 2.1, 10.9, K.epoxy, 0, 1.5, 0, dull, 0.1) },
        pa: { with: 'sw', g: G([[-4.4, -2.7], [-0.9, -2.7]].map(([x, z]) => G(B(2.6, 0.34, 2.6, 0xc99b5a, x, y, z, shiny), decal(paint(2.6, 2.6, (g, W, H) => floor(g, W, H, tiles(4, 3, 0.06, 0.08, 0.88, 0.84, '#f0cf86', 0.3), { bg: '#a8743c' }), 60), 2.54, 2.54, x, y + 0.352, z), wires(band(5, -0.95, 0.95).flatMap((t) => both.map((s) => [[x + t, y + 0.36, z + s * 1.05], [x + t, y + 0.03, z + s * 1.75], 0.45])), 0.045)))) },
        filt: { with: 'sw', g: G(fil.map(([x, z]) => G(B(1.55, 0.7, 1.25, 0xeef0ea, x, y, z, satin, 0.06), B(1.15, 0.04, 0.85, 0x7fa9a0, x, y + 0.7, z, satin)))) },
        sw: { tipAt: [2.45, 0.5, 3.3], g: G(chip(3.4, 0.4, 2.7, [[0.04, 0.06, 0.92, 0.4, 'io', '开关'], [0.04, 0.54, 0.92, 0.4, 'ana', '收听']], 4.1, y, -2.7), chip(3.4, 0.4, 2.3, [[0.04, 0.06, 0.92, 0.88, 'logic', '控制']], 4.1, y, 2.2), bricks([...move(lattice(9, 7, 0.36, 0.36, y - 0.1), 4.1, -2.7), ...move(lattice(9, 6, 0.36, 0.36, y - 0.1), 4.1, 2.2)], 0.14, 0.1, 0.14, K.copper)) },
        sub: G(board(14.6, 0.85, 11.6, K.bt, { y: 0.45, n: 5 }), caps([...band(9, -6, 6).map((x) => [x, 1.32, -5.1]), ...band(4, 1.8, 6).map((x) => [x, 1.32, 4.5]), ...band(4, -6, 0).map((x) => [x, 1.32, 0.1])], 1.05), tube(band(52, 0, 1).map((t) => { const a = t * Math.PI * 5, r = 0.85 - t * 0.55; return [1.4 + Math.cos(a) * r, 1.36, 2.6 + Math.sin(a) * r]; }), 0.055, K.gold, metal, 120), bricks(lattice(12, 9, 1.1, 1.15, 0.33), 0.75, 0.12, 0.75, K.gold)),
      },
      zoomView: [-24, 20],
      zoom: (() => {
        const F = 3, d = 6.4, z = F - d / 2;
        return {
          top: { g: G(B(7.6, 0.7, 4.8, K.gold, 0.4, 7.2, z, metal, 0.05), B(4.2, 0.7, 1.5, K.gold, 5.6, 7.2, z, metal, 0.05)), tip: [-3.4, 7.6, z + 2.4] },
          piezo: { g: B(13, 1.6, d, 0xa8dccf, 0, 5.6, z, { ...satin }), tip: [-6.5, 6.4, F] },
          bot: { g: G(B(10.6, 0.7, d, 0xe2a45c, -1.9, 4.9, z, metal), B(2.3, 0.7, d - 0.02, 0xf3ead8, 5.6, 4.88, z, dull)), tip: [-7.2, 5.25, F] },
          air: { g: B(8.6, 1.7, d, 0xbfe4f2, 0, 3.2, z, clear(0.42)), tip: [-4.3, 4.0, F] },
          si: { g: G(B(14.4, 3.2, d, K.si, 0, 0, z, satin), both.map((s) => B(2.9, 1.7, d, K.si, s * 5.75, 3.2, z, satin))), tip: [-7.2, 1.7, F] },
        };
      })(),
      zoomMore: G([-1.9, 0.4, 2.7].map((x) => G(arrow(1.7, x, 6.9, 3.4, K.red, { rz: Math.PI / 2, s: 0.75 }), arrow(1.7, x, 5.9, 3.4, K.red, { rz: -Math.PI / 2, s: 0.75 })))),
    };
  },

  /* ---------- 信号链：两边各一排细脚 ---------- */
  signal() {
    const xs = band(8, -4.9, 4.9), D = 6;
    return {
      stack: {
        shell: { gap: 2.6, g: shell(12.4, 1.8, D, '信号链', { y: 0.6, fs: 1.7 }) },
        wire: wires(xs.flatMap((x) => both.map((s) => [[x * 0.42, 1.72, s * 0.98], [x * 0.9, 1.3, s * 2.3], 0.55])), 0.05),
        die: chip(5, 0.36, 2.6, [[0.02, 0.05, 0.26, 0.9, 'ana', '放大'], [0.3, 0.05, 0.36, 0.9, 'sram', '电容'], [0.68, 0.05, 0.3, 0.42, 'logic', '数字'], [0.68, 0.53, 0.3, 0.42, 'pass', '基准']], 0, 1.32, 0),
        pad: { tipAt: [-6.5, 0.4, -0.27], g: G(B(6.2, 0.2, 3.3, K.silver, 0, 1.02, 0, metal), B(5.1, 0.09, 2.7, K.glue, 0, 1.23, 0, dull), B(13, 0.17, 0.55, K.silver, 0, 1.03, 0, metal)) },
        leg: { tipAt: [-5.21, 0.06, -4.9], g: G(legs(xs.flatMap((x) => [[x, 0, D / 2 - 0.05, -Math.PI / 2], [x, 0, -D / 2 + 0.05, Math.PI / 2]]), 0.62, 1.3, 2.0, 0.18), bricks(xs.flatMap((x) => both.map((s) => [x, 1.12, s * 2.55])), 0.62, 0.18, 1.0, K.silver)) },
      },
      zoomView: [-14, 32], zoomOver: true,
      zoom: (() => {
        const wave = Array.from({ length: 46 }, (_, i) => [-9.4 + i * 0.088, 2.5 + 1.5 * Math.sin(i * 0.17 - 0.6), 0]), wt = [[-3.9, 3.0, '8'], [-1.35, 2.2, '4'], [0.65, 1.55, '2'], [2.2, 1.1, '1']];
        return {
          in: { g: G(tube(wave, 0.17, 0xd9822b, satin, 120), B(0.34, 0.34, 0.34, K.red, -5.55, 2.0, 0, satin)), tip: [-8.3, 4.1, 0] },
          cap: { g: G(B(8.4, 0.4, 4.2, 0xf0e8d9, -0.9, 0, 0, dull, 0.12), wt.map(([x, w, n]) => G([0, 1, 2, 3].map((i) => B(w, 0.2, w, i % 2 ? 0xe59a63 : 0xf2c48f, x + (n === '8' ? 0.1 : 0), 0.45 + i * 0.42, 0, metal)), word(n, w * 0.62, x + (n === '8' ? 0.1 : 0), 1.92, 0, '#4a2f1c')))), under: 1, tip: [-1.8, 0.1, 2.1] },
          cmp: { g: (() => { const o = Y(1.55, 1.5, 0xd79bb8, 0, 0, 0, satin, 3); o.rotation.set(0, -Math.PI / 6 + Math.PI / 6 * 4, 0); return G(at(o, 5.0, 0.75, 0, Math.PI / 2), word('比', 1.0, 4.8, 1.5, 0, '#4a2436')); })(), tip: [5.0, 1.55, -0.9] },
          logic: { g: G(B(3.2, 1.5, 3.2, 0x9a9fd2, 8.4, 0, 0, satin, 0.14), word('记录', 1.0, 8.4, 1.5, 0, '#2d3050'), tube([[8.4, 0.5, -1.6], [8.4, 0.5, -3.4], [-0.9, 0.5, -3.4], [-0.9, 0.5, -2.1]], 0.1, K.purple, satin, 80)), tip: [8.6, 1.5, -1.2] },
          out: { g: G([...'1011'].map((b, i) => G(B(1.5, 1.1, 1.5, b === '1' ? K.red : 0xf3ecdf, 3.2 + i * 1.75, 0, 5.2, satin, 0.12), word(b, 1.1, 3.2 + i * 1.75, 1.1, 5.2, b === '1' ? '#fff' : '#6b5c49'))), arrow(1.6, 8.4, 0.6, 1.9, K.purple, { ry: -Math.PI / 2, s: 0.8 })), under: 1, tip: [5.8, 0.1, 6] },
        };
      })(),
      zoomMore: G(arrow(0.95, 3.0, 0.9, 0, 0x8a7150, { s: 0.8 }), arrow(0.95, 5.85, 0.9, 0, 0x8a7150, { s: 0.8 })),
    };
  },

  /* ---------- 图像传感器：两片芯片面对面贴在一起 ---------- */
  cis() {
    const W = 11, D = 8.4, dots = (g, w, h, a, b, n) => { g.fillStyle = a; g.fillRect(0, 0, w, h); const p = w / n; g.fillStyle = b; for (let i = 0; i < n; i++) for (let j = 0; j < h / p; j++) { g.beginPath(); g.arc((i + 0.5) * p, (j + 0.5) * p, p * 0.4, 0, 7); g.fill(); } };
    return {
      stack: {
        glass: { gap: 2.1, g: G(B(13.4, 0.42, 10.8, 0xbfe2ea, 0, 4.2, 0, clear(0.32)), both.flatMap((s) => [B(13.4, 1.2, 0.7, 0x5b636b, 0, 3.0, s * 5.05, dull), B(0.7, 1.2, 9.4, 0x5b636b, s * 6.35, 3.0, 0, dull)])) },
        lens: { gap: 1.5, g: G(B(W - 1, 0.14, D - 1, 0x5f7f5f, 0, 2.9, 0, satin), decal(paint(W - 1, D - 1, (g, w, h) => { const n = 60, p = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < h / p; j++) { g.fillStyle = (i + j) % 2 ? '#5fae66' : j % 2 ? '#4f7fd0' : '#d2584c'; g.fillRect(i * p, j * p, p, p); } }, 60), W - 1, D - 1, 0, 3.045, 0), domes(lattice(40, 30, 0.25, 0.247, 3.05), 0.115, 0xffffff, clear(0.4), 0.7)) },
        px: chip(W, 0.34, D, [[0.045, 0.06, 0.91, 0.88, 'array'], [0.005, 0.01, 0.035, 0.98, 'io'], [0.96, 0.01, 0.035, 0.98, 'io']], 0, 2.5, 0, { c: 0x93b4c9 }),
        cu: { high: 0.4, g: G(posts(lattice(34, 26, 0.31, 0.31, 2.28), 0.09, 0.2, K.copper, 8), B(W - 0.1, 0.05, D - 0.1, 0xf3ead8, 0, 2.3, 0, clear(0.55))) },
        logic: chip(W, 0.55, D, [[0.03, 0.04, 0.94, 0.17, 'ana', '逐行量光'], [0.03, 0.24, 0.6, 0.5, 'logic', '图像处理'], [0.66, 0.24, 0.31, 0.5, 'sram', '缓存'], [0.03, 0.78, 0.94, 0.17, 'io', '往外送']], 0, 1.7, 0),
        sub: G(board(13.4, 0.75, 10.8, 0x5b8a84, { y: 0.4, n: 3 }), bricks([...band(26, -5.4, 5.4).flatMap((x) => both.map((s) => [x, 1.16, s * 4.65]))], 0.24, 0.05, 0.5, K.gold), wires(band(18, -5, 5).flatMap((x) => both.map((s) => [[x, 1.2, s * 4.65], [x, 1.62, s * 4.35], 0.12])), 0.03), balls(lattice(15, 12, 0.85, 0.85, 0.28), 0.27)),
      },
      zoomView: [-30, 17],
      zoom: (() => {
        const p = 3.5, q = both.flatMap((x) => both.map((z) => [x * p / 2, z * p / 2])), col = [0xd2584c, 0x5fae66, 0x5fae66, 0x4f7fd0];
        return {
          lens: { g: domes(q.map(([x, z]) => [x, 9.35, z]), 1.68, 0xeaf6fb, { transparent: true, opacity: 0.72, roughness: 0.1, metalness: 0.05 }, 0.62), tip: [-1.75 - 1.5, 9.7, 2.2] },
          cf: { g: G(q.map(([x, z], i) => B(p - 0.12, 0.95, p - 0.12, col[i], x, 8.35, z, satin))), tip: [-p, 8.8, p] },
          pd: { g: G(q.map(([x, z]) => B(p - 0.42, 3.5, p - 0.42, 0xa9c6e6, x, 4.75, z, satin)), balls([[-2.6, 5.3], [-1.5, 6.1], [-0.9, 5.2], [-2.1, 6.9], [1.0, 5.4], [2.2, 6.3], [2.7, 5.2], [1.4, 7.1]].map(([x, y]) => [x, y, p - 0.12]), 0.17, 0xf4c542)), tip: [-p + 0.2, 5.6, p - 0.2] },
          dti: { g: G(B(0.36, 3.55, 2 * p, 0xf7dc8e, 0, 4.72, 0, dull), B(2 * p, 3.55, 0.36, 0xf7dc8e, 0, 4.72, 0, dull), both.map((s) => B(0.18, 3.55, 2 * p, 0xf7dc8e, s * (p - 0.1), 4.72, 0, dull))), tip: [0, 7.4, p] },
          metal: { g: G(B(2 * p, 1.75, 2 * p, 0xf2e4c6, 0, 2.95, 0, clear(0.5)), [3.1, 3.65, 4.2].flatMap((y, i) => band(i === 1 ? 6 : 5, -2.9, 2.9).map((t) => (i % 2 ? B(6.6, 0.2, 0.34, K.copper, 0, y, t, metal) : B(0.42, 0.2, 6.96, K.copper, t, y, 0, metal))))), tip: [-p, 3.6, p] },
          cu: { g: G(B(2 * p, 1.75, 2 * p, K.si2, 0, 0, 0, satin), B(2 * p, 0.55, 2 * p, 0xf2e4c6, 0, 1.77, 0, dull), posts([-2.6, -0.9, 0.9, 2.6].flatMap((x) => [-2.6, -0.9, 0.9, 2.6, p - 0.25].map((z) => [x, 1.9, z])), 0.42, 1.05, K.copper, 20)), tip: [-2.6, 2.45, p + 0.1] },
        };
      })(),
      zoomMore: G([[-1.75, 1.75], [1.75, 1.75], [1.75, -1.75]].map(([x, z]) => arrow(1.9, x, 12.7, z, 0xf2b61f, { rz: -Math.PI / 2, s: 0.95 }))),
    };
  },
};
