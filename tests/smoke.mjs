// 功能检查：node tests/smoke.mjs [只跑名字含这个词的组；几个词用 | 隔开；最前面加减号，就是不跑这些组]
// 自己起本地服务器，开三个浏览器并行点一遍：首页、参观、新城、18 颗芯片拆开看、面板、前进后退、查一查、手机、平板、没有 3D、停着不重画、旧链接
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, LAUNCH } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), only = process.argv[2] || '';
const site = await serve(ROOT), T0 = Date.now(); let bad = 0, n = 0;
const DESK = { viewport: { width: 960, height: 600 } }, SMALL = { viewport: { width: 800, height: 440 } }, PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, PAD = { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true };
const NOGL = () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function f(t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; };

const GROUPS = {
  async 首页和参观(p, ok) {
    ok('首页有标题和参观按钮', await p.locator('#panel h2').innerText() === '跟着一颗芯片，走完整座城' && await p.locator('[data-tour="first"]').isVisible());
    await p.click('[data-tour="first"]'); await at(p, 'tour/1'); const where = await p.locator('.where').innerText(); ok('能开始参观', /第 1 \/ \d+ 步/.test(where), where);
    await p.click('[data-a="next"]'); await at(p, 'tour/2'); await p.keyboard.press('ArrowRight'); await at(p, 'tour/3'); ok('“下一步”和方向键都能往下走', true);
    await settle(p); await p.locator('.dots button:not(.on)').last().click(); await p.waitForFunction(() => document.querySelector('#back span').textContent === '回到这一步'); await p.click('#back'); await at(p, 'tour/3'); ok('参观中点别的看点，能回到这一步', await p.locator('#back span').innerText() === '退出参观');
    await p.click('.where'); const steps = await p.locator('.p-list button').count(); await p.locator('.p-list button').nth(19).click(); await at(p, 'tour/20'); ok('参观目录列全、点了能跳过去', steps === +where.match(/\/ (\d+)/)[1], `${steps} 步`);
    await settle(p); await p.reload({ waitUntil: 'commit' }); await ready(p); ok('刷新后还在这一步', await hash(p) === 'tour/20' && (await p.locator('.where').innerText()).includes('第 20 /'));
    await p.click('#back'); await at(p, ''); ok('退出后首页能接着上次走', (await p.locator('[data-tour="last"]').innerText()).includes('第 20 步'));
  },
  async 新城(p, ok) {
    await settle(p); const seen = await signs(p); ok('打开就能看到 18 种芯片的名字，牌子不重叠、不出屏', seen.list.filter((x) => x.startsWith('chip-')).length === 18 && !seen.out.length, `${seen.list.length} 块；${seen.out.slice(0, 5).join('；')}`);
    ok('五个小区、三台机器、两座城、两座城门都有牌子', ['design', 'fab', 'equip', 'materials', 'packaging', 'machine-server', 'machine-pc', 'machine-car', 'city-old', 'city-new', 'in', 'out'].every((x) => seen.list.includes(x)));
    const turned = await p.evaluate(async () => { const W = window.__city.world, T = W.test, flip = () => T.signs().filter((x) => x.go).filter(({ at: [a, b, c] }) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) >= 0).map((x) => x.text), bad = []; for (let k = 0; k < 4; k++) { T.camera.position.sub(T.target).applyAxisAngle(T.camera.up, Math.PI / 2).add(T.target); W.wake(); await T.settle(); bad.push(...flip()); } W.relayout(); await T.settle(); return bad; }); ok('转一整圈，牌子都是正的，没有反字', !turned.length, turned.slice(0, 5).join('、'));
    await p.locator('.labels [data-sign="chip-hbm"]').click(); await at(p, 'chip/hbm'); await settle(p); const whole = await cut(p); ok('点一颗芯片，镜头飞到跟前，先看到合着的完整一颗，牌子提示能点开', whole.on && !whole.open && !whole.n && whole.cue && /HBM/.test(await p.locator('#panel h2').innerText()), JSON.stringify(whole));
    const body = await touch(p, 1); await p.mouse.move(...body); await p.mouse.down(); await p.mouse.move(body[0] + 70, body[1] + 8, { steps: 4 }); await p.mouse.up(); await settle(p); ok('按住拖是转着看，不会误当成点击', !(await cut(p)).open); await p.evaluate(() => window.__city.world.relayout()); await settle(p);
    await p.mouse.click(...await touch(p, 1)); await p.waitForFunction(() => window.__city.world.stage?.rigs.A.out); await settle(p); const near = await cut(p); ok('点一下芯片，外壳掀起、一层层分开，名牌都看得见，地址不变', near.open && near.n === 6 && !near.cue && !near.out.length && await hash(p) === 'chip/hbm', JSON.stringify(near));
    await p.click('.layers [data-beat="4"]'); await at(p, 'chip/hbm/4'); await settle(p); ok('点单子里的一层，模型和讲解一起换', /硅通孔/.test(await p.locator('#panel h2').innerText()) && /硅通孔/.test(await p.locator('.call.on').innerText())); await p.locator('.call', { hasText: '底座芯片' }).click(); await at(p, 'chip/hbm/6'); await settle(p); ok('点模型旁边的名牌也能换', /底座芯片/.test(await p.locator('#panel h2').innerText()));
    await p.click('#back'); await at(p, 'chip/hbm'); await settle(p); const spot = await touch(p, 2); await p.mouse.click(...spot); await at(p, 'chip/hbm/2'); await settle(p); ok('直接点模型上的一层，讲解跟着换', /最上面一片/.test(await p.locator('#panel h2').innerText()));
    await p.click('#kit [data-k="open"]'); await at(p, 'chip/hbm'); await settle(p); const shut = await cut(p); await p.click('#kit [data-k="open"]'); await settle(p); ok('能合上，也能再拆开', !shut.open && !shut.n && (await cut(p)).open, JSON.stringify(shut)); await p.click('#kit [data-hash="chip/hbm/7"]'); await at(p, 'chip/hbm/7'); await settle(p); ok('再放大一层，写明不按真实比例', (await cut(p)).zoom && /不按真实比例/.test(await p.locator('.p-body').innerText())); await p.click('#kit [data-hash="chip/hbm"]'); await at(p, 'chip/hbm');
    await settle(p); await p.click('#kit [data-hash="chip/hbm/road"]'); await at(p, 'chip/hbm/road'); await settle(p); ok('点“看制造路线”才回到全城，沿路六站都标出来', (await signs(p)).list.filter((x) => x.startsWith('stop-')).length === 6 && !(await cut(p)).on);
    for (const t of ['list', 'num', 'co', 'talk']) { await p.click(`#tab-${t}`); if ((await p.locator('.p-body').innerText()).length < 80) ok(`HBM 的页签 ${t} 是空的`, false); }
    await p.locator('.steps [data-go="fab/dram"]').click(); await at(p, 'fab/dram'); await settle(p); await p.locator('.into [data-hash="machine/server"]').click(); await at(p, 'machine/server'); await settle(p); ok('芯片、老城的站、机器，互相能点过去', (await signs(p)).list.filter((x) => x.startsWith('pin-')).length >= 5);
    await p.goBack(); await at(p, 'fab/dram'); await settle(p); await p.goBack(); await at(p, 'chip/hbm/road'); ok('后退能一页页回去', true); await settle(p); await p.click('#kit .main'); await at(p, 'chip/hbm'); await settle(p); ok('看完路线，能回到这颗芯片', (await cut(p)).cue); await settle(p); await p.click('#back'); await at(p, ''); await settle(p); ok('回到首页，18 块牌子都回来', (await signs(p)).list.filter((x) => x.startsWith('chip-')).length === 18);
  },
  async 点芯片不自己拆开(p, ok) { // 首页点一颗，看完镜头飞过去的全程：不管手怎么动、多点几下，都得是合着的；停稳以后再点一下才拆
    const { spy, sign, calm, home } = tries(p, ok), [x, y] = await p.evaluate(() => [Math.round((innerWidth - document.querySelector('#panel').offsetWidth) / 2), Math.round(innerHeight * 0.48)]);
    await settle(p); await spy(); await sign('hbm').click(); await calm('点一下，手不动：一直合着', 'hbm');
    await home(); await spy(); await sign('gpu').click(); for (let k = 0; k < 30; k++) { await p.mouse.move(x + (k % 5) * 3, y + (k % 3) * 3); await p.waitForTimeout(100); } await p.waitForFunction(() => window.__city.world.front); for (let k = 0; k < 20; k++) { await p.mouse.move(x + (k % 5) * 3, y + (k % 3) * 3); await p.waitForTimeout(60); } await calm('点一下，鼠标在芯片上挪来挪去：一直合着', 'gpu');
    await home(); await spy(); await sign('rcd').dblclick(); await calm('双击只算点一下：一直合着，也不会退回去', 'rcd');
    await home(); await spy(); await sign('sic').click(); for (let k = 0; k < 4; k++) { await p.mouse.click(x, y); await p.waitForTimeout(350); if (await p.evaluate(() => window.__city.world.front && !window.__city.world.test.state.fly)) break; } await calm('镜头还在飞就多点了几下：不拆开，也不退回', 'sic');
  },
  async 停稳就不变甲(p, ok) { await still(p, ok, 0); },
  async 停稳就不变乙(p, ok) { await still(p, ok, 1); },
  async 停稳就不变丙(p, ok) { await still(p, ok, 2); },
  async 停稳就不变丁(p, ok) { await still(p, ok, 3); },
  async 停稳就不变戊(p, ok) { await still(p, ok, 4); },
  async 停稳就不变己(p, ok) { await still(p, ok, 5); },
  async 换芯片不自己拆开(p, ok) {
    const { spy, sign, calm, home } = tries(p, ok); await settle(p); await spy(); await sign('sic').click(); await calm('先打开一颗', 'sic');
    await home(); await spy(); await sign('sic').click(); await calm('第二次打开同一颗：还是先合着', 'sic');
    await spy(); await p.locator('#rail [data-hash="chip/igbt"]').dblclick(); await calm('从底下那条双击换一颗：换对了，也是先合着', 'igbt');
    const spot = await touch(p, 1); await p.mouse.dblclick(...spot); await p.waitForFunction(() => window.__city.world.stage?.rigs.A.out); await settle(p); ok('停稳以后双击：拆开一次，不会顺带选中哪一层', (await cut(p)).open && await hash(p) === 'chip/igbt');
    await p.click('#kit [data-hash="chip/igbt/road"]'); await at(p, 'chip/igbt/road'); await settle(p); await spy(); await p.click('#kit .main'); await at(p, 'chip/igbt'); await calm('拆开着去看路线，回来也是先合着', 'igbt'); await p.evaluate(() => clearInterval(window.__t));
  },
  async 进出小区(p, ok) {
    ok('顶上那排小区按钮、小地图、右下角那组按钮都没有了', await p.evaluate(() => !document.querySelector('#dnav, #mini, #zoomer, [data-z]'))); const lost = [];
    for (const d of ['design', 'fab', 'equip', 'materials', 'packaging']) { await settle(p); await p.locator(`.labels [data-sign="${d}"]`).click(); await at(p, d).catch((e) => lost.push(e.message)); await settle(p); await p.click(d === 'fab' ? '#brand' : '#back'); await at(p, '').catch((e) => lost.push(e.message)); } ok('首页点牌子进得去五个小区，左上角回得来', !lost.length, lost.join('；'));
    for (const d of ['design/gate', 'fab/overview', 'equip/overview', 'materials/overview', 'packaging/overview']) { await p.locator(`.h-d [data-go="${d}"]`).click(); await at(p, d.split('/')[0]).catch((e) => lost.push(e.message)); await p.click('#brand'); await at(p, ''); } ok('右边的名单也进得去', !lost.length, lost.join('；'));
    await settle(p); const cam = () => p.evaluate(() => { const c = window.__city.world.test.camera.position; return [c.x, c.y, c.z]; }), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), was = [await cam()]; await p.mouse.move(300, 400); await p.mouse.down(); await p.mouse.move(380, 430, { steps: 4 }); await p.mouse.up(); await settle(p); was.push(await cam()); await p.mouse.down({ button: 'right' }); await p.mouse.move(300, 420, { steps: 4 }); await p.mouse.up({ button: 'right' }); await settle(p); was.push(await cam()); await p.mouse.wheel(0, -300); await p.waitForTimeout(600); await settle(p); was.push(await cam());
    ok('拖动、右键转向、滚轮缩放照旧', far(was[0], was[1]) > 1 && far(was[1], was[2]) > 1 && far(was[2], was[3]) > 1, JSON.stringify(was)); await p.click('#brand'); await settle(p); ok('点“半导体城”，镜头摆回正面', far(was[0], await cam()) < 1, JSON.stringify([was[0], await cam()]));
  },
  async 减少动态(p, ok) { await go(p, 'equip/etch'); await settle(p); await p.waitForTimeout(500); ok('系统设了减少动态效果，机器不动', await p.evaluate(() => window.__city.world.test.state.speed) === 0); await go(p, 'chip/hbm'); await settle(p); ok('芯片照样先合着', (await cut(p)).cue); },
  async 新城来回(p, ok) {
    await link(p, 'machine/car'); await settle(p); ok('机器的链接能直接打开', (await p.locator('#panel h2').innerText()) === '智能电车'); await p.keyboard.press('Escape'); await at(p, ''); ok('Esc 退回全城', true); await link(p, 'chip/gpu/9'); await settle(p); ok('拆开的某一处，链接能直接打开', (await cut(p)).zoom); await p.locator('#rail [data-hash="chip/cpu"]').click(); await at(p, 'chip/cpu'); await settle(p); ok('从底下那条换一颗，也是先合着', (await cut(p)).cue); await link(p, 'chip/gpu/9'); await settle(p); await p.keyboard.press('Escape'); await at(p, 'chip/gpu'); await go(p, 'tour/36'); await settle(p); ok('参观走到新城，还是亮着那条路', !(await cut(p)).on && (await signs(p)).list.filter((x) => x.startsWith('stop-')).length > 3);
  },
  async 电脑拆开看甲(p, ok) { await cuts(p, ok, 0, 'desk'); },
  async 电脑拆开看乙(p, ok) { await cuts(p, ok, 1, 'desk'); },
  async 电脑拆开看丙(p, ok) { await cuts(p, ok, 2, 'desk'); },
  async 手机拆开看甲(p, ok) { await cuts(p, ok, 0, 'phone'); },
  async 手机拆开看乙(p, ok) { await cuts(p, ok, 1, 'phone'); },
  async 手机拆开看丙(p, ok) { await cuts(p, ok, 2, 'phone'); },
  async 站点面板(p, ok) {
    await open(p, 'equip/etch'); const seen = {};
    for (const t of ['talk', 'tear', 'list', 'num', 'co']) { await p.click(`#tab-${t}`); seen[t] = (await p.locator('.p-body').innerText()).length; } ok('五个页签都有内容', Object.values(seen).every((x) => x > 60), JSON.stringify(seen));
    await p.click('#tab-tear'); await p.locator('.tcards button').first().click(); await p.waitForSelector('#tear:not([hidden])'); ok('拆解图能打开', await p.locator('#tear svg').count() > 0);
    ok('弹层打开时，后面的内容点不到', await p.evaluate(() => document.querySelector('main').inert && document.querySelector('#top').inert)); await p.keyboard.press('Escape'); await p.waitForSelector('#tear', { state: 'hidden' }); ok('按 Esc 关掉，焦点回到原来的卡片', await p.evaluate(() => !!document.activeElement.dataset.tear));
    await p.click('#tab-talk'); const q = p.locator('.quiz fieldset'), total = await q.count(); for (let i = 0; i < total; i++) await q.nth(i).locator('button').first().click(); ok('小测验能答、能看结果', /答对 \d \/ \d/.test(await p.locator('.quiz h3').innerText()) && await p.locator('.quiz fieldset.over p').count() === total);
    await p.click('[data-retry]'); ok('小测验能重做', await p.locator('.quiz fieldset.over').count() === 0);
    await p.click('#tab-co'); await p.locator('.cos [data-co]').first().click(); await p.waitForSelector('#find:not([hidden])'); const other = p.locator('#find .hits [data-go]:not([data-go="equip/etch"])').first(), to = await other.getAttribute('data-go'); await other.click(); await at(p, to); ok('从公司页点到另一站，弹层自动关掉', await p.locator('#find').isHidden());
    await p.goBack(); await at(p, 'equip/etch'); ok('浏览器后退回到原来的站', true); await settle(p);
    await p.click('.fold'); ok('讲解能收起、能再打开', await p.locator('#panel').isHidden()); await p.click('#unfold'); await p.waitForFunction(() => document.querySelector('#panel').checkVisibility({ visibilityProperty: true }));
    const w0 = await width(p); await p.focus('#grip'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); ok('讲解宽窄能调', await width(p) > w0 + 20, `${w0} → ${await width(p)}`);
    { const { x, y, width: gw, height: gh } = await p.locator('#grip').boundingBox(), cx = x + gw / 2, cy = y + gh / 2, stuck = () => p.evaluate(() => document.body.classList.contains('drag')), w1 = await width(p); await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 40, cy, { steps: 3 }); const mid = await stuck(); await p.mouse.up(); const w2 = await width(p), after = await stuck();
      const lost = []; for (const [n, b, bs, t] of [['右键', 2, 2, 'contextmenu'], ['切走窗口', 0, 1, 'blur']]) { await p.evaluate(([b, bs, t, X, Y]) => { const g = document.querySelector('#grip'), o = { bubbles: true, clientX: X, clientY: Y, button: b, buttons: bs, pointerId: 1 }, f = g.setPointerCapture; g.setPointerCapture = () => {}; g.dispatchEvent(new PointerEvent('pointerdown', o)); if (t === 'blur') dispatchEvent(new Event(t)); else g.dispatchEvent(new MouseEvent(t, o)); g.setPointerCapture = f; }, [b, bs, t, cx + 40, cy]); if (await stuck()) lost.push(n); }
      ok('小把手能拖，松手、右键、切走窗口都不会让鼠标卡在拖动的样子', mid && !after && w2 < w1 - 20 && !lost.length && gh < 100, `${w1} → ${w2}，松手后 ${after}，卡住：${lost}，把手高 ${gh}`); }
    await p.click('#tab-talk'); const g = p.locator('.p-body [data-g]').first(); await g.scrollIntoViewIfNeeded(); await g.click(); ok('点名词出解释', await p.locator('#tip').isVisible()); await p.keyboard.press('Escape'); ok('Esc 先关解释，不退站', await p.locator('#tip').isHidden() && await hash(p) === 'equip/etch');
  },
  async 前进后退(p, ok) {
    await settle(p); await p.locator('.labels [data-sign="equip"]').click(); await at(p, 'equip'); await settle(p); await p.locator('.stops [data-go="equip/etch"]').click(); await at(p, 'equip/etch'); await settle(p); await p.locator('.spot').first().click(); await at(p, 'equip/etch/1');
    await p.goBack(); await at(p, 'equip/etch'); await p.goBack(); await at(p, 'equip'); await p.goBack(); await at(p, ''); await p.goForward(); await at(p, 'equip'); ok('浏览器后退一级级往上，前进也对', true);
    await go(p, 'equip/depo/2'); await p.keyboard.press('Escape'); await at(p, 'equip/depo'); await p.keyboard.press('Escape'); await at(p, 'equip'); await p.keyboard.press('Escape'); await at(p, ''); ok('Esc 一级级退回', true);
    await go(p, 'equip/etch'); await settle(p); await p.mouse.click(60, 380); await at(p, 'equip'); await settle(p); ok('虚化的地方点一下，退回上一级', true);
    await link(p, 'packaging/cowos/2'); await settle(p); const s = await p.evaluate(() => ({ ...window.__city.world.test.state, soon: document.querySelector('#soon').hidden })); ok('直接打开深层链接，精细模型到位、镜头推到那一处', s.active === 'packaging' && s.i === 10 && s.beat === 2 && !s.fly && s.soon, JSON.stringify(s));
    for (const h of ['packaging/cowos', 'packaging', '']) { await p.click('#back'); await at(p, h); } ok('直接打开深层链接，左上角也能一级级退到首页', true);
    await go(p, 'fab/dram'); await go(p, 'fab/nand'); await p.goBack(); await at(p, 'fab'); ok('同级换站后再后退，回到所在小区', true);
  },
  async 查一查(p, ok) {
    const type = async (t) => { await p.fill('#find input', t); return p.locator('#find .f-body').innerText(); };
    await p.keyboard.press('/'); await p.waitForSelector('#find:not([hidden])'); ok('按 / 打开，光标在搜索框', await p.evaluate(() => document.activeElement.type === 'search'));
    ok('搜公司名', (await type('中微')).includes('中微公司')); ok('搜股票代码', (await type('688012')).includes('中微公司')); ok('搜设备', /站点/.test(await type('光刻机'))); ok('搜名词', (await type('良率')).includes('名词')); ok('搜不到时有提示', (await type('zzzz')).includes('没有找到'));
    await type('北方华创'); await p.keyboard.press('Enter'); await p.waitForFunction(() => /^#co\//.test(location.hash)); ok('公司页列出它在哪几站', await p.locator('#find .hits [data-go]').count() > 3);
    await p.click('#find [data-view="find/co"]'); const all = await p.locator('.colist li').count(); await p.click('[data-pick="hk"]'); const hk = await p.locator('.colist li').count(); ok('公司表能按上市地筛', all > 300 && hk > 5 && hk < all, `${all} 家，港股 ${hk} 家`);
    await p.click('.tabs [data-view="find/term"]'); ok('名词表有 100 条以上', await p.locator('.terms li').count() >= 100);
    await p.click('.tabs [data-view="find/topic"]'); const ids = await p.locator('.topics [data-view]').evaluateAll((l) => l.map((e) => e.dataset.view)), short = []; for (const id of ids) { await p.click(`.topics [data-view="${id}"]`); if ((await p.locator('#find .f-body').innerText()).length < 300) short.push(id); await p.goBack(); await p.waitForSelector('.topics'); } ok('每个专题都能打开、后退回到专题目录', ids.length >= 7 && !short.length, `${ids.length} 个 ${short}`);
    await p.click('#find .x'); await p.waitForSelector('#find', { state: 'hidden' }); ok('关掉后回到首页', await hash(p) === '');
    await link(p, 'topic/control'); await p.waitForSelector('#find:not([hidden]) .f-body h2, #find:not([hidden]) .f-body h3'); ok('专题链接能直接打开', (await hash(p)) === 'topic/control');
  },
  async 手机(p, ok) {
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#top button:not([hidden])')].every((b, i, l) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && (!i || r.left >= l[i - 1].getBoundingClientRect().right); }));
    ok('顶上的按钮都放得下，不能左右晃', await fits()); const chips = await p.locator('.h-chips button').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && e.scrollWidth <= e.clientWidth + 1; })); ok('手机上 18 种芯片一打开都看得到，不用滚', chips.length === 18 && chips.every(Boolean), `${chips.filter(Boolean).length} 个`); await p.tap('[data-hash="chip/sic"]'); await at(p, 'chip/sic'); await settle(p); ok('手机上点得进芯片', await fits()); await p.goBack(); await at(p, ''); await p.tap('[data-tour="first"]'); await at(p, 'tour/1'); await settle(p);
    await drag(p, 460, 110); await p.waitForTimeout(400); const r = await p.evaluate(() => { const b = document.querySelector('.p-body').getBoundingClientRect(); return { s: document.querySelector('#panel').dataset.sheet, k: (Math.min(b.bottom, innerHeight) - b.top) / innerHeight }; }); ok('讲解能拉到顶，正文占屏幕六成以上', r.s === 'full' && r.k >= 0.6, JSON.stringify(r));
    await p.evaluate(() => { document.querySelector('.p-body').scrollTop = 0; }); await drag(p, 300, 640); await p.waitForTimeout(400); ok('往下拉能放低', await p.evaluate(() => document.querySelector('#panel').dataset.sheet) !== 'full');
    await p.evaluate(() => window.__city.setSheet('half')); for (let k = 2; k < 5; k++) { await p.tap('[data-a="next"]'); await at(p, `tour/${k}`); } ok('“下一步”能一路走', true);
    await go(p, 'materials/wafer'); await settle(p); ok('手机上看点圆点都在画面里', !(await outside(p)).length, (await outside(p)).join('、'));
    for (const t of ['tear', 'list', 'num', 'co', 'talk']) { await p.tap(`#tab-${t}`); if (!await fits()) ok(`页签 ${t} 不撑宽页面`, false); } await p.tap('#look'); await p.waitForSelector('#find:not([hidden])'); ok('查一查铺满屏幕', await p.evaluate(() => document.querySelector('.f-box').getBoundingClientRect().width >= innerWidth - 1)); await p.goBack(); await p.waitForSelector('#find', { state: 'hidden' }); ok('侧滑返回能关掉查一查，还在原来的站', await hash(p) === 'materials/wafer');
    ok('没有禁止双指放大', !/user-scalable|maximum-scale/.test(await p.locator('meta[name=viewport]').getAttribute('content')));
  },
  async 电脑圆点(p, ok) { await places(p, ok); },
  async 手机圆点(p, ok) { await places(p, ok); },
  async 竖屏平板(p, ok) {
    await go(p, 'packaging/cowos'); await settle(p); const r = await p.evaluate(() => { const b = document.querySelector('#panel').getBoundingClientRect(), n = [...document.querySelectorAll('#top button:not([hidden])')].map((x) => x.getBoundingClientRect()); return { top: b.top / innerHeight, w: b.width / innerWidth, nav: n.every((x) => x.right <= innerWidth && x.left >= 0) }; });
    ok('讲解在下半屏，顶上按钮都在', r.top > 0.45 && r.w > 0.95 && r.nav, JSON.stringify(r)); ok('圆点都在画面里', !(await outside(p)).length, (await outside(p)).join('、')); await places(p, ok);
  },
  async 没有3D(p, ok) {
    ok('打不开 3D 时，文字照样能看', await p.evaluate(() => document.body.classList.contains('nogl'))); await p.click('[data-go="fab/overview"]'); await at(p, 'fab'); await p.click('[data-go="fab/dram"]'); await at(p, 'fab/dram');
    const bads = await p.evaluate(async () => { // 每一站、每个页签都画一遍
      const { DISTRICTS } = await import(new URL('js/content/map.js', location.href)), { PLACES } = await import(new URL('js/content/town.js', location.href)), out = [], P = window.__city.P, box = document.createElement('div'); box.style.cssText = 'width: 360px; --pad: 16px'; document.querySelector('.p-body').append(box); // 按 360 像素宽的手机来量
      for (const d of DISTRICTS) for (const s of d.stations) for (const [tab] of P.TABS) { P.render(box, { did: d.id, i: s.index, beat: 0, tour: null, tab }, {}); const t = box.querySelector('.p-body').textContent, h = [...box.querySelectorAll('.p-body h3, .p-body h4')].map((x) => x.textContent); if (t.length < 40 || /undefined|NaN|\[object/.test(t)) out.push(`${d.id}/${s.id} ${tab}`); const two = h.find((x, k) => h.indexOf(x) !== k); if (two) out.push(`${d.id}/${s.id} ${tab} 小标题“${two}”出现两次`); for (const e of box.querySelectorAll('.term')) if (e.nextSibling?.nodeType === 3 && /^[，。、；：！？）”’》]/.test(e.nextSibling.data) && !e.closest('.nb')) out.push(`${d.id}/${s.id} “${e.textContent}”后面的标点会掉到下一行开头`); for (const ul of box.querySelectorAll('.bars')) { const w = [...ul.querySelectorAll('li > i')].map((x) => Math.round(x.clientWidth)), long = [...ul.querySelectorAll('span, em')].find((x) => x.scrollWidth > x.clientWidth + 1); if (new Set(w).size > 1 || w[0] < 60) out.push(`${d.id}/${s.id} 横条的满格不一样长 ${w}`); if (long) out.push(`${d.id}/${s.id} 横条边上的字放不下：${long.textContent}`); } for (const li of box.querySelectorAll('.bars:not(.amt) > li')) { const v = parseFloat(li.querySelector('em').textContent.replace(/^[^\d]+/, '')), w = parseFloat(li.querySelector('b').style.width); if (Math.abs(v - w) > 0.7) out.push(`${d.id}/${s.id} 横条画了 ${w}%，写的是 ${v}%`); } }
      for (const town of PLACES) for (const tab of ['talk', 'list', 'num', 'co']) { P.render(box, { did: null, i: 0, beat: 0, tour: null, town, tab }, {}); const b = box.querySelector('.p-body'), h = [...b.querySelectorAll('h3, h4')].map((x) => x.textContent), two = h.find((x, k) => h.indexOf(x) !== k); if (b.textContent.length < 40 || /undefined|NaN|\[object/.test(b.innerHTML)) out.push(`${town} ${tab}`); if (two) out.push(`${town} ${tab} 小标题“${two}”出现两次`); if (b.scrollWidth > b.clientWidth + 1) out.push(`${town} ${tab} 撑宽了`); }
      for (const [id, { parts, zoom }] of Object.entries(P.PARTS)) for (let k = 1; k <= P.beatsIn(id) + 1; k++) { const road = k > P.beatsIn(id); P.render(box, { did: null, i: 0, beat: road ? 0 : k, road, tour: null, town: `chip/${id}`, tab: 'talk' }, {}); const b = box.querySelector('.p-body'), h = [...box.querySelectorAll('h2, h3, h4')].map((x) => x.textContent), one = [...parts, null, ...zoom.parts][k - 1]; if (b.textContent.length < 60 || /undefined|NaN|\[object/.test(b.innerHTML) || (one && !box.textContent.includes(one[1]))) out.push(`${id} 第 ${k} 层`); if (h.some((x, i) => h.indexOf(x) !== i)) out.push(`${id} 第 ${k} 层有重复的标题`); if (b.scrollWidth > b.clientWidth + 1) out.push(`${id} 第 ${k} 层撑宽了`); }
      for (let k = 0; k < P.TOUR.length; k++) { const T = P.TOUR[k], i = T.d ? DISTRICTS.find((d) => d.id === T.d).stations.findIndex((s) => s.id === T.s) : 0; P.render(box, { did: T.d || null, i, beat: 0, tour: k, town: T.town || null, tab: 'talk' }, {}); if (!box.querySelector('.xsec svg, svg.xsec')) out.push(`参观第 ${k + 1} 步没有示意图`); const tiny = [...box.querySelectorAll('.xsec text')].find((t) => { const v = t.closest('svg'); return parseFloat(getComputedStyle(t).fontSize) * v.getBoundingClientRect().width / v.viewBox.baseVal.width < 11; }); if (tiny) out.push(`参观第 ${k + 1} 步示意图里的字太小：${tiny.textContent}`); } box.remove(); return out; });
    ok('每一站每个页签都有内容、没有重复小标题，标点不掉到行首，横条长短和数字一致，参观每步都有示意图、字看得清', !bads.length, bads.slice(0, 6).join('；'));
  },
  async 打不开时(p, ok) { // 旧浏览器、脚本没下载下来，都要有一句话说明，不能是一片点不动的画面
    const tip = (k) => p.evaluate((x) => getComputedStyle(document.querySelector(`.nojs.${x}`)).display, k); ok('正常时不出提示', await tip('lost') === 'none' && await tip('old') === 'none');
    await p.route('**/js/main.js*', (r) => r.fulfill({ status: 503, body: '' })); await p.goto(`${site.base}city/?a`); await p.waitForFunction(() => document.documentElement.classList.contains('lost')); ok('脚本没下载下来时提示刷新', await tip('lost') === 'block');
    await p.addInitScript(() => { HTMLScriptElement.supports = undefined; }); await p.goto(`${site.base}city/?b`); ok('浏览器太旧时提示升级', await tip('old') === 'block');
  },
  async 停着不重画(p, ok) {
    const still = async () => { await p.waitForFunction(() => { const t = window.__city.world.test, s = t.state; window.__f = !t.pending && !s.fly && !s.speed && window.__f?.n === t.frames ? window.__f : { n: t.frames, at: performance.now() }; return performance.now() - window.__f.at > 2000; }, null, { polling: 200, timeout: 60000 }); const x = await p.evaluate(() => window.__city.world.test.frames); await p.waitForTimeout(3000); return (await p.evaluate(() => window.__city.world.test.frames)) - x; };
    const home = await still(); await go(p, 'equip/etch'); await settle(p); let owed = 0; for (let k = 0; k < 20; k++) { await p.waitForTimeout(100); owed = Math.max(owed, await p.evaluate(() => window.__city.world.test.owed ?? 99)); } ok('机器动着的时候，显卡欠的画面不超过三帧', owed <= 3, `欠 ${owed} 帧`); const st = await still(); await go(p, 'chip/hbm'); await settle(p); const chip = await still(); ok('画面静止 3 秒，一帧都不重画（首页、机器停下以后的站点、拆开的芯片）', home === 0 && st === 0 && chip === 0, `首页 ${home} 帧，站点 ${st} 帧，芯片 ${chip} 帧`);
    const calls = await p.evaluate(async () => { window.__city.go(''); await new Promise((r) => { setTimeout(r, 50); }); await window.__city.world.test.settle(); return window.__city.world.test.calls; }); ok('全城一帧的绘制次数不超过 120', calls <= 120, String(calls));
  },
  async 贴面(p, ok) { // 两张颜色不同的面贴在同一个平面上，镜头一动就闪。简化全城、五个小区、掀开屋顶的每座晶圆厂都查一遍
    const l = await p.evaluate(async () => {
      const from = (f) => import(new URL(f, location.href.split('#')[0]).href), [{ coplanar }, D, L, { byId }, { createTown }] = await Promise.all(['../tests/coplanar.js', 'js/world/district.js', 'js/world/low.js', 'js/content/map.js', 'js/town/index.js'].map(from)), all = await (await fetch('assets/overview.json')).json(), m = L.lowMaterial(), out = {};
      const low = Object.entries({ 城: all.base, ...Object.fromEntries(Object.entries(all.d).map(([k, d]) => [k, d.low])) }).map(([k, r]) => { const o = L.lowMesh(r, all.pal, m); o.userData.cityDistrict = k; return o; }); out.简化全城 = coplanar(low, { least: 0.05 }); const [walls, neu, ink] = createTown().group.children; out['城墙和出城的路'] = coplanar([walls, ink, ...low], { least: 0.05 }); out.新城 = coplanar([neu, ink], { least: 0.05 }); // 只有远看时才用它
      for (const id of Object.keys(all.d)) {
        const { group, frame, res } = D.assemble(await D.fetchDistrict(id), id), look = () => { res.update?.(0.43); return coplanar([group, frame, low[0]]); }; const l = look();
        for (const s of id === 'fab' ? res.stations : []) { res.setActive(s.id); for (let i = 0; i < 400 && res.moving?.(); i++) { await new Promise((r) => { setTimeout(r, 12); }); res.update(0.43); } l.push(...look()); } out[byId[id].name] = [...new Set(l)];
      }
      return out;
    });
    for (const [k, v] of Object.entries(l)) ok(`${k}没有会闪的贴面`, !v.length, `${v.length} 处：${v.slice(0, 5).join('；')}`);
  },
  async 旧链接(p, ok) {
    for (const [u, h] of [['', ''], ['#equip/etch', 'equip/etch'], ['districts/design/', 'design'], ['districts/fab/', 'fab'], ['districts/materials/', 'materials'], ['districts/packaging/', 'packaging'], ['districts/packaging/#final-test', 'packaging/final-test'], ['equipment.html', 'equip'], ['city/#packaging/bond', 'packaging/bonding'], ['city/#equip/anneal', 'equip/furnace']]) { await p.goto(site.base + u); await p.waitForURL(/\/city\//); await ready(p); if (await hash(p) !== h) ok(`旧地址 ${u} 应该到 ${h || '首页'}`, false, await hash(p)); } ok('旧地址都能自动跳到新页面', true);
    const r = await p.goto(`${site.base}nothing/here`); ok('打错地址有说明页，能回首页', r.status() === 404 && await p.locator('a[href*="city/"]').count() > 0);
  },
};
const OPT = { 手机: PHONE, 手机拆开看甲: PHONE, 手机拆开看乙: PHONE, 手机拆开看丙: PHONE, 手机圆点: PHONE, 竖屏平板: PAD, 减少动态: { ...DESK, reducedMotion: 'reduce' } }, INIT = { 没有3D: NOGL, 旧链接: NOGL, 打不开时: NOGL } // 旧链接只看跳到哪，不用画 3D;

/* ---------- 小工具 ---------- */
const hash = (p) => p.evaluate(() => location.hash.slice(1)), ready = (p) => p.waitForFunction(() => window.__city, null, { timeout: 45000 });
const at = (p, h) => p.waitForFunction((x) => location.hash.slice(1) === x && !document.querySelector('.loading'), h).catch(async () => { throw new Error(`应该到 #${h}，现在是 #${await hash(p)}`); });
const go = async (p, h) => { await p.evaluate((x) => window.__city.go(x), h); await at(p, h); }, open = async (p, h) => { await go(p, h); await settle(p); };
// 像别人发来的链接那样，从头打开某一站（先等手头的画面画完，慢机器上才不会卡住）
const link = async (p, h) => { await settle(p); await p.goto('about:blank'); await p.goto(`${site.base}city/#${h}`, { waitUntil: 'commit' }); await ready(p); };
const settle = (p) => p.evaluate(() => new Promise((r) => { setTimeout(r, 30); }).then(() => window.__city.world.test.settle())), width = (p) => p.evaluate(() => document.querySelector('#panel').offsetWidth);
const outside = (p) => p.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(), b = q('#panel'), t = q('#top'), low = b.width > innerWidth * 0.9; return [...document.querySelectorAll('.spot')].filter((e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x < 8 || y < t.bottom || (low ? x > innerWidth - 8 || y > b.top : x > b.left); }).map((e) => e.textContent); });
// 拆开的芯片：现在开着没有、名牌有几块、有没有出屏、互相压着、被面板和按钮挡住
const cut = (p) => p.evaluate(() => { const s = window.__city.world.stage; if (!document.body.classList.contains('chipping')) return { on: false }; const q = (x) => document.querySelector(x)?.getBoundingClientRect(), E = [...document.querySelectorAll('.call:not(.cue)')].filter((e) => !e.hidden && e.offsetWidth).map((e) => [e.textContent, e.getBoundingClientRect()]), hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1, out = []; E.forEach(([t, a], i) => { if (a.left < 0 || a.right > innerWidth) out.push(`${t} 出屏`); for (const [u, b] of E.slice(i + 1)) if (hit(a, b)) out.push(`${t} 压着 ${u}`); for (const k of ['#top', '#panel', '#kit', '#rail']) { const b = q(k); if (b?.width && hit(a, b)) out.push(`${t} 压着 ${k}`); } }); for (const k of ['#kit', '#rail']) { const b = q(k), c = document.querySelector('.cue')?.getBoundingClientRect(); if (b?.width && c?.width && hit(b, c)) out.push(`提示压着 ${k}`); } return { on: true, cue: !!document.querySelector('.cue')?.offsetWidth, open: s?.rigs.A.k === 1, zoom: !!s?.zoom, n: E.length, out }; });
// 模型和台座有没有伸到按钮、底条、讲解底下。伸进去总要穿过边，所以只沿着边看一圈
const under = (p) => p.evaluate(async () => { const T = await import('three'), W = window.__city.world, r = new T.Raycaster(), v = new T.Vector2(), out = []; r.layers.enableAll(); for (const k of ['#kit', '#rail', '#panel']) { const b = document.querySelector(k)?.getBoundingClientRect(); if (!b?.width) continue; let n = 0; const x0 = Math.max(1, b.left), x1 = Math.min(innerWidth - 1, b.right), y0 = Math.max(1, b.top), y1 = Math.min(innerHeight - 1, b.bottom), at = []; for (let x = x0; x <= x1; x += 10) at.push([x, y0], [x, y1]); for (let y = y0; y <= y1; y += 10) at.push([x0, y], [x1, y]); for (const [x, y] of at) { r.setFromCamera(v.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), W.test.camera); if ((W.stage || W.front).hit(r) >= 0) n++; } if (n) out.push(`${k} 挡住 ${n} 处`); } return out; });
// 点芯片的几种点法共用：spy 从现在起盯着有没有换成拆开的那颗，calm 等它停稳，看是不是一直合着
const tries = (p, ok) => ({
  spy: () => p.evaluate(() => { window.__k = 0; clearInterval(window.__t); window.__t = setInterval(() => { window.__k = Math.max(window.__k, window.__city.world.stage ? 1 : 0); }, 15); }),
  sign: (id) => p.locator(`.labels [data-sign="chip-${id}"]`), home: async () => { await p.click('#brand'); await at(p, ''); await settle(p); },
  calm: async (what, id) => { await p.waitForFunction(() => window.__city.world.front && !window.__city.world.test.state.fly); await settle(p); const k = await p.evaluate(() => window.__k || 0), c = await cut(p), h = await hash(p); ok(what, h === `chip/${id}` && !k && !c.open && c.cue, JSON.stringify({ h, k, ...c })); },
});
// 从镜头往画面上一格格地看：第 k 层露在哪一点（不给 k 就列出看得到的每一层）
const touch = (p, k) => p.evaluate(async (k) => { const T = await import('three'), W = window.__city.world, r = new T.Raycaster(), v = new T.Vector2(), got = new Set(); r.layers.enableAll(); for (let y = 60; y < innerHeight; y += 9) for (let x = 6; x < innerWidth; x += 9) { if (document.elementFromPoint(x, y)?.id !== 'scene') continue; r.setFromCamera(v.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), W.test.camera); const h = (W.stage || W.front).hit(r); if (h === k) return [x, y]; got.add(h); } return [...got]; }, k);
// 首页点一颗，镜头停稳以后手不动等两秒：画面一个点都不许变，镜头、模型都不许动；再点一下才换成拆开的那颗；合上，又是原来的画面。都在页面里跑，省得一步步来回等
async function still(p, ok, part) {
  const l = await p.evaluate(async (part) => {
    const all = Object.keys((await import(new URL('js/content/parts.js', location.href))).PARTS).filter((_, i) => i % 6 === part), C = window.__city, W = C.world, T = W.test, gl = T.renderer.getContext(), wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), until = async (f) => { const t = performance.now(); while (!f() && performance.now() - t < 25000) await wait(40); return f(); };
    const see = () => { T.focus.render(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; }, off = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) n++; return n; };
    const now = () => JSON.stringify([T.camera.position.toArray(), T.target.toArray(), T.camera.fov, T.camera.view.offsetX, T.camera.view.offsetY, W.front?.id, !!W.stage, !!W.front?.group.visible, document.querySelector('.cue')?.style.transform], (_, x) => (typeof x === 'number' ? Math.round(x * 1e5) / 1e5 : x)), out = [];
    for (const id of all) {
      const t0 = performance.now(); C.go(''); await until(() => document.querySelector(`.labels [data-sign="chip-${id}"]`)); await T.settle(); document.querySelector(`.labels [data-sign="chip-${id}"]`).click(); await until(() => W.front?.id === id && !T.state.fly && !T.focus.fading); await wait(150);
      const a = now(), pic = see(); let b = a; for (let n = 0; n < 20; n++) { await wait(100); if (now() !== a) b = now(); } const n = off(pic, see()), alone = !W.stage && location.hash === `#chip/${id}`; await T.settle();
      document.querySelector('.cue').click(); const opened = !!(await until(() => W.stage?.id === id && W.stage.rigs.A.out)); await T.settle(); document.querySelector('#kit [data-k="open"]').click(); await until(() => !W.stage); await T.settle(); out.push({ id, a, b, n, alone, opened, back: off(pic, see()), s: Math.round((performance.now() - t0) / 1000) });
    } return out;
  }, part), names = l.map((x) => x.id).join('、'), moved = l.filter((x) => x.a !== x.b || x.n > 20 || !x.alone), back = l.filter((x) => x.back > 200);
  ok(`点 ${names}，停稳后手不动：画面一点不变（${l.map((x) => `${x.s} 秒`).join('、')}）`, l.length === 3 && !moved.length, moved.map((x) => `${x.id} 变了 ${x.n} 个点 ${x.a} → ${x.b}`).join('；')); ok('再点一下，才换成能拆开的那颗，并且拆开', l.every((x) => x.opened), l.filter((x) => !x.opened).map((x) => x.id).join()); ok('合上，回到首页那颗的样子', !back.length, back.map((x) => `${x.id} 差 ${x.back} 个点`).join('；'));
}
// 18 颗分三份：每颗拆开、再放大，各看一遍
async function cuts(p, ok, half, dev) {
  const all = await p.evaluate(async () => Object.entries((await import(new URL('js/content/parts.js', location.href))).PARTS).map(([id, { parts, zoom }]) => [id, parts.map((x) => x[0]), zoom.parts.map((x) => x[0])])), mine = all.filter((_, i) => i % 3 === half), l = [], same = [], lost = [];
  for (const [id, a, z] of mine) { await go(p, `chip/${id}`); await settle(p); { const c = await cut(p); if (c.open || !c.cue || c.out.length) l.push(`${id} 没有先合着 ${c.out}`); l.push(...(await under(p)).map((x) => `${id} 合着时 ${x}`)); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${dev}-${id}-shut.png` }); await p.click('#kit [data-k="open"]'); await settle(p); } for (const deep of [0, 1]) { if (deep) { await go(p, `chip/${id}/${a.length + 1}`); await settle(p); } const c = await cut(p), w = deep ? z : a, from = deep ? a.length + 2 : 1; if (!c.open && !deep) l.push(`${id} 没拆开`); if (c.n !== w.length) l.push(`${id} 名牌 ${c.n} 块，应该 ${w.length}`); l.push(...c.out.map((x) => `${id} ${x}`), ...(await under(p)).map((x) => `${id} ${deep ? '放大' : '拆开'}时 ${x}`)); const have = await p.evaluate((d) => window.__city.world.stage.rigs[d ? 'Z' : 'A'].items.map((x) => x.id), deep); if (have.join() !== w.join()) same.push(id); const got = await touch(p); w.forEach((n, i) => { if (!got.includes(from + i)) lost.push(`${id} 的 ${n}`); }); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${dev}-${id}${deep ? '-zoom' : ''}.png` }); } }
  ok(`${mine.length} 颗芯片先合着，再拆开、再放大：模型和台座不被按钮挡，名牌不重叠、不出屏`, !l.length, l.slice(0, 8).join('；')); ok('模型的每一层都有对应的讲解', !same.length, same.join()); ok('每一层都露在外面，点得到', !lost.length, lost.slice(0, 8).join('；'));
}
// 每一站的圆点、参观每一步正在讲的地方，是不是都落在没被面板和按钮挡住的空位里（只算位置，不用一站站画出来）
async function places(p, ok) {
  await go(p, 'fab/adv'); const r = await p.evaluate(async () => {
    const { DISTRICTS, stationOf } = await import(new URL('js/content/map.js', location.href)), W = window.__city.world.test, P = window.__city.P, out = [[], []], inside = ([x, y], f, m) => x > f.x0 - m && x < f.x1 + m && y > f.y0 - m && y < f.y1 + m;
    for (const d of DISTRICTS) for (const s of d.stations) W.where({ did: d.id, i: s.index, beat: 0, step: null }).dots.forEach((q, k) => { const f = window.__city.world.test.where({ did: d.id, i: s.index, beat: 0, step: null }).free; if (!inside(q, f, 0)) out[0].push(`${d.id}/${s.id} 第 ${k + 1} 点 ${q}`); });
    P.TOUR.forEach((T, k) => { if (T.town) return; const w = W.where({ did: T.d, i: stationOf(T.d, T.s).index, beat: 0, step: { st: T.st, at: P.stepBeat(k), view: T.view } }); if (!inside(w.main, w.free, 0)) out[1].push(`第 ${k + 1} 步 ${w.main}`); }); return out; });
  ok('每一站的看点圆点都在画面空处', !r[0].length, r[0].slice(0, 8).join('；')); ok('参观每一步讲到的地方都在画面空处', !r[1].length, r[1].slice(0, 8).join('；'));
  const l = []; for (const d of ['design', 'fab', 'equip', 'materials', 'packaging']) { await open(p, d); const r = await signs(p, `${d}/`), all = await p.evaluate(async (d) => (await import(new URL('js/content/map.js', location.href))).byId[d].stations.slice(1).map((x) => `${d}/${x.id}`), d); l.push(...all.filter((x) => !r.list.includes(x)).map((x) => `${x} 没显示`), ...r.out); }
  ok('小区总览里每一站的牌子都在，不重叠、不出屏', !l.length, l.slice(0, 8).join('；'));
}
// 说明牌（画在 3D 里的）：现在有哪几块；按真实的四个角算，谁压着谁、谁出了屏。only 只看编号以它开头的
const signs = (p, only = '') => p.evaluate((only) => {
  const S = window.__city.world.test.signs(), L = S.filter((x) => x.go && x.id.startsWith(only)), out = [], apart = (A, B) => [A, B].some((Q) => Q.some(([x, y], i) => { const [u, w] = Q[(i + 1) % 4], nx = w - y, ny = x - u, k = Math.hypot(nx, ny), a = A.map((q) => (q[0] * nx + q[1] * ny) / k), b = B.map((q) => (q[0] * nx + q[1] * ny) / k); return Math.max(...a) < Math.min(...b) + 1.5 || Math.max(...b) < Math.min(...a) + 1.5; }));
  L.forEach((s, i) => { if (s.at.some(([x]) => x < 0 || x > innerWidth)) out.push(`${s.text} 出屏`); for (const t of L.slice(i + 1)) if (!apart(s.at, t.at)) out.push(`${s.text} 压着 ${t.text}`); }); return { list: S.map((x) => x.id), out };
}, only);
async function drag(p, y0, y1) { const c = await p.context().newCDPSession(p), pt = (y) => [{ x: 190, y }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(y0) }); for (let k = 1; k <= 8; k++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(y0 + ((y1 - y0) * k) / 8) }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }

