import fs from 'node:fs';
const h = fs.readFileSync('raw/pns/www-pns-hk-zh-hk.html', 'utf8');
let from = 0;
for (;;) {
  const i = h.indexOf('12月3日', from);
  if (i < 0) break;
  from = i + 4;
  const seg = h.slice(Math.max(0, i - 1600), i + 400);
  const alt = [...seg.matchAll(/alt="([^"]{4,500})"/g)].map((m) => m[1]).pop();
  const img = [...seg.matchAll(/src="(https:\/\/api\.pns\.hk\/medias\/[^"?]+)/g)].map((m) => m[1].split('/').pop()).pop();
  console.log('--- 命中 @' + i);
  console.log('  img:', img);
  console.log('  alt:', alt ? alt.slice(0, 260) : '(无)');
}
