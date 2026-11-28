import { openBrowser } from './browser.mjs';
import path from 'node:path';

const measure = async (b, url, label) => {
  await b.goto(url, 3200);
  const r = await b.eval(`
    const g = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const q = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { w: Math.round(q.width), h: Math.round(q.height), fs: cs.fontSize, lh: cs.lineHeight, pad: cs.padding };
    };
    return {
      header: g('#cx-header'),
      headerInner: g('#cx-header .header'),
      logo: g('#cx-header e2-media.media-lg img') || g('#cx-header img'),
      search: g('#cx-header pns-header-search-box'),
      searchInput: g('#cx-header pns-product-search-box input'),
      nav: g('pns-navigation-bar') || g('.pns-navigation-bar-container'),
      navItem: g('.pns-navigation-bar-container a'),
      bodyWidth: document.body.clientWidth,
    };`);
  console.log('\n=== ' + label + ' ===');
  console.log(JSON.stringify(r, null, 1));
  return r;
};

const b = await openBrowser({ width: 1440, height: 1000 });
const srcUrl = 'file:///' + path.resolve('raw/pns/render-live.html').replace(/\\/g, '/');
const a = await measure(b, srcUrl, '基准（站源 SSR + 源 CSS）');
const c = await measure(b, 'http://127.0.0.1:4182/', '本站');
await b.close();

console.log('\n=== 差异对照 ===');
for (const k of Object.keys(a)) {
  const x = a[k];
  const y = c[k];
  if (!x || !y || typeof x !== 'object') continue;
  const d = {};
  for (const p of ['w', 'h']) if (x[p] != null && y[p] != null) d[p] = y[p] - x[p];
  console.log(k.padEnd(14), '源', JSON.stringify({ w: x.w, h: x.h }), '→ 本站', JSON.stringify({ w: y.w, h: y.h }), 'Δ', JSON.stringify(d));
}
