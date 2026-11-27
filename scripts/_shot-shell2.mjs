import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 1440, height: 1000 });
await b.goto('http://127.0.0.1:4182/?v=' + Date.now(), 3500);
const info = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const hero = document.querySelector('.pns-hero');
  const img = document.querySelector('.pns-slide-link img');
  return {
    slides: document.querySelectorAll('.pns-slide').length,
    links: document.querySelectorAll('.pns-slide-link').length,
    firstImg: img ? img.getAttribute('src') : null,
    heroHTML: hero ? hero.innerHTML.slice(0, 180) : null,
    heroH: hero ? Math.round(hero.getBoundingClientRect().height) : null,
  };`);
console.log(JSON.stringify(info, null, 1));
await b.shot('preview/_shell-home2.png');
await b.close();
