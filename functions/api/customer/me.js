/* GET /api/customer/me —— 读取会话，返回 {user} 或 {user:null} */
const JSON_HEADERS = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' };

const readCookie = (request, name) => {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return '';
};

const unb64 = (s) => {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(s)))));
  } catch (e) {
    return null;
  }
};

export async function onRequestGet({ request }) {
  const raw = readCookie(request, 'pns_user');
  const user = raw ? unb64(raw) : null;
  return Response.json({ user: user || null }, { headers: JSON_HEADERS });
}

export async function onRequest() {
  return Response.json({ user: null }, { headers: JSON_HEADERS });
}
