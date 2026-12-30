// 给每个代码文件盖上“第几版”的戳：node tools/stamp.mjs。改了 city/ 里的 js、css 或 overview.json 之后跑一下，检查会提醒
// 线上的文件浏览器会记十分钟。刚更新完就打开，可能一半是新的、一半是旧的，凑在一起就乱了。
// 戳按文件内容算：内容变了，地址就变，浏览器只好拿新的；没变的照用旧的，不用重下
import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const CITY = path.join(path.dirname(fileURLToPath(import.meta.url)), '../city'), PAGE = path.join(CITY, 'index.html');
const v = (f) => createHash('sha1').update(fs.readFileSync(path.join(CITY, f), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 7);
const walk = (d) => fs.readdirSync(path.join(CITY, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.js') ? [`${d}/${e.name}`] : []));
export function stamped(html = fs.readFileSync(PAGE, 'utf8')) {
  const map = Object.fromEntries(walk('js').sort().map((f) => [`./${f}`, `./${f}?v=${v(f)}`]));
  return html.replace(/<script type="importmap">[\s\S]*?<\/script>/, () => `<script type="importmap">${JSON.stringify({ imports: { three: '../vendor/three.module.min.js', 'three/addons/': '../vendor/addons/', ...map } })}</script>`)
    .replace(/(href|src)="((?:js\/[^"?]+\.js)|city\.css|assets\/overview\.json)(?:\?v=\w+)?"/g, (_, a, f) => `${a}="${f}?v=${v(f)}"`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { fs.writeFileSync(PAGE, stamped()); console.log('盖好了'); }
