import { openBrowser } from './browser.mjs';
import fs from 'node:fs';

const b = await openBrowser({ width: 1440, height: 1000 });
const targets = ['https://www.pns.hk/zh-hk/'];
for (const url of targets) {
  try {
    await b.goto(url, 6000);
    const info = await b.eval(`return { title: document.title, w: innerWidth, body: document.body ? document.body.innerText.slice(0,120) : 'no body', imgs: document.images.length };`);
    console.log(url, JSON.stringify(info));
    await b.shot('raw/pns/assets/_live-home.png');
  } catch (e) {
    console.log(url, 'ERR', String(e.message).slice(0, 120));
  }
}
console.log('errors', b.consoleErrors(0).slice(0, 3));
await b.close();
