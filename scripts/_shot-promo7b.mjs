import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 1440, height: 1200 });
await b.goto('http://127.0.0.1:4182/', 3600);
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
