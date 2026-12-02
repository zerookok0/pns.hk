import { openBrowser } from './browser.mjs';
const BASE = process.argv[2] || 'http://127.0.0.1:4201';
const b = await openBrowser({ width: 1440, height: 1000, noProxy: true });
const e0 = b.eventCount;
await b.goto(BASE + '/product?id=113998', 3500);
const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const root = document.getElementById('pns-pdp-root');
  return {
    title: document.title,
    rootHTML: root ? root.innerHTML.slice(0, 260) : null,
    empty: !!document.querySelector('.pns-empty'),
    pns: typeof window.PNS,
    qs: (window.PNS && window.PNS.qs) ? window.PNS.qs('id') : null,
  };`);
console.log(JSON.stringify(r, null, 1));
const errs = b.eventsSince(e0).filter((x) => x.method === 'Runtime.exceptionThrown');
console.log('exceptions:', errs.slice(0, 2).map((x) => (x.params.exceptionDetails.text || '') + ' @' + ((x.params.exceptionDetails.url || '').split('/').pop()) + ':' + x.params.exceptionDetails.lineNumber));
const warns = b.eventsSince(e0).filter((x) => x.method === 'Log.entryAdded').map((x) => x.params.entry.text).slice(0, 5);
console.log('logs:', warns);
await b.close();
