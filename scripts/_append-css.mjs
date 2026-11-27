import fs from 'node:fs';

const file = 'site/assets/base.css';
const add = `

/* =============================================================================
 * 原站壳（pns.hk 真实 header / navigation）落地后的修正层
 * ========================================================================== */

/* 二级导航里原站自带的分类图标（assets/img/share/*.svg）没本地化，先隐藏破图 */
.pns-navigation-bar-container img[src*="assets/img"],
.pns-navigation-bar-container img[src*="/assets/src/icon_"] { display: none !important; }
.pns-navigation-bar-container a { text-decoration: none; }
.pns-navigation-bar-container a.active,
.pns-navigation-bar-container a.on { color: var(--pns-blue-d); font-weight: 700; }

/* 原站壳里的字体图标缺失，用 CSS 补 */
#cx-header .icon-person::before { content: '\\1F464'; font-style: normal; }
#cx-header .icon-heart-off::before { content: '\\2661'; font-style: normal; font-size: 18px; }
#cx-header .icon-cart::before { content: '\\1F6D2'; font-style: normal; }
#cx-header .icon-menu-mobile::before { content: '\\2630'; font-style: normal; }
#cx-header .icon-back::before { content: '\\2190'; font-style: normal; }

/* 购物车角标 */
#pns-src-cart { position: relative; }
#pns-src-cart .count {
  position: absolute; top: -6px; right: -8px; min-width: 17px; height: 17px; padding: 0 4px;
  border-radius: 999px; background: #fd2500; color: #fff; font-size: 11px; font-weight: 700;
  display: inline-flex; align-items: center; justify-content: center; line-height: 1;
}

/* ---------------- 首页轮播：原站 banner 图（872×480 基准） ---------------- */
.pns-hero {
  aspect-ratio: 1360 / 560;
  background: #fff;
  border: 1px solid var(--pns-line);
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  margin-bottom: 18px;
}
.pns-slide {
  display: block !important;
  grid-template-columns: none !important;
  padding: 0 !important;
  min-height: 0 !important;
  background: #fff !important;
  height: 100%;
}
.pns-slide-link, .pns-slide-link img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.pns-hero-track { height: 100%; }
.pns-hero-arrow {
  width: 42px; height: 42px; border-radius: 50%;
  background: rgba(255, 255, 255, 0.92) !important;
  color: var(--pns-ink) !important;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.16);
}
.pns-hero-dots { bottom: 12px; }
@media (max-width: 767px) {
  .pns-hero { aspect-ratio: 4 / 3; border-radius: 6px; }
  .pns-hero-dots button::before { background: rgba(0, 0, 0, 0.25); }
  .pns-hero-dots button.on::before { background: var(--pns-blue-d); }
}
`;

fs.appendFileSync(file, add, 'utf8');
console.log('appended', add.length, 'chars →', file);
