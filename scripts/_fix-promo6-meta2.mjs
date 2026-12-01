import fs from 'node:fs';
const f = 'scripts/gen-catalog.mjs';
let t = fs.readFileSync(f, 'utf8');

/* 在循环内取局部 rate/label，避免作用域问题 */
const anchor = `  for (const it of raw.products || []) {`;
if (!t.includes(anchor)) {
  console.log('MISS 循环锚点');
  process.exit(1);
}
if (!t.includes('const __rate =')) {
  t = t.replace(
    anchor,
    `  const __rate = Number(raw.rate) || 0.7;
  const __label = raw.label || Math.round(__rate * 10) + '折';
  for (const it of raw.products || []) {`
  );
}
t = t.split(`    const promoPrice = Math.round(listCents * promoRate); // 折扣率由 data/promo7.json 的 rate 决定`)
     .join(`    const promoPrice = Math.round(listCents * __rate); // 折扣率由 data/promo7.json 的 rate 决定`);
t = t.split(`      promo7: true,
      promoRate,
      promoLabel,`).join(`      promo7: true,
      promoRate: __rate,
      promoLabel: __label,`);
t = t.split(`          price: promoPrice,
          priceText: money(promoPrice),
          promo7: true,
          promoRate,
          promoLabel,`).join(`          price: promoPrice,
          priceText: money(promoPrice),
          promo7: true,
          promoRate: __rate,
          promoLabel: __label,`);

fs.writeFileSync(f, t, 'utf8');
console.log('gen-catalog：改用循环内局部 rate/label');
