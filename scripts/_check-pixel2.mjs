import { openBrowser } from './browser.mjs';
import { PID } from './_sample.mjs';

const b = await openBrowser({ width: 1440, height: 1000 });

/* 劫持 fbq 计数：在页面脚本执行前塞一个探针 */
const e0 = b.eventCount;
await b.goto('http://127.0.0.1:4182/', 4500);

const tr = b.requests(e0).filter((x) => /facebook\.com\/tr/.test(x.url)).map((x) => decodeURIComponent(x.url).slice(0, 120));
console.log('首页 /tr 请求:', tr.length);
tr.slice(0, 3).forEach((u) => console.log('  ', u));

const state = await b.eval(`
  const fb = window.fbq;
  return {
    typeofFbq: typeof fb,
    pixel: (window.PNS_CONFIG || {}).fbPixelId,
    log: (window.PNS_PIXEL && window.PNS_PIXEL.log ? window.PNS_PIXEL.log : []).map(x => x.name).slice(0, 8),
  };`);
console.log('页面状态:', JSON.stringify(state));

/* 商品页 + 加购 */
const e1 = b.eventCount;
await b.goto('http://127.0.0.1:4182/product?id=' + PID, 3000);
await b.eval(`const btn = document.getElementById('pns-add'); if (btn) btn.click(); await new Promise(r=>setTimeout(r,700)); return 1;`);
await new Promise((r) => setTimeout(r, 800));
const tr2 = b.requests(e1).filter((x) => /facebook\.com\/tr/.test(x.url)).map((x) => decodeURIComponent(x.url));
const ev2 = [...new Set(tr2.map((u) => (u.match(/ev=([^&]+)/) || [])[1]).filter(Boolean))];
console.log('商品页事件:', ev2.join(', ') || '（无）');

/* 结账页 */
const e3 = b.eventCount;
await b.goto('http://127.0.0.1:4182/checkout', 3600);
await new Promise((r) => setTimeout(r, 900));
const tr3 = b.requests(e3).filter((x) => /facebook\.com\/tr/.test(x.url)).map((x) => decodeURIComponent(x.url));
const ev3 = [...new Set(tr3.map((u) => (u.match(/ev=([^&]+)/) || [])[1]).filter(Boolean))];
console.log('结账页事件:', ev3.join(', ') || '（无）');
const id3 = tr3.map((u) => (u.match(/id=([^&]+)/) || [])[1]).filter(Boolean);
console.log('像素 ID 出现在请求里:', [...new Set(id3)].join(',') || '（无）');

await b.close();
