import { openBrowser } from './browser.mjs';
import fs from 'node:fs';

const BASE = process.argv[2] || 'https://kmarket.lat';
const N = Number(process.argv[3]) || 12;

const cat = JSON.parse(fs.readFileSync('data/catalog.json', 'utf8'));
const home = JSON.parse(fs.readFileSync('data/home.json', 'utf8'));

/* 抽样：引流款 + 各类目各取 1 + 总榜靠前 */
const ids = new Set();
for (const p of (home.promo7 || []).slice(0, 3)) ids.add(String(p.id));
const byCat = new Map();
for (const p of cat.products) {
  if (!byCat.has(p.cat)) byCat.set(p.cat, p);
}
for (const p of [...byCat.values()].slice(0, N - 3)) ids.add(String(p.id));

const list = [...ids];
console.log('抽样', list.length, '个商品 @', BASE);

const b = await openBrowser({ width: 1200, height: 900, noProxy: /127\.0\.0\.1/.test(BASE) });
let hang = 0;
for (const id of list) {
  const e0 = b.eventCount;
  await b.goto(BASE + '/product?id=' + id, 3200);
  const r = await b.eval(`
    const root = document.getElementById('pns-pdp-root');
    const html = root ? root.innerHTML : '';
    return {
      state: /載入貨品中/.test(html) ? 'LOADING' : /已下架/.test(html) ? '下架' : html.includes('pns-pdp') ? 'OK' : '?',
      title: document.title.slice(0, 20),
    };`);
  const errs = b.eventsSince(e0).filter((x) => x.method === 'Runtime.exceptionThrown').length;
  const bad = b.eventsSince(e0)
    .filter((x) => x.method === 'Network.responseReceived')
    .map((x) => x.params.response.status + ' ' + x.params.response.url)
    .filter((u) => /cat\/|lookup|reviews-real/.test(u) && !/ 200 /.test(u));
  if (r.state === 'LOADING') hang++;
  console.log(' ', id.padEnd(8), r.state.padEnd(8), r.title.padEnd(22), 'err=' + errs, bad.length ? '| 异常请求: ' + bad.slice(0, 2).join(' , ') : '');
}
console.log('\n卡在加载中:', hang, '/', list.length);
await b.close();
