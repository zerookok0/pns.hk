import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 1440, height: 1100 });
await b.goto('http://127.0.0.1:4182/product?id=154127', 3200);
const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const bar = document.querySelector('.pns-gift-bar');
  const img = document.querySelector('.pns-pdp-main img');
  return {
    gift: bar ? bar.innerText.replace(/\\n+/g, ' | ') : null,
    imgSrc: img ? img.getAttribute('src') : null,
    imgLoaded: img ? img.naturalWidth : 0,
    price: (document.querySelector('.pns-pdp-price .now') || {}).textContent,
    was: (document.querySelector('.pns-pdp-price .was') || {}).textContent,
  };`);
console.log(JSON.stringify(r, null, 1));
await b.shot('preview/pdp-gift.png');
await b.close();
