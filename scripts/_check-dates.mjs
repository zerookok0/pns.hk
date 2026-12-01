import { openBrowser } from './browser.mjs';

const BASE = process.argv[2] || 'http://127.0.0.1:4200';

const b = await openBrowser({ width: 1440, height: 1200, noProxy: true });
await b.goto(BASE + '/', 4000);

const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const txt = document.body.innerText || '';
  const dates = txt.match(/\\d{1,2}\\/\\d{1,2}\\/\\d{4}|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}\\s*月\\s*\\d{1,2}\\s*日|\\d{1,2}\\/\\d{1,2}/g) || [];
  const terms = document.querySelector('.pns-promo-terms');
  const tips = [...document.querySelectorAll('.preview-gift-tip')];
  return {
    datesInText: [...new Set(dates)],
    termsText: terms ? terms.innerText.replace(/\\n+/g, ' | ') : null,
    giftTips: tips.map(t => t.innerText.replace(/\\n+/g, ' ')),
    heroImgs: [...document.querySelectorAll('.pns-slide-link img')].map(i => i.getAttribute('src')),
  };`);

console.log(JSON.stringify(r, null, 1));
await b.close();
