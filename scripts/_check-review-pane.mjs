import { openBrowser } from './browser.mjs';
const BASE = process.argv[2] || 'http://127.0.0.1:4201';
const b = await openBrowser({ width: 1440, height: 1000, noProxy: true });
await b.goto(BASE + '/product?id=104033', 3200);
const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const tab = document.querySelector('[data-tab="review"]');
  if (tab) tab.click();
  await new Promise(r => setTimeout(r, 700));
  const pane = document.querySelector('[data-pane="review"]');
  const reviews = document.querySelectorAll('.pns-review').length;
  const dist = document.querySelectorAll('.pns-rating-dist').length;
  return {
    title: document.title.slice(0, 22),
    reviewItems: reviews,
    distBars: dist,
    paneText: pane ? pane.innerText.replace(/\\n+/g, ' | ') : null,
    tabLabel: tab ? tab.textContent.trim() : null,
  };`);
console.log(JSON.stringify(r, null, 1));
await b.close();
