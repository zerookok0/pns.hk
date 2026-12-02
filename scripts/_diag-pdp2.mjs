import { openBrowser } from './browser.mjs';
const BASE = process.argv[2] || 'http://127.0.0.1:4201';
const b = await openBrowser({ width: 1440, height: 1000, noProxy: true });
const e0 = b.eventCount;
await b.goto(BASE + '/product?id=391875', 3500);
const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  return {
    title: document.title,
    url: location.href,
    root: !!document.getElementById('pns-pdp-root'),
    empty: !!document.querySelector('.pns-empty'),
    tabs: [...document.querySelectorAll('.pns-tabs button')].map(x=>x.textContent.trim()),
    h1: (document.querySelector('.pns-pdp-info h1')||{}).textContent || null,
  };`);
console.log(JSON.stringify(r, null, 1));
const errs = b.eventsSince(e0).filter((x) => x.method === 'Runtime.exceptionThrown')
  .map((x) => (x.params.exceptionDetails.text || '') + ' @' + ((x.params.exceptionDetails.url || '').split('/').pop()) + ':' + x.params.exceptionDetails.lineNumber);
console.log('exceptions:', errs.slice(0, 3));
await b.close();
