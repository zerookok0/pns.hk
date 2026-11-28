import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 1440, height: 1000 });

/* 抽查三个商品详情页的评价区 */
for (const id of ['157732', '492640', '110653']) {
  await b.goto('http://127.0.0.1:4182/product?id=' + id, 2600);
  await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const tab = document.querySelector('[data-tab="review"]');
    if (tab) tab.click();
    await new Promise(r=>setTimeout(r,700));
    return 1;`);
  const r = await b.eval(`
    const pane = document.querySelector('[data-pane="review"]');
    const items = [...document.querySelectorAll('[data-pane="review"] .pns-review')];
    return {
      count: items.length,
      first: items[0] ? items[0].innerText.replace(/\\n/g, ' | ').slice(0, 80) : null,
      dist: [...document.querySelectorAll('[data-pane="review"] .pns-rating-dist .r')].map(x=>x.innerText.replace(/\\n/g,' ')).slice(0,4),
      big: (document.querySelector('[data-pane="review"] .pns-rating-big .n')||{}).textContent,
    };`);
  console.log(id, JSON.stringify(r));
}
await b.close();
