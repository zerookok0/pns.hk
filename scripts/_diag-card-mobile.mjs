import { openBrowser } from './browser.mjs';
import fs from 'node:fs';
const CATS = JSON.parse(fs.readFileSync('data/categories.json', 'utf8'));
const CAT = CATS.flatMap((c) => c.subs || []).sort((a, b) => b.count - a.count)[0].code;
const b = await openBrowser({ width: 390, height: 844 });
await b.goto('http://127.0.0.1:4182/c/' + CAT, 2800);
const r = await b.eval(`
  document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
  const card = document.querySelector('.pns-card');
  const ash = card && card.querySelector('.btn-ash');
  const det = card && card.querySelector('.btn-secondary-sm');
  const cs = ash ? getComputedStyle(ash) : null;
  const header = document.querySelector('#cx-header .header');
  const search = document.querySelector('#cx-header pns-header-search-box');
  return {
    cardCount: document.querySelectorAll('.pns-card').length,
    ash: ash ? { txt: ash.textContent.trim(), display: cs.display, vis: cs.visibility, op: cs.opacity, h: Math.round(ash.getBoundingClientRect().height), w: Math.round(ash.getBoundingClientRect().width) } : null,
    det: det ? { h: Math.round(det.getBoundingClientRect().height), w: Math.round(det.getBoundingClientRect().width) } : null,
    headerH: header ? Math.round(header.getBoundingClientRect().height) : null,
    searchH: search ? Math.round(search.getBoundingClientRect().height) : null,
    searchRect: search ? (() => { const q = search.getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y), Math.round(q.width)]; })() : null,
  };`);
console.log(JSON.stringify(r, null, 1));
await b.close();
