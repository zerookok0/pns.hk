import { openBrowser } from './browser.mjs';
const b = await openBrowser({ width: 1440, height: 1000 });

const pages = ['/c/04000000', '/c/06000000', '/c/07000000', '/c/05000000', '/c/08000000', '/stores', '/privacy'];
for (const p of pages) {
  await b.goto('http://127.0.0.1:4182' + p, 2000);
  const r = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    return {
      title: document.title.slice(0, 26),
      cards: document.querySelectorAll('.pns-card').length,
      stores: document.querySelectorAll('.pns-store').length,
      h1: (document.querySelector('h1')||{}).textContent || '',
      len: (document.body.innerText||'').length,
    };`);
  console.log(p.padEnd(14), JSON.stringify(r));
}

/* 点击顶部导航第一项，看是否落到有货的分类页 */
await b.goto('http://127.0.0.1:4182/', 2500);
const nav = await b.eval(`
  const a = [...document.querySelectorAll('.pns-navigation-bar-container a')].find(x => (x.getAttribute('href')||'').startsWith('/c/'));
  if (!a) return { href: null };
  return { href: a.getAttribute('href'), text: a.textContent.trim() };`);
console.log('导航首项:', JSON.stringify(nav));
await b.goto('http://127.0.0.1:4182' + nav.href, 2200);
const after = await b.eval(`return { cards: document.querySelectorAll('.pns-card').length, h1: (document.querySelector('h1')||{}).textContent };`);
console.log('落地页:', JSON.stringify(after));
await b.close();
