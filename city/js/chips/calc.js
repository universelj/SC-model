// 六种“算”的芯片的拆解模型。写法同 store.js
import * as THREE from 'three';
import { K, metal, shiny, dull, satin, clear, G, at, B, Y, many, lattice, balls, posts, bricks, paint, decal, floor, tiles, chip, board, caps, word, shell, wires, tube, legs, arrow } from './bits.js';

const band = (n, x0, x1) => Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1));
const ringOf = (w, d, nx, nz, y) => [...band(nx, -w / 2, w / 2).flatMap((x) => [[x, y, -d / 2], [x, y, d / 2]]), ...band(nz, -d / 2 + 0.8, d / 2 - 0.8).flatMap((z) => [[-w / 2, y, z], [w / 2, y, z]])];
// 金属顶盖：上面一块厚板，四边有一圈站脚，底下是空的
const lid = (w, d, h, y, t = 0.55, c = K.silver) => G(B(w - 1.1, t * 0.6, d - 1.1, c, 0, y + h - t * 0.6, 0, metal, 0.12), B(w, t * 0.55, d, c, 0, y + h - t * 1.1, 0, metal, 0.1), ...[-1, 1].flatMap((s) => [B(w, h - t, 0.7, c, 0, y, s * (d / 2 - 0.35), metal), B(0.7, h - t, d - 1.4, c, s * (w / 2 - 0.35), y, 0, metal)]));
const hbmTower = (x, y, z, w = 2.2, d = 2.3, n = 6) => G(...Array.from({ length: n }, (_, i) => B(w, 0.11, d, i % 2 ? 0x76859a : 0xb4c2d2, x, y + i * 0.125, z, shiny)), chip(w, 0.16, d, [...tiles(4, 2, 0.03, 0.04, 0.94, 0.38, 'array'), [0.03, 0.45, 0.94, 0.1, 'dark'], ...tiles(4, 2, 0.03, 0.58, 0.94, 0.38, 'array')], x, y + n * 0.125, z));
export default {
  /* ---------- GPU ---------- */
  gpu() {
    const core = [...tiles(6, 4, 0.12, 0.03, 0.76, 0.42, 'core'), [0.12, 0.465, 0.76, 0.07, 'sram'], ...tiles(6, 4, 0.12, 0.55, 0.76, 0.42, 'core'), [0.015, 0.03, 0.085, 0.94, 'io'], [0.9, 0.03, 0.085, 0.94, 'io']], mem = [-1, 1].flatMap((s) => [-2.65, 0, 2.65].map((z) => [s * 4.35, z]));
    return {
      stack: {
        lid: { gap: 3.4, g: G(lid(14.4, 11.4, 1.95, 1.62), word('GPU', 1.9, 0, 3.57, 0, '#5b6065')) },
        die: G(chip(5.7, 0.62, 8, core, 0, 2.52, 0, { c: 0x8d9bb0 }), bricks(lattice(24, 32, 0.22, 0.24, 2.42), 0.1, 0.1, 0.1, K.copper)),
        hbm: G(mem.map(([x, z]) => hbmTower(x, 2.52, z)), bricks(mem.flatMap(([x, z]) => lattice(9, 9, 0.23, 0.23, 2.42).map(([a, y, b]) => [a + x, y, b + z])), 0.1, 0.1, 0.1, K.copper)),
        inter: G(balls(lattice(23, 18, 0.48, 0.48, 1.8), 0.13), B(11.6, 0.42, 9.1, 0x9fb3ad, 0, 1.93, 0, shiny), decal(paint(11.6, 9.1, (g, W, H, u) => {
          g.fillStyle = '#8fa8a1'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(240,214,150,.75)'; g.lineWidth = u * 0.035; for (const s of [-1, 1]) for (const z of [-2.65, 0, 2.65]) for (let i = 0; i < 17; i++) { const y = H / 2 + (z - 0.95 + i * 0.12) * u; g.beginPath(); g.moveTo(W / 2 + s * 2.4 * u, y); g.lineTo(W / 2 + s * 3.7 * u, y); g.stroke(); }
          for (const [x, z, w, d] of [[0, 0, 5.7, 8], ...mem.map(([a, b]) => [a, b, 2.2, 2.3])]) { g.fillStyle = 'rgba(40,52,52,.35)'; g.fillRect(W / 2 + (x - w / 2) * u, H / 2 + (z - d / 2) * u, w * u, d * u); g.fillStyle = 'rgba(232,206,140,.9)'; for (let a = 0.2; a < w; a += 0.24) for (let b = 0.2; b < d; b += 0.24) g.fillRect(W / 2 + (x - w / 2 + a) * u, H / 2 + (z - d / 2 + b) * u, u * 0.07, u * 0.07); }
        }, 54), 11.5, 9, 0, 2.362, 0)),
        sub: G(board(14.4, 1.05, 11.4, K.bt, { y: 0.58, n: 5 }), caps(ringOf(12.9, 10.3, 17, 9, 1.63))),
        ball: balls(lattice(22, 17, 0.63, 0.64, 0.29), 0.29),
      },
      zoomView: [-18, 13],
      zoom: (() => {
        const F = 2.6, c4 = [-4.8, -1.6, 1.6, 4.8], mb = band(12, -6.2, -1.3).concat(band(9, 1.7, 6.2)), row = (l, z) => l.map((x) => [x, 0, z]), lines = [6.55, 7.0, 7.45];
        return {
          chips: G(chip(5.9, 1.7, 5.2, [[0, 0, 1, 1, 'core']], -3.75, 9.15, 0, { c: 0x71808f }), chip(5.3, 0.5, 5.2, [[0, 0, 1, 1, 'array']], 3.95, 9.15, 0, { c: 0x59646f }), chip(5.3, 0.5, 5.2, [[0, 0, 1, 1, 'array']], 3.95, 9.75, 0, { c: 0x8d98a5 }), chip(5.3, 0.5, 5.2, [[0, 0, 1, 1, 'array']], 3.95, 10.35, 0, { c: 0x59646f }), at(word('GPU', 0.95, 0, 0, 0, '#fff', { up: 1 }), -3.75, 9.98, F + 0.04), at(word('HBM', 0.95, 0, 0, 0, '#fff', { up: 1 }), 3.95, 9.98, F + 0.04)),
          mbump: G(posts([F - 0.3, F - 1.6, F - 2.9].flatMap((z) => row(mb, z)).map(([x, , z]) => [x, 8.05, z]), 0.17, 1.1, K.copper, 14), posts([F - 0.3, F - 1.6, F - 2.9].flatMap((z) => row(mb, z)).map(([x, , z]) => [x, 8.5, z]), 0.19, 0.26, K.tin, 14)),
          rdl: G(B(14, 1.75, 5.2, 0xf0e2c4, 0, 6.3, 0, clear(0.42)), lines.flatMap((y, i) => band(5, -2.2, 2.2).map((z) => B(i === 1 ? 7.4 : 12.6 - i, 0.16, 0.3, K.copper, i === 1 ? 0.4 : 0, y, z, metal))), lines.map((y, i) => B(i === 1 ? 7.4 : 12.6 - i, 0.16, 0.3, K.copper, i === 1 ? 0.4 : 0, y, F, metal)), posts([-5.2, -3.1, -1.6, 2.2, 3.8, 5.3].map((x) => [x, 6.5, F]), 0.11, 1.5, K.copper)),
          tsv: G(B(14, 3.5, 5.2, K.si, 0, 2.8, 0, shiny), c4.flatMap((x) => [Y(0.3, 3.54, K.copper, x, 2.78, F, metal, 24)])),
          c4: G([F - 0.75, F - 3].flatMap((z) => c4.map((x) => { const o = Y(0.82, 1.35, K.tin, x, 1.43, z, metal, 30, 0.82); return o; })), c4.map((x) => Y(0.95, 0.16, K.copper, x, 2.64, F - 0.75, metal, 30))),
          sub: G(board(14, 1.4, 5.2, K.bt, { n: 3, traces: false })),
        };
      })(),
    };
  },

  /* ---------- CPU ---------- */
  cpu() {
    const ccd = [...tiles(2, 4, 0.03, 0.03, 0.34, 0.94, 'core'), [0.39, 0.03, 0.22, 0.94, 'sram'], ...tiles(2, 4, 0.63, 0.03, 0.34, 0.94, 'core')], iod = [[0.02, 0.06, 0.96, 0.2, 'io'], [0.02, 0.3, 0.3, 0.42, 'logic'], [0.35, 0.3, 0.3, 0.42, 'sram'], [0.68, 0.3, 0.3, 0.42, 'ana'], [0.02, 0.76, 0.96, 0.2, 'io']], D = [[-2.9, -2.4, 4.6, 3.7], [2.9, -2.4, 4.6, 3.7], [0, 2.3, 8.6, 3.2]];
    return {
      stack: {
        lid: { gap: 3.1, g: G(lid(13.8, 11.6, 1.9, 1.62), word('CPU', 1.9, 0, 3.52, 0, '#5b6065')) },
        tim: G(D.map(([x, z, w, d]) => B(w * 0.96, 0.16, d * 0.96, 0xe3c9a0, x, 2.36, z, satin))),
        die: G(chip(4.6, 0.52, 3.7, ccd, -2.9, 1.82, -2.4), chip(4.6, 0.52, 3.7, ccd, 2.9, 1.82, -2.4), chip(8.6, 0.52, 3.2, iod, 0, 1.82, 2.3)),
        bump: posts(D.flatMap(([x, z, w, d]) => lattice(Math.floor(w / 0.32), Math.floor(d / 0.32), 0.32, 0.32, 1.6).map(([a, y, b]) => [x + a, y, z + b])), 0.1, 0.2, K.copper, 8),
        sub: G(board(13.8, 1.1, 11.6, K.pcb, { y: 0.45, n: 5 }), caps(ringOf(12.2, 10.2, 13, 7, 1.57))),
        land: G(bricks(lattice(26, 21, 0.5, 0.51, 0.38, (i, j) => i < 9 || i > 16 || j < 7 || j > 13), 0.34, 0.07, 0.28, K.gold), caps(lattice(5, 4, 0.62, 0.7, 0.2), 0.8)),
      },
      zoomView: [-36, 36],
      zoom: (() => {
        const fx = [-3.4, 0, 3.4];
        return {
          gate: { g: G(B(12, 3.7, 2.2, 0x8d7fc0, 0, 3.05, 0, satin, 0.08)), tip: [-6, 6, 1.1] },
          ox: { g: G(fx.map((x) => B(1.42, 3.1, 2.7, 0xf7dc8e, x, 2.9, 0, dull))), tip: [-3.4 - 0.71, 4.6, 1.34] },
          source: { g: G(fx.map((x) => { const o = B(1.75, 1.75, 1.7, 0xe08a72, x, 4.0, 3.4, satin); o.rotation.z = Math.PI / 4; return o; })), tip: [-4.4, 5.2, 4.2] },
          drain: { g: G(fx.map((x) => { const o = B(1.75, 1.75, 1.7, 0x6fb7a2, x, 4.0, -4.1, satin); o.rotation.z = Math.PI / 4; return o; })), tip: [-4.5, 5.25, -4.2] },
          fin: { g: G(B(12, 1.5, 11, K.si, 0, 0, 0, satin), fx.map((x) => B(0.95, 4.2, 11, 0xb9c8da, x, 1.5, 0, satin))), tip: [-3.87, 3.4, 2.1] },
          iso: { g: G([[-5.0, 2.1], [-1.7, 2.35], [1.7, 2.35], [5.0, 2.1]].map(([x, w]) => B(w, 1.4, 10.96, 0xefd9a0, x, 1.52, 0, dull))), tip: [-6, 2.2, 3.4] },
        };
      })(),
      zoomMore: G([-3.4, 0, 3.4].map((x) => arrow(3.4, x, 6.35, 5.0, K.red, { ry: Math.PI / 2, s: 0.8 }))),
    };
  },

  /* ---------- AI 芯片 ---------- */
  ai() {
    const core = [...tiles(2, 2, 0.12, 0.03, 0.76, 0.4, 'ai', 0.05), [0.12, 0.455, 0.76, 0.09, 'sram'], ...tiles(2, 2, 0.12, 0.57, 0.76, 0.4, 'ai', 0.05), [0.015, 0.03, 0.085, 0.94, 'io'], [0.9, 0.03, 0.085, 0.94, 'io']], mem = [-1, 1].flatMap((s) => [-1.75, 1.75].map((z) => [s * 4.5, z]));
    return {
      plinth: [21, 16.4],
      stack: {
        plate: { gap: 2.3, tipAt: [-6.5, 0.22, -5.2], g: G(B(13, 0.75, 10.4, 0xe59a63, 0, 4.0, 0, metal, 0.12), bricks(band(17, -5.6, 5.6).map((x) => [x, 3.45, 0]), 0.22, 0.55, 8.6, K.copper), [-3.2, 3.2].flatMap((x) => [Y(0.62, 1.5, K.silver, x, 4.7, -2.6, metal, 28), tube([[x, 5.9, -2.6], [x, 6.7, -2.6], [x, 7.0, -3.6], [x, 7.0, -5.6]], 0.48, x < 0 ? 0x5f8fb8 : 0xb2524a, dull, 30)])) },
        die: G(chip(6, 0.62, 7.4, core, 0, 2.72, 0), bricks(lattice(25, 30, 0.22, 0.24, 2.62), 0.1, 0.1, 0.1, K.copper)),
        hbm: G(mem.map(([x, z]) => hbmTower(x, 2.72, z, 2.3, 2.9)), bricks(mem.flatMap(([x, z]) => lattice(9, 11, 0.24, 0.24, 2.62).map(([a, y, b]) => [a + x, y, b + z])), 0.1, 0.1, 0.1, K.copper)),
        inter: G(balls(lattice(24, 17, 0.47, 0.48, 2.0), 0.13), B(12, 0.42, 8.6, 0x9fb3ad, 0, 2.13, 0, shiny), decal(paint(12, 8.6, (g, W, H, u) => {
          g.fillStyle = '#8fa8a1'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(240,214,150,.85)'; g.lineWidth = u * 0.035; for (const s of [-1, 1]) for (const z of [-1.75, 1.75]) for (let i = 0; i < 21; i++) { const y = H / 2 + (z - 1.2 + i * 0.12) * u; g.beginPath(); g.moveTo(W / 2 + s * 2.5 * u, y); g.lineTo(W / 2 + s * 3.8 * u, y); g.stroke(); }
          for (const [x, z, w, d] of [[0, 0, 6, 7.4], ...mem.map(([a, b]) => [a, b, 2.3, 2.9])]) { g.fillStyle = 'rgba(40,52,52,.3)'; g.fillRect(W / 2 + (x - w / 2) * u, H / 2 + (z - d / 2) * u, w * u, d * u); g.fillStyle = 'rgba(232,206,140,.9)'; for (let a = 0.2; a < w; a += 0.26) for (let b = 0.2; b < d; b += 0.26) g.fillRect(W / 2 + (x - w / 2 + a) * u, H / 2 + (z - d / 2 + b) * u, u * 0.07, u * 0.07); }
        }, 52), 11.9, 8.5, 0, 2.562, 0)),
        sub: G(board(14.4, 0.8, 11, K.bt, { y: 1.0, n: 4 }), [-1, 1].flatMap((s) => [B(14.4, 0.5, 0.75, K.silver, 0, 1.8, s * 5.1, metal), B(0.75, 0.5, 9.45, K.silver, s * 6.8, 1.8, 0, metal)])),
        mod: G(board(18.4, 0.55, 13.4, 0x3f6272, { n: 3, traces: true }), balls(lattice(18, 13, 0.76, 0.8, 0.77), 0.22), [-1, 1].flatMap((s) => band(7, -4.8, 4.8).map((z) => B(1.05, 0.5, 1.1, K.epoxy, s * 8.3, 0.56, z, dull)))),
      },
      zoomView: [-30, 38],
      zoom: (() => {
        const N = 4, p = 2.35, X = (i) => -2.7 + i * p, Zp = (j) => -3.5 + j * p, all = Array.from({ length: N * N }, (_, k) => [X(k % N), Zp(Math.floor(k / N))]), nums = '0.3 1.2 0.7 0.9 0.1 0.5 1.1 0.4 0.8 0.2 0.6 1.3 0.5 0.9 0.2 0.7'.split(' ');
        return {
          mem: { g: G(B(1.7, 1.3, 9.4, 0xe6bd76, -6.6, 0.3, 0.02, satin, 0.12), Array.from({ length: 4 }, (_, j) => B(0.9, 0.16, 1.2, 0xfaf0da, -6.6, 1.6, Zp(j), dull))), tip: [-7.4, 1.3, 4.4] },
          data: { g: G(Array.from({ length: N }, (_, j) => [arrow(1.6, -5.6, 0.78, Zp(j), 0x4f86c6, { s: 0.9 }), ...Array.from({ length: N - 1 }, (_, i) => arrow(0.92, X(i) + 0.72, 0.78, Zp(j), 0x4f86c6, { s: 0.75 }))])), tip: [-5, 0.9, Zp(3)] },
          pe: { g: G(B(10, 0.3, 10, 0xe9e0d0, 0.9, 0, 0, dull, 0.1), all.map(([x, z]) => B(1.42, 0.85, 1.42, 0x8fd0b4, x, 0.3, z, satin, 0.1))), tip: [X(0) - 0.7, 0.8, Zp(2) + 0.7] },
          weight: { g: G(all.map(([x, z], k) => G(B(0.86, 0.42, 0.86, 0xd9a441, x, 1.15, z, satin, 0.06), word(nums[k], 0.5, x, 1.58, z, '#3a2a10')))), tip: [X(1) - 0.4, 1.5, Zp(0) + 0.4] },
          sum: { g: G(Array.from({ length: N }, (_, i) => [...Array.from({ length: N - 1 }, (_, j) => arrow(0.92, X(i), 0.78, Zp(j) + 0.72, K.red, { ry: -Math.PI / 2, s: 0.75 })), arrow(1.1, X(i), 0.78, Zp(3) + 0.72, K.red, { ry: -Math.PI / 2, s: 0.9 })])), tip: [X(0), 0.8, Zp(3) + 1.4] },
          acc: { g: G(Array.from({ length: N }, (_, i) => B(1.8, 0.95, 1.3, 0xd79bb8, X(i), 0.3, 6.35, satin, 0.1))), tip: [X(0) - 0.9, 0.8, 7] },
        };
      })(),
    };
  },

  /* ---------- 手机 SoC：内存叠在上面 ---------- */
  soc() {
    const X = 12, D = 11, rim = (k, p) => { const n = Math.floor((X - 1.6 - k * 1.1) / p), m = Math.floor((D - 1.6 - k * 1.1) / p); return ringOf(X - 1.1 - k * 1.05, D - 1.1 - k * 1.05, n, m, 1.35); };
    return {
      stack: {
        ram: { gap: 2.2, g: shell(X, 1.15, D, 'LPDDR 内存', { y: 3.95, fs: 1.25 }) },
        ramdie: G(board(X, 0.36, D, K.bt, { y: 2.95, n: 2, traces: false }), [-2.7, 2.7].map((x) => chip(4.7, 0.42, 8, [...tiles(4, 2, 0.03, 0.02, 0.94, 0.44, 'array'), [0.03, 0.475, 0.94, 0.05, 'dark'], ...tiles(4, 2, 0.03, 0.54, 0.94, 0.44, 'array')], x, 3.34, 0)), wires([-1, 1].flatMap((s) => band(13, -3.6, 3.6).map((z) => [[s * 4.9, 3.78, z], [s * 5.6, 3.34, z], 0.22])), 0.032)),
        via: { gap: 1.9, g: posts([...rim(0, 0.62), ...rim(1, 0.62)], 0.17, 1.55, K.copper, 12) },
        die: G(chip(7.6, 0.66, 6.8, [[0.02, 0.03, 0.42, 0.4, 'core', 'CPU'], [0.46, 0.03, 0.52, 0.3, 'logic', 'GPU'], [0.02, 0.46, 0.27, 0.51, 'ai', 'AI'], [0.31, 0.46, 0.33, 0.26, 'ana', '拍照'], [0.31, 0.74, 0.33, 0.23, 'sram', '缓存'], [0.66, 0.36, 0.32, 0.61, 'hot', '通信']], 0, 1.75, 0), bricks(lattice(30, 27, 0.24, 0.24, 1.62), 0.1, 0.13, 0.1, K.copper)),
        rdl: G([0, 1, 2].map((i) => G(B(X, 0.2, D, 0xf2e2bd, 0, 0.65 + i * 0.24, 0, clear(0.75)), i < 2 && B(X - 0.04, 0.05, D - 0.04, K.copper, 0, 0.84 + i * 0.24, 0, metal))), decal(paint(X, D, (g, W, H, u) => { g.fillStyle = '#f0dfba'; g.fillRect(0, 0, W, H); g.strokeStyle = '#cf8650'; g.lineWidth = u * 0.07; for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(z)), k = (r) => [W / 2 + c * q * W * r, H / 2 + z * q * H * r]; g.beginPath(); g.moveTo(...k(0.2 + (i % 3) * 0.05)); g.lineTo(...k(0.34)); g.lineTo(...k(0.45 - (i % 2) * 0.05)); g.stroke(); g.beginPath(); g.arc(...k(0.45 - (i % 2) * 0.05), u * 0.11, 0, 7); g.fillStyle = '#b86c38'; g.fill(); } }, 46), X - 0.1, D - 0.1, 0, 1.345, 0)),
        ball: balls(lattice(17, 15, 0.68, 0.7, 0.32, (i, j) => i < 6 || i > 10 || j < 5 || j > 9), 0.3),
      },
      zoomView: [-52, 20],
      zoom: (() => {
        const ys = [2.2, 4.0, 5.8];
        return {
          gate: { g: G(B(6.8, 0.75, 2.6, 0x8d7fc0, 0, 7.05, 0, satin), B(6.8, 0.75, 2.6, 0x8d7fc0, 0, 1.0, 0, satin), ys.slice(0, 2).map((y) => B(6.8, 1.0, 2.6, 0x8d7fc0, 0, y + 0.68, 0, satin)), [-1, 1].map((s) => B(1.0, 6.9, 2.6, 0x8d7fc0, s * 2.95, 0.95, 0, satin))), tip: [-3.4, 6.9, 1.3] },
          sheet: { g: G(ys.map((y) => B(4.3, 0.42, 9.6, 0xb9d0ea, 0, y, 0, satin, 0.06))), tip: [-2.15, 4.2, 2.3] },
          ox: { g: G(ys.map((y) => B(4.7, 0.78, 3.0, 0xf7dc8e, 0, y - 0.18, 0, dull, 0.08))), tip: [-2.35, 5.9, 1.5] },
          source: { g: G(B(5.4, 6.4, 2.2, 0xe08a72, 0, 1.0, 5.1, satin, 0.3)), tip: [-2.7, 3.4, 5.4] },
          drain: { g: G(B(5.4, 6.4, 2.2, 0x6fb7a2, 0, 1.0, -5.1, satin, 0.3)), tip: [-2.7, 5.6, -5.4] },
          base: { g: B(9, 1.0, 12.6, K.si, 0, 0, 0, satin), tip: [-4.5, 0.5, 0] },
        };
      })(),
      zoomMore: G(ys3().map((y) => arrow(2.0, -2.6, y, 3.9, K.red, { ry: Math.PI / 2, s: 0.7 }))),
    };
  },

  /* ---------- 单片机：四边都是引脚 ---------- */
  mcu() {
    const S = 10.4, n = 12, u = band(n, -4.35, 4.35), side = (f) => [0, 1, 2, 3].flatMap((q) => u.map((t) => f(q, t))), spin = (q, x, z) => (q === 0 ? [x, z] : q === 1 ? [z, -x] : q === 2 ? [-x, -z] : [-z, x]);
    return {
      plinth: [18, 16.4],
      stack: {
        shell: { gap: 2.7, g: shell(S, 2.1, S, '单片机', { y: 0.62, fs: 1.7 }) },
        wire: wires(side((q, t) => { const a = spin(q, t * 0.42, 1.95), b = spin(q, t * 0.72, 3.3); return [[a[0], 2.02, a[1]], [b[0], 1.62, b[1]], 0.72]; }), 0.04),
        die: chip(4.5, 0.44, 4.5, [[0.03, 0.03, 0.42, 0.42, 'core'], [0.48, 0.03, 0.49, 0.5, 'array'], [0.03, 0.48, 0.42, 0.24, 'sram'], [0.48, 0.56, 0.24, 0.41, 'ana'], [0.74, 0.56, 0.23, 0.41, 'logic'], [0.03, 0.75, 0.42, 0.22, 'io']], 0, 1.55, 0),
        glue: G(B(4.3, 0.12, 4.3, K.glue, 0, 1.42, 0, dull), B(5.3, 0.2, 5.3, K.silver, 0, 1.2, 0, metal), [0, 1].map((k) => at(B(11.6, 0.18, 0.42, K.silver, 0, 0, 0, metal), 0, 1.3, 0, Math.PI / 4 + (k * Math.PI) / 2))),
        frame: { tipAt: [-6.8, 0.06, -4.35], g: G(legs(side((q, t) => { const [x, z] = spin(q, t, S / 2 - 0.05); return [x, 0, z, [-Math.PI / 2, 0, Math.PI / 2, Math.PI][q]]; }), 0.36, 1.35, 1.75, 0.17), many(new THREE.BoxGeometry(0.3, 0.17, 2.1), K.silver, side((q, t) => { const [x, z] = spin(q, t * 0.86, 4.15); return [x, 1.27, z, [0, Math.PI / 2, 0, Math.PI / 2][q] + Math.atan2(t * 0.28, 2.1)]; }), metal, (a) => a[3])) },
      },
      zoomView: [-28, 40],
      zoom: (() => {
        const blk = (w, h, d, x, z, kind, name, side2) => { const cs = { core: 0x9fbfe4, array: 0xa9c6e6, sram: 0xe6bd76, ana: 0xd79bb8, logic: 0xa7a9d0, io: 0x74c4b0 }; return G(B(w, h, d, cs[kind], x, 0.7, z, satin, 0.1), decal(paint(w - 0.3, d - 0.3, (g, W, H) => floor(g, W, H, [[0, 0, 1, 1, kind, name]]), 52), w - 0.3, d - 0.3, x, 0.7 + h + 0.012, z)); };
        return {
          core: { g: blk(5.4, 1.7, 4.2, -4.2, -2.6, 'core', '处理器'), tip: [-6.9, 2, -0.6] },
          flash: { g: blk(6.6, 1.2, 4.9, 2.6, -2.25, 'array', '程序'), tip: [-0.6, 1.8, 0.1] },
          sram: { g: blk(5.4, 1.0, 2.6, -4.2, 1.35, 'sram', '内存'), tip: [-6.9, 1.4, 2.4] },
          adc: { g: blk(3.1, 1.3, 3.9, 0.85, 2.85, 'ana', '模数'), tip: [-0.6, 1.7, 4.7] },
          timer: { g: blk(3.1, 0.9, 3.9, 4.4, 2.85, 'logic', '定时'), tip: [3.0, 1.4, 4.75] },
          comm: { g: G(blk(5.4, 0.9, 1.6, -4.2, 3.9, 'io', '通信'), B(14.6, 0.7, 11, K.si2, 0, 0, 0, satin, 0.06), bricks([...band(20, -6.6, 6.6).flatMap((x) => [[x, 0.7, -5.1], [x, 0.7, 5.15]]), ...band(13, -4.2, 4.2).map((z) => [6.95, 0.7, z])], 0.42, 0.06, 0.42, K.gold)), tip: [-6.9, 1.3, 4.7] },
        };
      })(),
    };
  },

  /* ---------- FPGA ---------- */
  fpga() {
    const col = 'ai ai sram ai ai hot ai ai sram ai ai'.split(' '), w = 0.86 / col.length, blocks = [...col.flatMap((k, i) => tiles(1, k === 'ai' ? 12 : 6, 0.07 + i * w, 0.03, w, 0.94, k, 0.14)), [0.01, 0.03, 0.045, 0.94, 'io'], [0.945, 0.03, 0.045, 0.94, 'io']];
    return {
      stack: {
        lid: { gap: 3, g: G(lid(13, 11, 1.8, 1.72, 0.6, 0xc2cbc9), word('FPGA', 1.9, 0, 3.52, 0, '#5b6065')) },
        die: chip(8.4, 0.6, 7.6, blocks, 0, 1.98, 0),
        bump: posts(lattice(26, 23, 0.31, 0.32, 1.72), 0.1, 0.26, K.copper, 8),
        sub: G(board(13, 1.0, 11, 0x5b8a84, { y: 0.7, n: 5 }), caps(ringOf(11.2, 9.2, 13, 7, 1.72))),
        ball: balls(lattice(15, 13, 0.84, 0.82, 0.38), 0.36),
      },
      zoomView: [-26, 42],
      zoom: (() => {
        const lane = [-4.55, -4.15, -3.75], sx = [-6.1, 1.0], bits = '0 1 1 0 1 0 0 1'.split(' ');
        return {
          lut: { g: G([-2.5, 4.6].map((x) => G(B(4.3, 1.1, 3.7, 0x9fbfe4, x, 0.4, 0.2, satin, 0.1), decal(paint(3.9, 3.3, (g, W, H) => { g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, W, H); const c = W / 4; bits.forEach((b, i) => { const X = (i % 4) * c, Y0 = Math.floor(i / 4) * (H / 2); g.fillStyle = b === '1' ? '#cfe0f4' : '#f3ede1'; g.fillRect(X + 4, Y0 + 4, c - 8, H / 2 - 8); g.fillStyle = '#2f3a48'; g.font = `700 ${H * 0.28}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(x < 0 ? b : bits[7 - i], X + c / 2, Y0 + H / 4 + 3); }); }, 54), 3.9, 3.3, x, 1.515, 0.2)))), tip: [-4.6, 1.2, 2] },
          ff: { g: G([-2.5, 4.6].map((x) => G(B(4.3, 0.9, 1.5, 0xd79bb8, x, 0.4, 3.45, satin, 0.1), [-1.4, -0.45, 0.5, 1.45].map((d) => B(0.62, 0.12, 0.9, 0xfbf3f7, x + d - 0.02, 1.3, 3.45, dull))))), tip: [-4.6, 0.9, 4.2] },
          sw: { g: G(sx.map((x) => G(B(2.1, 0.8, 2.4, 0xe79a63, x, 0.4, -4.1, satin, 0.1), [0.55, -0.55].map((r) => at(B(2.2, 0.12, 0.2, 0xfff3e2, 0, 0, 0, dull), x, 1.24, -4.1, r)), B(0.2, 0.12, 2.1, 0xfff3e2, x, 1.2, -4.1, dull)))), tip: [-7.1, 1.0, -2.9] },
          wire: { g: G(lane.map((z) => B(15, 0.2, 0.17, K.copper, 0, 0.45, z, metal)), sx.flatMap((x) => [-0.4, 0, 0.4].map((d) => B(0.17, 0.2, 10.6, K.copper, x + d, 0.72, 0, metal))), [-0.9, 0.2, 1.3].flatMap((z) => [B(1.0, 0.2, 0.17, K.copper, -5.1, 0.92, z, metal), B(1.0, 0.2, 0.17, K.copper, 1.95, 0.92, z, metal)])), tip: [-6.5, 0.9, 2.6] },
          cfg: { g: G(B(15, 0.4, 11, 0x66748a, 0, 0, 0, satin, 0.06), bricks([...lattice(3, 2, 0.5, 0.5, 0.4).flatMap(([x, y, z]) => sx.map((s) => [s + x + 1.75, y, z - 2.5])), ...lattice(8, 1, 0.5, 0.5, 0.4).flatMap(([x, y, z]) => [-2.5, 4.6].map((s) => [s + x, y, z - 2.15]))], 0.32, 0.3, 0.32, K.gold)), tip: [-5.0, 0.7, -2.5] },
        };
      })(),
    };
  },
};
const ys3 = () => [2.4, 4.2, 6.0];
