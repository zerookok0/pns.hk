#!/usr/bin/env node
/**
 * 截图：preview/*.png（先 npm run build && node scripts/serve.mjs 4180）
 *   node scripts/shots.mjs [baseUrl]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './browser.mjs';
import { PID, PNAME, PPRICE, PLIST } from './_sample.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'preview');
const BASE = process.argv[2] || 'http://127.0.0.1:4180';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const main = async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await openBrowser({ width: 1440, height: 980 });

  /* ---------- 桌面 ---------- */
  await b.viewport(1440, 980, false);
  await b.goto(`${BASE}/`, 2200);
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(el=>el.remove()); return 1;`);
  await b.shot(path.join(OUT, 'home.png'));

  // 进场弹窗
  await b.eval(`
    try { localStorage.removeItem('pns_promo_closed'); sessionStorage.removeItem('pns_promo_start'); } catch(e){}
    if (window.PNS && PNS.layout) PNS.layout.openPromo();
    return 1;`);
  await sleep(900);
  await b.shot(path.join(OUT, 'home-popup.png'));
  await b.eval(`localStorage.setItem('pns_promo_closed', String(Date.now())); return 1;`);
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(el=>el.remove()); return 1;`);

  await b.goto(`${BASE}/c/04010000`, 1600);
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(el=>el.remove()); return 1;`);
  await b.shot(path.join(OUT, 'category.png'));

  await b.goto(`${BASE}/product?id=${PID}`, 1800);
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(el=>el.remove()); return 1;`);
  await b.shot(path.join(OUT, 'product.png'));

  // 购物车（先塞两件货；JSON 在 Node 侧拼好再注入页面，避免嵌套模板）
  const cartCompact = JSON.stringify([{ i: PID, n: PNAME, q: 2, p: PPRICE, l: PLIST }]);
  const cartFull = JSON.stringify([
    { id: PID, name: PNAME, qty: 2, price: PPRICE, list: PLIST, image: '/img/' + PID + '.jpg' },
  ]);
  await b.eval(`
    try { localStorage.setItem('pns_cart', ${JSON.stringify(cartFull)}); } catch(e) {}
    document.cookie = 'pns_cart=' + encodeURIComponent(${JSON.stringify(cartCompact)}) + '; path=/';
    return 1;`);
  await b.goto(`${BASE}/cart`, 1500);
  await b.shot(path.join(OUT, 'cart.png'));

  await b.goto(`${BASE}/checkout`, 1800);
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(el=>el.remove()); return 1;`);
  await b.shot(path.join(OUT, 'checkout.png'));

  await b.goto(`${BASE}/order/PNS-20261124-A1B2`, 1500);
  await b.shot(path.join(OUT, 'order.png'));

  await b.goto(`${BASE}/login`, 1300);
  await b.shot(path.join(OUT, 'login.png'));

  await b.goto(`${BASE}/register`, 1300);
  await b.shot(path.join(OUT, 'register.png'));

  // 会员中心（先模拟登录）
  await b.eval(`
    const u={id:'PNSDEMO01',name:'陳大文',email:'taiman@example.com',phone:'9123 4567',membership:'PNS 會員',joinedAt:'2026-01-08T00:00:00.000Z',district:'東區',address:'太古城高山台 5 座'};
    document.cookie='pns_user=' + encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(u))))) + '; path=/';
    localStorage.setItem('pns_orders', ${JSON.stringify(
      JSON.stringify([
        { order_number: 'PNS-20261124-A1B2', at: Date.now() - 86400000, total: 7300, items: [{ id: PID, name: PNAME, qty: 2, price: PPRICE }] },
      ])
    )});
    return 1;`);
  await b.goto(`${BASE}/account`, 1500);
  await b.shot(path.join(OUT, 'account.png'));

  await b.goto(`${BASE}/search?q=${encodeURIComponent('維他奶')}`, 1600);
  await b.shot(path.join(OUT, 'search.png'));

  await b.goto(`${BASE}/catalog`, 1800);
  await b.shot(path.join(OUT, 'catalog.png'));

  /* ---------- 移动端 ---------- */
  await b.viewport(390, 844, false);
  await b.goto(`${BASE}/`, 2200);
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(el=>el.remove()); return 1;`);
  await b.shot(path.join(OUT, 'mobile-home.png'));

  await b.eval(`
    try { localStorage.removeItem('pns_promo_closed'); sessionStorage.removeItem('pns_promo_start'); } catch(e){}
    if (window.PNS && PNS.layout) PNS.layout.openPromo();
    return 1;`);
  await sleep(900);
  await b.shot(path.join(OUT, 'mobile-popup.png'));
  await b.eval(`localStorage.setItem('pns_promo_closed', String(Date.now())); return 1;`);
  const popupFit = await b.eval(`
    const card=document.querySelector('.pns-promo');
    if(!card) return {ok:false,why:'no-card'};
    const r=card.getBoundingClientRect();
    const cta=document.querySelector('.pns-promo-cta');
    const cr=cta?cta.getBoundingClientRect():null;
    return {
      ok: r.width <= innerWidth && r.height <= innerHeight + 1 && cr && cr.bottom <= innerHeight,
      rect:[Math.round(r.width),Math.round(r.height)],
      viewport:[innerWidth,innerHeight],
      ctaBottom: cr?Math.round(cr.bottom):null,
      clock: document.querySelector('.pns-clock') ? document.querySelector('.pns-clock').textContent : null,
    };`);
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(el=>el.remove()); return 1;`);

  await b.goto(`${BASE}/c/04010000`, 1600);
  await b.shot(path.join(OUT, 'mobile-category.png'));

  await b.goto(`${BASE}/product?id=${PID}`, 1800);
  await b.shot(path.join(OUT, 'mobile-product.png'));

  await b.goto(`${BASE}/checkout`, 1800);
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(el=>el.remove()); return 1;`);
  await b.shot(path.join(OUT, 'mobile-checkout.png'));
  const overflow = await b.eval(
    `return { scrollW: document.documentElement.scrollWidth, innerW: innerWidth, ok: document.documentElement.scrollWidth <= innerWidth + 1 };`
  );

  console.log('[shots] 完成');
  console.log('[shots] 移动端弹窗自检', JSON.stringify(popupFit));
  console.log('[shots] 移动端结账页横向溢出检查', JSON.stringify(overflow));

  await b.close();
};

main().catch((e) => {
  console.error('[shots]', e.message);
  process.exit(1);
});
