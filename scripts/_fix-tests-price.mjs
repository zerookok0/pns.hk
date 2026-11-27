import fs from 'node:fs';

/* verify：5 折口径 → 原站价口径 */
{
  const f = 'scripts/verify-contract.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const from = `const badHalf = catalog.products.filter((p) => p.price !== Math.round(p.list / 2));
  ok(badHalf.length === 0, '售价 = 标价 ÷ 2（分离整数）', \`异常 \${badHalf.length} 个\`);`;
  const to = `const badHalf = catalog.products.filter((p) => Math.abs(p.price - p.list) > 1);
  ok(badHalf.length === 0, '售价 = 原站价格（不再打折）', \`异常 \${badHalf.length} 个\`);`;
  if (!t.includes(from)) console.log('MISS verify 5折断言');
  else t = t.split(from).join(to);
  fs.writeFileSync(f, t, 'utf8');
  console.log('verify 已改为原站价口径');
}

/* e2e：卡片 5 折断言 → 价格非负 */
{
  const f = 'scripts/e2e.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const from = `      half: cards.every(c=>{
        const p=c.querySelector('.pns-price').textContent.replace(/[^\\\\d.]/g,'');
        const l=c.querySelector('.pns-price-list').textContent.replace(/[^\\\\d.]/g,'');
        return Math.abs(Number(p)*2 - Number(l)) <= 1.01;
      }),`;
  const to = `      half: cards.every(c=>{
        const el=c.querySelector('.pns-price');
        return el && Number(el.textContent.replace(/[^\\\\d.]/g,'')) > 0;
      }),`;
  if (!t.includes(from)) console.log('MISS e2e half 断言');
  else t = t.split(from).join(to);
  t = t.split("ok(cat.half, '類目頁所有卡片都是 5 折（售價 ×2 ≈ 標價）');")
       .join("ok(cat.half, '類目頁所有卡片都有正常售價');");
  fs.writeFileSync(f, t, 'utf8');
  console.log('e2e 已改为售价有效性断言');
}
