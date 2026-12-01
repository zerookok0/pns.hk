import { openBrowser } from './browser.mjs';

const BASE = process.argv[2] || 'http://127.0.0.1:4200';
const b = await openBrowser({ width: 1440, height: 1200, noProxy: true });
await b.goto(BASE + '/', 3600);
try {
  await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const sec = document.querySelector('.pns-promo7');
    if (sec) window.scrollTo(0, sec.getBoundingClientRect().top + window.scrollY - 120);
    return 1;`);
} catch (e) {}
await new Promise((r) => setTimeout(r, 900));
await b.shot('preview/promo7.png');
await b.close();
console.log('shot ok');
