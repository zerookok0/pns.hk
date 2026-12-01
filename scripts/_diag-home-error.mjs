import { openBrowser } from './browser.mjs';
const BASE = process.argv[2] || 'http://127.0.0.1:4200';
const b = await openBrowser({ width: 1440, height: 1200, noProxy: true });
const e0 = b.eventCount;
await b.goto(BASE + '/', 4500);
const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  return {
    hasRoot: !!document.getElementById('pns-home'),
    children: document.getElementById('pns-home') ? document.getElementById('pns-home').children.length : -1,
    promo7: !!document.querySelector('.pns-promo7'),
    cards: document.querySelectorAll('.pns-card').length,
    promoApi: typeof (window.PNS && window.PNS.soldText),
    heroTerms: !!document.getElementById('pns-hero-terms'),
    html: document.getElementById('pns-home') ? document.getElementById('pns-home').innerHTML.slice(0, 200) : null,
  };`);
console.log(JSON.stringify(r, null, 1));
const errs = b.eventsSince(e0).filter((x) => x.method === 'Runtime.exceptionThrown').map((x) => JSON.stringify(x.params.exceptionDetails).slice(0, 400));
console.log('exceptions:', errs.slice(0, 3));
await b.close();
