import fs from 'node:fs';

let n = 0;
for (const f of fs.readdirSync('site').filter((x) => x.endsWith('.html'))) {
  const p = 'site/' + f;
  let t = fs.readFileSync(p, 'utf8');
  if (!t.includes('reviews.js')) continue;
  t = t.split(/\s*<script defer src="\/assets\/reviews\.js"><\/script>\n?/).join('\n');
  fs.writeFileSync(p, t, 'utf8');
  n++;
  console.log('  ✓', f);
}
console.log('移除 reviews.js 引用的页面:', n);

/* 归档生成器，避免误用 */
if (fs.existsSync('site/assets/reviews.js')) {
  fs.renameSync('site/assets/reviews.js', 'raw/pns/reviews-generator.js.bak');
  console.log('已归档 site/assets/reviews.js → raw/pns/reviews-generator.js.bak（不进构建）');
}
if (fs.existsSync('data/reviews.json')) {
  fs.renameSync('data/reviews.json', 'raw/pns/reviews-generated.json.bak');
  console.log('已归档 data/reviews.json → raw/pns/reviews-generated.json.bak（不再被页面加载）');
}
