import { openBrowser } from './browser.mjs';
import { PID } from './_sample.mjs';

const b = await openBrowser({ width: 1440, height: 1100 });
const shots = [
  ['preview/_pdp.png', '/product?id=' + PID],
  ['preview/_checkout.png', '/checkout'],
  ['preview/_stores.png', '/stores'],
  ['preview/_terms.png', '/terms-and-conditions'],
];
for (const [file, url] of shots) {
  await b.goto('http://127.0.0.1:4182' + url, 2200);
  try {
    await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove()); return 1;`);
  } catch (e) {}
  await b.shot(file);
  const info = await b.eval(`
    const t = document.body.innerText || '';
    return {
      len: t.length,
      has399: /399/.test(t),
      hasShip: /運費/.test(t),
      hasPayme: /PayMe|Alipay/i.test(t),
      hasDaily: /當日達|當日送達/.test(t),
      stores: document.querySelectorAll('.pns-store').length,
    };`);
  console.log(url.padEnd(30), JSON.stringify(info));
}
await b.close();
