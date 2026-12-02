import { openBrowser } from './browser.mjs';
const BASE = process.argv[2] || 'http://127.0.0.1:4201';
const b = await openBrowser({ width: 1440, height: 1400, noProxy: /127\.0\.0\.1/.test(BASE) });
await b.goto(BASE + '/', 4500);

const read = () =>
  b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const grid = document.getElementById('pns-promo7-grid');
    const btn = document.getElementById('pns-promo7-toggle');
    const all = [...document.querySelectorAll('.pns-promo7 .pns-card')];
    const vis = all.filter(c => c.offsetParent !== null);
    return {
      total: all.length,
      visible: vis.length,
      collapsed: grid ? grid.classList.contains('pns-promo7-collapsed') : null,
      btn: btn ? btn.textContent.trim() : null,
      expanded: btn ? btn.getAttribute('aria-expanded') : null,
      forbidden: ['113998','349187','154127','381651'].filter(id => all.some(c => c.dataset.id === id)),
    };`);

console.log('初始:', JSON.stringify(await read()));
await b.eval(`document.getElementById('pns-promo7-toggle').click(); await new Promise(r=>setTimeout(r,500)); return 1;`);
console.log('展开后:', JSON.stringify(await read()));
await b.shot('preview/promo-collapsed.png');
await b.close();
