import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 360, height: 800 });
await b.goto('http://127.0.0.1:4182/', 3000);
const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const out = [];
  for (const el of document.querySelectorAll('button, select, .pns-btn, .pns-card-add, #pns-add, #pns-buy, #bp-submit, .pns-buybar button, .pns-chip, .pns-subchip')) {
    if (el.closest('.pns-hero-dots')) continue;
    if (el.closest('.swiper, pns-promotion-messages')) continue;
    const h = Math.round(el.getBoundingClientRect().height);
    if (h > 0 && h < 40) out.push(h + 'px | ' + el.outerHTML.slice(0, 100).replace(/\\s+/g, ' '));
  }
  return [...new Set(out)].slice(0, 10);`);
console.log(r.join('\n') || 'none');
await b.close();
