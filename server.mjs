// 開発用サーバー。ゲームの配信と、スタジオからの素材保存 (assets/ のみ) を担当。
import http from 'node:http';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPRITES, IMAGES } from './src/slots.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = +(process.env.PORT || 5173), MAN = path.join(ROOT, 'assets/manifest.json');
const HOSTS = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.md': 'text/plain', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const body = async (req) => {
  const a = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > 60e6) throw Error('ファイルが大きすぎます'); a.push(c); }
  return JSON.parse(Buffer.concat(a));
};
const send = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(o)); };
const manifest = async () => JSON.parse(await readFile(MAN, 'utf8').catch(() => '{"sprites":{},"images":{}}'));

async function save(req, res) {
  // 別サイトからの書き込みを拒否
  if (!HOSTS.some((h) => req.headers.origin === `http://${h}`)) return send(res, 403, { error: 'origin' });
  const { kind, name, meta, data, remove } = await body(req);
  const slots = kind === 'sprites' ? SPRITES : kind === 'images' ? IMAGES : null;
  if (!slots || !Object.hasOwn(slots, name)) return send(res, 400, { error: '不明なスロットです' });
  const m = await manifest(), dir = path.join(ROOT, 'assets', kind);
  m[kind] ??= {};
  const buf = remove ? null : Buffer.from(data, 'base64');
  const ext = !buf ? '' : buf.subarray(0, 8).equals(PNG) ? 'png' : buf.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null;
  if (ext === null) return send(res, 400, { error: '画像ではありません' });
  for (const e of ['png', 'webp']) await rm(path.join(dir, `${name}.${e}`), { force: true });
  if (remove) delete m[kind][name];
  else {
    const rel = `assets/${kind}/${name}.${ext}`;
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(ROOT, rel), buf);
    m[kind][name] = { ...meta, src: `${rel}?v=${Date.now()}` };
  }
  await writeFile(MAN, JSON.stringify(m, null, 2) + '\n');
  send(res, 200, { ok: true, manifest: m });
}

http.createServer(async (req, res) => {
  try {
    if (!HOSTS.includes(req.headers.host)) return send(res, 403, { error: 'host' });
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/api/save' && req.method === 'POST') return await save(req, res);
    let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.resolve(ROOT, '.' + p), rel = path.relative(ROOT, f);
    if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some((d) => d.startsWith('.'))) return send(res, 404, {});
    const data = await readFile(f), type = MIME[path.extname(f)] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': type + (type.startsWith('image/') || type.endsWith('stream') ? '' : '; charset=utf-8'), 'cache-control': 'no-cache' });
    res.end(data);
  } catch (e) {
    if (!res.headersSent) send(res, e.code === 'ENOENT' || e.code === 'EISDIR' ? 404 : 500, { error: String(e.message) });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`ゲーム:   http://localhost:${PORT}/\nスタジオ: http://localhost:${PORT}/tools/studio.html`));
