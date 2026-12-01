import { openBrowser } from './browser.mjs';

const BASE = process.argv[2] || 'http://127.0.0.1:4200';

const b = await openBrowser({ width: 1440, height: 1400, noProxy: true });
await b.goto(BASE + '/', 4200);

const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const box = document.getElementById('pns-hero-terms');
  const slides = [...document.querySelectorAll('.pns-slide-link img')];
  return {
    barExists: !!box,
    barText: box ? box.innerText : null,
    barDisplay: box ? getComputedStyle(box).display : null,
    heroH: Math.round((document.querySelector('.pns-hero')||{getBoundingClientRect:()=>({height:0})}).getBoundingClientRect().height),
    firstImg: slides[0] ? slides[0].getAttribute('src') : null,
    imgNatural: slides[0] ? slides[0].naturalWidth + 'x' + slides[0].naturalHeight : null,
  };`);
console.log(JSON.stringify(r, null, 1));

/* 切到第 2 张，看条款是否跟着变 */
const r2 = await b.eval(`
  const next = document.getElementById('pns-hero-next');
  if (next) next.click();
  await new Promise(r => setTimeout(r, 900));
  const box = document.getElementById('pns-hero-terms');
  return box ? box.innerText.slice(0, 120) : null;`);
console.log('\n切到第 2 张后:', r2);

await b.shot('preview/hero-terms.png');
await b.close();
