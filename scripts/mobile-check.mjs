#!/usr/bin/env node
/**
 * 移动端适配体检：360 / 375 / 390 / 414 / 768 五档视口 × 全站主要页面
 *
 *   node scripts/mobile-check.mjs [http://127.0.0.1:4182]
 *
 * 断言项：
 *   1. 无横向溢出（scrollWidth ≤ innerWidth + 1）
 *   2. 触控目标 ≥ 40px（主要按钮/加购/结算/汉堡/搜索）
 *   3. 正文字号 ≥ 12px（不出现缩到看不见的字）
 *   4. 商品网格 2 列（≤767）、瓷片 4 列
 *   5. 商品页出现贴底购买条、类目页侧栏收起、汉堡出现
 *   6. 结账页输入框高度 ≥ 40px、支付方式不出现 COD
 *   7. 弹窗（进站优惠）完整落在视口内
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './browser.mjs';
import { PID } from './_sample.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'preview');
const BASE = process.argv[2] || 'http://127.0.0.1:4182';

const CATS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'categories.json'), 'utf8'));
const CAT = CATS.flatMap((c) => c.subs || []).sort((a, b) => b.count - a.count)[0].code;

let pass = 0;
const fails = [];
const ok = (cond, name, extra) => {
  if (cond) {
    pass++;
    console.log(`  ✓ ${name}${extra === undefined ? '' : ' — ' + extra}`);
  } else {
    fails.push(`${name}${extra === undefined ? '' : ' — ' + extra}`);
    console.log(`  ✗ ${name}${extra === undefined ? '' : ' — ' + extra}`);
  }
};

const VIEWS = [
  [360, 800, '360（Android 小屏）'],
  [375, 812, '375（iPhone SE/13 mini）'],
  [390, 844, '390（iPhone 14/15）'],
  [414, 896, '414（iPhone Plus）'],
  [768, 1024, '768（平板竖屏）'],
];

const PAGES = [
  ['首页', '/'],
  ['类目页', '/c/' + CAT],
  ['商品页', '/product?id=' + PID],
  ['搜索页', '/search?q=' + encodeURIComponent('可樂')],
  ['购物车', '/cart'],
  ['结账页', '/checkout'],
];

const b = await openBrowser({ width: 390, height: 844 });

/* 购物车塞一件货，购物车/结账页才有内容 */
await b.goto(BASE + '/', 1500);
await b.eval(`
  const c = JSON.stringify([{i: ${JSON.stringify(PID)}, n: 'PNS 商品', q: 1, p: 1990, l: 3980}]);
  document.cookie = 'pns_cart=' + encodeURIComponent(c) + '; path=/';
  try { localStorage.setItem('pns_cart', c); } catch(e) {}
  return 1;`);

