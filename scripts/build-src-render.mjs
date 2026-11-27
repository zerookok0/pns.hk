#!/usr/bin/env node
/**
 * 把原站 SSR 首页做成「可在本地渲染」的静态页，用于视觉基准比对：
 *   1. 去掉所有 <script>（Angular 依赖）
 *   2. 注入原站内联组件 CSS（raw/pns/inline-styles.css，289 KB 真样式）
 *   3. 把 api.pns.hk/medias/... 的图片指向已下载的本地副本
 *   4. 去掉 <base href="/">，避免 file:// 下相对路径失效
 *
 *   node scripts/build-src-render.mjs
 *   → raw/pns/render-live.html
 */
import fs from 'node:fs';
import path from 'node:path';

const SSR = 'raw/pns/www-pns-hk-zh-hk.html';
const CSS = 'raw/pns/inline-styles.css';
const GLOBAL_CSS = 'raw/pns/assets/styles-ABF57WF4.css';
const ASSETS = 'raw/pns/assets';
const OUT = 'raw/pns/render-live.html';

let html = fs.readFileSync(SSR, 'utf8');
const css = fs.readFileSync(CSS, 'utf8');
const globalCss = fs.existsSync(GLOBAL_CSS) ? fs.readFileSync(GLOBAL_CSS, 'utf8') : '';
const local = new Map(
  fs.readdirSync(ASSETS).map((f) => [f.toLowerCase(), path.resolve(ASSETS, f).replace(/\\/g, '/')])
);

/* 1. 去脚本 */
html = html.replace(/<script[\s\S]*?<\/script>/gi, '');
html = html.replace(/<noscript[\s\S]*?<\/noscript>/gi, '');
html = html.replace(/<link[^>]*rel=["'](?:preload|preconnect|dns-prefetch|stylesheet)["'][^>]*>/gi, '');

/* 2. 去 base */
html = html.replace(/<base[^>]*>/gi, '');

/* 3. 图片改本地 */
let swapped = 0;
html = html.replace(/(src|href)="([^"]*api\.pns\.hk\/medias\/[^"]+)"/g, (m, attr, url) => {
  const name = decodeURIComponent(url.split('/').pop().split('?')[0]).toLowerCase();
  const hit = local.get(name);
  if (hit) {
    swapped++;
    return `${attr}="file:///${hit}"`;
  }
  return m;
});

/* 4. 注入真样式（放在 head 末尾，优先级最高；先给一层最小全局底座，缺外链 CSS 时兜底） */
const BASE = `
html,body{margin:0;padding:0}
*,*::before,*::after{box-sizing:border-box}
body{font-family:Roboto,"PingFang HK","Noto Sans HK","Microsoft JhengHei",Arial,sans-serif;
     font-size:14px;line-height:1.4;color:#3e3e3e;background:#fff}
img{max-width:100%;height:auto;vertical-align:middle}
a{color:inherit;text-decoration:none}
button{font:inherit;cursor:pointer;border:0;background:none}
ul,ol{list-style:none;margin:0;padding:0}
h1,h2,h3,h4,p{margin:0}
cx-page-layout,cx-page-slot,pns-navigation-bar,pns-header-logo,pns-header-search-box,
pns-header-login,pns-header-cart,pns-quick-links,pns-download-apps,pns-promotion-messages,
pns-footer-links,e2-banner,e2-media,e2-icon-link,cx-generic-link,swiper{display:block}
`;
html = html.replace(/<\/head>/i, `<style>\n${BASE}\n${globalCss}\n${css}\n</style>\n</head>`);

/* 5. 顶部加一条说明条，避免和我们的站混淆 */
html = html.replace(
  /<body([^>]*)>/i,
  `<body$1><div style="position:fixed;left:0;right:0;top:0;z-index:99999;background:#111;color:#fff;font:12px/1.6 monospace;padding:4px 10px">原站 SSR 渲染基准（外链全局 CSS 被 Akamai 403，仅注入组件内联样式）</div>`
);

fs.writeFileSync(OUT, html, 'utf8');
console.log('[render] 写出', OUT, (html.length / 1024).toFixed(0) + ' KB', '本地图替换', swapped, '处');
