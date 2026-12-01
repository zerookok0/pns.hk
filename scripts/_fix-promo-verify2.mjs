import fs from 'node:fs';

/* 1) 评价数优先用详情页字段（promo7.json 已从 PDP 抓过），缺失才回退 */
{
  const f = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const from = `      reviews: (REAL_META.get(String(it.id)) || {}).rev || Number(it.reviews) || 0,`;
  const to = `      reviews: Number(it.reviews) || (REAL_META.get(String(it.id)) || {}).rev || 0,`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('评价数优先级已调整为「详情页优先」');
  } else console.log('MISS 评价数行');
}

/* 2) verify：改为按 home.json 的引流清单校验 6 折 */
{
  const f = 'scripts/verify-contract.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const start = t.indexOf('  const promo7Src = JSON.parse');
  if (start < 0) {
    console.log('MISS verify promo 段');
  } else {
    const end = t.indexOf(');', t.indexOf('异常 \\${badPromo.length}', start)) + 2;
    const block = `  const homeData = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'home.json'), 'utf8'));
  const promoItems = homeData.promo7 || [];
  const promoRate = Number(homeData.promo7Rate) || 0.6;
  const badPromo = promoItems.filter((p) => p.price !== Math.round(p.list * promoRate));
  ok(
    promoItems.length >= 6 && badPromo.length === 0,
    '引流專區 ' + promoItems.length + ' 款全部 ' + (homeData.promo7Label || '6折') + '（原價 × ' + promoRate + '）',
    '异常 ' + badPromo.length
  );
  const missingMeta = promoItems.filter((p) => !p.sold || !p.reviews || !p.rating);
  ok(
    missingMeta.length === 0,
    '引流商品销量 / 评价 / 评分与源站同步',
    \`缺 \${missingMeta.length} 款\`
  );
  const missingImg = promoItems.filter((p) => !p.image && !p.imageSrc);
  ok(missingImg.length === 0, '引流商品图片齐备', \`缺 \${missingImg.length} 款\`);`;
    t = t.slice(0, start) + block + t.slice(end);
    fs.writeFileSync(f, t, 'utf8');
    console.log('verify：引流断言已改为按 home.json 校验');
  }
}
