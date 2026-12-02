import { openBrowser } from './browser.mjs';
const BASE = process.argv[2] || 'http://127.0.0.1:4201';
const b = await openBrowser({ width: 1440, height: 1100, noProxy: true });

for (const [id, label] of [['391875', '有真实评价数据'], ['104033', '无真实评价数据'], ['166926', '有真实分布无正文']]) {
  await b.goto(BASE + '/product?id=' + id, 3000);
  const r = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const tab = document.querySelector('[data-tab="review"]');
    if (tab) tab.click();
    await new Promise(r => setTimeout(r, 900));
    const pane = document.querySelector('[data-pane="review"]');
    return {
      tab: tab ? tab.textContent.trim() : null,
      fakeItems: document.querySelectorAll('[data-pane="review"] .pns-review').length,
      distBars: document.querySelectorAll('[data-pane="review"] .pns-rating-dist .r').length,
      text: pane ? pane.innerText.replace(/\\n+/g, ' | ').slice(0, 170) : null,
    };`);
  console.log(label.padEnd(12), id, JSON.stringify(r));
}
await b.close();
