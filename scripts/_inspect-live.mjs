import { openBrowser } from './browser.mjs';

const URL = process.argv[2] || 'https://kmarket.lat/product?id=113998';
const isLocal = /127\.0\.0\.1|localhost/.test(URL);
const b = await openBrowser({ width: 1440, height: 1400, noProxy: isLocal });
await b.goto(URL, 6000);
try {
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove()); return 1;`);
} catch (e) {}

const r = await b.eval(`
  const imgs = [...document.images].map(i => ({
    src: (i.currentSrc || i.getAttribute('src') || '').slice(0, 130),
    nat: i.naturalWidth + 'x' + i.naturalHeight,
    where: (i.closest('.pns-pdp-main') ? 'pdp-main'
          : i.closest('.pns-pdp-thumbs') ? 'pdp-thumb'
          : i.closest('.pns-hero') ? 'hero'
          : i.closest('.pns-card') ? 'card'
          : i.closest('#cx-header') ? 'header'
          : i.closest('.pns-promo7') ? 'promo7'
          : i.closest('footer') || i.closest('#pns-footer') ? 'footer'
          : 'other'),
  }));
  const txt = document.body.innerText || '';
  const dates = [...new Set(txt.match(/\\d{1,2}\\s*月\\s*\\d{1,2}\\s*日|\\d{1,2}[./]\\d{1,2}[./]\\d{2,4}|\\d{4}-\\d{2}-\\d{2}/g) || [])];
  const gift = document.querySelector('.pns-gift-bar');
  return {
    title: document.title,
    imgCount: imgs.length,
    imgs: imgs.slice(0, 24),
    datesInText: dates,
    giftBar: gift ? gift.innerText.replace(/\\n+/g, ' | ') : null,
  };`);

console.log('URL:', URL);
console.log('title:', r.title);
console.log('dates in text:', JSON.stringify(r.datesInText));
console.log('gift bar:', r.giftBar);
console.log('\nimages:');
for (const i of r.imgs) console.log('  [' + i.where.padEnd(9) + ']', i.nat.padEnd(10), i.src);

await b.shot('preview/_live-pdp.png', { full: true });
await b.close();
