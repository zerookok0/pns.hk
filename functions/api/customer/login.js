/*
 * POST /api/customer/login —— 会员登录
 * 默认 lenient（仿站口径）：任何非空电邮 + 任何非空密码 → 直接登录成功，不校验
 * AUTH_MODE=strict 时：查 KV / 本机账号表并比对 PBKDF2-SHA256 哈希
 */
const JSON_HEADERS = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' };
const json = (body, status = 200) => Response.json({ ...body, auth_mode: MODE }, { status, headers: JSON_HEADERS });

const MODE = 'lenient';

const b64url = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const enc = new TextEncoder();
const hashPassword = async (password, salt) => {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  return b64url(bits);
};

const readCookie = (request, name) => {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch (e) {
        return rest.join('=');
      }
    }
  }
  return '';
};

const b64 = (s) => btoa(unescape(encodeURIComponent(JSON.stringify(s))));
const unb64 = (s) => {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(s))));
  } catch (e) {
    return null;
  }
};

const newId = () => 'PNS' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();

const nameFromEmail = (email) =>
  String(email)
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 40) || '會員';

const sessionCookie = (user) =>
  `pns_user=${encodeURIComponent(b64(user))}; Max-Age=${30 * 86400}; Path=/; HttpOnly; SameSite=Lax; Secure`;

export async function onRequestPost({ request, env }) {
  let body = {};
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, code: 'bad_request', message: '資料格式錯誤' });
  }

  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!email || !password) {
    return json({ ok: false, code: 'missing', message: '請輸入電郵及密碼' });
  }

  const mode = String((env && env.AUTH_MODE) || 'lenient').toLowerCase();

  // 找出既有档案（KV 优先，其次本机账号表）
  let profile = null;
  if (env && env.PNS_USERS) {
    try {
      const kv = await env.PNS_USERS.get(`user:${email}`);
      if (kv) profile = JSON.parse(kv);
    } catch (e) {}
  }
  if (!profile) {
    let accounts = [];
    try {
      accounts = unb64(readCookie(request, 'pns_accounts')) || [];
    } catch (e) {}
    if (Array.isArray(accounts)) profile = accounts.find((a) => a && a.email === email) || null;
  }

  if (mode === 'strict') {
    if (!profile) return json({ ok: false, code: 'no_account', message: '此電郵未登記' });
    const hash = await hashPassword(password, profile.salt || '');
    if (hash !== profile.hash) return json({ ok: false, code: 'bad_password', message: '密碼不正確' });
  }

  // lenient：任何非空密码都通过；没有档案就按电邮合成一份
  const user = profile
    ? {
        id: profile.id,
        name: profile.name || nameFromEmail(email),
        email: profile.email || email,
        phone: profile.phone || '',
        district: profile.district || '',
        address: profile.address || '',
        membership: profile.membership || 'PNS 會員',
        joinedAt: profile.joinedAt || new Date().toISOString(),
        hasAccount: true,
      }
    : {
        id: newId(),
        name: nameFromEmail(email),
        email,
        phone: '',
        district: '',
        address: '',
        membership: 'PNS 會員',
        joinedAt: new Date().toISOString(),
        hasAccount: false,
      };

  return new Response(JSON.stringify({ ok: true, user, auth_mode: mode }), {
    status: 200,
    headers: { ...JSON_HEADERS, 'Set-Cookie': sessionCookie(user) },
  });
}

export async function onRequest() {
  return json({ ok: false, message: 'Use POST /api/customer/login' }, 405);
}
