import fs from 'node:fs';
const f = 'scripts/gen-catalog.mjs';
let t = fs.readFileSync(f, 'utf8');

const anchor = `write('catalog.json', {
  generatedAt: new Date().toISOString(),`;
if (!t.includes(anchor)) {
  console.log('MISS write 锚点');
  process.exit(1);
}
if (t.includes('兜底：确保引流商品折扣率')) {
  console.log('已存在兜底逻辑');
  process.exit(0);
}

const inject = `/* 兜底：确保引流商品的折扣率 / 标签齐全（不论它是新加入还是目录里已有） */
{
  const rate = (promo7 && promo7[0] && promo7[0].promoRate) || promoRate || 0.7;
  const label = (promo7 && promo7[0] && promo7[0].promoLabel) || promoLabel || Math.round(rate * 10) + '折';
  const ids = new Set((promo7 || []).map((p) => String(p.id)));
  for (const p of products) {
    if (!p.promo7) continue;
    if (!ids.has(String(p.id))) continue;
    p.promoRate = p.promoRate || rate;
    p.promoLabel = p.promoLabel || label;
  }
}

write('catalog.json', {
  generatedAt: new Date().toISOString(),`;

t = t.replace(anchor, inject);
fs.writeFileSync(f, t, 'utf8');
console.log('已在写 catalog.json 前加兜底');