// 某一步等满 30 秒时，报告卡在哪：最近几步各花多久、哪个进程在忙、页面这段时间在执行什么
async function watch(b, p, t) {
  const acts = [], sys = await b.newBrowserCDPSession(), c = await p.context().newCDPSession(p), wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), or = (f, ms, x) => Promise.race([f.catch((e) => x + e.message.slice(0, 80)), wait(ms).then(() => x)]);
  await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 20000 }); await c.send('Profiler.start');
  for (const k of ['goto', 'reload', 'goBack', 'evaluate', 'waitForFunction', 'click']) { const f = p[k].bind(p); p[k] = async (...a) => { const s = { k, at: Date.now() - t }; acts.push(s); try { return await f(...a); } finally { s.ms = Date.now() - t - s.at; } }; }
  return async () => {
    const last = acts.slice(-6).map((s) => `${(s.at / 1000).toFixed(1)}s ${s.k} ${s.ms ?? '没完'}`).join(' → '), cpu = async () => (await sys.send('SystemInfo.getProcessInfo')).processInfo, a = await cpu(); await wait(2000);
    const busy = (await cpu()).map((x) => `${x.type} ${Math.round(((x.cpuTime - (a.find((y) => y.id === x.id)?.cpuTime || 0)) / 2) * 100)}%`).join('、'), alive = await or(p.evaluate(() => '有反应'), 5000, '没反应');
    const r = await or(c.send('Profiler.stop'), 40000, null); let js = '拿不到'; if (r?.profile) { const { nodes, samples, timeDeltas } = r.profile, by = new Map(nodes.map((x) => [x.id, x])), up = new Map(); for (const x of nodes) for (const k of x.children || []) up.set(k, x.id); const sum = {}; let left = 40e6; for (let i = samples.length - 1; i >= 0 && left > 0; i--) { left -= timeDeltas[i]; const st = []; for (let k = samples[i]; k && st.length < 5; k = up.get(k)) st.push(by.get(k).callFrame.functionName || '(匿名)'); const key = st.join(' < '); sum[key] = (sum[key] || 0) + timeDeltas[i]; } js = Object.entries(sum).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => `\n        ${(v / 1e6).toFixed(1)} 秒  ${k}`).join(''); }
    return `\n      最近几步：${last}\n      进程：${busy}\n      页面：${alive}\n      最后 40 秒在执行：${js}`;
  };
}
const pick = new RegExp(only.replace(/^-/, '')), todo = Object.keys(GROUPS).filter((g) => pick.test(g) !== (only[0] === '-'));
async function worker() {
  const b = await chromium.launch(LAUNCH);
  for (let g; (g = todo.shift());) {
    const c = await b.newContext(OPT[g] || (g.startsWith('停稳') ? SMALL : DESK)), p = await c.newPage(), errs = [], log = [], t = Date.now(); p.setDefaultTimeout(30000);
    const ok = (name, yes, more = '') => { n++; if (!yes) bad++; log.push(`${yes ? '通过' : '失败'}  ${g}：${name}${yes || !more ? '' : `（${more}）`}`); };
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if ((m.type() === 'error' && !/404|503|WebGL context/.test(m.text())) || /看点缺位置|Computed radius/.test(m.text())) errs.push(m.text()); }); p.on('response', (r) => { if (r.status() >= 400 && !/nothing\/here|\?[ab]$|js\/main\.js/.test(r.url())) errs.push(`${r.status()} ${r.url()}`); });
    if (INIT[g]) await p.addInitScript(INIT[g]);
    const why = await watch(b, p, t);
    try { if (g !== '旧链接') { await p.goto(`${site.base}city/`); await ready(p); } await Promise.race([GROUPS[g](p, ok), new Promise((_, no) => { setTimeout(() => no(new Error('这一组四分钟还没走完')), 240000).unref(); })]); } catch (e) { ok('走到一半停了', false, e.message.split('\n')[0] + await why()); }
    ok('没有报错', !errs.length, [...new Set(errs)].slice(0, 3).join(' | ')); console.log(`${log.join('\n')}\n      ${((Date.now() - t) / 1000).toFixed(0)} 秒`); await c.close();
  }
  await b.close();
}
await Promise.all([0, 1, 2].slice(0, todo.length).map(worker)); site.close();
console.log(`\n${n - bad} 项通过，${bad} 项失败，用时 ${((Date.now() - T0) / 1000).toFixed(0)} 秒`); process.exit(bad ? 1 : 0);
