// 六种存储芯片的拆解模型。每颗：stack 从上到下的各层，zoom 再放大的小结构；名字对应 content/parts.js
import { K, metal, shiny, dull, satin, clear, G, at, B, Y, lattice, balls, posts, bricks, paint, decal, floor, tiles, chip, board, caps, word, shell, wires, tube, legs, arrow } from './bits.js';

const band = (n, x0, x1) => Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1)); // 均匀的一排位置
export default {
  /* ---------- HBM ---------- */
  hbm() {
    const N = 6, dram = [...tiles(8, 2, 0.02, 0.03, 0.96, 0.4, 'array'), [0.02, 0.45, 0.96, 0.1, 'dark'], ...tiles(8, 2, 0.02, 0.57, 0.96, 0.4, 'array')], hole = [...lattice(34, 3, 0.33, 0.26, 0), ...lattice(17, 2, 0.66, 8.5, 0)], wide = lattice(18, 13, 0.64, 0.66, 0);
    const base = G(balls(lattice(30, 23, 0.4, 0.4, 0.15), 0.15), chip(12.8, 0.6, 10, [[0.02, 0.03, 0.96, 0.17, 'io', '对外接线'], [0.02, 0.23, 0.46, 0.19, 'logic'], [0.52, 0.23, 0.46, 0.19, 'logic'], [0.02, 0.45, 0.96, 0.1, 'dark'], [0.02, 0.58, 0.3, 0.38, 'sram'], [0.35, 0.58, 0.3, 0.38, 'logic', '测试'], [0.68, 0.58, 0.3, 0.38, 'sram']], 0, 0.3, 0, { c: 0x4f6a66, bg: '#46605c' }));
    const y0 = 1.32, shut = 0.41, wideOpen = 0.95, leaves = Array.from({ length: N }, (_, i) => at(G(chip(12, 0.29, 9.2, dram)), 0, y0 + i * shut)), core = G(leaves);
    const pole = posts(hole, 0.1, 1, K.copper, 8), tsv = G(pole), top = y0 + N * shut;
    return {
      plinth: [18.4, 14.4],
      stack: {
        mold: { gap: 2.6, g: G(...[-1, 1].flatMap((s) => [B(13.1, N * shut + 1.1, 0.5, K.epoxy, 0, 0.92, s * 4.98, dull), B(0.5, N * shut + 1.1, 9.46, K.epoxy, s * 6.3, 0.92, 0, dull)])) },
        top: G(chip(12, 0.85, 9.2, dram, 0, top, 0, { c: 0x6b7684 }), word('HBM', 1.5, 0, top + 0.86, 2.4, '#eef0f0')),
        core: { g: core, leaves, tipAt: [-6, 0.86, 4.6], high: N * wideOpen, on(k) { leaves.forEach((o, i) => { o.position.y = y0 + i * (shut + (wideOpen - shut) * k); }); } },
        tsv: { g: tsv, with: 'core', high: N * wideOpen, tipAt: [-5.28, 0.3, 4.25], on(k) { const h = N * (shut + (wideOpen - shut) * k); pole.scale.y = h; pole.position.y = y0 - 0.1; } },
        bump: G(posts(wide.map(([x, , z]) => [x, 0.94, z]), 0.17, 0.16, K.copper), balls(wide.map(([x, , z]) => [x, 1.14, z]), 0.16)),
        base,
      },
      zoomView: [-20, 14],
      zoom: (() => {
        const xs = [-4.4, 0, 4.4], F = 2.2, si = (y) => B(14, 2.7, 6, K.si, 0, y, F - 3, shiny), cells = (y) => G(B(14, 0.5, 6.02, 0x4a6d8a, 0, y, F - 3, satin), decal(paint(14, 6, (g, W, H) => floor(g, W, H, tiles(14, 6, 0, 0, 1, 1, 'array', 0.16), { bg: '#3f5d77' }), 30), 13.9, 5.9, 0, y + 0.505, F - 3), bricks(band(28, -6.7, 6.7).filter((x) => xs.every((c) => Math.abs(x - c) > 1)).map((x) => [x, y + 0.09, F]), 0.26, 0.32, 0.06, K.gold));
        return {
          die: G(si(1.0), si(7.0)), cell: G(cells(0.5), cells(6.5)),
          tsv: { g: G(xs.flatMap((x) => [Y(0.62, 3.4, K.copper, x, 0.4, F, metal, 40), Y(0.62, 3.5, K.copper, x, 6.4, F, metal, 40)])), tip: [-4.4, 8.6, F + 0.6] },
          liner: { g: G(xs.flatMap((x) => [1.0, 7.0].flatMap((y) => [-1, 1].map((s) => B(0.2, 2.72, 0.12, 0xf7dc8e, x + s * 0.71, y, F, dull))))), tip: [-5.1, 7.6, F + 0.1] },
          bump: { g: G(xs.flatMap((x) => [Y(0.98, 0.7, K.copper, x, 3.72, F, metal, 40), Y(1.0, 0.62, K.tin, x, 4.42, F, metal, 40, 1.02), Y(0.92, 1.4, K.copper, x, 5.04, F, metal, 40), Y(0.98, 0.45, K.copper, x, 9.9, F, metal, 40)])), tip: [-5.4, 4.8, F] },
          glue: { g: G(B(14, 2.8, 5.8, 0xe9b96a, 0, 3.71, F - 3.1, clear(0.55))), tip: [-7, 5.6, F] },
        };
      })(),
    };
  },

  /* ---------- 内存 DRAM：内存条上的一颗 ---------- */
  dram() {
    const bank = [...tiles(8, 2, 0.02, 0.03, 0.96, 0.4, 'array'), [0.02, 0.45, 0.96, 0.1, 'io'], ...tiles(8, 2, 0.02, 0.57, 0.96, 0.4, 'array')], X = 9.6, Z = 8;
    return {
      plinth: [21, 14.4],
      stack: {
        shell: { gap: 2.7, g: shell(X, 1.75, Z, 'DRAM', { y: 2.0, fs: 1.7 }) },
        die: chip(7.8, 0.5, 6.4, bank, 0, 2.35, 0),
        bump: posts(lattice(22, 3, 0.33, 0.33, 2.12), 0.11, 0.22, K.copper, 10),
        sub: board(X, 0.55, Z, K.bt, { y: 1.45, n: 3, pads: lattice(22, 3, 0.33, 0.33, 0).map(([x, , z]) => [x, z, 0.1]) }),
        ball: balls(lattice(9, 13, 0.85, 0.56, 1.2, (i) => i < 3 || i > 5), 0.23),
        dimm: G(board(19, 0.6, 11, 0x4d7a5c, { n: 4 }), [-7.4, 7.4].map((x) => at(shell(4, 0.9, 6.6, null), x, 0.62, -0.7)), bricks(band(44, -9, 9).filter((x) => Math.abs(x - 1.2) > 0.35).map((x) => [x, 0.6, 4.75]), 0.27, 0.04, 1.3, K.gold), caps(band(12, -4, 4).map((x) => [x, 0.62, -5]), 0.9)),
      },
      zoomView: [-22, 11],
      zoom: (() => {
        const F = 2.4, cx = [-4.4, 4.4], half = (r, h, c, x, y, m, z = F - 1.5) => { const o = Y(r, h, c, x, y, z, m, 40); return o; };
        return {
          cap: { g: G(cx.flatMap((x) => [half(1.75, 6.6, 0x9cc3dd, x, 5.0, clear(0.3)), half(1.05, 6.3, 0xb7c0ca, x, 5.0, metal), Y(1.85, 0.3, 0x8fb0c6, x, 11.6, F - 1.5, satin, 40), half(0.5, 2, K.copper, x, 3.0, metal)])), tip: [-5.6, 9.6, F] },
          charge: { inner: 1, g: balls([[0, 0], [1, 0.8], [2, 1.7], [0.4, 2.4], [1.5, 3.2], [2.5, 4], [0.2, 4.6], [1.2, 5.3], [2.2, 0.4], [2.8, 2.6]].map(([a, h]) => { const t = 0.25 + a; return [-4.4 + Math.cos(t) * 1.4, 5.45 + h, F - 1.5 + Math.sin(t) * 1.4]; }), 0.25, 0xf4c542), tip: [-3.1, 6.6, F - 0.6] },
          bl: { g: G(B(14, 0.62, 0.9, K.gold, 0, 4.0, F - 3.6, metal), B(0.8, 1.1, 3.2, K.gold, 0, 3.0, F - 2.4, metal)), tip: [-7, 4.3, F - 3.2] },
          wl: { g: G([-2.2, 2.2].map((x) => G(B(1.25, 2.0, 5.05, 0xf7dc8e, x, 1.0, F - 2.5, dull), B(0.85, 1.7, 5.3, 0x7f6bb0, x, 1.25, F - 2.5, satin)))), tip: [-2.3, 1.9, F + 0.1] },
          tr: { g: G(B(14, 3.0, 5, K.si, 0, 0, F - 2.5, satin), ...[[-4.7, 3.4], [0, 2.9], [4.7, 3.4]].map(([x, w]) => B(w, 0.85, 5.04, 0xd98a72, x, 2.18, F - 2.5, satin))), tip: [-7, 1.2, F] },
        };
      })(),
      zoomMore: G(arrow(2.6, -5.4, 2.62, 2.75, K.red, { s: 0.8 }), arrow(2.4, -1.2, 2.62, 2.75, K.red, { s: 0.8 })),
    };
  },

  /* ---------- 闪存 NAND：一个外壳里叠 8 颗 ---------- */
  nand() {
    const N = 8, h = 0.3, W = 8.4, D = 7.6, step = 0.42, cells = [...tiles(4, 1, 0.09, 0.03, 0.88, 0.94, 'array', 0.06), [0.015, 0.03, 0.05, 0.94, 'dark']], y0 = 1.75, x0 = (i) => -0.9 + i * step, pad = band(15, -3.3, 3.3), edge = (i) => x0(i) - W / 2;
    return {
      stack: {
        shell: { gap: 2.4, g: shell(13, 3.6, 9.6, '闪存', { y: 1.72, fs: 2 }) },
        wire: { tipAt: [-5.85, 0.05, -3.3], g: G(wires(pad.flatMap((z) => Array.from({ length: N }, (_, i) => [[edge(i) + 0.2, y0 + (i + 1) * h, z], i ? [edge(i - 1) + 0.24, y0 + i * h, z] : [edge(0) - 0.75, y0, z], 0.16])), 0.035)) },
        die: { tipAt: [-5.1, 0.05, -3.8], g: G(Array.from({ length: N }, (_, i) => G(chip(W, h * 0.86, D, cells, x0(i), y0 + i * h, 0, { c: i % 2 ? 0x7f90a5 : 0xa7b7c9, px: 44 }), bricks(pad.map((z) => [edge(i) + 0.21, y0 + i * h + h * 0.87, z]), 0.2, 0.02, 0.26, K.gold)))) },
        sub: G(board(13, 0.8, 9.6, K.bt, { y: 0.9, n: 4 }), bricks(pad.map((z) => [edge(0) - 0.75, 1.71, z]), 0.4, 0.03, 0.28, K.gold)),
        ball: balls(lattice(14, 10, 0.86, 0.88, 0.46), 0.42),
      },
      zoomView: [-20, 15],
      zoom: (() => {
        const F = 2.6, L = 9, p = 0.86, t = 0.5, y = (i) => 1.5 + i * p, hx = [-5.6, -3.2, -0.8, 1.6], end = (i) => 7 - i * 0.42, H = L * p - 0.1;
        return {
          bl: { g: G(hx.map((x) => G(B(0.7, 0.5, 6, K.gold, x, 10.35, F - 2.4, metal), Y(0.24, 0.8, K.gold, x, 9.6, F - 0.05, metal, 16)))), tip: [-5.9, 10.6, F + 0.5] },
          hole: { g: G(hx.map((x) => Y(0.34, H + 0.5, 0x8468c0, x, 1.25, F, satin, 30))), tip: [-5.6, 8.9, F + 0.3] },
          trap: { g: G(hx.flatMap((x) => [-1, 1].flatMap((s) => [B(0.17, H, 0.1, 0xf4c542, x + s * 0.56, 1.45, F, satin), B(0.11, H, 0.1, 0xf7dc8e, x + s * 0.41, 1.45, F, dull), B(0.11, H, 0.1, 0xf7dc8e, x + s * 0.7, 1.45, F, dull)]))), tip: [-6.2, 6.1, F + 0.1] },
          wl: { g: G(Array.from({ length: L }, (_, i) => [B(end(i) + 7, t, 5, 0x7aa2c4, (end(i) - 7) / 2, y(i), F - 2.5, satin), i < L - 1 && B(end(i + 1) + 7, p - t, 4.96, 0xf4ecd9, (end(i + 1) - 7) / 2, y(i) + t, F - 2.52, dull)])), tip: [-7, 3.4, F] },
          stair: { g: G(Array.from({ length: L }, (_, i) => Y(0.13, 10.2 - y(i) - t, K.copper, end(i) - 0.21, y(i) + t, F - 0.6 - (i % 3) * 1.1, metal, 14))), tip: [4.2, 9.9, F - 1.7] },
          src: { g: B(14, 1.2, 5, 0xc98a72, 0, 0.2, F - 2.5, satin), tip: [-7, 0.8, F] },
        };
      })(),
    };
  },

  /* ---------- NOR 闪存：八只脚的小方块 ---------- */
  nor() {
    const xs = [-3.6, -1.2, 1.2, 3.6], D = 7;
    return {
      stack: {
        shell: { gap: 2.6, g: shell(10.4, 2.5, D, 'NOR', { y: 0.75, fs: 2.1 }) },
        wire: wires(xs.flatMap((x) => [-1, 1].map((s) => [[x * 0.5, 2.35, s * 1.35], [x, 1.98, s * 2.75], 0.75])), 0.06),
        die: chip(5, 0.42, 3.6, [...tiles(4, 2, 0.05, 0.06, 0.62, 0.88, 'array'), [0.7, 0.06, 0.25, 0.42, 'logic'], [0.7, 0.52, 0.25, 0.42, 'ana']], 0, 1.9, 0),
        pad: { tipAt: [-5.5, 0.4, -0.3], g: G(B(6.4, 0.24, 4.2, K.silver, 0, 1.55, 0, metal), B(5.2, 0.11, 3.8, K.glue, 0, 1.79, 0, dull), B(11, 0.2, 0.6, K.silver, 0, 1.55, 0, metal)) },
        leg: { tipAt: [-4.07, 0.06, -5.4], g: G(legs(xs.flatMap((x) => [[x, 0, D / 2 - 0.05, -Math.PI / 2], [x, 0, -D / 2 + 0.05, Math.PI / 2]]), 0.95, 1.8, 2.1, 0.22), bricks(xs.flatMap((x) => [-1, 1].map((s) => [x, 1.58, s * 2.95])), 0.95, 0.22, 1.2, K.silver)) },
      },
      zoomView: [-24, 14],
      zoom: (() => {
        const F = 2.6, d = 5, z = F - 2.5;
        return {
          cg: { g: B(5.2, 2.2, d, 0x8d7fc0, 0, 7.4, z, satin, 0.1), tip: [-2.6, 8.8, F] },
          fg: { g: G(B(5.2, 2.0, d, 0x8fbf9f, 0, 4.65, z, clear(0.5)), balls([[-1.9, 0.5], [-0.9, 1.2], [0.2, 0.5], [1.2, 1.3], [2, 0.6], [-1.6, 1.5], [0.6, 1.5]].map(([x, y]) => [x, 4.65 + y, F - 0.35]), 0.27, 0xf4c542)), tip: [-2.6, 5.4, F] },
          ox: { g: G(B(5.2, 0.5, d, 0xf7dc8e, 0, 4.1, z, dull), B(5.2, 0.65, d, 0xf7dc8e, 0, 6.7, z, dull)), tip: [-2.6, 4.35, F] },
          bl: { g: G(Y(0.62, 4.6, K.gold, 5.2, 4.1, z + 1.2, metal, 28), B(2.6, 0.65, 6, K.gold, 5.2, 8.7, z, metal)), tip: [5.2, 7.2, F - 0.7] },
          sd: { g: G(B(4.0, 1.7, d + 0.04, 0xd98a72, -4.95, 2.42, z, satin), B(4.0, 1.7, d + 0.04, 0xd98a72, 4.95, 2.42, z, satin)), tip: [-6.9, 3.2, F] },
          si: { g: B(14, 4.1, d, K.si, 0, 0, z, satin), tip: [-7, 1.1, F] },
        };
      })(),
      zoomMore: G(arrow(4.6, -2.3, 3.55, 2.8, K.red, { s: 0.9 }), arrow(2.0, 1.7, 3.6, 2.9, 0xe0a800, { rz: Math.PI / 2, s: 0.8 })),
    };
  },

  /* ---------- 内存接口：内存条正中间的那一颗 ---------- */
  rcd() {
    const X = 10.6, Z = 6.8;
    return {
      plinth: [21, 14.4],
      stack: {
        shell: { gap: 2.5, g: shell(X, 1.6, Z, '接口', { y: 2.0, fs: 1.6 }) },
        die: chip(6.6, 0.5, 4.4, [[0.02, 0.04, 0.3, 0.92, 'io', '接收'], [0.34, 0.04, 0.32, 0.55, 'logic', '寄存'], [0.34, 0.62, 0.32, 0.34, 'ana', '时钟'], [0.68, 0.04, 0.3, 0.45, 'io', '驱动'], [0.68, 0.51, 0.3, 0.45, 'io', '驱动']], 0, 2.35, 0),
        bump: posts(lattice(18, 12, 0.35, 0.35, 2.12), 0.1, 0.22, K.copper, 8),
        sub: board(X, 0.55, Z, K.bt, { y: 1.45, n: 3 }),
        ball: balls(lattice(17, 11, 0.6, 0.6, 1.22), 0.22),
        dimm: G(board(19, 0.6, 11.4, 0x4d7a5c, { n: 4 }), [-7.7, 7.7].map((x) => at(shell(3.4, 0.9, 6, null), x, 0.62, -0.6)), bricks(band(44, -9, 9).filter((x) => Math.abs(x - 1.2) > 0.35).map((x) => [x, 0.6, 4.95]), 0.27, 0.04, 1.3, K.gold), caps(band(12, -4, 4).map((x) => [x, 0.62, -5]), 0.9)),
      },
      zoomView: [-16, 27], zoomOver: true,
      zoom: (() => {
        const mess = Array.from({ length: 60 }, (_, i) => { const x = -8.4 + i * 0.085; return [x, 2.3 + 0.75 * Math.sin(i * 0.52) + 0.42 * Math.sin(i * 1.37 + 1) + 0.25 * Math.sin(i * 2.6), 0]; }), sq = (z, x0 = 3.7) => { const P = [], hi = [1, 0, 1, 1, 0, 1]; let x = x0; hi.forEach((b) => { P.push([x, 1.4 + b * 1.7, z], [x + 0.72, 1.4 + b * 1.7, z]); x += 0.78; }); return P; };
        return {
          in: { g: tube(mess, 0.13, 0x9a6a4a, satin, 220), tip: [-6.0, 3.5, 0] },
          latch: { g: G(B(3.4, 2.9, 3.4, 0x9a9fd2, -1.2, 0.4, 0, satin, 0.14), Array.from({ length: 4 }, (_, i) => B(0.55, 0.12, 2.7, 0xf6f2ea, -2.3 + i * 0.75, 3.3, 0, dull))), tip: [-1.2, 3.4, -0.6] },
          clk: { g: G(Y(1.75, 1.5, 0xd79bb8, -1.2, 0.4, 5.0, satin, 44), Y(1.45, 0.08, 0xfbf7ef, -1.2, 1.9, 5.0, dull, 44), B(0.16, 0.1, 1.1, K.red, -1.2, 1.98, 4.6, dull), B(0.85, 0.1, 0.16, K.red, -0.85, 1.98, 5.0, dull), arrow(1.45, -1.2, 1.2, 3.25, K.purple, { ry: Math.PI / 2 })), under: 1, tip: [-1.2, 0.6, 6.7] },
          drv: { g: G([-2.6, 2.6].map((z) => { const o = Y(1.35, 2.2, 0x74c4b0, 2.2, 0, z, satin, 3); o.rotation.set(Math.PI / 2, 0, -Math.PI / 2, 'YXZ'); o.position.set(2.2, 2.2, z); return o; }), tube([[0.5, 1.8, 0], [1.0, 1.9, -1.4], [1.5, 2.1, -2.4]], 0.13, K.copper), tube([[0.5, 1.8, 0], [1.0, 1.9, 1.4], [1.5, 2.1, 2.4]], 0.13, K.copper)), tip: [2.4, 3.4, -2.6] },
          out: { g: G([-2.6, 2.6].map((z) => { const P = sq(z), o = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], flat = Math.abs(a[1] - b[1]) < 0.01; if (flat || Math.abs(a[1] - b[1]) > 0.1) o.push(flat ? B(b[0] - a[0] + 0.14, 0.2, 0.2, K.red, (a[0] + b[0]) / 2, a[1] - 0.1, z, satin) : B(0.2, Math.abs(a[1] - b[1]) + 0.2, 0.2, K.red, (a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.1, z, satin)); } return G(o); })), tip: [6.6, 3.2, -2.6] },
        };
      })(),
      zoomMore: G(arrow(1.3, -4.3 + 0.9, 1.9, 0, 0x8a7150, { s: 0.9 })),
    };
  },

  /* ---------- 存储控制：固态硬盘上的主控 ---------- */
  ctrl() {
    const cx = -4.6;
    return {
      plinth: [22, 13],
      stack: {
        shell: { gap: 2.6, g: at(shell(7.4, 1.6, 7.4, '主控', { y: 2.0, fs: 1.7 }), cx) },
        die: chip(5, 0.5, 5, [[0.03, 0.03, 0.44, 0.44, 'core', '处理器'], [0.53, 0.03, 0.44, 0.44, 'sram', '缓存'], [0.03, 0.53, 0.44, 0.28, 'logic', '纠错'], [0.53, 0.53, 0.44, 0.28, 'ana', '接口'], [0.03, 0.85, 0.94, 0.12, 'io']], cx, 2.35, 0),
        bump: posts(lattice(15, 15, 0.32, 0.32, 2.12).map(([x, y, z]) => [x + cx, y, z]), 0.09, 0.22, K.copper, 8),
        sub: board(7.4, 0.55, 7.4, K.bt, { y: 1.45, n: 3, x: cx }),
        ball: balls(lattice(12, 12, 0.6, 0.6, 1.22).map(([x, y, z]) => [x + cx, y, z]), 0.22),
        ssd: G(board(20, 0.6, 8.6, 0x3f6272, { n: 4 }), [2.6, 7.2].map((x) => G(at(shell(3.9, 1.0, 6.4, null), x, 0.62, 0), word('闪存', 1.0, x, 1.62, 0))), bricks(band(17, -3.8, 3.8).filter((z) => Math.abs(z - 1.6) > 0.4).map((z) => [-9.5, 0.6, z]), 0.9, 0.04, 0.32, K.gold), caps(band(6, -3, 3).map((z) => [-0.3, 0.62, z]), 0.9)),
      },
      zoomView: [-14, 34], zoomOver: true,
      zoom: (() => {
        const cube = (x, z, c, y = 0.9) => B(0.72, 0.72, 0.72, c, x, y, z, satin, 0.08), rowz = [-3.3, -1.1, 1.1, 3.3], base = (w, d, c, x, z, h = 0.8) => B(w, h, d, c, x, 0, z, satin, 0.14);
        return {
          host: { g: G(base(1.8, 4.4, 0xd79bb8, -8.2, 0), bricks(band(7, -1.7, 1.7).map((z) => [-8.9, 0.8, z]), 0.9, 0.06, 0.32, K.gold)), under: 1, tip: [-8.2, 0.1, 2.2] },
          buf: { g: G(base(2.6, 4.4, 0xe6bd76, -4.6, 0), [-1.2, 0, 1.2].map((z) => cube(-4.6, z, 0xa9c6e6))), under: 1, tip: [-4.6, 0.1, 2.2] },
          cpu: { g: G(base(4.4, 3.2, 0x9fbfe4, -2.6, -5.0, 1.3), decal(paint(4, 2.8, (g, W, H) => { g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, W, H); g.fillStyle = '#37322b'; g.font = `700 ${H * 0.17}px sans-serif`; g.textBaseline = 'middle'; [['A', '3-07'], ['B', '1-22'], ['C', '4-15']].forEach(([a, b], i) => { const y = H * (0.24 + i * 0.27); g.fillText(a, W * 0.12, y); g.fillText('→', W * 0.33, y); g.fillText(b, W * 0.58, y); g.fillStyle = '#d9cbb5'; g.fillRect(W * 0.06, y + H * 0.12, W * 0.88, 2); g.fillStyle = '#37322b'; }); }, 60), 3.9, 2.7, -2.6, 1.32, -5.0)), tip: [-2.6, 1.35, -6.4] },
          ecc: { g: G(base(3, 4.4, 0xa7a9d0, -0.6, 0), [-1.2, 0, 1.2].flatMap((z) => [cube(-1.0, z, 0xa9c6e6), cube(-0.1, z, K.red)])), under: 1, tip: [-0.6, 0.1, 2.2] },
          ch: { g: G(base(1.5, 8.4, 0x74c4b0, 3.0, 0), rowz.map((z) => arrow(1.6, 3.9, 0.9, z, 0x3f8f7c))), tip: [3, 0.85, -4] },
          nand: { g: G(rowz.map((z) => G(Array.from({ length: 4 }, (_, i) => B(2.9, 0.42, 1.75, i % 2 ? 0x7f90a5 : 0xa7b7c9, 7.4 + i * 0.16, i * 0.46, z, satin)), cube(7.4, z, 0xa9c6e6, 1.85)))), tip: [7.6, 2.6, -3.3] },
        };
      })(),
      zoomMore: G(arrow(1.2, -7.1, 0.9, 0, 0x8a7150, { s: 0.9 }), arrow(1.0, -3.2, 0.9, 0, 0x8a7150, { s: 0.9 }), arrow(1.2, 1.0, 0.9, 0, 0x8a7150, { s: 0.9 }), arrow(1.1, -1.4, 0.6, -3.35, 0x8a7150, { ry: -Math.PI / 2, s: 0.8 })),
    };
  },
};
