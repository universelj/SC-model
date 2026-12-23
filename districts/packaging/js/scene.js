/*
 * 下游·封装测试小区 —— 3D 场景（Three.js r128，经典脚本写法，可直接双击打开）
 *
 * 对外提供两样东西：
 *   window.PackagingDistrict.build(stations)
 *       只搭小区本身，返回 { group, stations, update(t, dt) }。
 *       以后主频道拼整座城市时，把 group 加进城市场景即可（小区中心在原点，约 260 × 200 米）。
 *   window.PackagingScene.create(container, stations)
 *       独立网页用：建渲染器、相机、灯光、镜头控制和点击拾取，返回操作接口。
 *
 * 工位的文字和位置都在 data/stations.js，这里只按 station.model 画模型。
 */
(function () {
  "use strict";
  var T = window.THREE;

  // ---------- 配色（用户的 PPT 标准色） ----------
  var C = {
    bg: 0xf4f2ee,
    ground: 0xebe6dd,
    lawn: 0xdfe2d2,
    road: 0xd8d2c7,
    roadLine: 0xf7f4ee,
    floor: 0xe0e0e0,
    tan: 0xb09673,
    tanDark: 0x8f7756,
    tanLight: 0xd6c6ae,
    gray: 0x313131,
    mid: 0x8a8782,
    light: 0xe0e0e0,
    white: 0xf7f5f1,
    red: 0xb22e29,
    darkRed: 0x69201c,
    glass: 0xdfe6e8,
    silver: 0xc4c8cd,
    wafer: 0xb9bfcc,
    copper: 0xc28a5c,
    gold: 0xd9ad4f,
    leaf: [0xa9b494, 0x9ba887, 0xb8c0a3, 0xc2b99a]
  };

  var matCache = {};
  function mat(color, o) {
    o = o || {};
    var key = color + "|" + JSON.stringify(o);
    if (matCache[key]) return matCache[key];
    var m = new T.MeshStandardMaterial({
      color: color,
      roughness: o.rough != null ? o.rough : 0.75,
      metalness: o.metal != null ? o.metal : 0.05,
      transparent: !!o.opacity,
      opacity: o.opacity != null ? o.opacity : 1,
      emissive: o.emissive != null ? o.emissive : 0x000000,
      emissiveIntensity: o.ei != null ? o.ei : 1
    });
    if (o.opacity) m.depthWrite = false;
    matCache[key] = m;
    return m;
  }

  function mesh(geo, material, x, y, z, noShadow) {
    var m = new T.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    if (!noShadow) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  }
  // 以底面为基准放盒子：y 是底面高度
  function box(w, h, d, color, x, y, z, o) {
    var m = mesh(new T.BoxGeometry(w, h, d), mat(color, o), x, (y || 0) + h / 2, z);
    if (o && o.opacity) m.castShadow = false;   // 玻璃不投影
    return m;
  }
  function cyl(rt, rb, h, color, x, y, z, o, seg) {
    return mesh(new T.CylinderGeometry(rt, rb, h, seg || 32), mat(color, o), x, (y || 0) + h / 2, z);
  }

  // ---------- 文字牌（Canvas 贴图精灵） ----------
  function label(text, o) {
    o = o || {};
    var fs = 44, pad = 22;
    var font = (o.bold ? "700 " : "500 ") + fs + 'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
    var cv = document.createElement("canvas");
    var cx = cv.getContext("2d");
    cx.font = font;
    var num = o.num ? String(o.num).padStart(2, "0") : "";
    var numW = num ? cx.measureText(num).width + pad * 1.2 : 0;
    var w = Math.ceil(cx.measureText(text).width + pad * 2 + numW);
    var h = fs + pad * 1.4;
    cv.width = w; cv.height = h;
    cx.font = font;
    var r = h / 2;
    cx.fillStyle = o.bg || "rgba(255,253,250,0.94)";
    cx.beginPath();
    cx.moveTo(r, 0); cx.lineTo(w - r, 0); cx.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2);
    cx.lineTo(r, h); cx.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); cx.closePath();
    cx.fill();
    if (o.border !== false) { cx.strokeStyle = o.borderColor || "rgba(176,150,115,0.9)"; cx.lineWidth = 3; cx.stroke(); }
    cx.textBaseline = "middle";
    var tx = pad;
    if (num) {
      cx.fillStyle = "#B09673";
      cx.fillText(num, tx, h / 2 + 2);
      tx += numW;
    }
    cx.fillStyle = o.color || "#313131";
    cx.fillText(text, tx, h / 2 + 2);
    var tex = new T.CanvasTexture(cv);
    tex.anisotropy = 4;
    tex.encoding = T.sRGBEncoding;
    var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
    var s = o.size || 1;
    sp.scale.set((w / h) * s, s, 1);
    sp.renderOrder = 10;
    return sp;
  }

  // 平铺在地上的文字（路名、地面标识）
  function groundText(text, size, color) {
    var cv = document.createElement("canvas");
    var cx = cv.getContext("2d");
    var fs = 64;
    var font = '700 ' + fs + 'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
    cx.font = font;
    var w = Math.ceil(cx.measureText(text).width + 20);
    cv.width = w; cv.height = fs + 20;
    cx.font = font; cx.fillStyle = color || "rgba(143,119,86,0.75)"; cx.textBaseline = "middle";
    cx.fillText(text, 10, cv.height / 2 + 3);
    var tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    var m = new T.Mesh(new T.PlaneGeometry(size * w / cv.height, size),
      new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    return m;
  }

  // 晶圆表面贴图：圆盘上一格格芯片
  var waferTex = {};
  function waferTexture(kind) {
    if (waferTex[kind]) return waferTex[kind];
    var cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    var cx = cv.getContext("2d");
    var g = cx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, "#c9cfdb"); g.addColorStop(0.45, "#b3bccb"); g.addColorStop(0.7, "#c8bfc9"); g.addColorStop(1, "#bcc6cf");
    cx.fillStyle = g; cx.fillRect(0, 0, 256, 256);
    var n = 14, s = 256 / n;
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
      var dx = (i + 0.5) * s - 128, dy = (j + 0.5) * s - 128;
      if (dx * dx + dy * dy > 118 * 118) continue;
      cx.fillStyle = (kind === "map" && (i * 7 + j * 3) % 11 === 0) ? "#B22E29" : "rgba(80,90,110,0.18)";
      cx.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3);
    }
    if (kind === "diced") {
      cx.strokeStyle = "rgba(244,242,238,0.95)"; cx.lineWidth = 2.5;
      for (var k = 0; k <= n; k++) {
        cx.beginPath(); cx.moveTo(k * s, 0); cx.lineTo(k * s, 256); cx.stroke();
        cx.beginPath(); cx.moveTo(0, k * s); cx.lineTo(256, k * s); cx.stroke();
      }
    }
    var tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    waferTex[kind] = tex;
    return tex;
  }
  function waferDisc(r, thick, kind, x, y, z) {
    var top = new T.MeshStandardMaterial({ map: waferTexture(kind || "plain"), roughness: 0.3, metalness: 0.35 });
    var side = mat(C.silver, { rough: 0.4, metal: 0.4 });
    var m = new T.Mesh(new T.CylinderGeometry(r, r, thick, 48), [side, top, side]);
    m.position.set(x || 0, (y || 0) + thick / 2, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  // 伪随机（固定种子，保证每次打开布置都一样）
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  // ---------- 通用机台：底柜 + 工作台 + 后塔（屏幕、指示灯） ----------
  function machineShell(g, o) {
    o = o || {};
    var w = o.w || 4.6, d = o.d || 3.2;
    g.add(box(w, 0.95, d, C.white, 0, 0, 0));
    g.add(box(w + 0.02, 0.12, d + 0.02, C.tan, 0, 0.95, 0));            // 台面封边
    g.add(box(w, 0.06, d - 0.2, C.light, 0, 1.07, 0.05));                // 台面
    g.add(box(w, 2.9, 0.7, C.white, 0, 0.95, -d / 2 + 0.35));            // 后塔
    g.add(box(w + 0.02, 0.16, 0.72, C.tan, 0, 3.7, -d / 2 + 0.35));      // 后塔顶带
    var scr = box(1.3, 0.8, 0.05, C.gray, -w / 2 + 0.95, 2.3, -d / 2 + 0.72, { rough: 0.3 });
    g.add(scr);
    var glow = box(1.1, 0.6, 0.02, 0x6f6a62, -w / 2 + 0.95, 2.4, -d / 2 + 0.76, { emissive: C.tanLight, ei: 0.35 });
    g.add(glow);
    // 信号灯柱
    g.add(cyl(0.05, 0.05, 0.6, C.mid, w / 2 - 0.35, 3.86, -d / 2 + 0.35, null, 8));
    var lamp = cyl(0.11, 0.11, 0.22, C.red, w / 2 - 0.35, 4.46, -d / 2 + 0.35, { emissive: C.red, ei: 0.5 }, 16);
    g.add(lamp);
    g.add(box(w - 0.6, 0.03, 0.03, C.tan, 0, 0.5, d / 2 + 0.005)); // 正面细线
    return { lamp: lamp, glow: glow };
  }

  // ---------- 各工位模型 ----------
  var MODELS = {};

  MODELS.prober = function (g, anim) {
    machineShell(g);
    // 片盒（FOUP）
    g.add(box(1.0, 0.95, 1.0, C.tan, -1.55, 1.1, 0.2));
    g.add(box(0.86, 0.75, 0.04, C.tanLight, -1.55, 1.2, 0.72));
    g.add(box(0.5, 0.08, 0.3, C.tanDark, -1.55, 2.05, 0.2));
    // 承片台 + 晶圆
    g.add(cyl(0.95, 1.0, 0.25, C.silver, 0.55, 1.1, 0.25, { metal: 0.5, rough: 0.35 }));
    g.add(waferDisc(0.85, 0.04, "map", 0.55, 1.35, 0.25));
    // 探针头：悬臂 + 探针卡
    g.add(box(0.25, 1.6, 0.25, C.light, 0.55, 1.1, -1.05));
    var head = new T.Group();
    head.add(box(0.3, 0.2, 1.5, C.light, 0, 0, 0.6));
    head.add(cyl(0.45, 0.45, 0.08, C.tan, 0, -0.08, 1.25));
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2;
      var pin = cyl(0.008, 0.008, 0.18, C.gold, Math.cos(a) * 0.18, -0.26, 1.25 + Math.sin(a) * 0.18, { metal: 0.8, rough: 0.3 }, 4);
      head.add(pin);
    }
    head.position.set(0.55, 2.35, -1.0);
    g.add(head);
    anim.push(function (t) { head.position.y = 2.32 + Math.max(0, Math.sin(t * 2.2)) * 0.25; });
  };

  MODELS.grinder = function (g, anim) {
    machineShell(g);
    g.add(cyl(1.05, 1.1, 0.25, C.silver, -0.2, 1.1, 0.25, { metal: 0.5, rough: 0.35 }));
    var wafer = waferDisc(0.9, 0.035, "plain", -0.2, 1.35, 0.25);
    g.add(wafer);
    // 立柱 + 主轴 + 砂轮
    g.add(box(0.5, 2.2, 0.5, C.light, 1.35, 1.1, -0.6));
    g.add(box(1.7, 0.4, 0.5, C.light, 0.6, 2.9, -0.6));
    var spindle = new T.Group();
    spindle.add(cyl(0.18, 0.18, 0.9, C.mid, 0, 0, 0, { metal: 0.6 }));
    var wheel = cyl(0.62, 0.62, 0.16, C.gray, 0, -0.16, 0, { rough: 0.9 });
    spindle.add(wheel);
    spindle.add(cyl(0.64, 0.64, 0.05, C.tan, 0, -0.02, 0));
    spindle.position.set(0.15, 1.55, 0.05);
    g.add(spindle);
    anim.push(function (t) {
      spindle.rotation.y = t * 6;
      wafer.rotation.y = -t * 1.5;
      spindle.position.x = 0.15 + Math.sin(t * 0.7) * 0.25;
    });
  };

  MODELS.dicer = function (g, anim) {
    machineShell(g);
    // 晶圆框（框架环 + 蓝膜 + 切好的晶圆）
    g.add(cyl(1.25, 1.25, 0.04, C.tan, -0.3, 1.13, 0.3, { metal: 0.3 }, 6));
    g.add(cyl(1.08, 1.08, 0.02, 0x9fb3c8, -0.3, 1.17, 0.3, { rough: 0.5 }, 48));
    g.add(waferDisc(0.88, 0.03, "diced", -0.3, 1.19, 0.3));
    // 主轴 + 刀片
    g.add(box(2.8, 0.35, 0.45, C.light, 0, 2.6, -0.5));
    var carriage = new T.Group();
    carriage.add(box(0.45, 0.9, 0.45, C.light, 0, -0.45, 0.3));
    var blade = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.02, 40), mat(C.silver, { metal: 0.8, rough: 0.25 }));
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0, -0.95, 0.55);
    blade.castShadow = true;
    carriage.add(blade);
    carriage.add(box(0.12, 0.12, 0.3, C.tan, 0.25, -0.75, 0.55)); // 喷水嘴
    carriage.position.set(0, 2.6, -0.3);
    g.add(carriage);
    anim.push(function (t) {
      blade.rotation.y = t * 20;
      carriage.position.x = -0.3 + Math.sin(t * 1.1) * 0.85;
    });
  };

  MODELS.attacher = function (g, anim) {
    machineShell(g);
    // 左：切好的晶圆环
    g.add(cyl(0.85, 0.85, 0.03, C.tan, -1.4, 1.13, 0.3, { metal: 0.3 }, 6));
    g.add(waferDisc(0.62, 0.03, "diced", -1.4, 1.16, 0.3));
    // 右：引线框架条，上面已经贴好的芯片
    g.add(box(2.4, 0.04, 0.7, C.copper, 0.75, 1.13, 0.45, { metal: 0.55, rough: 0.35 }));
    var placed = [];
    for (var i = 0; i < 5; i++) {
      var die = box(0.26, 0.06, 0.26, C.gray, -0.15 + i * 0.45, 1.17, 0.45, { rough: 0.4 });
      g.add(die); placed.push(die);
    }
    // 龙门 + 吸嘴
    g.add(box(0.2, 1.7, 0.2, C.light, -2.0, 1.1, -0.35));
    g.add(box(0.2, 1.7, 0.2, C.light, 2.0, 1.1, -0.35));
    g.add(box(4.2, 0.22, 0.3, C.light, 0, 2.8, -0.35));
    var head = new T.Group();
    head.add(box(0.35, 0.5, 0.35, C.tan, 0, -0.25, 0));
    head.add(cyl(0.04, 0.04, 0.5, C.mid, 0, -0.75, 0, null, 8));
    var carry = box(0.26, 0.06, 0.26, C.gray, 0, -0.82, 0);
    head.add(carry);
    head.position.set(-1.4, 2.8, 0.38);
    g.add(head);
    anim.push(function (t) {
      var p = (t * 0.35) % 1;           // 一个来回
      var k = p < 0.5 ? p * 2 : (1 - p) * 2;
      var e = k * k * (3 - 2 * k);
      head.position.x = -1.4 + e * 2.6;
      head.position.y = 2.8 - Math.abs(Math.sin(p * Math.PI * 2)) * 0.25;
      carry.visible = p < 0.5;
      var slot = Math.floor(t * 0.35) % 5;
      for (var i = 0; i < placed.length; i++) placed[i].visible = i <= slot || slot === 4;
    });
  };

  MODELS.bonder = function (g, anim) {
    machineShell(g);
    // 基板 + 芯片 + 金线
    var cxp = 0.2, czp = 0.35, y0 = 1.13;
    g.add(box(2.2, 0.08, 2.0, C.tanDark, cxp, y0, czp, { rough: 0.6 }));
    g.add(box(0.9, 0.12, 0.9, C.gray, cxp, y0 + 0.08, czp, { rough: 0.35 }));
    var wireMat = mat(C.gold, { metal: 0.85, rough: 0.25 });
    var padMat = mat(C.gold, { metal: 0.7, rough: 0.35 });
    var wires = [];
    for (var side = 0; side < 4; side++) {
      for (var i = 0; i < 6; i++) {
        var u = -0.34 + i * 0.136;
        var a = side % 2 === 0 ? [u, (side === 0 ? -0.38 : 0.38)] : [(side === 1 ? 0.38 : -0.38), u];
        var b = side % 2 === 0 ? [u * 1.9, (side === 0 ? -0.9 : 0.9)] : [(side === 1 ? 0.95 : -0.95), u * 1.9];
        var p0 = new T.Vector3(cxp + a[0], y0 + 0.2, czp + a[1]);
        var p2 = new T.Vector3(cxp + b[0], y0 + 0.09, czp + b[1]);
        var p1 = new T.Vector3((p0.x * 0.7 + p2.x * 0.3), y0 + 0.55, (p0.z * 0.7 + p2.z * 0.3));
        var curve = new T.QuadraticBezierCurve3(p0, p1, p2);
        var w = new T.Mesh(new T.TubeGeometry(curve, 16, 0.012, 5, false), wireMat);
        g.add(w); wires.push(w);
        var pad = new T.Mesh(new T.BoxGeometry(0.08, 0.01, 0.08), padMat);
        pad.position.copy(p2); g.add(pad);
      }
    }
    // 键合头（劈刀）
    g.add(box(0.5, 1.8, 0.5, C.light, -1.6, 1.1, -0.6));
    g.add(box(1.9, 0.35, 0.4, C.light, -0.75, 2.75, -0.6));
    var head = new T.Group();
    head.add(box(0.3, 0.45, 0.3, C.tan, 0, -0.2, 0));
    head.add(new T.Mesh(new T.ConeGeometry(0.04, 0.35, 8), mat(C.silver, { metal: 0.8 })));
    head.children[1].position.y = -0.6; head.children[1].rotation.x = Math.PI;
    head.position.set(cxp, 2.4, czp);
    g.add(head);
    anim.push(function (t) {
      var n = wires.length, k = Math.floor(t * 2.4) % n;
      for (var i = 0; i < n; i++) wires[i].visible = i <= k || k < 2;
      var a = t * 2.4 * 0.9;
      head.position.x = cxp + Math.cos(a) * 0.55;
      head.position.z = czp + Math.sin(a) * 0.55;
      head.position.y = 1.95 + Math.abs(Math.sin(t * 7.5)) * 0.22;
    });
  };

  MODELS.molder = function (g, anim) {
    machineShell(g);
    var x0 = 0.2;
    g.add(box(2.4, 0.25, 1.9, C.silver, x0, 1.1, 0.25, { metal: 0.5, rough: 0.35 }));     // 下模
    for (var i = 0; i < 4; i++) {
      g.add(cyl(0.07, 0.07, 2.2, C.mid, x0 + (i % 2 ? 1.05 : -1.05), 1.1, 0.25 + (i < 2 ? -0.8 : 0.8), { metal: 0.6 }, 12));
    }
    g.add(box(2.6, 0.3, 2.0, C.light, x0, 3.3, 0.25));                                   // 顶梁
    var upper = box(2.4, 0.35, 1.9, C.silver, x0, 0, 0.25, { metal: 0.5, rough: 0.35 });   // 上模
    g.add(upper);
    // 塑封好的料条（深灰，小面积）
    var strip = box(2.0, 0.12, 0.6, C.gray, x0, 1.35, 0.25, { rough: 0.6 });
    g.add(strip);
    // 一旁已打标的成品
    for (var k = 0; k < 4; k++) {
      var p = box(0.36, 0.1, 0.36, C.gray, -1.85 + (k % 2) * 0.45, 1.13, 0.05 + Math.floor(k / 2) * 0.45, { rough: 0.55 });
      g.add(p);
      g.add(box(0.14, 0.005, 0.04, C.tan, -1.85 + (k % 2) * 0.45, 1.235, 0.05 + Math.floor(k / 2) * 0.45));
    }
    anim.push(function (t) {
      var c = (Math.sin(t * 1.3) + 1) / 2;
      upper.position.y = 1.5 + c * 1.2 + 0.17;
      strip.visible = c > 0.35;
    });
  };

  MODELS.tester = function (g, anim) {
    var sh = machineShell(g, { w: 4.8 });
    // 测试机机头（大方箱）+ 电缆
    var headG = new T.Group();
    headG.add(box(1.6, 1.0, 1.4, C.light, 0, 0, 0));
    headG.add(box(1.62, 0.12, 1.42, C.tan, 0, 1.0, 0));
    headG.position.set(1.2, 1.1, -0.15);
    g.add(headG);
    var cable = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(1.2, 2.2, -0.4), new T.Vector3(1.4, 3.2, -0.9), new T.Vector3(1.9, 3.5, -1.3)
    ]), 20, 0.12, 8, false), mat(C.gray, { rough: 0.6 }));
    cable.castShadow = true;
    g.add(cable);
    // 分选机托盘：一格格待测芯片
    g.add(box(1.8, 0.06, 1.3, C.tanLight, -1.0, 1.13, 0.4));
    var leds = [];
    for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) {
      g.add(box(0.26, 0.08, 0.26, C.gray, -1.6 + i * 0.4, 1.19, 0.0 + j * 0.4, { rough: 0.5 }));
    }
    for (var k = 0; k < 6; k++) {
      var led = box(0.08, 0.08, 0.04, C.tanLight, 0.7 + k * 0.2, 1.65, 0.56, { emissive: C.tan, ei: 0.2 });
      g.add(led); leds.push(led);
    }
    anim.push(function (t) {
      var k = Math.floor(t * 4) % 8;
      for (var i = 0; i < leds.length; i++) {
        var on = i === k || i === k - 1;
        leds[i].material = on ? mat(C.red, { emissive: C.red, ei: 0.8 }) : mat(C.tanLight, { emissive: C.tan, ei: 0.2 });
      }
      sh.glow.material = mat(0x6f6a62, { emissive: C.tanLight, ei: 0.3 + 0.15 * Math.sin(t * 3) });
    });
  };

  MODELS.shipping = function (g, anim) {
    machineShell(g);
    // 编带卷盘
    var reel = new T.Group();
    reel.add(new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 0.05, 48), mat(C.white, { rough: 0.5 })));
    var r2 = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 0.05, 48), mat(C.white, { rough: 0.5 })); r2.position.y = 0.35; reel.add(r2);
    reel.add(new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 0.33, 48), mat(C.tanLight)));
    var hub = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.4, 24), mat(C.tan)); hub.position.y = 0.17; reel.add(hub);
    reel.children[2].position.y = 0.17;
    reel.traverse(function (o) { o.castShadow = true; });
    reel.rotation.x = Math.PI / 2;
    reel.position.set(-1.0, 2.15, 0.1);
    g.add(reel);
    g.add(box(0.3, 1.0, 0.3, C.light, -1.0, 1.1, -0.15));
    // 纸箱
    var boxes = [[0.6, 0.2], [1.25, 0.2], [0.9, 0.85]];
    for (var i = 0; i < boxes.length; i++) {
      g.add(box(0.6, 0.5, 0.6, C.tanLight, boxes[i][0], 1.1, boxes[i][1] + 0.1));
      g.add(box(0.61, 0.06, 0.2, C.tan, boxes[i][0], 1.38, boxes[i][1] + 0.1));
    }
    g.add(box(0.6, 0.5, 0.6, C.tanLight, 0.95, 1.6, 0.3));
    anim.push(function (t) { reel.rotation.y = t * 1.2; });
  };

  // 先进封装展台：圆形底座
  function plinth(g, r) {
    g.add(cyl(r, r + 0.15, 0.5, C.white, 0, 0, 0, null, 48));
    g.add(cyl(r + 0.02, r + 0.02, 0.06, C.tan, 0, 0.5, 0, null, 48));
  }

  MODELS.cowos = function (g, anim, ctx) {
    plinth(g, 5.2);
    var base = 0.56;
    var parts = [];   // [mesh, 起始高度, 爆炸后高度]
    function add(m, y, yUp) { m.position.y = y; g.add(m); parts.push([m, y, yUp]); return m; }
    // 锡球
    var balls = new T.Group();
    var bim = new T.InstancedMesh(new T.SphereGeometry(0.09, 10, 8), mat(C.silver, { metal: 0.7, rough: 0.3 }), 144);
    var dm = new T.Object3D();
    for (var i = 0; i < 12; i++) for (var j = 0; j < 12; j++) {
      dm.position.set(-3.3 + i * 0.6, 0, -3.3 + j * 0.6); dm.updateMatrix(); bim.setMatrixAt(i * 12 + j, dm.matrix);
    }
    balls.add(bim);
    add(balls, base + 0.09, base + 0.09);
    // 封装基板
    var sub = new T.Group();
    sub.add(box(7.4, 0.4, 7.4, C.tanDark, 0, 0, 0, { rough: 0.6 }));
    sub.add(box(7.42, 0.04, 7.42, C.tan, 0, 0.4, 0));
    add(sub, base + 0.2, base + 0.4);
    // 硅中介层（带 TSV 小点）
    var itp = new T.Group();
    itp.add(box(5.6, 0.22, 4.2, C.wafer, 0, 0, 0, { metal: 0.35, rough: 0.3 }));
    var dotM = mat(C.copper, { metal: 0.7, rough: 0.3 });
    for (var a = 0; a < 18; a++) for (var c = 0; c < 4; c++) {
      var d = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.24, 6), dotM);
      d.position.set(-2.55 + a * 0.3, 0.11, -1.8 + c * 1.2 + (c > 1 ? 0.0 : 0)); itp.add(d);
    }
    add(itp, base + 0.75, base + 2.3);
    // GPU 大芯片
    var gpu = new T.Group();
    gpu.add(box(2.4, 0.45, 3.2, C.gray, 0, 0, 0, { rough: 0.35 }));
    gpu.add(box(2.0, 0.02, 2.8, 0x4a4844, 0, 0.45, 0, { rough: 0.25, metal: 0.3 }));
    add(gpu, base + 1.0, base + 3.9);
    // HBM 堆栈 × 4（每个 8 层）
    var hbms = [];
    [[-1.95, -0.85], [-1.95, 0.85], [1.95, -0.85], [1.95, 0.85]].forEach(function (p) {
      var st = new T.Group();
      for (var k = 0; k < 9; k++) {
        var col = k === 0 ? C.tanLight : (k % 2 ? C.silver : 0xd5d8dc);
        var layer = box(1.05, 0.07, 1.5, col, 0, k * 0.085, 0, { metal: 0.3, rough: 0.35 });
        layer.userData.k = k;
        st.add(layer);
      }
      st.position.set(p[0], 0, p[1]);
      hbms.push(st);
      add(st, base + 1.0, base + 3.9);
    });
    // 标签
    var tags = [
      [label("GPU / AI 芯片", { size: 0.7 }), 0, 5.4, 0],
      [label("HBM 内存（叠了 8 层）", { size: 0.62 }), -3.4, 5.0, 1.6],
      [label("硅中介层：超细连线的转接板", { size: 0.62 }), 3.2, 3.4, 2.4],
      [label("封装基板", { size: 0.62 }), -4.6, 1.7, 2.6],
      [label("锡球：焊到主板上", { size: 0.55 }), 4.4, 0.6, 3.6]
    ];
    tags.forEach(function (tg) { tg[0].position.set(tg[1], tg[2], tg[3]); g.add(tg[0]); tg[0].userData.baseY = tg[2]; });
    tags.forEach(function (tg) { tg[0].visible = false; });
    anim.push(function (t) {
      // 合拢 → 拆开 → 停 → 合拢，循环约 10 秒
      var p = (t % 10) / 10;
      var e = p < 0.15 ? 0 : p < 0.35 ? (p - 0.15) / 0.2 : p < 0.75 ? 1 : p < 0.95 ? 1 - (p - 0.75) / 0.2 : 0;
      e = e * e * (3 - 2 * e);
      for (var i = 0; i < parts.length; i++) parts[i][0].position.y = parts[i][1] + (parts[i][2] - parts[i][1]) * e;
      hbms.forEach(function (st) { st.children.forEach(function (l) { l.position.y = l.userData.k * (0.085 + e * 0.12); }); });
      tags.forEach(function (tg) { tg[0].visible = e > 0.6; });
    });
  };

  MODELS.hbm = function (g, anim) {
    plinth(g, 5.2);
    var base = 0.56;
    // 大号 HBM 堆栈剖面：逻辑底座 + 8 层 DRAM + TSV 柱
    var stack = new T.Group();
    stack.position.set(-1.3, base, 0);
    g.add(stack);
    stack.add(box(3.4, 0.4, 3.0, C.tanDark, 0, 0, 0, { rough: 0.6 }));   // 底下的基板/中介层示意
    var logic = box(3.0, 0.3, 2.6, C.tanLight, 0, 0.4, 0);
    stack.add(logic);
    var layers = [];
    for (var k = 0; k < 8; k++) {
      var l = box(3.0, 0.16, 2.6, k % 2 ? C.silver : 0xd2d6db, 0, 0, 0, { metal: 0.3, rough: 0.35 });
      stack.add(l); layers.push(l);
    }
    var pillars = [];
    var pm = mat(C.copper, { metal: 0.75, rough: 0.3 });
    for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) {
      var p = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1, 10), pm);
      p.position.set(-1.05 + i * 0.7, 0, -0.8 + j * 0.8);
      p.castShadow = true;
      stack.add(p); pillars.push(p);
    }
    // 右边：混合键合示意（上下两块，铜接点对铜接点）
    var hb = new T.Group();
    hb.position.set(2.6, base, 0.3);
    g.add(hb);
    var lower = new T.Group(), upper = new T.Group();
    lower.add(box(1.8, 0.35, 1.8, C.wafer, 0, 0, 0, { metal: 0.35, rough: 0.3 }));
    upper.add(box(1.8, 0.35, 1.8, C.wafer, 0, 0, 0, { metal: 0.35, rough: 0.3 }));
    var padM = mat(C.copper, { metal: 0.8, rough: 0.25 });
    for (var a = 0; a < 5; a++) for (var b = 0; b < 5; b++) {
      var p1 = new T.Mesh(new T.BoxGeometry(0.16, 0.04, 0.16), padM); p1.position.set(-0.64 + a * 0.32, 0.37, -0.64 + b * 0.32); lower.add(p1);
      var p2 = new T.Mesh(new T.BoxGeometry(0.16, 0.04, 0.16), padM); p2.position.set(-0.64 + a * 0.32, -0.02, -0.64 + b * 0.32); upper.add(p2);
    }
    hb.add(lower); hb.add(upper);
    var tags = [
      [label("8 层 DRAM 内存芯片", { size: 0.62 }), -1.3, 5.2, 1.4],
      [label("TSV：穿过芯片的电梯井", { size: 0.62 }), -3.9, 3.4, 1.8],
      [label("逻辑底座", { size: 0.55 }), -3.6, 1.2, 1.6],
      [label("混合键合：铜对铜直接贴合", { size: 0.62 }), 2.6, 3.0, 1.4]
    ];
    tags.forEach(function (tg) { tg[0].position.set(tg[1], tg[2], tg[3]); g.add(tg[0]); });
    anim.push(function (t) {
      var p = (t % 9) / 9;
      var e = p < 0.12 ? 0 : p < 0.32 ? (p - 0.12) / 0.2 : p < 0.72 ? 1 : p < 0.92 ? 1 - (p - 0.72) / 0.2 : 0;
      e = e * e * (3 - 2 * e);
      var gap = 0.17 + e * 0.28;
      for (var k = 0; k < layers.length; k++) layers[k].position.y = 0.72 + k * gap;
      var top = 0.72 + 7 * gap + 0.16;
      for (var i = 0; i < pillars.length; i++) { pillars[i].scale.y = top - 0.55; pillars[i].position.y = 0.55 + (top - 0.55) / 2; }
      // 混合键合：上片慢慢落下贴合
      var q = (Math.sin(t * 1.1) + 1) / 2;
      upper.position.y = 0.39 + q * 1.1;
      lower.position.y = 0;
    });
  };

  // ---------- 传送带上流动的“产品” ----------
  function buildConveyor(group, anim, x0, x1, z) {
    var len = x1 - x0;
    group.add(box(len, 0.7, 1.1, C.light, (x0 + x1) / 2, 0.3, z));
    group.add(box(len, 0.06, 0.95, C.mid, (x0 + x1) / 2, 1.0, z, { rough: 0.9 }));
    group.add(box(len, 0.08, 0.08, C.tan, (x0 + x1) / 2, 0.96, z + 0.55));
    group.add(box(len, 0.08, 0.08, C.tan, (x0 + x1) / 2, 0.96, z - 0.55));
    for (var x = x0 + 1; x < x1; x += 3) group.add(box(0.12, 0.3, 1.0, C.mid, x, 0, z));
    // 产品在 8 个阶段的样子
    function variant(stage) {
      var v = new T.Group();
      switch (stage) {
        case 0: v.add(waferDisc(0.36, 0.05, "plain", 0, 0, 0)); break;
        case 1: v.add(waferDisc(0.36, 0.02, "plain", 0, 0, 0)); break;
        case 2: v.add(waferDisc(0.36, 0.02, "diced", 0, 0, 0)); break;
        case 3: v.add(box(0.7, 0.03, 0.3, C.copper, 0, 0, 0, { metal: 0.5 })); v.add(box(0.14, 0.04, 0.14, C.gray, -0.15, 0.03, 0)); v.add(box(0.14, 0.04, 0.14, C.gray, 0.15, 0.03, 0)); break;
        case 4: v.add(box(0.7, 0.03, 0.3, C.copper, 0, 0, 0, { metal: 0.5 })); v.add(box(0.14, 0.04, 0.14, C.gray, -0.15, 0.03, 0)); v.add(box(0.14, 0.04, 0.14, C.gray, 0.15, 0.03, 0)); v.add(box(0.5, 0.01, 0.2, C.gold, 0, 0.07, 0, { metal: 0.8, opacity: 0.6 })); break;
        case 5: v.add(box(0.7, 0.1, 0.3, C.gray, 0, 0, 0)); break;
        case 6: v.add(box(0.3, 0.08, 0.3, C.gray, -0.18, 0, 0)); v.add(box(0.3, 0.08, 0.3, C.gray, 0.18, 0, 0)); v.add(box(0.1, 0.005, 0.03, C.tan, -0.18, 0.08, 0)); break;
        default: v.add(box(0.6, 0.35, 0.45, C.tanLight, 0, 0, 0)); v.add(box(0.61, 0.05, 0.15, C.tan, 0, 0.3, 0));
      }
      return v;
    }
    var items = [];
    var n = 22;
    for (var i = 0; i < n; i++) {
      var it = new T.Group();
      it.add(box(0.85, 0.05, 0.6, C.tanLight, 0, 0, 0));
      var vs = [];
      for (var s = 0; s < 8; s++) { var v = variant(s); v.position.y = 0.05; it.add(v); vs.push(v); }
      it.position.set(x0 + (i / n) * len, 1.06, z);
      group.add(it);
      items.push({ g: it, vs: vs, off: i / n });
    }
    anim.push(function (t) {
      for (var i = 0; i < items.length; i++) {
        var u = (items[i].off + t * 0.012) % 1;
        var x = x0 + u * len;
        items[i].g.position.x = x;
        var stage = Math.max(0, Math.min(7, Math.floor((x - x0) / 12)));
        for (var s = 0; s < 8; s++) items[i].vs[s].visible = s === stage;
      }
    });
  }

  // ---------- 小区：地面、道路、厂房、绿化 ----------
  function buildDistrict(stations) {
    var root = new T.Group();
    root.name = "packaging-district";
    var anim = [];
    var stationMap = {};

    // 地面
    var ground = new T.Mesh(new T.PlaneGeometry(320, 240), mat(C.ground, { rough: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    root.add(ground);

    // 道路
    function road(x, z, w, d) {
      var r = new T.Mesh(new T.PlaneGeometry(w, d), mat(C.road, { rough: 1 }));
      r.rotation.x = -Math.PI / 2; r.position.set(x, 0.02, z); r.receiveShadow = true; root.add(r);
    }
    road(0, 30, 320, 10);       // 主干道：芯片大道
    road(-66, -30, 9, 110);     // 西侧路
    road(66, -30, 9, 110);      // 东侧路
    road(0, -66, 141, 8);       // 北侧路
    road(0, 15.5, 12, 19);      // 正门进厂路
    for (var x = -156; x < 160; x += 8) root.add(box(3.6, 0.02, 0.25, C.roadLine, x, 0.03, 30, { rough: 1 }));
    var rn = groundText("芯片大道  →  通往城市", 3.2); rn.position.set(-112, 0.05, 33.2); root.add(rn);
    var rn2 = groundText("← 中游 · 晶圆制造", 3.2); rn2.position.set(-122, 0.05, 27); root.add(rn2);

    // 草坪
    var lawns = [[-100, -10, 50, 60], [100, -14, 50, 52], [-38, 16.5, 50, 9], [38, 16.5, 50, 9], [0, -54, 110, 14], [-100, 56, 100, 32], [100, 56, 100, 32], [-38, -20, 40, 14], [40, -12, 30, 4]];
    lawns.forEach(function (l) {
      var m = new T.Mesh(new T.PlaneGeometry(l[2], l[3]), mat(C.lawn, { rough: 1 }));
      m.rotation.x = -Math.PI / 2; m.position.set(l[0], 0.03, l[1]); m.receiveShadow = true; root.add(m);
    });

    // ---- 封测厂房（生产线）：地坪 + 矮墙 + 柱子 + 屋架（不封顶，方便看里面） ----
    root.add(box(108, 0.3, 16, C.floor, 0, 0, 0, { rough: 0.9 }));
    root.add(box(108.2, 0.06, 16.2, C.tan, 0, 0.3, 0));
    root.add(box(108, 0.02, 0.2, C.tan, 0, 0.32, 5.6));  // 地面通道线
    var wallH = 1.2;
    root.add(box(108, wallH, 0.3, C.white, 0, 0.3, -8));
    root.add(box(0.3, wallH, 16, C.white, -54, 0.3, 0));
    root.add(box(0.3, wallH, 16, C.white, 54, 0.3, 0));
    root.add(box(46, wallH, 0.3, C.white, -31, 0.3, 8));
    root.add(box(46, wallH, 0.3, C.white, 31, 0.3, 8));
    for (var cx2 = -54; cx2 <= 54; cx2 += 12) {
      root.add(box(0.6, 8, 0.6, C.tan, cx2, 0.3, -8));
      root.add(box(0.6, 8, 0.6, C.tan, cx2, 0.3, 8));
      root.add(box(0.35, 0.5, 16.6, C.tanLight, cx2, 8.3, 0));
    }
    root.add(box(108.6, 0.5, 0.5, C.tan, 0, 8.3, -8));
    root.add(box(108.6, 0.5, 0.5, C.tan, 0, 8.3, 8));
    // 后墙半透明玻璃幕墙
    root.add(box(108, 6.8, 0.1, C.glass, 0, 1.5, -8.1, { opacity: 0.28, rough: 0.1 }));
    // 厂房招牌
    var sign = label("封测厂 · 生产线", { size: 2.2, bold: true });
    sign.position.set(0, 10.2, 8); root.add(sign);
    // 屋顶空调机组（洁净室送风）
    for (var u = -42; u <= 42; u += 28) {
      root.add(box(5, 1.2, 3, C.light, u, 8.55, -4));
      root.add(cyl(0.9, 0.9, 0.2, C.mid, u - 1.2, 9.75, -4, null, 20));
      root.add(cyl(0.9, 0.9, 0.2, C.mid, u + 1.2, 9.75, -4, null, 20));
    }

    // 传送带
    buildConveyor(root, anim, -48, 48, 3.4);

    // 工位
    stations.forEach(function (st) {
      var g = new T.Group();
      g.name = "station-" + st.id;
      g.position.set(st.pos[0], st.zone === "line" ? 0.3 : 0.3, st.pos[1]);
      var fn = MODELS[st.model];
      if (fn) fn(g, anim);
      // 点击用的透明包围盒
      var big = st.zone === "advanced";
      var hit = new T.Mesh(new T.BoxGeometry(big ? 11 : 5.4, big ? 7 : 5, big ? 11 : 4.4),
        new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.position.set(0, big ? 3 : 2.3, big ? 0 : 0.2);
      hit.userData.stationId = st.id;
      hit.userData.isHit = true;
      g.add(hit);
      // 头顶编号牌
      var tag = label(st.name, { num: st.no, size: big ? 1.4 : 1.2 });
      tag.position.set(0, big ? 7.6 : 5.6, 0);
      g.add(tag);
      // 选中时地面的光圈
      var ring = new T.Mesh(new T.RingGeometry(big ? 6.0 : 3.3, big ? 6.4 : 3.6, 64),
        new T.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0.0, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(0, big ? 0.62 : 0.04, big ? 0 : 0.3);
      g.add(ring);
      root.add(g);
      stationMap[st.id] = {
        group: g, hit: hit, ring: ring, tag: tag,
        anchor: new T.Vector3(st.pos[0], big ? 2.5 : 1.6, st.pos[1] + (big ? 0 : 0.4)),
        view: big ? new T.Vector3(st.pos[0] + 2, 11, st.pos[1] + 16) : new T.Vector3(st.pos[0] + 1.5, 7.5, st.pos[1] + 11)
      };
    });

    // ---- 先进封装车间 ----
    var hz = -34;
    root.add(box(56, 0.3, 24, C.floor, 0, 0, hz, { rough: 0.9 }));
    root.add(box(56.2, 0.06, 24.2, C.tan, 0, 0.3, hz));
    root.add(box(56, 6, 0.12, C.glass, 0, 0.3, hz - 12, { opacity: 0.3, rough: 0.1 }));
    root.add(box(0.12, 6, 24, C.glass, -28, 0.3, hz, { opacity: 0.3, rough: 0.1 }));
    root.add(box(0.12, 6, 24, C.glass, 28, 0.3, hz, { opacity: 0.3, rough: 0.1 }));
    root.add(box(20, 1.0, 0.12, C.glass, -18, 0.3, hz + 12, { opacity: 0.3, rough: 0.1 }));
    root.add(box(20, 1.0, 0.12, C.glass, 18, 0.3, hz + 12, { opacity: 0.3, rough: 0.1 }));
    [[-28, -12], [28, -12], [-28, 12], [28, 12], [0, -12], [-8, 12], [8, 12]].forEach(function (p) {
      root.add(box(0.5, 6.6, 0.5, C.tan, p[0], 0.3, hz + p[1]));
    });
    root.add(box(56.4, 0.4, 0.4, C.tan, 0, 6.9, hz - 12));
    root.add(box(56.4, 0.4, 0.4, C.tan, 0, 6.9, hz + 12));
    root.add(box(0.4, 0.4, 24.4, C.tan, -28, 6.9, hz));
    root.add(box(0.4, 0.4, 24.4, C.tan, 28, 6.9, hz));
    for (var bx = -21; bx <= 21; bx += 7) root.add(box(0.25, 0.3, 24, C.tanLight, bx, 6.95, hz));
    var hs = label("先进封装车间", { size: 2.2, bold: true });
    hs.position.set(0, 9.0, hz + 12); root.add(hs);
    // 车间入口地面字
    var ht = groundText("2.5D · 3D · HBM · Chiplet", 1.4, "rgba(143,119,86,0.8)");
    ht.position.set(0, 0.35, hz + 9.5); root.add(ht);

    // 两栋之间的连廊
    root.add(box(6, 0.25, 14, C.floor, 0, 0, -15));
    root.add(box(6.6, 0.25, 14.4, C.tan, 0, 3.4, -15));
    [[-3, -21.5], [3, -21.5], [-3, -8.5], [3, -8.5], [-3, -15], [3, -15]].forEach(function (p) { root.add(box(0.25, 3.4, 0.25, C.tanLight, p[0], 0, p[1])); });

    // ---- 办公楼 ----
    var ox = 92, oz = -40;
    root.add(box(22, 13, 14, C.white, ox, 0, oz));
    for (var fl = 0; fl < 4; fl++) {
      root.add(box(22.1, 1.3, 14.1, 0xc9ced2, ox, 1.6 + fl * 3, oz, { opacity: 0.85, rough: 0.2, metal: 0.2 }));
    }
    root.add(box(22.2, 0.5, 14.2, C.tan, ox, 13, oz));
    root.add(box(8, 3.2, 0.3, C.tan, ox, 0, oz + 7.1));
    var ol = label("综合楼 · 研发中心", { size: 1.4 }); ol.position.set(ox, 15.2, oz); root.add(ol);

    // ---- 成品仓库 + 装卸平台 + 货车 ----
    var wx = 86, wz = 4;
    root.add(box(24, 7, 14, C.light, wx, 0, wz));
    root.add(box(24.2, 0.5, 14.2, C.tan, wx, 7, wz));
    for (var dk = 0; dk < 3; dk++) root.add(box(3.2, 3.6, 0.15, C.mid, wx - 7 + dk * 7, 0, wz + 7.05));
    var wl = label("成品仓库", { size: 1.3 }); wl.position.set(wx, 9.2, wz); root.add(wl);
    function truck(x, z, rot) {
      var t = new T.Group();
      t.add(box(2.4, 2.6, 6, C.white, 0, 0.7, 0));
      t.add(box(2.42, 0.25, 6.02, C.tan, 0, 2.2, 0));
      t.add(box(2.3, 2.0, 1.8, C.tanDark, 0, 0.6, 3.9));
      t.add(box(2.0, 0.8, 0.05, 0x9aa3a8, 0, 1.6, 4.82, { rough: 0.2 }));
      [[-1.1, -2], [1.1, -2], [-1.1, 2], [1.1, 2], [-1.1, 4], [1.1, 4]].forEach(function (p) {
        var w = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.35, 16), mat(C.gray));
        w.rotation.z = Math.PI / 2; w.position.set(p[0], 0.45, p[1]); w.castShadow = true; t.add(w);
      });
      t.position.set(x, 0, z); t.rotation.y = rot || 0; root.add(t);
      return t;
    }
    truck(wx - 7, wz + 12, Math.PI);
    var movingTruck = truck(0, 31.8, Math.PI / 2);
    anim.push(function (t) { var u = (t * 0.04) % 1; movingTruck.position.x = -150 + u * 300; });

    // ---- 动力站：储罐 + 冷却塔 ----
    [[42, -46], [47, -46], [42, -40]].forEach(function (p) {
      root.add(cyl(1.8, 1.8, 6, C.white, p[0], 0, p[1], null, 28));
      root.add(cyl(1.85, 1.85, 0.3, C.tan, p[0], 6, p[1], null, 28));
    });
    root.add(box(6, 3.5, 5, C.light, 49, 0, -38));
    root.add(cyl(1.1, 1.3, 1.2, C.mid, 49, 3.5, -38, null, 20));
    var ul = label("动力站：纯水 · 气体 · 冷却", { size: 1.0 }); ul.position.set(45, 8.6, -43); root.add(ul);

    // ---- 停车场 ----
    var lot = new T.Mesh(new T.PlaneGeometry(36, 18), mat(0xdcd6cb, { rough: 1 }));
    lot.rotation.x = -Math.PI / 2; lot.position.set(-92, 0.03, 16); root.add(lot);
    var carCols = [C.white, C.light, C.tanLight, 0x9aa0a6, C.tan, C.darkRed];
    var R = rng(7);
    for (var ci = 0; ci < 9; ci++) for (var cj = 0; cj < 2; cj++) {
      root.add(box(0.12, 0.02, 4.4, C.roadLine, -107 + ci * 3.6 - 1.8, 0.04, 11 + cj * 10));
      if (R() < 0.3) continue;
      var car = new T.Group();
      var col = carCols[Math.floor(R() * carCols.length)];
      car.add(box(1.7, 0.7, 3.8, col, 0, 0.3, 0, { rough: 0.4 }));
      car.add(box(1.5, 0.6, 2.0, 0x9aa3a8, 0, 1.0, -0.2, { rough: 0.2 }));
      car.position.set(-107 + ci * 3.6, 0, 11 + cj * 10);
      root.add(car);
    }

    // ---- 大门 ----
    root.add(box(1.2, 6, 1.2, C.tan, -7, 0, 24.5));
    root.add(box(1.2, 6, 1.2, C.tan, 7, 0, 24.5));
    root.add(box(15.4, 1.2, 1.0, C.white, 0, 6, 24.5));
    root.add(box(15.4, 0.15, 1.02, C.tan, 0, 6, 24.5));
    var gl = label("下游 · 封装测试小区", { size: 1.5, bold: true }); gl.position.set(0, 8.4, 24.5); root.add(gl);

    // ---- 路灯 ----
    for (var lx = -150; lx <= 150; lx += 20) {
      root.add(cyl(0.12, 0.15, 5.5, C.mid, lx, 0, 24.8, null, 8));
      root.add(box(1.4, 0.15, 0.3, C.tan, lx + 0.5, 5.5, 24.8));
    }

    // ---- 树 ----
    var Rt = rng(42);
    var treeGeo = new T.IcosahedronGeometry(1, 0), trunkGeo = new T.CylinderGeometry(0.15, 0.2, 1.4, 6);
    var avoid = [[-56, -10, 112, 20], [-30, -48, 60, 28], [80, -48, 26, 18], [73, -4, 26, 18], [-6, 22, 12, 16], [-112, 6, 40, 22], [38, -50, 16, 16], [-70.5, -90, 9, 120], [61.5, -90, 9, 120], [-160, 25, 320, 10], [-70, -70, 140, 8]];
    function blocked(x, z) {
      for (var i = 0; i < avoid.length; i++) { var a = avoid[i]; if (x > a[0] - 2 && x < a[0] + a[2] + 2 && z > a[1] - 2 && z < a[1] + a[3] + 2) return true; }
      return false;
    }
    var treeList = [];   // 先记位置，最后用实例化网格一次画出（省性能）
    function tree(x, z, s) { treeList.push([x, z, s, Math.floor(Rt() * C.leaf.length), Rt() * Math.PI]); }
    function flushTrees() {
      var dummy = new T.Object3D();
      var trunks = new T.InstancedMesh(trunkGeo, mat(C.tanDark), treeList.length);
      var byCol = C.leaf.map(function () { return []; });
      treeList.forEach(function (t, i) {
        dummy.position.set(t[0], 0.7 * t[2], t[1]); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(t[2]); dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        byCol[t[3]].push(t);
      });
      trunks.castShadow = true; root.add(trunks);
      byCol.forEach(function (list, ci) {
        if (!list.length) return;
        var im = new T.InstancedMesh(treeGeo, mat(C.leaf[ci], { rough: 0.95 }), list.length);
        list.forEach(function (t, i) {
          dummy.position.set(t[0], 2.2 * t[2], t[1]); dummy.rotation.set(0, t[4], 0);
          dummy.scale.set(1.3 * t[2], 1.6 * t[2], 1.3 * t[2]); dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
        });
        im.castShadow = true; im.receiveShadow = true; root.add(im);
      });
    }
    // 沿主干道两侧的行道树
    for (var tx = -152; tx <= 152; tx += 10) { if (Math.abs(tx) > 10) { tree(tx + 5, 37.5, 1.1); tree(tx, 22.5, 1.0); } }
    // 散布
    var placed = 0, guard = 0;
    while (placed < 140 && guard < 3000) {
      guard++;
      var px = -150 + Rt() * 300, pz = -110 + Rt() * 220;
      if (blocked(px, pz)) continue;
      if (Math.abs(pz - 30) < 9) continue;
      tree(px, pz, 0.8 + Rt() * 0.6); placed++;
    }
    flushTrees();
    // 厂房前的花坛
    [-24, -12, 12, 24].forEach(function (fx) {
      root.add(box(6, 0.5, 2.2, C.white, fx, 0, 12.5));
      var bush = new T.Mesh(new T.BoxGeometry(5.6, 0.6, 1.8), mat(C.leaf[1], { rough: 1 }));
      bush.position.set(fx, 0.8, 12.5); bush.castShadow = true; root.add(bush);
    });

    function update(t) { for (var i = 0; i < anim.length; i++) anim[i](t); }

    return { group: root, stations: stationMap, update: update };
  }

  // ---------- 独立网页：渲染器、相机、交互 ----------
  function create(container, stations, opts) {
    opts = opts || {};
    var renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    var scene = new T.Scene();
    scene.background = new T.Color(C.bg);
    scene.fog = new T.Fog(C.bg, 170, 330);

    var camera = new T.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.5, 900);
    var OVER_POS = new T.Vector3(28, 82, 112), OVER_TGT = new T.Vector3(0, 0, -10);
    camera.position.copy(OVER_POS);

    scene.add(new T.HemisphereLight(0xffffff, 0xd9cfc0, 0.72));
    var sun = new T.DirectionalLight(0xfff4e6, 0.95);
    sun.position.set(60, 110, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -130; sc.right = 130; sc.top = 100; sc.bottom = -100; sc.near = 10; sc.far = 320;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    var district = buildDistrict(stations);
    scene.add(district.group);

    var controls = new T.OrbitControls(camera, renderer.domElement);
    controls.target.copy(OVER_TGT);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minDistance = 6;
    controls.maxDistance = 220;
    controls.screenSpacePanning = false;
    controls.update();

    // 镜头平滑移动
    var fly = null;
    function flyTo(pos, tgt, dur) {
      fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: tgt.clone(), s: performance.now(), d: dur || 1300 };
    }
    controls.addEventListener("start", function () { fly = null; if (api.onUserMove) api.onUserMove(); });

    // 点击拾取
    var ray = new T.Raycaster(), ptr = new T.Vector2(), hits = [];
    Object.keys(district.stations).forEach(function (k) { hits.push(district.stations[k].hit); });
    var down = null;
    function pick(e) {
      var r = renderer.domElement.getBoundingClientRect();
      ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      ray.setFromCamera(ptr, camera);
      var hit = ray.intersectObjects(hits, false)[0];
      return hit ? hit.object.userData.stationId : null;
    }
    renderer.domElement.addEventListener("pointerdown", function (e) { down = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener("pointerup", function (e) {
      if (!down) return;
      var moved = Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]);
      down = null;
      if (moved > 6) return;
      var id = pick(e);
      if (id && api.onPick) api.onPick(id);
    });
    renderer.domElement.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      renderer.domElement.style.cursor = pick(e) ? "pointer" : "";
    });

    var selected = null;
    var api = {
      onPick: null,
      onUserMove: null,
      focus: function (id) {
        var s = district.stations[id];
        if (!s) return;
        selected = id;
        var v = s.view.clone(), a = s.anchor.clone();
        var big = s.ring.geometry.parameters.innerRadius > 5;
        if (container.clientWidth < 760) {
          // 手机：说明面板在下方，退远一点，并让模型显示在画面上半部
          v.add(new T.Vector3(0, big ? 5 : 3, big ? 7 : 5));
          a.y -= big ? 2.2 : 1.4;
        } else {
          // 电脑：说明面板在右侧，让模型偏左一点
          var off = new T.Vector3(big ? 4.5 : 2.6, 0, 0);
          v.add(off); a.add(off);
        }
        flyTo(v, a);
      },
      overview: function () { selected = null; flyTo(OVER_POS, OVER_TGT, 1500); },
      district: district
    };

    function resize() {
      var w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);
    if (window.ResizeObserver) { var ro = new ResizeObserver(resize); ro.observe(container); }

    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var clock = new T.Clock();
    var tAcc = 0;
    function loop() {
      requestAnimationFrame(loop);
      var dt = Math.min(clock.getDelta(), 0.05);
      tAcc += reduce ? dt * 0.25 : dt;
      district.update(tAcc);
      if (fly) {
        var k = Math.min(1, (performance.now() - fly.s) / fly.d);
        var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        camera.position.lerpVectors(fly.p0, fly.p1, e);
        controls.target.lerpVectors(fly.t0, fly.t1, e);
        if (k >= 1) fly = null;
      }
      Object.keys(district.stations).forEach(function (id) {
        var s = district.stations[id];
        s.ring.material.opacity = id === selected ? 0.55 + 0.25 * Math.sin(tAcc * 4) : 0;
      });
      controls.update();
      renderer.render(scene, camera);
    }
    loop();
    return api;
  }

  window.PackagingDistrict = { build: buildDistrict, colors: C };
  window.PackagingScene = { create: create };
})();
