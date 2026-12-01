import fs from 'node:fs';
const f = 'scripts/gen-catalog.mjs';
let t = fs.readFileSync(f, 'utf8');
const from = `      if (idx2 >= 0) products[idx2] = Object.assign({}, products[idx2], { price: promoPrice, priceText: money(promoPrice), promo7: true });`;
const to = `      if (idx2 >= 0)
        products[idx2] = Object.assign({}, products[idx2], {
          price: promoPrice,
          priceText: money(promoPrice),
          promo7: true,
          promoRate,
          promoLabel,
        });`;
if (!t.includes(from)) console.log('MISS else 分支');
else {
  t = t.split(from).join(to);
  fs.writeFileSync(f, t, 'utf8');
  console.log('已补齐已存在商品的 promoRate/promoLabel');
}
