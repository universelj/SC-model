// 冒烟测试：node tests/smoke.js [只跑名字含这个词的]。会自己起一个本地服务器，约一分钟。
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), only = process.argv[2] || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0;
const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? '通过' : '失败'}  ${name}${ok || !more ? '' : '  ' + more}`); };

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(name, url, size, run, init) {
    if (only && !name.includes(only)) return;
    const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] } }), page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if ((m.type() === 'error' || /看点缺位置|参观路线缺站|Computed radius/.test(m.text())) && !/favicon|WebGL context/.test(m.text())) errs.push(m.text()); });
    if (init) await page.addInitScript(init);
    try { await page.goto(base + url, { timeout: 45000 }); await page.waitForTimeout(1500); if (run) await run(page, name); } catch (e) { errs.push(e.message.split('\n')[0]); }
    check(name + '：没有报错', !errs.length, [...new Set(errs)].slice(0, 3).join(' | '));
    await ctx.close();
  }
  const ready = (p) => p.waitForFunction(() => window.__city, null, { timeout: 45000 });

  async function content(p) {
    await ready(p);
    const r = await p.evaluate(async () => {
      const [{ STATES }, { TOUR }, { BEATS }, { PLUS }] = await Promise.all(['./js/xsec.js', './js/content/tour-data.js', './js/content/beats.js', './js/content/index.js'].map((x) => import(new URL(x, location.href))));
      const D = window.__city.D, out = [], pics = new Set(Array.isArray(STATES) ? STATES : Object.keys(STATES));
      const has = (d, s) => D[d]?.stations.find((x) => x.id === s);
      TOUR.forEach((T, i) => {
        const s = has(T.d, T.s);
        if (!s) return out.push(`第${i + 1}步没有这一站`);
        if (!pics.has(T.st) || (T.from && !pics.has(T.from))) out.push(`第${i + 1}步没有示意图 ${T.st}`);
        if (typeof T.at === 'string' ? !s.beats.some((b) => b.id === T.at) : !s.beats[T.at + 1]) out.push(`第${i + 1}步引线没有目标`);
      });
      for (const [src, n] of [[BEATS, '看点'], [PLUS, '补充内容']]) for (const d in src) for (const s in src[d]) if (!has(d, s)) out.push(`${n}多出 ${d}/${s}`);
      for (const d in D) for (const s of D[d].stations) {
        if (s.id !== 'overview' && s.beats.length < 2) out.push(`${d}/${s.id} 没有看点`);
        for (const b of s.beats) if (!b.t || !b.x || ![b.world.x, b.world.y, b.world.z].every(Number.isFinite)) out.push(`${d}/${s.id} 看点不完整`);
      }
      return out;
    });
    check('内容：看点、参观步骤都对得上模型', !r.length, r.slice(0, 5).join('；'));
    const calls = await p.evaluate(() => window.__city.state.calls);
    check('性能：全城绘制调用不超过 1200', calls < 1200, String(calls));
  }
  async function use(p, name) {
    await ready(p);
    const st = () => p.evaluate(() => { const { fly, ...s } = window.__city.state; return s; });
    await p.click('[data-t="0"]');
    check(name + '：能开始参观', (await st()).tour === 0);
    await p.evaluate(() => window.__city.snap());
    await p.click('#call [data-a="next"]');
    check(name + '：下一步', (await st()).tour === 1);
    await p.click('.r-exit');
    check(name + '：退出参观', (await st()).tour === null);
    await p.click('#call [data-a="next"]');
    check(name + '：下一处看点', (await st()).beat === 1);
    await p.click('#call [data-tab="inv"]');
    check(name + '：打开资料册', await p.isVisible('#panel') && !(await p.isVisible('#call')) && (await p.textContent('#pBody')).length > 80);
    check(name + '：直接翻到“投资”那页', (await p.textContent('#pTabs .on')) === '投资');
    await p.click('#pClose');
    check(name + '：合上资料册', await p.isVisible('#call'));
    // 返回：看点 → 本站 → 小区总览 → 全城，按钮、Esc、点空白、浏览器后退都行
    await p.evaluate(() => { window.__city.go('equip', 3); window.__city.showBeat(1); window.__city.snap(); });
    await p.click('#back'); check(name + '：返回到本站', (await st()).beat === 0 && (await st()).idx === 3);
    await p.click('#back'); check(name + '：返回到小区总览', (await st()).idx === 0 && (await st()).cur === 'equip');
    await p.click('#back'); check(name + '：返回到全城', (await st()).cur === null && !(await p.isVisible('#back')));
    await p.evaluate(() => { window.__city.go('packaging', 4); window.__city.snap(); });
    await p.evaluate(() => { const c = document.querySelector('canvas'), r = c.getBoundingClientRect(), o = { clientX: r.left + 3, clientY: r.top + r.height * 0.4, bubbles: true, button: 0, pointerId: 1, pointerType: 'mouse' }; c.dispatchEvent(new PointerEvent('pointerdown', o)); c.dispatchEvent(new PointerEvent('pointerup', o)); });
    check(name + '：点空白退一层', (await st()).idx === 0 && (await st()).cur === 'packaging', JSON.stringify(await st()));
    await p.evaluate(() => window.__city.go('packaging', 5)); await p.goBack(); await p.waitForTimeout(300);
    check(name + '：浏览器后退也退一层', (await st()).idx === 0 && (await st()).cur === 'packaging', JSON.stringify(await st()));
    // 镜头不绕圈：换看点时朝向不变
    const turn = await p.evaluate(async () => { const c = window.__city, f = () => c.cam().slice(3); c.go('equip', 2); c.snap(); await new Promise((r) => setTimeout(r, 400)); const a = f(); let m = 0; c.showBeat(1); for (let i = 0; i < 6; i++) { await new Promise((r) => setTimeout(r, 150)); const b = f(); m = Math.max(m, Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 57.3); } return m; });
    check(name + '：换看点时镜头不转圈', turn < 9, turn.toFixed(1) + '度');
    // 讲解牌固定不动；选中设备后周围虚化；每个部件都有详细讲解
    const fixed = await p.evaluate(async () => { const c = window.__city, el = document.querySelector('#call'), set = new Set(), w = (n) => new Promise((r) => setTimeout(r, n)); for (const [i, b] of [[2, 0], [2, 1], [8, 0], [8, 1]]) { c.go('equip', i); if (b) c.showBeat(b); await w(250); const r = el.getBoundingClientRect(); set.add([r.left, r.top, r.width, r.height].map(Math.round).join()); } c.snap(); return [set.size, c.state.focus, document.querySelectorAll('.c-deep li').length]; });
    check(name + '：讲解牌位置和大小不变', fixed[0] === 1, String(fixed[0])); check(name + '：选中设备后周围虚化', fixed[1] === 1, String(fixed[1])); check(name + '：部件有原理和步骤', fixed[2] > 2, String(fixed[2]));
    // 清单和拆解图
    const sheets = await p.evaluate(async () => { const c = window.__city, q = (x) => document.querySelector(x); c.go('equip', 5); c.snap(); q('[data-sheet=bom]').click(); const bom = document.querySelectorAll('.bm li').length; q('[data-a=tear]').click(); const open = !q('#tear').hidden; q('.td-nav [data-step="1"]').click(); const on = document.querySelectorAll('#tear .tp.on, #tear .td-p.on').length; dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return [bom, open, on, q('#tear').hidden, c.state.idx]; });
    check(name + '：有设备和材料清单', sheets[0] > 6, String(sheets[0])); const tears = await p.evaluate(async () => { const { TEAR, tearSVG } = await import('/city/js/content/teardown.js'), bad = []; for (const [id, t] of Object.entries(TEAR)) { const v = tearSVG(id); if (/undefined|NaN/.test(v)) bad.push(id); t.parts.forEach((x, i) => { if (!x[1] || !x[2] || !v.includes(`class="tp" data-tp="${i + 1}"`)) bad.push(`${id}/${i + 1}`); }); } const { vendors, cite } = await import('/city/js/content/sources.js'), { BOM } = await import('/city/js/content/bom.js'); let links = 0; const chk = (w, f) => { try { for (const x of [f()].flat()) { if (!/^https:\/\//.test(x.url) || !x.t) bad.push(w + '出处不全'); links++; } } catch (e) { bad.push(w + e.message); } }; for (const [id, t] of Object.entries(TEAR)) { t.ref.forEach((r) => chk(id, () => cite(r))); if (t.make) chk(id, () => vendors(t.make)); t.parts.forEach((x) => x[3] && chk(id, () => vendors(x[3]))); } for (const [k, b] of Object.entries(BOM)) { [...b.dev, ...b.mat].forEach((r) => r[2] && chk(k, () => vendors(r[2]))); if (!Object.values(TEAR).some((t) => t.at.includes(k))) bad.push(k + '没有拆解图'); } return [Object.keys(TEAR).length, bad.join(), links]; });
    check(name + '：53 张拆解图都完整，每一站都有，厂商都有出处', tears[0] === 53 && !tears[1] && tears[2] > 500, tears.join(' ')); check(name + '：拆解图能打开、点亮零件、按 Esc 只关图', sheets[1] && sheets[2] === 2 && sheets[3] && sheets[4] === 5, sheets.join());
    await p.click('#zMotion'); check(name + '：能关掉动画', await p.textContent('#zMotion') === '静'); await p.click('#zMotion');
    // 每一站的讲解牌都在屏幕里、不压底部导轨
    const out = await p.evaluate(async () => {
      const bad = [], c = document.querySelector('#call'), wait = () => new Promise((r) => requestAnimationFrame(r));
      const all = Object.entries(window.__city.D).flatMap(([d, v]) => v.stations.map((s, i) => [d, i, s.id])).filter((_, i) => i % 9 === 0);
      for (const [d, i, id] of all) {
        window.__city.go(d, i); window.__city.snap(); await wait(); await wait(); window.__city.snap(); await wait(); await wait();
        const r = c.getBoundingClientRect(), rail = document.querySelector('#rail').getBoundingClientRect();
        const f = c.querySelector('.c-foot .primary').getBoundingClientRect();
        if (r.left < 0 || r.right > innerWidth || r.top < 0 || (r.bottom > rail.top + 1 && r.left < rail.right - 1) || f.bottom > innerHeight || f.right > r.right) bad.push(`${d}/${id}`);
      }
      return bad;
    });
    check(name + '：讲解牌都在屏幕里', !out.length, out.join('、'));
  }
  const PC = [1280, 800], PHONE = [390, 844];
  const jobs = [
    () => open('整城内容', 'city/', [640, 400], content),
    () => open('整城电脑', 'city/', PC, use),
    () => open('整城手机', 'city/', PHONE, use),
    () => open('没有 3D 时', 'city/#fab/dram', PC, async (p, n) => check(n + '：文字仍可读', (await p.textContent('#pBody')).length > 80 && await p.isVisible('#panel')), () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t.startsWith('webgl') ? null : g.call(this, t, ...a); }; }),
    ...['equipment.html', 'districts/design/', 'districts/fab/', 'districts/materials/', 'districts/packaging/', 'city/cards.html'].map((u) => () => open('旧页 ' + u, u, [640, 400])),
  ];
  const worker = async () => { for (let j; (j = jobs.shift());) await j(); };
  await Promise.all([worker(), worker(), worker()]);
  await browser.close(); server.close();
  console.log(bad ? `有 ${bad} 项没通过` : '全部通过'); process.exit(bad ? 1 : 0);
})();
