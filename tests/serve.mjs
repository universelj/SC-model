// 测试和烘焙共用：本地静态服务器（会压缩文本，和线上一样）+ 无头浏览器参数
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { gzipSync } from 'node:zlib';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
export const LAUNCH = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
export async function serve(root) {
  const zip = new Map(), srv = http.createServer((q, r) => {
    let f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isDirectory()) { if (!q.url.split('?')[0].endsWith('/')) { r.writeHead(301, { Location: q.url.split('?')[0] + '/' }); return r.end(); } f = path.join(f, 'index.html'); }
    if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); const nf = path.join(root, '404.html'); return r.end(fs.existsSync(nf) ? fs.readFileSync(nf) : ''); }
    const type = MIME[path.extname(f)] || 'application/octet-stream', h = { 'Content-Type': type, 'Cache-Control': 'max-age=600' };
    if (/text|json|javascript|svg/.test(type) && /gzip/.test(q.headers['accept-encoding'] || '')) { const k = f + fs.statSync(f).mtimeMs; if (!zip.has(k)) zip.set(k, gzipSync(fs.readFileSync(f))); r.writeHead(200, { ...h, 'Content-Encoding': 'gzip' }); return r.end(zip.get(k)); }
    r.writeHead(200, h); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => { srv.listen(0, '127.0.0.1', ok); });
  return { base: `http://127.0.0.1:${srv.address().port}/`, close: () => { srv.closeAllConnections?.(); srv.close(); } };
}
