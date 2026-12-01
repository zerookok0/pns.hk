import fs from 'node:fs';
const f = 'scripts/gen-catalog.mjs';
let t = fs.readFileSync(f, 'utf8');

/* 用 promo7 数组里的权威值覆盖 products（简化为单一来源） */
const start = t.indexOf('/* 兜底：确保引流商品的折扣率');
if (start < 0) {
  console.log('MISS 兜底块');
  process.exit(1);
}
const end = t.indexOf("write('catalog.json', {", start);
if (end < 0) {
  console.log('MISS write 锚点');
  process.exit(1);
}

const block = `/* 引流商品：以 promo7 数组为唯一权威来源，覆盖 products 里的对应条目 */
{
  const rate = (promo7 && promo7[0] && promo7[0].promoRate) || promoRate || 0.7;
  const label = (promo7 && promo7[0] && promo7[0].promoLabel) || promoLabel || Math.round(rate * 10) + '折';
  const byId = new Map();
  for (const p of promo7 || []) byId.set(String(p.id), p);
  for (const p of products) {
    const src = byId.get(String(p.id));
    if (!src) continue;
    p.promo7 = true;
    p.promoRate = src.promoRate || rate;
    p.promoLabel = src.promoLabel || label;
    p.price = src.price;
    p.priceText = src.priceText;
    p.list = src.list;
    p.listText = src.listText;
    p.badges = src.badges || p.badges;
  }
  console.log('[gen] 引流商品元数据已对齐', byId.size, '款，折扣率', byId.size ? (byId.values().next().value.promoRate || rate) : rate);
}

`;

t = t.slice(0, start) + block + t.slice(end);
fs.writeFileSync(f, t, 'utf8');
console.log('已替换兜底块为单一来源覆盖');
