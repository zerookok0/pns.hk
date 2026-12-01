import { openBrowser } from './browser.mjs';
import { PID } from './_sample.mjs';

const b = await openBrowser({ width: 1440, height: 1000 });

/* 1) 首页：pixel 应加载并打 PageView */
const e0 = b.eventCount;
await b.goto('http://127.0.0.1:4182/', 4000);
const r1 = await b.eval(`
  return {
    fbq: typeof window.fbq,
    pixelId: (window.PNS_CONFIG || {}).fbPixelId || null,
    queue: (window.fbq && window.fbq.queue) ? window.fbq.queue.length : 0,
    calls: (window.fbq && window.fbq.queue) ? window.fbq.queue.map(q => q[1] && q[1][0]).slice(0, 6) : [],
  };`);
const reqs1 = b.requests(e0).filter((x) => /facebook|fbevents/.test(x.url)).map((x) => x.url.slice(0, 90));
console.log('首页:', JSON.stringify(r1));
console.log('facebook 请求:', reqs1.length ? reqs1.slice(0, 3) : '（无：本地可能被墙，线上正常）');

/* 2) 商品页 ViewContent + 加购 AddToCart */
const e1 = b.eventCount;
await b.goto('http://127.0.0.1:4182/product?id=' + PID, 2800);
const r2 = await b.eval(`
  const btn = document.getElementById('pns-add');
  if (btn) btn.click();
  await new Promise(r => setTimeout(r, 600));
  const q = (window.fbq && window.fbq.queue) || [];
  return { n: q.length, events: q.map(x => x[1] && x[1][0]).filter(Boolean).slice(-6) };`);
console.log('商品页+加购:', JSON.stringify(r2));

/* 3) 结账页：InitiateCheckout */
const e2 = b.eventCount;
await b.goto('http://127.0.0.1:4182/checkout', 3200);
const r3 = await b.eval(`
  const q = (window.fbq && window.fbq.queue) || [];
  return { n: q.length, events: q.map(x => x[1] && x[1][0]).filter(Boolean).slice(-6) };`);
console.log('结账页:', JSON.stringify(r3));

console.log('console errors:', b.consoleErrors(0).slice(0, 3));
await b.close();
