import { openBrowser } from './browser.mjs';
const BASE = process.argv[2] || 'http://127.0.0.1:4201';
const b = await openBrowser({ width: 1440, height: 1000, noProxy: true });
for (const id of ['381651', '154127', '113998']) {
  await b.goto(BASE + '/product?id=' + id, 3000);
  const r = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const now = (document.querySelector('.pns-pdp-price .now')||{}).textContent || '';
    const was = (document.querySelector('.pns-pdp-price .was')||{}).textContent || '';
    const badges = [...document.querySelectorAll('.pns-pdp-badges span')].map(x=>x.textContent.trim());
    const gift = document.querySelector('.pns-gift-bar');
    return { title: document.title.slice(0, 24), now, was, badges, gift: gift ? 'Y' : '-' };`);
  console.log(id, JSON.stringify(r));
}
await b.close();
