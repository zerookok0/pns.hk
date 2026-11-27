#!/usr/bin/env node
/**
 * 从原站 SSR HTML 抽出真实顶栏（header + navigation）→ site/partials/header.html
 *   - 去脚本 / 去注释 / 去 loading 占位
 *   - 图片换本地（已下载的 185 logo 等），未下载的保留原 CDN
 *   - 内链改写成本站路径
 *   - 注入我们的 id（搜索框 / 购物车 / 汉堡），让 layout.js 仍能接管交互
 *
 *   node scripts/gen-src-header.mjs
 */
import fs from 'node:fs';

const SSR = 'raw/pns/www-pns-hk-zh-hk.html';
const OUT = 'site/partials/header.html';
const SRC = 'site/assets/src';

const h = fs.readFileSync(SSR, 'utf8');
const start = h.indexOf('<header id="cx-header"');
const end = h.indexOf('</header>', start) + 9;
let frag = h.slice(start, end);

/* ---------- 清理 ---------- */
frag = frag
  .replace(/<!---->/g, '')
  .replace(/<style[\s\S]*?<\/style>/gi, '')
  .replace(/<script[\s\S]*?<\/script>/gi, '')
  .replace(/<e2-loading[\s\S]*?<\/e2-loading>/gi, '')
  .replace(/<pns-header-mobile-menu>[\s\S]*?<\/pns-header-mobile-menu>/gi, '<pns-header-mobile-menu><button class="generic-link" id="pns-burger" aria-label="開啟選單"><i class="icon-menu-mobile"></i><span>選單</span></button></pns-header-mobile-menu>');

/* ---------- 图片本地化：先把已知 logo 硬替换，再按 basename 匹配 ---------- */
const local = new Map(
  (fs.existsSync(SRC) ? fs.readdirSync(SRC) : []).map((f) => [f.toLowerCase(), f])
);
console.log('本地资源', local.size, '个');

let swapped = 0;
frag = frag
  .replace(/(src=")[^"]*185-pns-desktop-logo[^"]*(")/gi, '$1/assets/src/logo-pns-desktop.png$2')
  .replace(/(src=")[^"]*185-pns-mob-logo[^"]*(")/gi, '$1/assets/src/logo-pns-desktop.png$2')
  .replace(/(src=")[^"]*PNS-logo-1-[^"]*(")/gi, '$1/assets/src/logo-pns-mark.png$2');

frag = frag.replace(/(src=")([^"]*\/medias\/[^"]+)(")/gi, (m, a, url, c) => {
  const base = decodeURIComponent(url.split('/').pop().split('?')[0]).toLowerCase();
  const hit = local.get(base);
  if (hit) {
    swapped++;
    return `${a}/assets/src/${hit}${c}`;
  }
  return m;
});
console.log('basename 命中', swapped);

/* 移动端 logo 没下到时用桌面版兜底 */
if (!local.has('185-pns-mob-logo-zt-3x.png') && local.has('185-pns-desktop-logo-zt.png')) {
  frag = frag.replace(/<e2-media class="media-forceLoad media-sm">[\s\S]*?<\/e2-media>/i,
    '<e2-media class="media-forceLoad media-sm"><img loading="eager" src="/assets/src/185-pns-desktop-logo-zt.png" alt="PNS"></e2-media>');
}

/* ---------- 内链改写：原站别名 → 本站真实路由 ---------- */
const MAP = {
  '/foodBeverages': '/c/04000000',
  '/babyMum': '/c/06000000',
  '/personalCareHealth': '/c/07000000',
  '/houseWare': '/c/05000000',
  '/petCare': '/c/08000000',
  '/c/own-brands': '/catalog',
  '/lsc/fortress': '/catalog',
  '/lsc/watsonswine/watsonswine': '/catalog',
  '/lf/watsons': '/catalog',
  '/store-finder': '/stores',
  '/homepage': '/',
  '/en/': '/',
  '/promo/MB_Reward_2026': '/promotions',
};
frag = frag
  .replace(/href="zh-hk\/([^"]*)"/g, 'href="/$1"')
  .replace(/href="zh-hk"/g, 'href="/"')
  .replace(/href="\/[^"\/]+\/lc\/(\d{8})"/g, 'href="/c/$1"')
  .replace(/href="\/[^"\/]+\/[^"\/]+\/c\/(\d{8})"/g, 'href="/c/$1"');
for (const [from, to] of Object.entries(MAP)) {
  frag = frag.split(`href="${from}"`).join(`href="${to}"`);
}

/* ---------- 注入我们的 id / 行为钩子 ---------- */
frag = frag.replace(/<input([^>]*?)class="([^"]*)"/i, '<input$1id="pns-search-input" class="$2"');
frag = frag.replace(/<input(?![^>]*id=)/i, '<input id="pns-search-input"');
frag = frag.replace(/<pns-header-cart>([\s\S]*?)<span class="count">([\s\S]*?)<\/span>/i, (m) => m);
frag = frag
  .replace(/<button([^>]*)>\s*<i class="icon-cart"><\/i>\s*<span class="count">([\s\S]*?)<\/span>/i,
    '<button$1 id="pns-src-cart" aria-label="購物車"><i class="icon-cart"></i><span class="count" data-pns-cart-count>$2</span>')
  .replace(/data-pns-cart-count>\s*<\/span>/i, 'data-pns-cart-count>0</span>');

/* 登录 / 收藏链接指向本站 */
frag = frag.replace(/(<a class="account-link"[^>]*href=")[^"]*(")/, '$1/login$2');


/* 导航图标（原站 assets/img/share/*.svg）→ 本地副本 */
frag = frag.replace(/src="assets\/img\/share\/(icon_[a-z_]+)\.svg"/g, 'src="/assets/src/$1.svg"');
frag = frag.replace(/src="\/assets\/img\/share\/(icon_[a-z_]+)\.svg"/g, 'src="/assets/src/$1.svg"');

/* 促销条文案：改成「全單免運費 · 當日送達」（原站是滿 $399 免運，本站無門檻） */
frag = frag
  .replace(/⭐購物滿\$399即享免費送貨；滿\$100即可免費店取。/g, '全單免運費 · 當日送達 · 門市自取')
  .replace(/☝🏼㩒入嚟睇下我哋嘅可持續發展概覽啦！/g, '當日達：下午 4 點前落單，即日送到府上')
  .replace(/全單免運費 · 當日送達 · 門市自取/g, '全單免運費 · 當日送達 · 門市自取');

/* ---------- 只保留需要的 slot（去掉 App 下载下拉、语言弹窗等噪音） ---------- */
frag = frag.replace(/<cx-page-slot position="DesktopDownloadApp"[\s\S]*?<\/cx-page-slot>/i, '');
frag = frag.replace(/<cx-page-slot position="MobileDownloadApp"[\s\S]*?<\/cx-page-slot>/i, '');
frag = frag.replace(/<cx-page-slot position="FloatingButton"[\s\S]*?<\/cx-page-slot>/i, '');

fs.mkdirSync('site/partials', { recursive: true });
fs.writeFileSync(OUT, `<div class="pns-src-shell">\n${frag}\n</div>\n`, 'utf8');
console.log('[header] 写出', OUT, (frag.length / 1024).toFixed(1) + ' KB，本地图替换', swapped, '处');
