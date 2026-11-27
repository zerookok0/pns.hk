/*
 * /order/<order_number> —— 契约 §2 / §6.1：必须 200 返回成功页，URL 不变、不跳转
 * 不能用 _redirects 的 200 rewrite（Pages 会把目标 .html 再 308 成 /order，破坏「不跳转」）
 */
export async function onRequestGet(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // 静态目录 /order/index.html 存在时优先用它（同样的壳）
  const assetUrl = new URL('/order.html', url.origin);
  let res = await env.ASSETS.fetch(assetUrl.toString());
  if (!res || !res.ok) res = await env.ASSETS.fetch(new URL('/order/index.html', url.origin).toString());
  if (!res || !res.ok) res = await next();

  const headers = new Headers(res.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  return new Response(res.body, { status: 200, headers });
}

export async function onRequest(context) {
  return onRequestGet(context);
}
