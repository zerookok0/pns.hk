import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 1440, height: 1100 });
await b.goto('${BASE}/', 5000);
try {
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove()); return 1;`);
} catch (e) {}
await b.shot('preview/_shell3.png');
await b.shot('preview/_shell3-full.png', { full: true });
await b.close();
console.log('done');
