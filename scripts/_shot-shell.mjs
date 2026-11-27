import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 1440, height: 1000 });
await b.goto('http://127.0.0.1:4182/', 3500);
await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove()); return 1;`);
const info = await b.eval(`
  return {
    h: document.documentElement.scrollHeight,
    hasHeader: !!document.querySelector('#cx-header'),
    navLinks: document.querySelectorAll('.pns-navigation-bar-container a').length,
    logo: (document.querySelector('#cx-header img[alt]') || {}).src || null,
    cartBtn: !!document.querySelector('#pns-src-cart'),
    searchInput: !!document.querySelector('#pns-search-input'),
  };`);
console.log(JSON.stringify(info, null, 1));
await b.shot('preview/_shell-home.png');
await b.close();
