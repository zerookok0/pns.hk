/**
 * 量原站：用真浏览器（直连，绕过系统代理）打开 PNS，把版式关键尺寸和结构 dump 出来。
 *
 *   node scripts/probe-src.mjs [url] [--shot preview/src-home.png]
 *
 * 输出：控制台 JSON + raw/pns/measured-<slug>.json（供对齐我们自己的 CSS 用）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'raw', 'pns');
const args = process.argv.slice(2);
const url = args.find((a) => a.startsWith('http')) || 'https://www.pns.hk/zh-hk/';
const shotIdx = args.indexOf('--shot');
const shot = shotIdx >= 0 ? args[shotIdx + 1] : '';
const W = Number((args.find((a) => a.startsWith('--w=')) || '').split('=')[1] || 1440);
const H = Number((args.find((a) => a.startsWith('--h=')) || '').split('=')[1] || 980);

const slug = url.replace(/^https?:\/\//, '').replace(/[^a-zA-Z0-9]+/g, '-').slice(0, 70);

const main = async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await openBrowser({ width: W, height: H, noProxy: true });
  await b.viewport(W, H, false);
  await b.goto(url, 7000);

  const data = await b.eval(`
    const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top + scrollY), left: Math.round(r.left) }; };
    const CS = (el, p) => (el ? getComputedStyle(el)[p] : null);
    const txt = (el) => (el ? el.textContent.trim().replace(/\\s+/g, ' ') : '');

    // 顶部区域候选
    const headerCandidates = [...document.querySelectorAll('header, cx-page-slot, [class*="header"], [class*="Header"]')]
      .filter((e) => e.getBoundingClientRect().height > 30)
      .slice(0, 12)
      .map((e) => ({ cls: String(e.className).slice(0, 60), ...R(e) }));

    // 导航：取所有菜单项文本 + href
    const navLinks = [...document.querySelectorAll('nav a, [class*="navigation"] a, [class*="Navigation"] a, cx-navigation-ui a')]
      .map((a) => ({ t: a.textContent.trim().replace(/\\s+/g, ' ').slice(0, 24), href: a.getAttribute('href') }))
      .filter((x) => x.t && x.href);

    // 所有站内 /zh-hk/ 链接（拿真实类目路径）
    const internal = [...new Set([...document.querySelectorAll('a[href^="/zh-hk"]')].map((a) => a.getAttribute('href')))].slice(0, 120);

    // 商品卡候选
    const cards = [...document.querySelectorAll('cx-product-list-item, [class*="product-item"], [class*="productItem"], li[class*="product"]')].slice(0, 3);
    const cardInfo = cards.map((c) => ({ cls: String(c.className).slice(0, 50), ...R(c), name: txt(c).slice(0, 40) }));

    const img = [...document.querySelectorAll('img')].map((i) => i.currentSrc || i.src).filter(Boolean).slice(0, 20);

    return {
      url: location.href,
      title: document.title,
      lang: document.documentElement.lang,
      bodyW: document.documentElement.scrollWidth,
      innerW: innerWidth,
      font: CS(document.body, 'fontFamily'),
      baseFontSize: CS(document.body, 'fontSize'),
      bg: CS(document.body, 'backgroundColor'),
      accent: (() => { const a = document.querySelector('a, button'); return a ? CS(a, 'color') : null; })(),
      headerCandidates,
      navLinks: navLinks.slice(0, 40),
      internal,
      cardInfo,
      imgs: img,
      h1: [...document.querySelectorAll('h1')].map(txt).slice(0, 3),
      classes: [...new Set([...document.querySelectorAll('[class]')].map((e) => String(e.className).split(' ')[0]))].filter((c) => /^cx-|header|nav|hero|banner|product|slot/i.test(c)).slice(0, 40),
    };`);

  console.log(JSON.stringify(data, null, 2));
  fs.writeFileSync(path.join(OUT, `measured-${slug}.json`), JSON.stringify(data, null, 2), 'utf8');

  if (shot) {
    await b.shot(path.join(ROOT, shot));
    console.log('shot ->', shot);
  }
  await b.close();
};

main().catch((e) => {
  console.error('[probe-src]', e.message);
  process.exit(1);
});
