/**
 * 探针：经由本地代理（默认 127.0.0.1:7890）用真浏览器打开 pns.hk，取标题 / 关键 DOM / 截图。
 *   node scripts/probe-pns.mjs [url] [outPng]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL_ = process.argv[2] || 'https://www.pns.hk/zh-hk/';
const OUT = process.argv[3] || path.join(ROOT, 'preview', 'src-home.png');
const PROXY = process.env.PROXY || 'http://127.0.0.1:7890';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const main = async () => {
  const b = await openBrowser({ width: 1440, height: 980, proxy: PROXY });
  await b.goto(URL_, 6000);
  const info = await b.eval(`
    return {
      url: location.href,
      title: document.title,
      lang: document.documentElement.lang,
      bodyLen: document.body ? document.body.innerText.length : 0,
      imgs: document.querySelectorAll('img').length,
      links: document.querySelectorAll('a').length,
      h1: [...document.querySelectorAll('h1')].map(e=>e.textContent.trim()).slice(0,3),
      text: document.body ? document.body.innerText.slice(0, 600) : '',
      font: getComputedStyle(document.body).fontFamily,
      color: getComputedStyle(document.body).backgroundColor,
    };`);
  console.log(JSON.stringify(info, null, 2));
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await b.shot(OUT);
  console.log('shot →', OUT);
  await b.close();
};

main().catch((e) => {
  console.error('[probe]', e.message);
  process.exit(1);
});
