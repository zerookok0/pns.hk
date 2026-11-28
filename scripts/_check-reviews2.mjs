import { openBrowser } from './browser.mjs';
import { PID } from './_sample.mjs';

const b = await openBrowser({ width: 1440, height: 1000 });

/* 1) 评价渲染 */
await b.goto('http://127.0.0.1:4182/product?id=' + PID, 2600);
const rv = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const tab = document.querySelector('[data-tab="review"]'); if (tab) tab.click();
  await new Promise(r=>setTimeout(r,800));
  const items = [...document.querySelectorAll('[data-pane="review"] .pns-review')];
  const big = (document.querySelector('[data-pane="review"] .pns-rating-big .n')||{}).textContent;
  return { n: items.length, big, sample: items[0] ? items[0].innerText.replace(/\\n+/g,' | ').slice(0,70) : null };`);
console.log('评价:', JSON.stringify(rv));

/* 2) 卡片内部尺寸（用于像素对齐） */
await b.goto('http://127.0.0.1:4182/c/04010000', 2600);
const card = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const c = document.querySelector('.pns-card');
  if (!c) return null;
  const m = (sel) => { const el = c.querySelector(sel); if (!el) return null; const q = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { w: Math.round(q.width), h: Math.round(q.height), fs: cs.fontSize, lh: cs.lineHeight, pad: cs.padding, mt: cs.marginTop }; };
  const grid = document.querySelector('.pns-grid, #pns-cat-grid');
  return {
    card: m(':scope'),
    img: m('.preview-image'),
    name: m('.preview-name'),
    sub: m('.preview-sub'),
    price: m('.currentPrice'),
    btn: m('.preview-controll-btn .btn'),
    gridCols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : null,
    gap: grid ? getComputedStyle(grid).gap : null,
  };`);
console.log('卡片:', JSON.stringify(card, null, 1));
await b.close();
