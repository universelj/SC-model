// 联网核对：node tests/online.mjs（一两分钟；每月自动跑一次，也可以手动跑）
//   上市地：拿公司表里每个 A 股、港股、美股代码去问行情网站，看代码还在不在、名字对不对、美股在纳斯达克还是纽交所
//   出处：把每个网址打开一次，“页面不存在”（404/410）和“域名没了”算坏；网站不让自动访问、一时连不上的列出来给人看，不算错
// 只想看一部分：node tests/online.mjs venue   或   node tests/online.mjs links 域名,域名
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const C = path.join(path.dirname(fileURLToPath(import.meta.url)), '../city/js/content'), use = (f) => import(pathToFileURL(path.join(C, f)).href), [part = '', hosts = ''] = process.argv.slice(2);
const [{ CO }, { REF }, S] = await Promise.all(['companies.js', 'refs.js', 'sources.js'].map(use)); let bad = 0;
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; link-check)' }, pool = async (list, n, f) => { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { for (let x; (x = q.shift());) await f(x); })); };

if (!part || part === 'venue') {
  const PRE = { SH: 'sh', SZ: 'sz', BJ: 'bj', HK: 'hk', OQ: 'us', N: 'us' }, rows = Object.values(CO).flatMap((c) => c.codes.map((v) => [c, ...v.split(':')])).filter(([, x]) => PRE[x]).map(([c, x, n]) => ({ c, x, n, q: PRE[x] + (x === 'HK' ? n.padStart(5, '0') : n.replace('.', '')) }));
  const got = new Map(); for (let i = 0; i < rows.length; i += 60) { const r = await fetch(`https://qt.gtimg.cn/q=${rows.slice(i, i + 60).map((r) => r.q).join(',')}`, { headers: UA }); for (const m of new TextDecoder('gbk').decode(await r.arrayBuffer()).matchAll(/v_(\w+)="([^"]*)"/g)) got.set(m[1], m[2].split('~')); }
  const plain = (s) => s.toLowerCase().replace(/[-－](u|w|sw|s|wd|b|ud|d|dr|r)+$/i, '').replace(/^\*?st/i, '').replace(/[\s·.,&()（）-]|股份|集团|科技|控股|有限公司|公司|国际|电子|半导体|微电子|材料|技术|实业|inc|corp|ltd|plc|adr|holdings?|industries|technologies|technology/g, ''), odd = [];
  for (const { c, x, n, q } of rows) { const g = got.get(q); if (!g || !g[1]) { odd.push(`${c.name} ${x}:${n} 查不到，可能退市或换了代码`); continue; } if (/^us/.test(q) && g[2] && !g[2].endsWith('.' + x)) odd.push(`${c.name} 写的是 ${x === 'N' ? '纽交所' : '纳斯达克'}，行情网站是 ${g[2]}`); const a = plain(g[1]), names = [c.name, ...c.aka].map(plain).filter(Boolean); if (!names.some((y) => a.includes(y) || y.includes(a) || (a.length > 1 && [...a].filter((k) => y.includes(k)).length >= Math.min(2, a.length)))) odd.push(`${c.name} ${x}:${n} 行情网站上叫“${g[1]}”，看看是不是同一家`); }
  console.log(`${odd.length ? '失败' : '通过'}  上市地：查了 ${rows.length} 个代码${odd.length ? `，${odd.length} 个要看：\n${odd.map((x) => '      ' + x).join('\n')}` : '，都对得上'}`); if (odd.length) bad++;
}
if (!part || part === 'links') {
  const SKIP = /(^|\.)(sec\.gov|stockanalysis\.com|investing\.com)$/, only = hosts ? hosts.split(',') : null, urls = new Map(); // SKIP：明说不让自动访问的网站
  for (const [t, u] of Object.values(REF)) urls.set(u, t); for (const [t, u] of Object.values(S.WEB || {})) urls.set(u, t); for (const [, l] of Object.entries(S.SRC || {})) for (const r of Object.values(l)) { const u = S.cite(r); if (u?.url) urls.set(u.url.split('#')[0], u.title || ''); }
  const list = [...urls.keys()].map((u) => u.split('#')[0]).filter((u, i, a) => a.indexOf(u) === i && !SKIP.test(new URL(u).hostname) && (!only || only.includes(new URL(u).hostname))), dead = [], shut = [];
  await pool(list, 8, async (u) => { for (const method of ['HEAD', 'GET']) { try { const r = await fetch(u, { method, headers: UA, redirect: 'follow', signal: AbortSignal.timeout(20000) }); r.body?.cancel?.(); if (r.ok) return; if (method === 'GET') (r.status === 404 || r.status === 410 ? dead : shut).push(`${r.status} ${u}`); } catch (e) { const why = e.cause?.code || e.name; if (method === 'GET') (why === 'ENOTFOUND' ? dead : shut).push(`${why} ${u}`); } } });
  console.log(`${dead.length ? '失败' : '通过'}  出处：打开了 ${list.length} 个网址，${dead.length} 个已经失效${dead.map((x) => '\n      ' + x).join('')}\n另有 ${shut.length} 个说不准（网站不让自动看，或一时连不上）${shut.sort().map((x) => '\n      ' + x).join('')}`); if (dead.length) bad++;
}
process.exit(bad ? 1 : 0);
