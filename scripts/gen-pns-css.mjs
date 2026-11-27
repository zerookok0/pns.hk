#!/usr/bin/env node
/**
 * 把原站「全局 CSS + 组件内联 CSS」合并成 site/assets/pns-src.css，
 * 供原站壳（顶栏 / 二级导航 / 轮播 / 页脚）使用。
 *
 * 加载顺序必须是：fonts.css → pns-src.css → base.css
 * 这样原站壳拿到真实样式，而站点自己的组件仍由 base.css 后置覆盖。
 *
 *   node scripts/gen-pns-css.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const FILES = ['raw/pns/assets/styles-ABF57WF4.css', 'raw/pns/inline-styles.css'];
const OUT = 'site/assets/pns-src.css';

/* 原站 CSS 里的相对字体/图片路径改成本地或去掉，避免 404 噪音 */
const fixPaths = (css) =>
  css
    .replace(/url\((["']?)\.\/resources\//g, 'url($1/assets/src/resources/')
    .replace(/url\((["']?)\.\.\//g, 'url($1/assets/src/')
    .replace(/@import[^;]+;/g, '')
    .replace(/@charset[^;]+;/g, '');

let all = '/* 原站 PNS 壳样式：pns.hk 的 styles-*.css（全局）+ 组件内联 CSS 合并\n   用途：顶栏 / 二级导航 / 轮播 / 商品卡 / 页脚 1:1 还原\n   注意：base.css 必须在本文件之后加载，站点自己的组件以 base.css 为准 */\n';
for (const f of FILES) {
  if (!fs.existsSync(f)) {
    console.warn('缺文件', f);
    continue;
  }
  const css = fixPaths(fs.readFileSync(f, 'utf8'));
  all += `\n/* ===================== ${path.basename(f)} ===================== */\n${css}\n`;
  console.log(path.basename(f).padEnd(28), (css.length / 1024).toFixed(0).padStart(5) + ' KB');
}

fs.mkdirSync('site/assets', { recursive: true });
fs.writeFileSync(OUT, all, 'utf8');
console.log('写出', OUT, (all.length / 1024).toFixed(0) + ' KB');
