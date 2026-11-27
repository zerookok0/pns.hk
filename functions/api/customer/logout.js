/* POST /api/customer/logout —— 清除会话（保留本机账号表，下次可再登录） */
const JSON_HEADERS = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' };

export async function onRequestPost() {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      ...JSON_HEADERS,
      'Set-Cookie': 'pns_user=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax; Secure',
    },
  });
}

export async function onRequest() {
  return Response.json({ ok: false, message: 'Use POST /api/customer/logout' }, { status: 405, headers: JSON_HEADERS });
}
