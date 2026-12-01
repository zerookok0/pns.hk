import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 1440, height: 1400 });
await b.goto('http://127.0.0.1:4182/', 3600);
const info = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const sec = document.querySelector('.pns-promo7');
  if (sec) sec.scrollIntoView({ block: 'start' });
  await new Promise(r => setTimeout(r, 600));
  const cards = [...document.querySelectorAll('.pns-promo7 .pns-card')];
  return {
    count: cards.length,
    sample: cards.slice(0, 4).map(c => ({
      name: (c.querySelector('.preview-name') || {}).textContent,
      price: (c.querySelector('.currentPrice') || {}).textContent,
      list: (c.querySelector('.originalPrice') || {}).textContent,
      img: (c.querySelector('img') || {}).src,
      badge: (c.querySelector('.pns-badge') || {}).textContent,
    })),
  };`);
console.log(JSON.stringify(info, null, 1));
await b.shot('preview/_promo7.png');
await b.close();
