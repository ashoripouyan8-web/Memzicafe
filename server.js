/* ============================================================
   server.js  —  اختیاری! فقط اگر connectionMode را 'server' کرده‌ای
   سایت را روی http://localhost:3000 باز می‌کند و درخواست‌های هوش مصنوعی
   را با کلیدی که در فایل .env است به سرویس می‌فرستد.
   اجرا:  node server.js        (Node.js نسخهٔ 18 یا بالاتر)
   ============================================================ */
const http = require('http'), fs = require('fs'), path = require('path');

// خواندن .env
try {
  fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/).forEach(line => {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  });
} catch {}

const API_KEY  = process.env.API_KEY;
const BASE_URL = process.env.BASE_URL || 'https://api.gapgpt.app/v1';
const PORT     = process.env.PORT || 3000;
const TYPES = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.webm':'video/webm',
                '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml' };

http.createServer(async (req, res) => {
  try {
    // درخواست‌های /api/... مستقیم به سرویس هوش مصنوعی فرستاده می‌شوند
    if (req.method === 'POST' && req.url.startsWith('/api/')) {
      let body = ''; for await (const chunk of req) body += chunk;
      const upstream = await fetch(BASE_URL + req.url.slice(4), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + API_KEY },
        body,
      });
      res.writeHead(upstream.status, { 'Content-Type': upstream.headers.get('content-type') || 'application/json' });
      return res.end(Buffer.from(await upstream.arrayBuffer()));
    }
    // سرو کردن فایل‌های سایت
    let file = decodeURIComponent(req.url.split('?')[0]);
    if (file === '/') file = '/index.html';
    const full = path.join(__dirname, path.normalize(file));
    const hidden = ['server.js', '.env'].includes(path.basename(full));
    if (!full.startsWith(__dirname) || hidden || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404); return res.end('Not found');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(full)] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: String(e) } }));
  }
}).listen(PORT, () => console.log('Memzi → http://localhost:' + PORT + (API_KEY ? '' : '   (هشدار: API_KEY در .env نیست)')));
