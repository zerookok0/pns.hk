import fs from 'node:fs';
const f = 'scripts/verify-contract.mjs';
let t = fs.readFileSync(f, 'utf8');
const from = `const badHalf = catalog.products.filter((p) => Math.abs(p.price - p.list) > 1);
  ok(badHalf.length === 0, '售价 = 参考站价格（不再打折）', \`异常 \${badHalf.length} 个\`);`;
const from2 = `const badHalf = catalog.products.filter((p) => Math.abs(p.price - p.list) > 1);
  ok(badHalf.length === 0, '售价 = 原站价格（不再打折）', \`异常 \${badHalf.length} 个\`);`;
const to = `const badHalf = catalog.products.filter((p) => !p.promo7 && Math.abs(p.price - p.list) > 1);
  ok(badHalf.length === 0, '售价 = 门市价（7 折引流商品除外）', \`异常 \${badHalf.length} 个\`);
  const promo7 = catalog.products.filter((p) => p.promo7);
  const badPromo = promo7.filter((p) => p.price !== Math.round(p.list * 0.7));
  ok(promo7.length === 0 || badPromo.length === 0, '7 折引流商品价格 = 原价 × 0.7', \`\${promo7.length} 款，异常 \${badPromo.length}\`);`;

let ok2 = false;
if (t.includes(from)) { t = t.split(from).join(to); ok2 = true; }
else if (t.includes(from2)) { t = t.split(from2).join(to); ok2 = true; }
fs.writeFileSync(f, t, 'utf8');
console.log(ok2 ? 'verify: 打折断言已排除 7 折商品并新增 7 折校验' : 'MISS 断言');
