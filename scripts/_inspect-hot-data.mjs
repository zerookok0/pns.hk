import fs from 'node:fs';

const hot = JSON.parse(fs.readFileSync('data/hot.json', 'utf8'));
const cat = JSON.parse(fs.readFileSync('data/catalog.json', 'utf8'));
const real = JSON.parse(fs.readFileSync('raw/pns/real-products.json', 'utf8'));

const byId = new Map(cat.products.map((p) => [String(p.id), p]));
const realById = new Map(real.products.map((p) => [String(p.id), p]));

const union = new Set([...hot.topHeat.slice(0, 20), ...hot.topReviews.slice(0, 20), ...hot.topSold.slice(0, 20)]);
console.log('union size:', union.size);

let withRealImg = 0;
for (const id of [...union].slice(0, 30)) {
  const p = byId.get(id);
  const r = realById.get(id);
  if (!p) { console.log(id, '不在 catalog'); continue; }
  if (r && r.image) withRealImg++;
  console.log(
    id.padEnd(8),
    (p.name || '').slice(0, 18).padEnd(20),
    'list', p.list, 'sold', p.sold, 'rev', p.reviews, 'rate', p.rating,
    '| srcImg', r && r.image ? 'Y' : 'N',
    '| promo7', !!p.promo7
  );
}
console.log('\n有源站图片 URL 的:', withRealImg, '/', union.size);
console.log('catalog 里带 imageSrc 的:', cat.products.filter((p) => p.imageSrc).length);
