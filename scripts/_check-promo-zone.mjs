import { openBrowser } from './browser.mjs';
const BASE = process.argv[2] || 'http://127.0.0.1:4200';
const b = await openBrowser({ width: 1440, height: 1600, noProxy: /127\.0\.0\.1/.test(BASE) });
await b.goto(BASE + '/', 4500);

const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const sec = document.querySelector('.pns-promo7');
  if (sec) window.scrollTo(0, sec.getBoundingClientRect().top + window.scrollY - 100);
  await new Promise(r => setTimeout(r, 1200));
  const cards = [...document.querySelectorAll('.pns-promo7 .pns-card')];
  return {
    count: cards.length,
    head: sec ? sec.querySelector('h2').innerText + ' | ' + sec.querySelector('.sub').innerText : null,
    sample: cards.slice(0, 8).map(c => ({
      name: (c.querySelector('.preview-name')||{}).textContent,
      price: (c.querySelector('.currentPrice')||{}).textContent,
      list: (c.querySelector('.originalPrice')||{}).textContent,
      social: (c.querySelector('.preview-social')||{}).textContent,
      badge: (c.querySelector('.pns-badge')||{}).textContent,
      img: ((c.querySelector('img')||{}).currentSrc || '').split('/').pop().slice(0, 40),
    })),
    noImage: cards.filter(c => { const i = c.querySelector('img'); return !i || i.naturalWidth === 0; }).length,
  };`);
console.log(JSON.stringify(r, null, 1));
await b.shot('preview/promo-zone-full.png', { full: true });
await b.shot('preview/promo-zone.png');
await b.close();
