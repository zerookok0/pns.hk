import { openBrowser } from './browser.mjs';
import { PID } from './_sample.mjs';

const b = await openBrowser({ width: 1440, height: 1000 });

const read = () =>
  b.eval(`
    const g = (id) => { const el = document.getElementById(id); return el ? { t: el.textContent.trim(), a: el.dataset ? el.dataset.amount : null } : null; };
    return {
      path: location.pathname,
      bpTotal: g('bp-total'),
      total: g('pns-checkout-total'),
      sub: g('pns-checkout-sub'),
      bpCart: window.__BP_CART__ ? { total: window.__BP_CART__.total, items: (window.__BP_CART__.items||[]).length } : null,
      ls: (function(){ try { return (JSON.parse(localStorage.getItem('pns_cart')||'[]')||[]).length; } catch(e){ return 'err'; } })(),
      ck: (document.cookie.match(/pns_cart=([^;]*)/) || [])[1] || 'none',
    };`);

/* 1) 清空 */
await b.goto('http://127.0.0.1:4182/', 1500);
await b.eval(`localStorage.removeItem('pns_cart'); document.cookie='pns_cart=; Max-Age=0; path=/'; return 1;`);

/* 2) 商品页加购（真实点击，走 PNS.addToCart） */
await b.goto('http://127.0.0.1:4182/product?id=' + PID, 2600);
const add = await b.eval(`
  const btn = document.getElementById('pns-add');
  if (!btn) return 'no-btn';
  btn.click();
  await new Promise(r=>setTimeout(r,500));
  return { ls: (JSON.parse(localStorage.getItem('pns_cart')||'[]')||[]).length, ck: (document.cookie.match(/pns_cart=([^;]*)/)||[])[1] || 'none' };`);
console.log('加购后:', JSON.stringify(add));

/* 3) 购物车页 */
await b.goto('http://127.0.0.1:4182/cart', 2400);
const cart = await b.eval(`
  const rows = document.querySelectorAll('.pns-cart-item').length;
  return { rows, total: (document.querySelector('.pns-cart-total, #pns-cart-total')||{}).textContent || null };`);
console.log('购物车:', JSON.stringify(cart));
console.log('cookie 长度:', (await read()).ck.length);

/* 4) 进结账页 */
await b.goto('http://127.0.0.1:4182/checkout', 3200);
console.log('结账页:', JSON.stringify(await read(), null, 1));
console.log('errors:', b.consoleErrors(0).slice(0, 5));
await b.close();
