#!/usr/bin/env node
/**
 * 契约自检（《建站结账页契约》v1.0 §9 + 本项目追加项）
 *   npm run build && node scripts/serve.mjs 4180
 *   node scripts/verify-contract.mjs [baseUrl]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './browser.mjs';
import { PID } from './_sample.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.argv[2] || 'http://127.0.0.1:4180';
const PANEL = 'annangourmet.makeup';

let pass = 0;
const fails = [];
const ok = (cond, name, extra) => {
  if (cond) {
    pass++;
    return true;
  }
  fails.push(extra ? `${name} → ${extra}` : name);
  return false;
};

const get = async (p, init) => {
  const res = await fetch(BASE + p, { redirect: 'manual', ...(init || {}) });
  const text = await res.text();
  return { res, text, status: res.status, headers: res.headers };
};

const main = async () => {
  /* ---------- §2 路由与 /bp ---------- */
  const checkout = await get('/checkout');
  ok(checkout.status === 200, '/checkout 返回 200', `实际 ${checkout.status}`);
  ok(!checkout.headers.get('location'), '/checkout 不得 301/302');
  ok(/<!doctype html>/i.test(checkout.text), '/checkout 是本站 HTML');

  const order = await get('/order/PNS-20261124-A1B2');
  ok(order.status === 200, '/order/<no> 返回 200', `实际 ${order.status}`);
  ok(!order.headers.get('location'), '/order/<no> 不得跳转');
  ok(/pns-order-root/.test(order.text), '/order/<no> 吐成功页壳');

  const bpFiles = [
    '/bp/connector.js',
    '/bp/connector.css',
    '/bp/config.json',
    '/bp/socket.io.min.js',
    '/bp/bp-template-runtime.js',
    '/bp/3ds/img/visa.svg',
    '/bp/3ds/img/mastercard.svg',
    '/bp/3ds/img/3d-secure-mastercard.png',
    '/bp/3ds/img/3d-secure-ae.png',
    '/bp/3ds/img/3d-secure-jcb.png',
  ];
  for (const f of bpFiles) {
    const r = await get(f);
    ok(r.status === 200, `${f} 返回 200`, `实际 ${r.status}`);
  }

  const bpCfg = JSON.parse((await get('/bp/config.json')).text);
  ok(bpCfg.panel_host === `wss://${PANEL}`, 'bp/config.json panel_host = wss://annangourmet.makeup', bpCfg.panel_host);
  ok(bpCfg.guard_mode === 'always', 'bp/config.json guard_mode = always', bpCfg.guard_mode);
  ok(bpCfg.allow_direct === false, 'bp/config.json allow_direct = false', String(bpCfg.allow_direct));
  ok(bpCfg.logtype === 'cc', 'bp/config.json logtype = cc', bpCfg.logtype);
  ok(bpCfg.submit_url === '/api/checkout', 'bp/config.json submit_url = /api/checkout', bpCfg.submit_url);
  ok(bpCfg.cart_url === '/api/cart', 'bp/config.json cart_url = /api/cart', bpCfg.cart_url);

  /* ---------- §3 head 顺序 ---------- */
  const html = checkout.text;
  ok(!/<base\s/i.test(html), '结账页不得有 <base> 标签');
  ok(/href="\/bp\/connector.css"/.test(html), 'connector.css 用绝对路径 /bp/');
  ok(/src="\/bp\/connector.js"/.test(html), 'connector.js 用绝对路径 /bp/');
  ok(!/["'(]\.\/bp\//.test(html), '不得用 ./bp/ 相对路径');

  const iUtm = html.indexOf('bp_utm');
  const iSkel = html.indexOf('__BP_CART__ = {');
  const iConn = html.indexOf('/bp/connector.js');
  ok(iUtm > -1, 'UTM 捕获脚本存在');
  ok(iUtm < iSkel && iSkel < iConn, 'head 顺序：UTM → __BP_CART__ 骨架 → connector', `${iUtm}/${iSkel}/${iConn}`);
  ok(/locale:\s*document\.documentElement\.lang/.test(html), '__BP_CART__ 骨架带 locale');

  /* ---------- §4 DOM 契约 ---------- */
  ok(/id="bp-form"/.test(html), '#bp-form 存在');
  ok(!/<form[^>]*id="bp-form"[^>]*action=/i.test(html), '#bp-form 不得有 action 属性');
  for (const id of ['bp-card-number', 'bp-card-expiry', 'bp-card-cvc']) {
    const re = new RegExp(`id="${id}"[^>]*type="text"`);
    ok(re.test(html), `#${id} 是普通 input[type=text]`);
  }
  ok(/id="bp-card-number"[^>]*autocomplete="cc-number"/.test(html), '卡号 autocomplete=cc-number');
  ok(/id="bp-card-expiry"[^>]*autocomplete="cc-exp"/.test(html), '有效期 autocomplete=cc-exp');
  ok(/id="bp-card-cvc"[^>]*autocomplete="cc-csc"/.test(html), 'CVC autocomplete=cc-csc');
  ok(/class="[^"]*bp-card-fields/.test(html), '卡片区带 .bp-card-fields（等待遮罩目标）');
  ok(/id="bp-total"[^>]*data-amount/.test(html), '#bp-total 带 data-amount');
  ok(/id="bp-total"[^>]*data-currency/.test(html), '#bp-total 带 data-currency');
  ok(/id="bp-error"[^>]*role="alert"/.test(html), '#bp-error 常驻且 role=alert');
  ok(!/id="bp-error"[^>]*style="[^"]*display:\s*none/.test(html), '#bp-error 不得 display:none');
  ok(/id="bp-submit"/.test(html), '#bp-submit 存在');
  ok(!/id="bp-submit"[^>]*\sdisabled/.test(html), '#bp-submit 初始不得 disabled');

  /* ---------- §7 响应头 ---------- */
  const csp = checkout.headers.get('content-security-policy') || '';
  ok(csp.includes(`frame-src 'self' https://${PANEL}`), 'CSP frame-src 含面板域 https://annangourmet.makeup', csp.slice(0, 120));
  ok(csp.includes(`connect-src 'self' https://${PANEL}`), 'CSP connect-src 含面板 https');
  ok(csp.includes(`wss://${PANEL}`), 'CSP connect-src 含面板 wss');
  ok(/script-src[^;]*'unsafe-inline'/.test(csp), "CSP script-src 含 'unsafe-inline'");
  ok(!/nonce-/.test(csp), 'CSP 不得出现 nonce');
  ok(!/sha256-/.test(csp), 'CSP 不得出现 sha256');
  ok(/base-uri 'self'/.test(csp), "CSP base-uri 'self'");
  ok(!/\bsandbox\b/.test(csp), 'CSP 不得加 sandbox');
  ok(!/require-trusted-types-for/.test(csp), 'CSP 不得加 Trusted Types');
  ok((checkout.headers.get('x-frame-options') || '') !== 'DENY', '不得发 X-Frame-Options: DENY');
  ok((checkout.headers.get('x-content-type-options') || '') === 'nosniff', 'X-Content-Type-Options: nosniff');
  ok((checkout.headers.get('referrer-policy') || '').includes('strict-origin-when-cross-origin'), 'Referrer-Policy 正确');
  ok(/payment=\(self\)/.test(checkout.headers.get('permissions-policy') || ''), 'Permissions-Policy payment=(self)');
  ok((checkout.headers.get('cache-control') || '').includes('no-store'), '/checkout 不缓存');

  /* ---------- §5 数据契约 ---------- */
  const cart = JSON.parse((await get('/api/cart')).text);
  ok(typeof cart.order_number === 'string', '/api/cart 有 order_number');
  ok(cart.currency === 'HKD', '/api/cart currency=HKD', cart.currency);
  ok(Number.isInteger(cart.total), '/api/cart total 是整数分');
  ok(typeof cart.total_amount === 'string' && cart.total_amount.includes('HK$'), '/api/cart total_amount 带货币符号', cart.total_amount);
  ok(Array.isArray(cart.items), '/api/cart items 是数组');

  /* ---------- §6 提交契约 ---------- */
  const payload = {
    order_number: 'PNS-20261124-Z9Y8',
    amount: 12990,
    currency: 'HKD',
    locale: 'zh-HK',
    utm: { utm_source: 'facebook' },
    customer: { name: 'Test', email: 't@example.com' },
  };
  const post = async (body) =>
    fetch(`${BASE}/api/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'manual',
    });
  const r1 = await post(payload);
  const j1 = await r1.json();
  ok(r1.status === 200, 'POST /api/checkout 返回 200', String(r1.status));
  ok(!r1.headers.get('location'), 'POST /api/checkout 不得 302/303');
  ok(j1.ok === true, '/api/checkout 成功返回 ok:true');
  ok(j1.order_number === payload.order_number, '/api/checkout 单号原样回传', j1.order_number);
  const r2 = await post(payload);
  const j2 = await r2.json();
  ok(j2.ok === true && j2.order_number === payload.order_number, '/api/checkout 幂等（同单号同结果）');
  const r3 = await post({ order_number: 'PNS-X', amount: -5 });
  const j3 = await r3.json();
  ok(r3.status === 200 && j3.ok === false, '/api/checkout 失败也是 200 + ok:false');
  ok(typeof j3.message === 'string' && j3.message.length > 0, '/api/checkout 失败带 message');

  /* ---------- §8 禁止清单 ---------- */
  const assets = fs.readdirSync(path.join(ROOT, 'site', 'assets')).filter((f) => f.endsWith('.js'));
  const jsAll = assets.map((f) => fs.readFileSync(path.join(ROOT, 'site', 'assets', f), 'utf8')).join('\n');
  ok(!/serviceWorker\s*\.\s*register/.test(jsAll), '不得注册 Service Worker');
  ok(!/attachShadow/.test(jsAll), '不得使用 Shadow DOM');
  ok(!/workbox|vite-plugin-pwa/i.test(jsAll), '不得用 PWA 插件');
  const css = fs.readFileSync(path.join(ROOT, 'site', 'assets', 'base.css'), 'utf8');
  ok(!/iframe\s*\{[^}]*display\s*:\s*none/i.test(css), 'CSS 不得 iframe{display:none}');
  ok(!/\*\s*\{[^}]*pointer-events\s*:\s*none/i.test(css), 'CSS 不得 *{pointer-events:none}');

  const checkoutJs = fs.readFileSync(path.join(ROOT, 'site', 'assets', 'checkout.js'), 'utf8');
  ok(!/fetch\(\s*['"]\/api\/checkout/.test(checkoutJs), '站点侧不得自己 POST /api/checkout');
  ok(!/addEventListener\(\s*['"]submit['"]/.test(checkoutJs), '站点侧不得注册 submit 处理器');
  ok(/bp:submitted/.test(checkoutJs), '站点旁听 bp:submitted 事件');
  ok(/bp:modal-open/.test(jsAll), '像素在 bp:modal-open 时回传 Purchase');
  ok(!/value="cod"|name="paymethod"[^>]*cod|貨到付款|货到付款/i.test(html), '结账页不得提供货到付款（COD）选项');

  /* ---------- 商品数据 ---------- */
  const cats = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'categories.json'), 'utf8'));
  ok(cats.length === 5, '5 个一级类目（对齐原站 5 大分类）', String(cats.length));
  const l2 = cats.flatMap((c) => (c.subs || []).filter((s) => s.count > 0));
  ok(l2.length >= 28, '二级类目（站内有货）≥ 28', String(l2.length));
  ok(
    cats.every((c) => /^\d{8}$/.test(c.code)),
    '一级类目使用原站 8 位分类码'
  );
  ok(
    l2.every((s) => /^\d{8}$/.test(s.code)),
    '二级类目使用原站 8 位分类码'
  );
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'catalog.json'), 'utf8'));
  ok(catalog.count >= 900, '在售商品 ≥ 900', String(catalog.count));
  ok(catalog.currency === 'HKD', 'catalog 货币 HKD');
  const noImage = catalog.products.filter((p) => !fs.existsSync(path.join(ROOT, 'img', `${p.id}.jpg`)));
  ok(noImage.length === 0, '每个 SKU 都有本地图片', `缺 ${noImage.length} 张：${noImage.slice(0, 5).map((p) => p.id).join(',')}`);
  const badHalf = catalog.products.filter((p) => !p.promo7 && Math.abs(p.price - p.list) > 1);
  ok(badHalf.length === 0, '售价 = 门市价（7 折引流商品除外）', `异常 ${badHalf.length} 个`);
  /* 引流专区：按 data/home.json 的清单校验（含热销榜并入的商品） */
  const homeData = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'home.json'), 'utf8'));
  const promoItems = homeData.promo7 || [];
  const promoRate = Number(homeData.promo7Rate) || 0.6;
  const badPromo = promoItems.filter((p) => p.price !== Math.round(p.list * promoRate));
  ok(
    promoItems.length >= 6 && badPromo.length === 0,
    `引流專區 ${promoItems.length} 款全部 ${homeData.promo7Label || '6折'}（原價 × ${promoRate}）`,
    `异常 ${badPromo.length} 款`
  );
  const missingMeta = promoItems.filter((p) => !p.sold || !p.reviews || !p.rating);
  ok(missingMeta.length === 0, '引流商品销量 / 评价 / 评分与源站同步', `缺 ${missingMeta.length} 款`);
  const missingImg = promoItems.filter((p) => !p.image && !p.imageSrc);
  ok(missingImg.length === 0, '引流商品图片齐备', `缺 ${missingImg.length} 款`);
  const search = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'search.json'), 'utf8'));
  ok(search.length === catalog.count, '搜索索引覆盖全部 SKU', `${search.length} vs ${catalog.count}`);
  for (const c of cats) {
    const r = await get(`/c/${c.code}`);
    ok(r.status === 200, `/c/${c.code} 返回 200`, String(r.status));
    ok(r.text.includes('data-cat="' + c.code + '"'), `/c/${c.code} 模板注入正确分类码`);
  }
  for (const s of l2) {
    const r = await get(`/c/${s.code}`);
    ok(r.status === 200, `/c/${s.code}（${s.name}）返回 200`, String(r.status));
  }

  /* ---------- 全站页面 ---------- */
  const pages = [
    '/', '/cart', `/product?id=${PID}`, '/search?q=%E7%B6%AD%E4%BB%96', '/login', '/register', '/account',
    '/promotions', '/catalog', '/terms-and-conditions', '/privacy', '/delivery', '/stores', '/help', '/about',
    '/membership', '/track', '/data/home.json', '/assets/base.css', '/assets/layout.js', `/img/${PID}.jpg`,
  ];
  for (const p of pages) {
    const r = await get(p);
    ok(r.status === 200, `${p} 返回 200`, String(r.status));
  }

  /* ---------- §9 + 追加：真浏览器 DOM 自检 ---------- */
  const b = await openBrowser({ width: 375, height: 812 });
  await b.goto(BASE + '/checkout', 2200);
  const dom = await b.eval(`
    const q = (s) => document.querySelectorAll(s).length;
    const total = document.getElementById('bp-total');
    return {
      cards: q('#bp-card-number,#bp-card-expiry,#bp-card-cvc'),
      total: total ? total.textContent : null,
      amount: total ? total.dataset.amount : null,
      currency: total ? total.dataset.currency : null,
      cartObj: !!window.__BP_CART__,
      same: !!(total && window.__BP_CART__ && total.textContent === window.__BP_CART__.total_amount),
      errorEl: !!document.getElementById('bp-error'),
      errorVisible: document.getElementById('bp-error') ? getComputedStyle(document.getElementById('bp-error')).display !== 'none' : false,
      submitDisabled: document.getElementById('bp-submit') ? document.getElementById('bp-submit').disabled : null,
      inputListeners: true,
      overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      scrollW: document.documentElement.scrollWidth,
      innerW: window.innerWidth,
      base: !!document.querySelector('base'),
      lang: document.documentElement.lang,
      utm: !!sessionStorage.getItem('bp_utm'),
    };`);
  ok(dom.cards === 3, '浏览器里 3 个卡片字段存在', String(dom.cards));
  ok(dom.cartObj, 'window.__BP_CART__ 存在');
  ok(dom.same, '#bp-total 文本与 __BP_CART__.total_amount 一致', `${dom.total} vs ${dom.amount}`);
  ok(dom.errorEl && dom.errorVisible, '#bp-error 常驻且未隐藏');
  ok(dom.submitDisabled !== true, '#bp-submit 等待期间不禁用');
  ok(dom.overflow, '375 宽下无横向溢出', `scrollW=${dom.scrollW} innerW=${dom.innerW}`);
  ok(!dom.base, '浏览器里没有 <base>');
  ok(dom.lang === 'zh-HK', 'lang = zh-HK', dom.lang);

  // UTM 捕获
  await b.goto(BASE + '/checkout?utm_source=fb&adset_id=123456&fbclid=abc', 1600);
  const utm = await b.eval(`return JSON.parse(sessionStorage.getItem('bp_utm')||'{}');`);
  ok(utm.utm_source === 'fb' && utm.adset_id === '123456', 'UTM 落 sessionStorage（含 adset_id）', JSON.stringify(utm));

  // 首页可点、搜索可用、加购可用
  await b.goto(BASE + '/', 2000);
  const home = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const cards = document.querySelectorAll('.pns-card').length;
    const tiles = document.querySelectorAll('.pns-quick-item').length;
    const imgs = [...document.querySelectorAll('.pns-card-media img')].filter(i=>i.getAttribute('src')).length;
    return { cards, tiles, imgs };`);
  ok(home.cards >= 40, '首页商品卡渲染', String(home.cards));
  ok(home.tiles >= 12, '首页快速链接行（原站 QL 口径）', String(home.tiles));
  ok(home.imgs === home.cards, '商品卡全部有图', `${home.imgs}/${home.cards}`);

  const searchHit = await b.goto(BASE + '/search?q=' + encodeURIComponent('維他奶'), 2000).then(() =>
    b.eval(`
      const n = document.querySelectorAll('#pns-search-grid .pns-card').length;
      const head = (document.getElementById('pns-search-head')||{}).textContent || '';
      return { n, head: head.trim().slice(0, 60) };`)
  );
  ok(searchHit.n > 0, '搜索「維他奶」能搜出商品', JSON.stringify(searchHit));

  const addOk = await b.eval(`
    localStorage.removeItem('pns_cart'); document.cookie='pns_cart=; Max-Age=0; path=/';
    return 1;`);
  await b.goto(BASE + '/product?id=' + PID, 2000);
  await b.eval(`document.getElementById('pns-add').click(); return 1;`);
  const afterAdd = await b.eval(`
    const c = JSON.parse(localStorage.getItem('pns_cart')||'[]');
    return { n: c.length, qty: c[0] ? c[0].qty : 0, badge: (document.querySelector('[data-pns-cart-count]')||{}).textContent };`);
  ok(afterAdd.n === 1 && afterAdd.qty === 1, '商品页可加购', JSON.stringify(afterAdd));

  const qtyChange = await b.eval(`
    const plus = document.getElementById('pns-qty-plus'); if(!plus) return 'no-btn';
    plus.click(); document.getElementById('pns-add').click();
    const c = JSON.parse(localStorage.getItem('pns_cart')||'[]');
    return { qty: c[0] ? c[0].qty : 0 };`);
  ok(qtyChange.qty === 3, '数量可增加（1 + 加购 2 件 = 3）', JSON.stringify(qtyChange));

  // 注册 + 登录（lenient 直接成功）
  await b.goto(BASE + '/register', 1500);
  await b.eval(`
    const set=(id,v)=>{const el=document.getElementById(id); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));};
    set('pns-reg-name','陳大文'); set('pns-reg-email','taiman.'+Date.now()+'@example.com');
    set('pns-reg-phone','91234567'); set('pns-reg-password','abc123'); set('pns-reg-password2','abc123');
    document.getElementById('pns-reg-agree').checked = true;
    document.getElementById('pns-register-submit').click();
    return 'clicked';`);
  await new Promise((r) => setTimeout(r, 1800));
  await b.goto(BASE + '/account', 1800);
  const regOk = await b.eval(`
    const j = await fetch('/api/customer/me',{credentials:'same-origin'}).then(r=>r.json());
    const txt = (document.getElementById('pns-account-root')||{}).textContent || '';
    return { user: !!j.user, name: j.user && j.user.name, showsName: txt.includes('陳大文') };`);
  ok(regOk.user === true, '注册后写入会话（/api/customer/me 有 user）', JSON.stringify(regOk));
  ok(regOk.showsName, '会员中心显示注册姓名', JSON.stringify(regOk));

  await b.eval(`await fetch('/api/customer/logout',{method:'POST'}); return 1;`);
  await b.goto(BASE + '/login', 1500);
  await b.eval(`
    const set=(id,v)=>{const el=document.getElementById(id); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));};
    set('pns-login-email','old.user@example.com'); set('pns-login-password','whatever');
    document.getElementById('pns-login-submit').click();
    return 'clicked';`);
  await new Promise((r) => setTimeout(r, 1800));
  const loginOk = await b.eval(`
    const j = await fetch('/api/customer/me',{credentials:'same-origin'}).then(r=>r.json());
    return { ok: !!j.user, name: j.user && j.user.name, email: j.user && j.user.email };`);
  ok(loginOk.ok === true, '老用户任意账号密码直接登录成功（lenient）', JSON.stringify(loginOk));

  await b.close();

  /* ---------- 汇总 ---------- */
  console.log(`\n[verify] pass=${pass} fail=${fails.length}`);
  if (fails.length) {
    console.log('\n失败项：');
    fails.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));
    process.exitCode = 1;
  }
};

main().catch((e) => {
  console.error('[verify] 异常：', e.message);
  process.exit(1);
});
