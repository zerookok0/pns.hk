/*
 * POST /api/customer/register —— 会员登记
 * 校验：姓名 / 电邮 / 手机 / 密码 ≥6 / 两次一致 / 同意条款
 * 落盘：有 KV 绑定 PNS_USERS 时写 KV（跨设备可登录）；否则写 pns_accounts cookie（本机，最多 4 个账号）
 * 成功后写会话 pns_user（30 天）并返回用户资料
 */
const JSON_HEADERS = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' };
const json = (body, status = 200) => Response.json(body, { status, headers: JSON_HEADERS });

const enc = new TextEncoder();

const b64url = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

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

const setCookie = (name, value, maxAge) =>
  `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=Lax; Secure`;

const newId = () => 'PNS' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();

const nameFromEmail = (email) =>
  String(email)
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 40) || '會員';

export async function onRequestPost({ request, env }) {
  let body = {};
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, field: 'form', message: '資料格式錯誤' });
  }

  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').trim();
  const password = String(body.password || '');
  const password2 = String(body.password2 || '');
  const district = String(body.district || '').trim();
  const address = String(body.address || '').trim();

  if (name.length < 2) return json({ ok: false, field: 'name', message: '請輸入姓名' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ ok: false, field: 'email', message: '請輸入有效電郵' });
  if (!/^[0-9+\s-]{8,}$/.test(phone)) return json({ ok: false, field: 'phone', message: '請輸入有效電話號碼' });
  if (password.length < 6) return json({ ok: false, field: 'password', message: '密碼最少 6 位' });
  if (password !== password2) return json({ ok: false, field: 'password2', message: '兩次輸入的密碼不一致' });
  if (!body.agree) return json({ ok: false, field: 'agree', message: '請先同意條款及私隱政策' });

  const salt = b64url(crypto.getRandomValues(new Uint8Array(12)));
  const hash = await hashPassword(password, salt);
  const user = {
    id: newId(),
    name,
    email,
    phone,
    district,
    address,
    membership: 'PNS 會員',
    hasAccount: true,
    joinedAt: new Date().toISOString(),
    salt,
    hash,
  };

  // 1) KV 落盘（若绑定）
  if (env && env.PNS_USERS) {
    try {
      await env.PNS_USERS.put(`user:${email}`, JSON.stringify(user));
    } catch (e) {}
  }

  // 2) 本机 cookie 账号表（HttpOnly，最多 4 个）
  let accounts = [];
  try {
    accounts = unb64(readCookie(request, 'pns_accounts')) || [];
  } catch (e) {
    accounts = [];
  }
  if (!Array.isArray(accounts)) accounts = [];
  accounts = accounts.filter((a) => a && a.email !== email);
  accounts.unshift(user);
  accounts = accounts.slice(0, 4);

  const cookieUser = { ...user };
  delete cookieUser.salt;
  delete cookieUser.hash;

  const headers = new Headers(JSON_HEADERS);
  headers.append('Set-Cookie', setCookie('pns_accounts', b64(accounts), 180 * 86400));
  headers.append('Set-Cookie', setCookie('pns_user', b64(cookieUser), 30 * 86400));

  return new Response(JSON.stringify({ ok: true, user: cookieUser, auth_mode: 'register' }), { status: 200, headers });
}

export async function onRequest() {
  return json({ ok: false, message: 'Use POST /api/customer/register' }, 405);
}
