import fs from 'node:fs';

/* 1) 评价库重复度 */
const rv = JSON.parse(fs.readFileSync('data/reviews.json', 'utf8'));
const texts = new Map();
let total = 0;
for (const list of Object.values(rv.byId)) {
  for (const r of list) {
    total++;
    texts.set(r.t, (texts.get(r.t) || 0) + 1);
  }
}
console.log('评价总条数', total, '| 不同正文数', texts.size);
const top = [...texts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
console.log('重复最多的正文：');
for (const [t, n] of top) console.log('  ', String(n).padStart(6), t.slice(0, 34));

/* 2) 源站 PDP 里 SSR 是否带评价正文 */
const p = 'raw/pns/promo7/154127.html';
if (fs.existsSync(p)) {
  const h = fs.readFileSync(p, 'utf8').replace(/\\u002F/g, '/').replace(/\\"/g, '"');
  const m = h.match(/"reviews":\s*\[[^\]]{0,200}/g) || [];
  console.log('\nPDP 里 reviews 字段样本:', m.slice(0, 3).map((x) => x.slice(0, 60)).join(' | ') || '（无）');
  console.log('reviews 数组为空的出现次数:', (h.match(/"reviews":\[\]/g) || []).length);
}
