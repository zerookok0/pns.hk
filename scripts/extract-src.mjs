import fs from 'node:fs';
import path from 'node:path';

const file = process.argv[2] || 'raw/pns/www-pns-hk-zh-hk.html';
const h = fs.readFileSync(file, 'utf8');
const ROOT = 'raw/pns';

const grab = (re) => [...new Set([...h.matchAll(re)].map((m) => m[1]))];

const css = grab(/<link[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/g)
  .concat(grab(/<link[^>]*href=["']([^"']+\.css[^"']*)["']/g));
const js = grab(/<script[^>]*src=["']([^"']+)["']/g);
const imgs = grab(/<img[^>]*src=["']([^"']+)["']/g);

console.log('=== CSS ===');
[...new Set(css)].forEach((c) => console.log(' ', c.slice(0, 150)));
console.log('=== JS (前 12) ===');
js.slice(0, 12).forEach((s) => console.log(' ', s.slice(0, 150)));
console.log('=== IMG (前 25) ===');
imgs.slice(0, 25).forEach((s) => console.log(' ', s.slice(0, 150)));

/* 结构片段：header / nav / hero / tiles */
const cut = (startRe, len = 4000) => {
  const m = h.match(startRe);
  if (!m) return '';
  const i = m.index;
  return h.slice(i, i + len);
};
const frag = {
  'head.html': h.slice(0, 4000),
  'header.html': cut(/<header/i, 9000),
  'nav.html': cut(/<nav/i, 9000),
  'hero.html': cut(/swiper|carousel|banner/i, 12000),
  'footer.html': cut(/<footer/i, 8000),
};
fs.mkdirSync(path.join(ROOT, 'fragments'), { recursive: true });
for (const [k, v] of Object.entries(frag)) {
  fs.writeFileSync(path.join(ROOT, 'fragments', k), v, 'utf8');
  console.log('fragment', k, v.length);
}
fs.writeFileSync(path.join(ROOT, 'src-assets.json'), JSON.stringify({ css: [...new Set(css)], js, imgs }, null, 1));
console.log('写出 raw/pns/src-assets.json');
