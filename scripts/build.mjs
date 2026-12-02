#!/usr/bin/env node
/**
 * 构建：site/ + public/ + data/ + img/ + public/bp → dist/
 *
 *   node scripts/build.mjs
 *
 * 产物：
 *   dist/index.html, dist/c/<slug>.html（16 个类目页）、dist/product.html …
 *   dist/data/*.json          商品数据（类目页只加载自己那份）
 *   dist/img/*.jpg            商品图（本地化）
 *   dist/bp/*                 结账接管包（契约要求的 /bp/ 绝对路径）
 *   dist/checkout/index.html  /checkout 目录形态（同时保留根级 checkout.html）
 *   dist/api/* 由 Pages Functions 提供（functions/ 不上 dist）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SKIP_SITE_FILES = new Set(['category.html']); // 模板，不直接对外

const rmrf = (p) => fs.rmSync(p, { recursive: true, force: true });

function copyDir(src, dst, { skip = new Set() } = {}) {
  if (!fs.existsSync(src)) return 0;
  let n = 0;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) n += copyDir(s, d, { skip });
    else if (entry.isFile()) {
      fs.copyFileSync(s, d);
      n++;
    }
  }
  return n;
}

const stat = (dir) => {
  let files = 0;
  let bytes = 0;
  const walk = (p) => {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const f = path.join(p, e.name);
      if (e.isDirectory()) walk(f);
      else if (e.isFile()) {
        files++;
        bytes += fs.statSync(f).size;
      }
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return { files, bytes: (bytes / 1024 / 1024).toFixed(1) };
};

const main = () => {
  const siteDir = path.join(ROOT, 'site');
  if (!fs.existsSync(siteDir)) throw new Error('缺少 site/ 目录');

  rmrf(DIST);
  let n = copyDir(siteDir, DIST, { skip: SKIP_SITE_FILES });
  n += copyDir(path.join(ROOT, 'public'), DIST);
  n += copyDir(path.join(ROOT, 'data'), path.join(DIST, 'data'));
  n += copyDir(path.join(ROOT, 'img'), path.join(DIST, 'img'));

  // ---- 类目页：/c/<code>.html（5 个一级 + 全部二级）----
  const catsFile = path.join(ROOT, 'data', 'categories.json');
  let catCount = 0;
  if (fs.existsSync(catsFile)) {
    const cats = JSON.parse(fs.readFileSync(catsFile, 'utf8'));
    const tpl = fs.readFileSync(path.join(siteDir, 'category.html'), 'utf8');
    fs.mkdirSync(path.join(DIST, 'c'), { recursive: true });
    const pages = [];
    for (const c of cats) {
      pages.push({ code: c.code, name: c.name });
      for (const s of c.subs || []) if (s.code && s.count > 0) pages.push({ code: s.code, name: s.name });
    }
    const seen = new Set();
    for (const p of pages) {
      if (seen.has(p.code)) continue;
      seen.add(p.code);
      const html = tpl.split('__SLUG__').join(p.code).split('__NAME__').join(p.name.replace(/&/g, '&amp;'));
      fs.writeFileSync(path.join(DIST, 'c', `${p.code}.html`), html);
      n++;
      catCount++;
    }
  } else {
    console.warn('[build] 没有 data/categories.json —— 先跑 node scripts/gen-catalog.mjs');
  }

  // ---- /checkout 目录形态（同时保留根级 checkout.html，避免 /checkout 被 308）----
  const checkout = path.join(DIST, 'checkout.html');
  if (fs.existsSync(checkout)) {
    fs.mkdirSync(path.join(DIST, 'checkout'), { recursive: true });
    fs.copyFileSync(checkout, path.join(DIST, 'checkout', 'index.html'));
  }

  // ---- /order 目录形态（Functions 兜底取用）----
  const order = path.join(DIST, 'order.html');
  if (fs.existsSync(order)) {
    fs.mkdirSync(path.join(DIST, 'order'), { recursive: true });
    fs.copyFileSync(order, path.join(DIST, 'order', 'index.html'));
  }

  // ---- 404 ----
  const notFound = path.join(DIST, '404.html');
  if (!fs.existsSync(notFound)) {
    fs.writeFileSync(
      notFound,
      `<!doctype html><html lang="zh-HK"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>找不到頁面｜PNS 網購</title>
<link rel="stylesheet" href="/assets/base.css"></head>
<body data-page="404"><div id="pns-header"></div><main class="pns-wrap"><div class="pns-empty" style="padding:80px 20px">
<h2>找不到此頁面</h2><p>你搵嘅貨架可能已經搬咗。</p>
<p style="margin-top:18px"><a class="pns-btn" href="/">返回首頁</a></p>
</div></main><div id="pns-footer"></div>
<script defer src="/assets/config.js"></script><script defer src="/assets/app.js"></script>
<script defer src="/assets/layout.js"></script></body></html>`
    );
    n++;
  }

  // ---- 资源版本化：给 HTML/CSS 里的 /assets/*.js|css 加 ?v=BUILD_ID ----
  // 目的：避免用户浏览器拿到「新的 HTML + 旧的 JS」这种混合缓存，导致页面卡在加载态。
  // 注意：/bp/ 下是契约要求的接管包，绝对不动。
  const buildId =
    (process.env.BUILD_ID || '').trim() ||
    new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const stampFile = (file) => {
    let s = fs.readFileSync(file, 'utf8');
    const before = s;
    const bump = (m, p1, name) => `${p1}="/assets/${name}?v=${buildId}"`;
    if (file.endsWith('.html')) {
      s = s.replace(/(src|href)="\/assets\/([^"?#]+\.(?:js|css))"/g, bump);
    } else if (file.endsWith('.css')) {
      s = s.replace(/url\((['"]?)(?:\.\/)?([a-zA-Z0-9._-]+\.(?:css|woff2?|svg|png|jpg))(['"]?)\)/g,
        (m, q1, name, q2) => `url(${q1}${name}?v=${buildId}${q2})`);
    }
    if (s !== before) {
      fs.writeFileSync(file, s);
      return true;
    }
    return false;
  };
  let stamped = 0;
  const stampWalk = (p) => {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const f = path.join(p, e.name);
      if (e.isDirectory()) {
        if (e.name === 'bp') continue; // 契约包不动
        stampWalk(f);
      } else if (/\.(html|css)$/.test(e.name)) {
        if (stampFile(f)) stamped++;
      }
    }
  };
  stampWalk(DIST);
  console.log(`[build] 资源版本化 BUILD_ID=${buildId}，改写 ${stamped} 个文件`);

  const s = stat(DIST);
  console.log(`[build] 复制文件 ${n} 个，类目页 ${catCount} 个`);
  console.log(`[build] dist ready: ${s.files} files, ${s.bytes} MB`);
  if (s.files > 19000) console.warn('[build] ⚠ 文件数接近 Cloudflare Pages 20000 上限');
};

main();
