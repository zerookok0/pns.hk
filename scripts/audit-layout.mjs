#!/usr/bin/env node
/**
 * 版式深度审计：把关键尺寸/断点行为量出来，和「PNS 版式基线」逐项对照。
 *
 *   npm run build && node scripts/serve.mjs 4182
 *   node scripts/audit-layout.mjs [baseUrl]
 *
 * 输出：控制台表格 + layout-audit.json + preview/audit-*.png（1440 / 1024 / 768 / 390）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './browser.mjs';
import { PID } from './_sample.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.argv[2] || 'http://127.0.0.1:4182';

/* 取站内商品最多的二级分类做类目页审计（数据是原站采集的，编码会变） */
const CATS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'categories.json'), 'utf8'));
const CAT = CATS.flatMap((c) => c.subs || []).sort((a, b) => b.count - a.count)[0].code;
const OUT = path.join(ROOT, 'preview');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* PNS 版式基线（桌面 1440）：这些是"1:1 还原"的可量测条款 */
const BASELINE = {
  desktop: {
    headerMinHeight: 120, // .pns-header = 主头部 90 + 导航条 48；另有顶栏 34（合计 ≈172）
    heroRatio: [2.7, 3.5], // 1208/392 ≈ 3.08
    gridCols: 5,
    navVisible: true,
  },
  tablet: { gridCols: 4 },
  mobile: { gridCols: 2, navVisible: false, stickyBuyBar: true },
};

const rows = [];
let pass = 0;
const fails = [];
const check = (name, ok, actual, expect) => {
  rows.push({ 项: name, 结果: ok ? 'PASS' : 'FAIL', 实测: String(actual), 基线: String(expect) });
  if (ok) pass++;
  else fails.push(`${name}（实测 ${actual}，基线 ${expect}）`);
};

