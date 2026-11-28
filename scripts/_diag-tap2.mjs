import { openBrowser } from './browser.mjs';
import fs from 'node:fs';
const CATS = JSON.parse(fs.readFileSync('data/categories.json', 'utf8'));
const CAT = CATS.flatMap((c) => c.subs || []).sort((a, b) => b.count - a.count)[0].code;

const b = await openBrowser({ width: 360, height: 800 });
for (const url of ['/c/' + CAT, '/product?id=157732', '/cart', '/checkout', '/search?q=a']) {
  await b.goto('http://127.0.0.1:4182' + url, 2600);
  const r = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const out = [];
    for (const el of document.querySelectorAll('button, select, .pns-chip, .pns-subchip')) {
      if (el.closest('.pns-hero-dots, .swiper, pns-promotion-messages')) continue;
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0 && h < 40) out.push(h + 'px ' + el.className + ' :: ' + el.outerHTML.slice(0, 70).replace(/\\s+/g,' '));
    }
    return [...new Set(out)].slice(0, 5);`);
  console.log('\n==' + url);
  console.log(r.join('\n') || 'ok');
}
await b.close();
