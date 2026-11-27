import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 1440, height: 1000 });
await b.goto('http://127.0.0.1:4182/', 3800);
const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const cards = [...document.querySelectorAll('.pns-card')].slice(0, 3);
  return {
    cards: document.querySelectorAll('.pns-card').length,
    ash: document.querySelectorAll('.pns-card .btn-ash').length,
    detail: document.querySelectorAll('.pns-card .btn-secondary-sm').length,
    sample: cards.map(c => {
      const btn = c.querySelector('.btn-ash');
      const cs = btn ? getComputedStyle(btn) : null;
      return {
        name: (c.querySelector('.preview-name')||{}).textContent,
        price: (c.querySelector('.currentPrice')||{}).textContent,
        btn: btn ? btn.textContent.trim() : null,
        visible: cs ? (cs.display + '/' + cs.opacity + '/' + Math.round(btn.getBoundingClientRect().height)) : null,
      };
    }),
  };`);
console.log(JSON.stringify(r, null, 1));
await b.close();
