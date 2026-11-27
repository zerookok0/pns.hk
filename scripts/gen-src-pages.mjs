#!/usr/bin/env node
/**
 * 把原站真实资讯页（条款 / 隐私 / 免责 / 送货 / FAQ / 联系 / 关于 / 门店）
 * 抽成我们站点的页面（保留我们的 header/footer 壳）
 *
 *   node scripts/gen-src-pages.mjs
 */
import fs from 'node:fs';

const MAP = [
  ['termsAndConditions', 'terms-and-conditions', '條款及細則'],
  ['privacyPolicy', 'privacy', '私隱政策'],
  ['disclaimerAndNotice', 'disclaimer', '免責聲明及通知'],
  ['deliveryDetails', 'delivery', '送貨及自取'],
  ['FAQ', 'help', '常見問題'],
  ['contactUs', 'contact', '聯絡我們'],
  ['aboutParknshop', 'about', '關於百佳'],
  ['StoreRelated', 'stores', '門市一覽'],
];

const clean = (html) => {
  let t = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, '')
    .replace(/<!---->/g, '')
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '');

  /* 只取 main；没有 main 就取 body */
  const main = t.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  t = main ? main[1] : (t.match(/<body[^>]*>([\s\S]*?)<\/body>/i) || [, t])[1];

  /* Angular 自定义标签降级为标准标签，避免样式缺失导致塌陷 */
  t = t
    .replace(/<cx-page-slot[^>]*>/gi, '<div>')
    .replace(/<\/cx-page-slot>/gi, '</div>')
    .replace(/<cx-page-layout[^>]*>/gi, '<div>')
    .replace(/<\/cx-page-layout>/gi, '</div>')
    .replace(/<e2-[a-z-]+[^>]*>/gi, '<div>')
    .replace(/<\/e2-[a-z-]+>/gi, '</div>')
    .replace(/<pns-[a-z-]+[^>]*>/gi, '<div>')
    .replace(/<\/pns-[a-z-]+>/gi, '</div>')
    .replace(/<ng-[a-z-]+[^>]*>/gi, '')
    .replace(/<\/ng-[a-z-]+>/gi, '');

  /* 去掉纯空的行内属性噪音 */
  t = t.replace(/\s(_ngcontent-[a-z0-9-]+|ng-reflect-[a-z-]+|_nghost-[a-z0-9-]+)="[^"]*"/g, '');
  t = t.replace(/\s(class)=""/g, '');

  /* 内链改写 */
  t = t
    .replace(/href="zh-hk\/([^"]*)"/g, 'href="/$1"')
    .replace(/href="\/termsAndConditions"/g, 'href="/terms-and-conditions"')
    .replace(/href="\/privacyPolicy"/g, 'href="/privacy"')
    .replace(/href="\/disclaimerAndNotice"/g, 'href="/disclaimer"')
    .replace(/href="\/deliveryDetails"/g, 'href="/delivery"')
    .replace(/href="\/FAQ"/g, 'href="/help"')
    .replace(/href="\/contactUs"/g, 'href="/contact"')
    .replace(/href="\/aboutParknshop"/g, 'href="/about"')
    .replace(/href="\/store-finder"/g, 'href="/stores"');

  return t.trim();
};

const page = (title, body) => `<!doctype html>
<html lang="zh-HK">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}｜PNS 網購</title>
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="/assets/base.css">
  <script defer src="/assets/config.js"></script>
  <script defer src="/assets/app.js"></script>
  <script defer src="/assets/layout.js"></script>
</head>
<body data-page="info">
  <div id="pns-header"></div>
  <main class="pns-wrap">
    <nav class="pns-crumb"><a href="/">首頁</a> / <span>${title}</span></nav>
    <div class="pns-page-head"><h1>${title}</h1></div>
    <article class="pns-src-doc pns-panel" style="padding:22px 26px 34px;margin-bottom:44px;line-height:1.85;font-size:14px;color:#3e3e3e">
${body}
    </article>
  </main>
  <div id="pns-footer"></div>
</body>
</html>
`;

let made = 0;
for (const [src, slug, title] of MAP) {
  const file = `raw/pns/page-${src}.html`;
  if (!fs.existsSync(file)) {
    console.log('缺', file);
    continue;
  }
  const raw = fs.readFileSync(file, 'utf8');
  const body = clean(raw);
  if (body.length < 400) {
    console.log('正文过短，跳过', src, body.length);
    continue;
  }
  fs.writeFileSync(`site/${slug}.html`, page(title, body), 'utf8');
  made++;
  console.log('✓', slug.padEnd(22), String(body.length).padStart(7), 'B 正文');
}
console.log('共生成', made, '页');
