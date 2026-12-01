import fs from 'node:fs';
const c = JSON.parse(fs.readFileSync('data/catalog.json', 'utf8'));
const p7 = c.products.filter((p) => p.promo7);
console.log('promo7 商品', p7.length);
for (const p of p7) {
  const expect = Math.round(p.list * (p.promoRate || 0.6));
  console.log(
    p.id.padEnd(8),
    'list', p.list,
    'price', p.price,
    'expect', expect,
    expect === p.price ? '✓' : '✗',
    'rate', p.promoRate,
    'label', p.promoLabel
  );
}
