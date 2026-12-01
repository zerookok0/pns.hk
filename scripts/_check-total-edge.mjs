import { openBrowser } from './browser.mjs';
import fs from 'node:fs';

const cat = JSON.parse(fs.readFileSync('data/catalog.json', 'utf8'));
const sample = cat.products.filter((p) => p.price > 0).slice(0, 5);

const b = await openBrowser({ width: 1440, height: 1000 });

const check = async (label, items, viewport) => {
  if (viewport) await b.viewport(viewport[0], viewport[1], false);
  await b.goto('http://127.0.0.1:4182/', 1400);
  await b.eval(`
    const items = ${JSON.stringify(items)};
    if (!items.length) {
      localStorage.removeItem('pns_cart');
      document.cookie = 'pns_cart=; Max-Age=0; path=/';
    } else {
      localStorage.setItem('pns_cart', JSON.stringify(items));
      document.cookie = 'pns_cart=' + encodeURIComponent(JSON.stringify(items.map(it => ({ i: it.id, n: it.name, q: it.qty, p: it.price, l: it.list })))) + '; path=/';
    }
    return 1;`);
  await b.goto('http://127.0.0.1:4182/checkout', 3000);
  const r = await b.eval(`
    const num = (x) => ((String(x).match(/[\\d,]+\\.\\d{2}/) || [''])[0]);
    const t = document.getElementById('bp-total');
    const btn = document.getElementById('bp-submit');
    const c = window.__BP_CART__;
    return {
      totalText: t && t.textContent, amount: t && t.dataset.amount,
      btnText: (btn && btn.textContent || '').trim(),
      same: num(t && t.textContent) === num(btn && btn.textContent),
      cart: c && c.total, items: c && c.items.length,
      lines: document.querySelectorAll('.pns-order-line').length,
    };`);
  const okFlag = items.length === 0 ? r.amount === '0' || r.amount === null || r.amount === '' : r.same && Number(r.amount) > 0;
  console.log(label.padEnd(22), okFlag ? '✓' : '✗', JSON.stringify(r));
  return okFlag;
};

let pass = 0;
pass += (await check('5 件不同商品', sample.map((p) => ({ id: p.id, name: p.name, qty: 2, price: p.price, list: p.list })), null)) ? 1 : 0;
pass += (await check('单件高单价', [{ id: sample[0].id, name: sample[0].name, qty: 1, price: sample[0].price, list: sample[0].list }], null)) ? 1 : 0;
pass += (await check('空车', [], null)) ? 1 : 0;
pass += (await check('手机 390', sample.slice(0, 2).map((p) => ({ id: p.id, name: p.name, qty: 1, price: p.price, list: p.list })), [390, 844])) ? 1 : 0;

console.log(`\n[边界] ${pass}/4 通过`);
await b.close();