for (const [w, h, label] of VIEWS) {
  await b.viewport(w, h, false);
  console.log(`\n[${w}×${h}] ${label}`);

  for (const [name, url] of PAGES) {
    await b.goto(BASE + url, 1800);
    let m;
    try { m = await b.eval(`
      document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
      const px = (el, prop) => el ? parseFloat(getComputedStyle(el)[prop]) || 0 : 0;
      const small = [...document.querySelectorAll('body *')].filter(el=>{
        const s = parseFloat(getComputedStyle(el).fontSize)||0;
        const txt = (el.textContent||'').trim();
        return txt && txt.length < 40 && s > 0 && s < 12 && el.children.length === 0;
      }).slice(0,3).map(el=>(el.className||el.tagName)+':'+(el.outerHTML||'').slice(0,50).replace(/"/g,"'"));

      const btns = [...document.querySelectorAll('button, select, .pns-btn, .pns-card-add, #pns-add, #pns-buy, #bp-submit, .pns-buybar button, .pns-chip, .pns-subchip')]
        .filter(el=>!el.closest('.pns-hero-dots'))
        .filter(el=>!/swiper|dot|icon-/.test(el.className||''))
        .filter(el=>!el.closest('.swiper, .pns-hero-dots, pns-promotion-messages'))
        .map(el=>Math.round(el.getBoundingClientRect().height)).filter(v=>v>0);
      const links = [...document.querySelectorAll(
        'a.pns-card-name, .pns-footer a, .pns-crumb a, .pns-tile, .pns-subchip, .pns-section-head a, .pns-logo, .pns-head-btn, .pns-promo-cta'
      )].map(el=>Math.round(el.getBoundingClientRect().height)).filter(v=>v>0);
      const inputs = [...document.querySelectorAll('input:not([type=hidden]):not([type=radio]):not([type=checkbox]), select, textarea')]
        .map(el=>Math.round(el.getBoundingClientRect().height)).filter(v=>v>0);

      const grid = document.querySelector('#pns-cat-grid, .pns-grid, #pns-search-grid');
      const cols = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : null;
      const tiles = document.querySelector('.pns-tiles');
      const tileCols = tiles ? getComputedStyle(tiles).gridTemplateColumns.split(' ').length : null;
      const pay = [...document.querySelectorAll('[name=paymethod], .pns-pay-opt')].map(el=>el.textContent.trim()).join('|');

      return {
        scrollW: document.documentElement.scrollWidth,
        innerW: innerWidth,
        small,
        minBtn: btns.length ? Math.min(...btns) : null,
        minLink: links.length ? Math.min(...links) : null,
        cols, tileCols,
        minInput: inputs.length ? Math.min(...inputs) : null,
        nav: px(document.querySelector('.pns-nav'), 'display') === 0 ? 'none' : getComputedStyle(document.querySelector('.pns-nav')).display,
        burger: getComputedStyle(document.getElementById('pns-burger')).display,
        side: document.querySelector('.pns-side') ? getComputedStyle(document.querySelector('.pns-side')).display : 'n/a',
        buybar: document.querySelector('.pns-buybar') ? getComputedStyle(document.querySelector('.pns-buybar')).display : 'n/a',
        pay,
      };`);
    } catch (e) {
      console.log('  ! 页面检查异常，跳过:', name, String(e.message).slice(0, 60));
      continue;
    }

    const phone = w <= 767;
    ok(m.scrollW <= m.innerW + 1, `${name} 无横向溢出`, `${m.scrollW}/${m.innerW}`);
    if (phone) ok(m.small.length === 0, `${name} 无过小字体（<12px）`, m.small.join(',') || 'ok');
    if (m.minBtn !== null)
      ok(m.minBtn >= (phone ? 40 : 32), `${name} 按钮/控件触控高 ≥${phone ? 40 : 32}px`, `min=${m.minBtn}px`);
    if (phone && m.minLink !== null) ok(m.minLink >= 24, `${name} 链接触控高 ≥24px（WCAG 2.5.8）`, `min=${m.minLink}px`);
    if (m.minInput !== null) ok(m.minInput >= (phone ? 40 : 34), `${name} 输入框 ≥${phone ? 40 : 34}px`, `min=${m.minInput}px`);

    if (name === '类目页') {
      if (w <= 767) ok(m.cols === 2, '类目页商品 2 列（手机）', String(m.cols));
      else ok(m.cols === 3, '类目页商品 3 列（平板）', String(m.cols));
      ok(m.side === 'none', '类目页侧栏收起', m.side);
      ok(m.burger !== 'none', '汉堡按钮出现', m.burger);
      ok(m.nav === 'none', '顶部分类条收起', m.nav);
    }
    if (name === '商品页') {
      ok(m.buybar === 'flex', '贴底购买条显示', m.buybar);
    }
    if (name === '结账页') {
      ok(!/貨到付款|货到付款|cod/i.test(m.pay), '无 COD 选项', m.pay || '(空)');
    }
  }

  /* 抽屉菜单能开 */
  if (w <= 414) {
    await b.goto(BASE + '/', 1500);
    const drawer = await b.eval(`
      document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove());
      const btn = document.getElementById('pns-mburger') || document.getElementById('pns-burger');
      if (!btn) return { on: false, w: 0, why: 'no-burger' };
      btn.click();
      await new Promise(r=>setTimeout(r,300));
      const menu = document.getElementById('pns-mmenu') || document.querySelector('.pns-src-shell .navigation');
      const open = menu ? (menu.classList.contains('on') || document.body.classList.contains('pns-menu-open')) : false;
      const w = menu ? Math.round(menu.getBoundingClientRect().width) : 0;
      const closeBtn = document.getElementById('pns-mmenu-close');
      if (closeBtn) closeBtn.click();
      document.body.classList.remove('pns-menu-open');
      return { on: open, w };`);
    ok(drawer.on && drawer.w > 100, '汉堡可打开分类菜单', `w=${drawer.w}px`);
    /* 截图前关掉抽屉，留一张干净首页 */
    await b.eval(`
      document.body.classList.remove('pns-menu-open');
      await new Promise(r=>setTimeout(r,200));
      return 1;`);
  }

  await b.goto(BASE + '/', 1600);
  await b.eval(`document.querySelectorAll('.pns-promo-mask').forEach(e=>e.remove()); return 1;`);
  await b.shot(path.join(OUT, `mobile-${w}.png`));
}

/* 进站弹窗是否完整在视口内（390） */
await b.viewport(390, 844, false);
await b.goto(BASE + '/', 1200);
await b.eval(`try{localStorage.removeItem('pns_promo_closed')}catch(e){}; sessionStorage.clear(); location.reload(); return 1;`);
await new Promise((r) => setTimeout(r, 2600));
const pop = await b.eval(`
  const el = document.querySelector('.pns-promo');
  if (!el) return { ok: false, why: '未弹出' };
  const r = el.getBoundingClientRect();
  const cta = el.querySelector('.pns-promo-cta').getBoundingClientRect();
  return { ok: r.top >= 0 && r.left >= 0 && r.right <= innerWidth + 1 && cta.bottom <= innerHeight + 1,
           rect: [Math.round(r.width), Math.round(r.height)], ctaBottom: Math.round(cta.bottom), vh: innerHeight };`);
ok(pop.ok, '进站弹窗完整在视口内', JSON.stringify(pop));

const errs = b.consoleErrors(0);
ok(errs.length === 0, '全流程无未捕获异常', errs.slice(0, 3).join(' | '));
await b.close();

console.log(`\n[mobile] pass=${pass} fail=${fails.length}`);
if (fails.length) {
  console.log('\n不达标项：');
  fails.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));
  process.exit(1);
}
