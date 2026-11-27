#!/usr/bin/env node
/**
 * 本地预览（等价 Cloudflare Pages + Functions）
 *
 *   npm run build && node scripts/serve.mjs [port]
 *
 * 模拟：
 *   /                 → dist/index.html
 *   /c/<slug>         → dist/c/<slug>.html（无扩展名）
 *   /checkout         → dist/checkout/index.html（不 301）
 *   /order/<no>       → dist/order.html（200，URL 不变）
 *   /api/cart         → GET
 *   /api/checkout     → POST（200 + JSON，幂等）
 *   /api/customer/*   → register / login / me / logout
 *   /bp/*             → 原样托管 dist/bp
 * 响应头与 public/_headers 的 CSP 一致（用于契约自检）。
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.argv[2] || process.env.PORT || 4173);

const PANEL_HTTP = 'https://annangourmet.makeup';
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://connect.facebook.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${PANEL_HTTP} wss://annangourmet.makeup https://www.facebook.com https://connect.facebook.net`,
  `frame-src 'self' ${PANEL_HTTP} https://www.facebook.com`,
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const send = (res, status, body, headers = {}) => {
  const base = {
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'payment=(self), clipboard-write=(self)',
    'X-DNS-Prefetch-Control': 'off',
    'Cross-Origin-Opener-Policy': 'same-origin',
  };
  res.writeHead(status, { ...base, ...headers });
  res.end(body);
};

const json = (res, obj, status = 200, headers = {}) =>
  send(res, status, JSON.stringify(obj), {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });

const parseCookies = (req) => {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k) out[k] = decodeURIComponent(v.join('='));
  }
  return out;
};

const fileFor = (pathname) => {
  const clean = decodeURIComponent(pathname.split('?')[0]);
  const candidates = [];
  candidates.push(path.join(DIST, clean));
  if (!path.extname(clean)) {
    candidates.push(path.join(DIST, `${clean}.html`));
    candidates.push(path.join(DIST, clean, 'index.html'));
  }
  if (clean === '/') candidates.push(path.join(DIST, 'index.html'));
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
};

const readBody = (req) =>
  new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        resolve(null);
      }
    });
  });

const money = (cents) => 'HK$' + (Math.round(cents) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = url;

  /* ---------------- API: /api/cart ---------------- */
  if (pathname === '/api/cart' && req.method === 'GET') {
    const cookies = parseCookies(req);
    let items = [];
    try {
      const parsed = JSON.parse(cookies.pns_cart || '[]');
      if (Array.isArray(parsed))
        items = parsed
          .map((it) => ({
            id: String(it.i || it.id || ''),
            name: String(it.n || it.name || ''),
            qty: Math.max(1, Math.min(999, Number(it.q) || 1)),
            price: Math.max(0, Math.round(Number(it.p) || 0)),
          }))
          .filter((it) => it.id && it.price > 0);
    } catch (e) {}
    const total = items.reduce((n, it) => n + it.price * it.qty, 0);
    return json(res, {
      order_number: cookies.pns_ord || `PNS-LOCAL-${Date.now().toString(36).toUpperCase()}`,
      currency: 'HKD',
      total,
      total_amount: money(total),
      items: items.map(({ name, qty, price }) => ({ name, qty, price })),
      locale: 'zh-HK',
    });
  }

  /* ---------------- API: /api/checkout ---------------- */
  if (pathname === '/api/checkout' && req.method === 'POST') {
    const body = await readBody(req);
    if (!body) return json(res, { ok: false, error_code: 'bad_request', message: 'Invalid JSON body' });
    const orderNumber = String(body.order_number || '').trim();
    if (!orderNumber) return json(res, { ok: false, error_code: 'missing_order_number', message: 'order_number is required' });
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 0)
      return json(res, { ok: false, error_code: 'bad_amount', message: 'amount must be a positive integer (cents)' });
    return json(res, {
      ok: true,
      order_number: orderNumber,
      amount: Math.round(amount),
      currency: String(body.currency || 'HKD'),
      received_at: new Date().toISOString(),
    });
  }

  /* ---------------- API: /api/customer/* ---------------- */
  if (pathname === '/api/customer/me' && req.method === 'GET') {
    const cookies = parseCookies(req);
    let user = null;
    try {
      user = cookies.pns_user ? JSON.parse(Buffer.from(cookies.pns_user, 'base64').toString('utf8')) : null;
    } catch (e) {}
    return json(res, { user });
  }

  if (pathname === '/api/customer/login' && req.method === 'POST') {
    const body = (await readBody(req)) || {};
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) return json(res, { ok: false, code: 'missing', message: '請輸入電郵及密碼' });
    const name = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const user = {
      id: 'PNS' + Date.now().toString(36).toUpperCase(),
      name,
      email,
      membership: 'PNS 會員',
      joinedAt: new Date().toISOString(),
      hasAccount: true,
    };
    const cookie = Buffer.from(JSON.stringify(user), 'utf8').toString('base64');
    return json(res, { ok: true, user, auth_mode: 'lenient' }, 200, {
      'Set-Cookie': `pns_user=${encodeURIComponent(cookie)}; Max-Age=2592000; Path=/; HttpOnly; SameSite=Lax`,
    });
  }

  if (pathname === '/api/customer/register' && req.method === 'POST') {
    const body = (await readBody(req)) || {};
    const email = String(body.email || '').trim().toLowerCase();
    if (!body.name) return json(res, { ok: false, field: 'name', message: '請輸入姓名' });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(res, { ok: false, field: 'email', message: '請輸入有效電郵' });
    if (String(body.password || '').length < 6) return json(res, { ok: false, field: 'password', message: '密碼最少 6 位' });
    if (String(body.password) !== String(body.password2)) return json(res, { ok: false, field: 'password2', message: '兩次輸入的密碼不一致' });
    if (!body.agree) return json(res, { ok: false, field: 'agree', message: '請先同意條款及私隱政策' });
    const user = {
      id: 'PNS' + Date.now().toString(36).toUpperCase(),
      name: String(body.name),
      email,
      phone: String(body.phone || ''),
      district: String(body.district || ''),
      address: String(body.address || ''),
      membership: 'PNS 會員',
      joinedAt: new Date().toISOString(),
      hasAccount: true,
    };
    const cookie = Buffer.from(JSON.stringify(user), 'utf8').toString('base64');
    return json(res, { ok: true, user, auth_mode: 'register' }, 200, {
      'Set-Cookie': `pns_user=${encodeURIComponent(cookie)}; Max-Age=2592000; Path=/; HttpOnly; SameSite=Lax`,
    });
  }

  if (pathname === '/api/customer/logout' && req.method === 'POST') {
    return json(res, { ok: true }, 200, { 'Set-Cookie': 'pns_user=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax' });
  }

  /* ---------------- /order/<no> → order.html（200，不跳转） ---------------- */
  if (/^\/order(\/|$)/.test(pathname)) {
    const f = path.join(DIST, 'order.html');
    if (fs.existsSync(f)) {
      return send(res, 200, fs.readFileSync(f), {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      });
    }
  }

  /* ---------------- 静态文件 ---------------- */
  const file = fileFor(pathname);
  if (file) {
    const ext = path.extname(file).toLowerCase();
    const body = fs.readFileSync(file);
    const isCheckout = /^\/(checkout|order)(\/|$)/.test(pathname);
    return send(res, 200, body, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': isCheckout
        ? 'no-store'
        : ext === '.html'
          ? 'public, max-age=0, must-revalidate'
          : 'public, max-age=300',
    });
  }

  const notFound = path.join(DIST, '404.html');
  return send(res, 404, fs.existsSync(notFound) ? fs.readFileSync(notFound) : 'Not Found', {
    'Content-Type': 'text/html; charset=utf-8',
  });
});

if (!fs.existsSync(DIST)) {
  console.error('[serve] 没有 dist/，先跑 npm run build');
  process.exit(1);
}

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[serve] http://127.0.0.1:${PORT}`);
});
