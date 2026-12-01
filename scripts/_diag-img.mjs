import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 1440, height: 1200 });
await b.goto('http://127.0.0.1:4182/', 4000);
const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const imgs = [...document.querySelectorAll('.pns-promo7 .pns-card img')].slice(0, 3);
  return imgs.map(i => ({
    outer: i.outerHTML.slice(0, 220),
    src: i.getAttribute('src'),
    current: i.currentSrc,
    nat: i.naturalWidth,
    complete: i.complete,
    display: getComputedStyle(i).display,
    w: Math.round(i.getBoundingClientRect().width),
  }));`);
console.log(JSON.stringify(r, null, 1));
await b.close();
