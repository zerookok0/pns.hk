/**
 * 把已抓取的原站 SSR HTML 本地渲染出来（走 file://，绕开 Akamai 对无头浏览器的拦截），
 * 用于量真实版式：header 高度、导航条、轮播、商品卡尺寸、字体、配色。
 *
 *   node scripts/render-src.mjs [htmlFile] [outPng]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openBrowser } from './browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = process.argv[2] || path.join(ROOT, 'raw', 'pns', 'www-pns-hk-zh-hk.html');
const OUT_PNG = process.argv[3] || path.join(ROOT, 'preview', 'src-home.png');
const RENDER = path.join(ROOT, 'raw', 'pns', 'render.html');

const html = fs
  .readFileSync(SRC, 'utf8')
  .replace(/(href|src)="\/(?!\/)/g, '$1="https://www.pns.hk/')
  .replace(/url\(\//g, 'url(https://www.pns.hk/');

fs.writeFileSync(RENDER, html, 'utf8');

const main = async () => {
  const b = await openBrowser({ width: 1440, height: 980, noProxy: true });
  await b.viewport(1440, 980, false);
  await b.goto(pathToFileURL(RENDER).href, 5000);

  const data = await b.eval(`
    const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top + scrollY) }; };
    const pick = (sels) => { for (const s of sels) { const el = document.querySelector(s); if (el) return { sel: s, ...R(el) }; } return null; };
    const cs = (sel, prop) => { const el = document.querySelector(sel); return el ? getComputedStyle(el)[prop] : null; };

    const barriers = () => [...document.querySelectorAll('pns-header, header, [class*=header]')].slice(0, 8)
      .map(e => ({ tag: e.tagName, cls: String(e.className).slice(0,40), ...R(e) }));

    return {
      title: document.title,
      bodyFont: cs('body', 'fontFamily'),
      bodyBg: cs('body', 'backgroundColor'),
      bodyW: document.documentElement.scrollWidth,
      header: pick(['pns-header', 'header', '.pns-header', '[class*=header]']),
      headerParts: barriers(),
      nav: pick(['pns-navigation-bar', '[class*=navigation-bar]', 'nav']),
      navFirstItem: (() => {
        const a = document.querySelector('pns-navigation-bar a, [class*=navigation-bar] a, nav a');
        if (!a) return null;
        const s = getComputedStyle(a);
        return { text: a.textContent.trim().slice(0, 20), fontSize: s.fontSize, fontWeight: s.fontWeight, color: s.color, ...R(a) };
      })(),
      logo: (() => {
        const img = document.querySelector('pns-header img, header img');
        return img ? { src: img.currentSrc || img.src, ...R(img) } : null;
      })(),
      banners: [...document.querySelectorAll('e2-media img, [class*=banner] img, [class*=swiper] img')].slice(0, 6)
        .map(i => ({ src: (i.currentSrc || i.src).slice(-70), ...R(i) })),
      productItems: [...document.querySelectorAll('[class*=product-item], [class*=productItem], cx-product-list-item, [class*=product-tile]')].slice(0, 6)
        .map(e => ({ cls: String(e.className).slice(0, 50), ...R(e) })),
      anyGrid: (() => {
        const out = [];
        for (const e of document.querySelectorAll('*')) {
          const s = getComputedStyle(e);
          if (s.display === 'grid' && s.gridTemplateColumns.split(' ').length >= 2) {
            const r = R(e);
            if (r && r.w > 600 && r.h > 150) { out.push({ cls: String(e.className).slice(0, 46), cols: s.gridTemplateColumns.split(' ').length, gap: s.gap, ...r }); if (out.length >= 6) break; }
          }
        }
        return out;
      })(),
      images: [...document.querySelectorAll('img')].slice(0, 8).map(i => (i.currentSrc || i.src).slice(-60)),
      visibleText: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 500),
    };`);

  console.log(JSON.stringify(data, null, 2));
  fs.writeFileSync(path.join(ROOT, 'raw', 'pns', 'render-measure.json'), JSON.stringify(data, null, 2), 'utf8');
  await b.shot(OUT_PNG);
  console.log('shot ->', path.relative(ROOT, OUT_PNG));
  await b.close();
};

main().catch((e) => {
  console.error('[render-src]', e.message);
  process.exit(1);
});
