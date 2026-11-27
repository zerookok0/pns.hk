#!/usr/bin/env node
/**
 * 从原站 SSR HTML 抽出真实页脚 → site/partials/footer.html
 *   node scripts/gen-src-footer.mjs
 */
import fs from 'node:fs';

const SSR = 'raw/pns/www-pns-hk-zh-hk.html';
const OUT = 'site/partials/footer.html';
const SRC = 'site/assets/src';

const h = fs.readFileSync(SSR, 'utf8');
const start = h.indexOf('<footer');
const end = h.indexOf('</footer>', start) + 9;
if (start < 0 || end < 9) {
  console.error('没找到 footer');
  process.exit(1);
}
let frag = h.slice(start, end);

frag = frag
  .replace(/<!---->/g, '')
  .replace(/<style[\s\S]*?<\/style>/gi, '')
  .replace(/<script[\s\S]*?<\/script>/gi, '')
  .replace(/<e2-loading[\s\S]*?<\/e2-loading>/gi, '')
  .replace(/<img[^>]*src="assets\/img\/[^"]*"[^>]*>/gi, '');

/* 图片本地化 */
const local = new Map((fs.existsSync(SRC) ? fs.readdirSync(SRC) : []).map((f) => [f.toLowerCase(), f]));
frag = frag.replace(/(src=")([^"]*\/medias\/[^"]+)(")/gi, (m, a, url, c) => {
  const base = decodeURIComponent(url.split('/').pop().split('?')[0]).toLowerCase();
  const hit = local.get(base);
  return hit ? `${a}/assets/src/${hit}${c}` : m;
});

/* 内链改写 */
frag = frag
  .replace(/href="zh-hk\/([^"]*)"/g, 'href="/$1"')
  .replace(/href="zh-hk"/g, 'href="/"')
  .replace(/href="\/([^"]*)\/c\/(\d{8})"/g, 'href="/c/$2"');

fs.mkdirSync('site/partials', { recursive: true });
fs.writeFileSync(OUT, frag, 'utf8');
console.log('[footer] 写出', OUT, (frag.length / 1024).toFixed(1) + ' KB');
