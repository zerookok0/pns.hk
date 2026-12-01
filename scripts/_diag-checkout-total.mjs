import { openBrowser } from './browser.mjs';
import { PID, PNAME, PPRICE, PLIST } from './_sample.mjs';

const b = await openBrowser({ width: 1440, height: 1000 });

/* 先写一份购物车，再进结账页 */
await b.goto('http://127.0.0.1:4182/', 1500);
await b.eval(`
  const item = { i: ${JSON.stringify(PID)}, n: ${JSON.stringify(PNAME)}, q: 2, p: ${PPRICE}, l: ${PLIST} };
  const json = JSON.stringify([item]);
  document.cookie = 'pns_cart=' + encodeURIComponent(json) + '; path=/';
  try { localStorage.setItem('pns_cart', json); } catch (e) {}
  return 1;`);

const errs0 = b.eventCount;
await b.goto('http://127.0.0.1:4182/checkout', 3000);

const r = await b.eval(`
  const g = (id) => { const el = document.getElementById(id); return el ? { text: el.textContent.trim(), amount: el.dataset ? el.dataset.amount : null } : null; };
  return {
    bpTotal: g('bp-total'),
    checkoutTotal: g('pns-checkout-total'),
    checkoutSub: g('pns-checkout-sub'),
    lines: (document.getElementById('pns-checkout-lines') || {}).innerText || null,
    bpCart: window.__BP_CART__ ? { total: window.__BP_CART__.total, items: (window.__BP_CART__.items || []).length } : null,
    cartCookie: (document.cookie.match(/pns_cart=([^;]*)/) || [])[1] ? 'present' : 'missing',
  };`);
console.log(JSON.stringify(r, null, 1));
console.log('console errors:', b.consoleErrors(errs0).slice(0, 5));
await b.close();
