import fs from 'node:fs';
const f = 'scripts/verify-contract.mjs';
let t = fs.readFileSync(f, 'utf8');

const from = `  const promoIds = new Set((promo7Src.products || []).map((p) => String(p.id)));`;
const to = `  const __ex = new Set((promo7Src.excluded || []).map(String));
  const promoIds = new Set(
    (promo7Src.products || []).map((p) => String(p.id)).filter((id) => !__ex.has(id))
  );`;

if (t.includes(from) && !t.includes('__ex')) {
  t = t.replace(from, to);
  fs.writeFileSync(f, t, 'utf8');
  console.log('verify：折扣断言已排除被移除的引流款');
} else console.log('MISS 或已存在');
