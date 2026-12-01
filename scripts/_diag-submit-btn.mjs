import { openBrowser } from './browser.mjs';
import { PID, PNAME, PPRICE, PLIST } from './_sample.mjs';

const b = await openBrowser({ width: 1440, height: 1000 });
await b.goto('http://127.0.0.1:4182/', 1500);
await b.eval(`
  const item = { i: ${JSON.stringify(PID)}, n: ${JSON.stringify(PPRICE)}, q: 2, p: ${PPRICE}, l: ${PLIST} };
  const json = JSON.stringify([item]);
  document.cookie = 'pns_cart=' + encodeURIComponent(json) + '; path=/';
  try { localStorage.setItem('pns_cart', json); } catch (e) {}
  return 1;`);
await b.goto('http://127.0.0.1:4182/checkout', 3500);

const r = await b.eval(`
  const btn = document.getElementById('bp-submit');
  const total = document.getElementById('bp-total');
  const pay = document.querySelector('.pns-pay-total, .pns-checkout-submit');
  return {
    btnHTML: btn ? btn.outerHTML.slice(0, 300) : null,
    btnText: btn ? btn.innerText.trim() : null,
    totalHTML: total ? total.outerHTML.slice(0, 160) : null,
    anyZero: [...document.querySelectorAll('body *')].filter(el => el.children.length === 0 && /0\\.00|HK\\$0/.test(el.textContent || '')).map(el => (el.id || el.className || el.tagName) + ' :: ' + el.textContent.trim().slice(0, 40)).slice(0, 8),
  };`);
console.log(JSON.stringify(r, null, 1));
await b.close();