const main = async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await openBrowser({ width: 1440, height: 980 });

  /* ---------------- 桌面 1440 ---------------- */
  await b.viewport(1440, 980, false);
  await b.goto(BASE + '/', 2400);
  const desk = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const q=(s)=>document.querySelector(s);
    const r=(s)=>{const el=q(s); if(!el) return null; const b=el.getBoundingClientRect(); return [Math.round(b.width),Math.round(b.height),Math.round(b.top)];};
    const grid = q('.pns-rail') ? getComputedStyle(q('.pns-rail')).gridAutoColumns : null;
    const cards = q('.pns-grid') ? getComputedStyle(q('.pns-grid')).gridTemplateColumns : null;
    const tile = q('.pns-tiles') ? getComputedStyle(q('.pns-tiles')).gridTemplateColumns : null;
    const font = getComputedStyle(document.body).fontFamily;
    const nav = q('.pns-nav');
    return {
      headerH: r('.pns-header')[1],
      hero: r('.pns-hero'),
      heroRatio: (()=>{const x=r('.pns-hero'); return x? Number((x[0]/x[1]).toFixed(2)) : null;})(),
      cardsPerRow: cards ? cards.split(' ').length : null,
      tilesPerRow: tile ? tile.split(' ').length : 0,
      navDisplay: nav ? getComputedStyle(nav).display : 'none',
      navItems: document.querySelectorAll('.pns-nav-item').length,
      navOverflow: (() => {
        const n = document.querySelector('.pns-nav .pns-wrap');
        return n ? n.scrollWidth > n.clientWidth + 1 : null;
      })(),
      megaMenus: document.querySelectorAll('.pns-mega').length,
      totalCards: document.querySelectorAll('.pns-card').length,
      font,
      slideCount: document.querySelectorAll('.pns-slide').length,
      arrowsVisible: (()=>{const a=q('.pns-hero-arrow'); return a? getComputedStyle(a).opacity : null;})(),
      container: r('.pns-wrap'),
    };`);

  check('顶栏高度（桌面）', desk.headerH >= BASELINE.desktop.headerMinHeight && desk.headerH <= 170, desk.headerH + 'px', '120–170px');
  check('轮播宽高比', desk.heroRatio >= BASELINE.desktop.heroRatio[0] && desk.heroRatio <= BASELINE.desktop.heroRatio[1], desk.heroRatio, '2.7–3.5');
  check('轮播高度', desk.hero[1] >= 340 && desk.hero[1] <= 470, desk.hero[1] + 'px', '340–470px');
  check('轮播张数', desk.slideCount === 3, desk.slideCount, '3');
  check('轮播箭头默认隐藏（悬停才出）', desk.arrowsVisible === '0', desk.arrowsVisible, '0');
  check('导航可视', desk.navDisplay !== 'none', desk.navDisplay, 'flex/block');
  check('导航首行 5 個主類（左側另有全部分類）', desk.navItems === 5, desk.navItems, '5');
  check('导航二级下拉 5 组', desk.megaMenus === 5, desk.megaMenus, '5');
  check('导航无横向滚动（1440）', desk.navOverflow === false, desk.navOverflow, 'false');
  check('首页商品卡 ≥ 40', desk.totalCards >= 40, desk.totalCards, '≥40');
  check('主容器 1440 上限（左右 40px 内边距 → 内容 1360）', Math.abs(desk.container[0] - 1440) <= 2, desk.container[0], '1440');

  await b.shot(path.join(OUT, 'audit-1440.png'));

  /* 类目页：二级分类 + 网格列数 */
  await b.goto(BASE + '/c/' + CAT, 2000);
  const cat = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const chips = [...document.querySelectorAll('.pns-subchip')];
    const cols = getComputedStyle(document.getElementById('pns-cat-grid')).gridTemplateColumns.split(' ').length;
    return { chips: chips.length, names: chips.slice(0,4).map(c=>c.textContent.trim()),
             before: (document.getElementById('pns-cat-count')||{}).textContent || '',
             cards: document.querySelectorAll('#pns-cat-grid .pns-card').length,
             hrefs: chips.slice(0,4).map(c=>c.getAttribute('href')),
             cols, side: document.querySelectorAll('#pns-side-list > li').length };`);
  check('类目页二级分类 chips', cat.chips >= 4, cat.chips, '≥4');
  check('二级分类 chip 链到自己的分类页', cat.hrefs.every((h) => /^\/c\/\d{8}$/.test(h || '')), cat.hrefs.join(','), '/c/0401xxxx');
  check('类目首屏有商品', cat.cards >= 12, cat.cards, '≥12');
  const numOf = (s) => Number(String(s).replace(/[^\d]/g, ''));
  /* 点二级分类 → 进入该二级分类页，商品数收窄 */
  const sub2 = await b.eval(`
    const chip = [...document.querySelectorAll('.pns-subchip')].slice(1).find(a=>/\\/c\\/\\d{8}$/.test(a.getAttribute('href')||''));
    return chip ? chip.getAttribute('href') : '';`);
  await b.goto(BASE + sub2, 2000);
  const cat2 = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    return { title: (document.getElementById('pns-cat-title')||{}).textContent || '',
             count: (document.getElementById('pns-cat-count')||{}).textContent || '',
             cards: document.querySelectorAll('#pns-cat-grid .pns-card').length,
             url: location.pathname };`);
  check('点二级分类进入二级页', cat2.url === sub2, cat2.url, sub2);
  check('二级页商品数收窄', numOf(cat2.count) > 0 && numOf(cat2.count) <= numOf(cat.before), `${cat.before} → ${cat2.count}`, '≤ 上级');
  check('二级页有商品卡', cat2.cards > 0, cat2.cards, '>0');
  check('类目页 5 列', cat.cols === 5, cat.cols, '5');
  check('左侧分类栏 5 个一级类目', cat.side === 5, cat.side, '5');
  await b.shot(path.join(OUT, 'audit-category.png'));

  /* 商品页：两栏 + 图集方形 + 无移动购买条 */
  await b.goto(BASE + '/product?id=' + PID, 2000);
  const pdp = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const g=(s)=>{const el=document.querySelector(s); if(!el) return null; const b=el.getBoundingClientRect(); return [Math.round(b.width),Math.round(b.height)];};
    const pdp = document.querySelector('.pns-pdp');
    const cols = pdp ? getComputedStyle(pdp).gridTemplateColumns.split(' ').length : 0;
    return {
      cols,
      gallery: g('.pns-pdp-main'),
      galleryRatio: (()=>{const x=g('.pns-pdp-main'); return x? Number((x[0]/x[1]).toFixed(2)) : null;})(),
      thumbs: document.querySelectorAll('.pns-pdp-thumbs button').length,
      buybar: getComputedStyle(document.querySelector('.pns-buybar')).display,
      priceSize: getComputedStyle(document.querySelector('.pns-pdp-price .now')).fontSize,
      tabs: [...document.querySelectorAll('.pns-tabs button')].map(b=>b.textContent.trim()),
      reviews: document.querySelectorAll('.pns-review').length,
      rel: document.querySelectorAll('.pns-rail .pns-card').length,
    };`);
  check('商品页桌面两栏', pdp.cols === 2, pdp.cols, '2');
  check('主图为正方形', Math.abs(pdp.galleryRatio - 1) < 0.05, pdp.galleryRatio, '1.0');
  check('图集缩略图', pdp.thumbs >= 3, pdp.thumbs, '≥3');
  check('桌面不显示移动购买条', pdp.buybar === 'none', pdp.buybar, 'none');
  check('价格字号 ≥30px', parseFloat(pdp.priceSize) >= 30, pdp.priceSize, '≥30px');
  check('三个 tab', pdp.tabs.length === 3, pdp.tabs.join('/'), '3');
  check('评价条目 ≥3', pdp.reviews >= 3, pdp.reviews, '≥3');
  check('相关推荐 ≥8', pdp.rel >= 8, pdp.rel, '≥8');
  await b.shot(path.join(OUT, 'audit-pdp.png'));

  /* ---------------- 平板 1024 ---------------- */
  await b.viewport(1024, 900, false);
  await b.goto(BASE + '/', 1800);
  const tab = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const g = document.querySelector('.pns-grid');
    const cats = getComputedStyle(document.getElementById('pns-cat-grid')||document.createElement('div')).gridTemplateColumns;
    return { cards: g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : null, cats };
  `);
  await b.goto(BASE + '/c/' + CAT, 1600);
  const tab2 = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    return { cols: getComputedStyle(document.getElementById('pns-cat-grid')).gridTemplateColumns.split(' ').length,
             side: getComputedStyle(document.querySelector('.pns-side')).display };`);
  check('平板类目 4 列', tab2.cols === 4, tab2.cols, '4');
  await b.shot(path.join(OUT, 'audit-1024.png'));

  /* ---------------- 768 ---------------- */
  await b.viewport(768, 1024, false);
  await b.goto(BASE + '/c/' + CAT, 1600);
  const t768 = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    return {
      cols: getComputedStyle(document.getElementById('pns-cat-grid')).gridTemplateColumns.split(' ').length,
      side: getComputedStyle(document.querySelector('.pns-side')).display,
      nav: getComputedStyle(document.querySelector('.pns-nav')).display,
      burger: getComputedStyle(document.getElementById('pns-burger')).display,
      overflow: document.documentElement.scrollWidth <= innerWidth + 1,
    };`);
  check('768 侧栏收起', t768.side === 'none', t768.side, 'none');
  check('768 显示汉堡', t768.burger !== 'none', t768.burger, 'flex');
  check('768 无横向溢出', t768.overflow, t768.overflow, 'true');

  /* ---------------- 移动 390 ---------------- */
  await b.viewport(390, 844, false);
  await b.goto(BASE + '/', 2000);
  const m = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const tiles = getComputedStyle(document.querySelector('.pns-tiles')).gridTemplateColumns.split(' ').length;
    const hero = document.querySelector('.pns-hero').getBoundingClientRect();
    return {
      tiles,
      heroH: Math.round(hero.height),
      overflow: document.documentElement.scrollWidth <= innerWidth + 1,
      nav: getComputedStyle(document.querySelector('.pns-nav')).display,
      arrows: document.querySelector('.pns-hero-arrow') ? getComputedStyle(document.querySelector('.pns-hero-arrow')).display : 'none',
      topbarLinks: getComputedStyle(document.querySelector('.pns-topbar-sp')).display,
    };`);
  await b.goto(BASE + '/c/' + CAT, 1800);
  const mCols = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    return getComputedStyle(document.getElementById('pns-cat-grid')).gridTemplateColumns.split(' ').length;`);
  check('移动端商品 2 列', mCols === 2, mCols, '2');
  check('移动端瓷片 4 列', m.tiles === 4, m.tiles, '4');
  check('移动端轮播高度 ≤420', m.heroH <= 420, m.heroH + 'px', '≤420');
  check('移动端导航收起', m.nav === 'none', m.nav, 'none');
  check('移动端轮播箭头隐藏', m.arrows === 'none', m.arrows, 'none');
  check('移动端顶栏副链接隐藏', m.topbarLinks === 'none', m.topbarLinks, 'none');
  check('移动端无横向溢出', m.overflow, m.overflow, 'true');
  await b.shot(path.join(OUT, 'audit-390.png'));

  await b.goto(BASE + '/product?id=' + PID, 1800);
  const mPdp = await b.eval(`
    document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
    const pdp = document.querySelector('.pns-pdp');
    const bar = document.querySelector('.pns-buybar');
    const cs = getComputedStyle(bar);
    const br = bar.getBoundingClientRect();
    return {
      cols: getComputedStyle(pdp).gridTemplateColumns.split(' ').length,
      barDisplay: cs.display,
      barBottom: Math.round(br.bottom),
      innerH: innerHeight,
      barPrice: (bar.querySelector('.now')||{}).textContent,
      overflow: document.documentElement.scrollWidth <= innerWidth + 1,
    };`);
  check('移动端商品页单栏', mPdp.cols === 1, mPdp.cols, '1');
  check('移动端固定购买条显示', mPdp.barDisplay === 'flex', mPdp.barDisplay, 'flex');
  check('购买条贴底', Math.abs(mPdp.barBottom - mPdp.innerH) <= 2, `${mPdp.barBottom}/${mPdp.innerH}`, '贴底');
  check('购买条显示价格', /\$\d/.test(mPdp.barPrice || ''), mPdp.barPrice, '$24.00');
  check('移动端商品页无溢出', mPdp.overflow, mPdp.overflow, 'true');
  await b.shot(path.join(OUT, 'audit-pdp-390.png'));

  /* ---------------- 字体 ---------------- */
  const fontResolved = await b.eval(`return getComputedStyle(document.body).fontFamily;`);
  check('字体栈含 PingFang / Noto / JhengHei', /PingFang|Noto|JhengHei/.test(fontResolved), fontResolved.slice(0, 60), 'PingFang/Noto/JhengHei');

  await b.close();

  /* ---------------- 输出 ---------------- */
  fs.writeFileSync(path.join(ROOT, 'layout-audit.json'), JSON.stringify({ at: new Date().toISOString(), rows }, null, 2), 'utf8');

  const pad = (s, n) => String(s).padEnd(n).slice(0, n);
  console.log('\n' + pad('項目', 30) + pad('結果', 8) + pad('實測', 26) + '基線');
  console.log('-'.repeat(84));
  for (const r of rows) {
    console.log(pad(r['项'], 30) + pad(r['结果'], 8) + pad(r['实测'], 26) + r['基线']);
  }
  console.log(`\n[audit] pass=${pass} fail=${fails.length}`);
  if (fails.length) {
    console.log('\n不达标项：');
    fails.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));
    process.exitCode = 1;
  }
};

main().catch((e) => {
  console.error('[audit] 异常：', e.message);
  process.exit(1);
});
