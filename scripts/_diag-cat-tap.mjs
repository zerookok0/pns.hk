import { openBrowser } from './browser.mjs';
import fs from 'node:fs';
const CATS = JSON.parse(fs.readFileSync('data/categories.json', 'utf8'));
const CAT = CATS.flatMap((c) => c.subs || []).sort((a, b) => b.count - a.count)[0].code;
const b = await openBrowser({ width: 390, height: 844 });
await b.goto('http://127.0.0.1:4182/c/' + CAT, 2600);
const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const out = [];
  for (const el of document.querySelectorAll('button, select, .pns-btn, .pns-card-add, .pns-chip, .pns-subchip, .pns-buybar button, #bp-submit')) {
    if (el.closest('.pns-hero-dots, .swiper, pns-promotion-messages')) continue;
    const h = Math.round(el.getBoundingClientRect().height);
    if (h > 0 && h < 40) out.push(h + 'px | ' + (el.className || el.tagName) + ' | ' + el.textContent.trim().slice(0, 18));
  }
  return [...new Set(out)].slice(0, 8);`);
console.log(r.join('\n') || 'none');
await b.close();
