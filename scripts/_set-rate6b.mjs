import fs from 'node:fs';

/* 1) promo7.json：每个商品显式带 rate/label，杜绝作用域问题 */
{
  const f = 'data/promo7.json';
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  j.rate = 0.6;
  j.label = '6折';
  j.products = (j.products || []).map((p) => ({ ...p, rate: 0.6, label: '6折' }));
  fs.writeFileSync(f, JSON.stringify(j, null, 1), 'utf8');
  console.log('promo7.json：8 款均标注 rate 0.6 / label 6折');
}

/* 2) gen-catalog：rec 的 promoRate/promoLabel 直接取自 it */
{
  const f = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(f, 'utf8');
  t = t.replace(/      promoRate: __rate,\n      promoLabel: __label,/g, `      promoRate: Number(it.rate) || __rate,
      promoLabel: it.label || __label,`);
  t = t.replace(/          promoRate: __rate,\n          promoLabel: __label,/g, `          promoRate: Number(it.rate) || __rate,
          promoLabel: it.label || __label,`);
  fs.writeFileSync(f, t, 'utf8');
  console.log('gen-catalog：rec 直接取 it.rate / it.label');
}

/* 3) verify：从 data/promo7.json 读 rate 校验，不依赖 catalog 字段 */
{
  const f = 'scripts/verify-contract.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const start = t.indexOf('  const promo7 = catalog.products.filter((p) => p.promo7);');
  if (start < 0) {
    console.log('MISS verify promo 块');
  } else {
    const end = t.indexOf('\n', t.indexOf("' 款，异常 \\${badPromo.length}'\n  );", start) > 0 ? t.indexOf(');', start) + 2 : start) ;
    const blockEnd = t.indexOf(');', t.indexOf('引流商品价格', start)) + 2;
    const block = `  const promo7Src = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'promo7.json'), 'utf8'));
  const promoRate = Number(promo7Src.rate) || 0.7;
  const promoIds = new Set((promo7Src.products || []).map((p) => String(p.id)));
  const promoProducts = catalog.products.filter((p) => promoIds.has(String(p.id)));
  const badPromo = promoProducts.filter((p) => p.price !== Math.round(p.list * promoRate));
  ok(
    promoProducts.length === promoIds.size && badPromo.length === 0,
    '引流商品价格 = 原价 × ' + promoRate + '（' + (promo7Src.label || '') + '）',
    \`\${promoProducts.length}/\${promoIds.size} 款，异常 \${badPromo.length}\`
  );`;
    t = t.slice(0, start) + block + t.slice(blockEnd);
    fs.writeFileSync(f, t, 'utf8');
    console.log('verify：改为按 promo7.json 的 rate 校验');
  }
}
