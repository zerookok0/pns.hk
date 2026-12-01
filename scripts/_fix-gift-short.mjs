import fs from 'node:fs';
const f = 'data/promo7.json';
const j = JSON.parse(fs.readFileSync(f, 'utf8'));
j.products = (j.products || []).map((p) => {
  if (!p.gift) return p;
  const desc = p.gift.desc || '';
  const t = Number(p.gift.threshold) || 0;
  const short = t ? `滿 $${t} ${desc}` : desc;
  return { ...p, gift: { ...p.gift, short } };
});
fs.writeFileSync(f, JSON.stringify(j, null, 1), 'utf8');
for (const p of j.products.filter((x) => x.gift)) console.log(p.id, '|', p.gift.short, '| 至', p.gift.end);
