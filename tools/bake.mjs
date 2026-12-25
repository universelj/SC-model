// 烘焙首页用的“简化全城”：node tools/bake.mjs  → city/assets/overview.json
// 改过模型（design/ fab/ equip/ materials/ packaging/ kit.js products.js map.js）就要重跑一次；tests/check.mjs 会查有没有忘
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { serve, LAUNCH } from '../tests/serve.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = path.join(ROOT, 'city/js');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
export function sourceHash() {
  const files = [...['design', 'fab', 'equip', 'materials', 'packaging'].flatMap((d) => walk(path.join(J, d))), path.join(J, 'kit.js'), path.join(J, 'products.js'), path.join(J, 'content/map.js'), path.join(J, 'world/district.js'), path.join(ROOT, 'tools/bake.html')].sort();
  const h = createHash('sha1'); for (const f of files) h.update(path.relative(ROOT, f)).update(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')); return h.digest('hex').slice(0, 12);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { chromium } = createRequire(import.meta.url)('playwright'), s = await serve(ROOT), b = await chromium.launch(LAUNCH), p = await b.newPage();
  p.on('pageerror', (e) => console.error('页面出错', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.error(m.text()); });
  await p.goto(s.base + 'tools/bake.html'); await p.waitForFunction(() => window.__bake, null, { timeout: 60000 });
  const { result, stat } = await p.evaluate(() => window.__bake); await b.close(); s.close();
  const out = path.join(ROOT, 'city/assets/overview.json'), txt = JSON.stringify({ src: sourceHash(), ...result }); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, txt);
  const { gzipSync } = await import('node:zlib'); console.log(stat, '大小', (txt.length / 1024) | 0, 'KB，压缩后', (gzipSync(txt).length / 1024) | 0, 'KB');
}
