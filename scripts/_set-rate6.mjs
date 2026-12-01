import fs from 'node:fs';

/* 1) promo7.json 加折扣率，改成 6 折 */
{
  const f = 'data/promo7.json';
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  j.rate = 0.6;
  j.label = '6折';
  fs.writeFileSync(f, JSON.stringify(j, null, 1), 'utf8');
  console.log('promo7.json → rate 0.6 / label 6折');
}

/* 2) gen-catalog：按 rate 算价 + 输出 label/rate */
{
  const f = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(f, 'utf8');

  t = t.split(`    const promoPrice = Math.round(listCents * 0.7); // 7 折`).join(
    `    const promoPrice = Math.round(listCents * promoRate); // ${'折扣率由 data/promo7.json 的 rate 决定'}`
  );
  t = t.split(`  const seen = new Set(products.map((p) => String(p.id)));
  promo7 = [];`).join(`  const seen = new Set(products.map((p) => String(p.id)));
  promoRate = Number(raw.rate) || 0.7;
  promoLabel = raw.label || Math.round(promoRate * 10) + '折';
  promo7 = [];`);

  /* 需要两个外部变量 */
  t = t.replace(`let promo7 = null;`, `let promo7 = null;
let promoRate = 0.7;
let promoLabel = '7折';`);

  /* rec 里带上 label / rate */
  t = t.split(`      promo7: true,`).join(`      promo7: true,
      promoRate,
      promoLabel,`);

  /* home 数据里带 label */
  t = t.split(`  promo7: promo7 || [],`).join(`  promo7: promo7 || [],
  promo7Label: promoLabel,
  promo7Rate: promoRate,`);

  /* 控制台日志 */
  t = t.split(`console.log('[gen] 7 折引流商品', promo7.length, '款');`).join(
    `console.log('[gen] 引流商品', promo7.length, '款（' + promoLabel + '）');`
  );

  fs.writeFileSync(f, t, 'utf8');
  console.log('gen-catalog：折扣率改为可配置');
}

/* 3) app.js：角标用 promoLabel */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');
  t = t.split(`const out = [p.promo7 ? '<span class="pns-badge off">7折</span>' : '<span class="pns-badge off">優惠</span>'];`).join(
    `const out = [p.promo7 ? \`<span class="pns-badge off">\${p.promoLabel || '7折'}</span>\` : '<span class="pns-badge off">優惠</span>'];`
  );
  fs.writeFileSync(f, t, 'utf8');
  console.log('app.js：角标跟随 promoLabel');
}

/* 4) home.js：标题与 CSS 变量跟随 label */
{
  const f = 'site/assets/home.js';
  let t = fs.readFileSync(f, 'utf8');
  t = t.split(`<section class="pns-section pns-promo7">
  <div class="pns-section-head">
    <h2>限時 7 折專區</h2>`).join(`<section class="pns-section pns-promo7" style="--promo-label: '${'$'}{data.promo7Label || '7折'}'">
  <div class="pns-section-head">
    <h2>限時 ${'$'}{data.promo7Label || '7 折'}專區</h2>`);
  fs.writeFileSync(f, t, 'utf8');
  console.log('home.js：标题改为动态 label');
}

/* 5) CSS：::before 用 CSS 变量 */
{
  const f = 'site/assets/base.css';
  let t = fs.readFileSync(f, 'utf8');
  t = t.split(`  content: '7折';`).join(`  content: var(--promo-label, '7折');`);
  fs.writeFileSync(f, t, 'utf8');
  console.log('base.css：角标用 --promo-label');
}

/* 6) verify：6 折断言 */
{
  const f = 'scripts/verify-contract.mjs';
  let t = fs.readFileSync(f, 'utf8');
  t = t.split(`  const badPromo = promo7.filter((p) => p.price !== Math.round(p.list * 0.7));
  ok(promo7.length === 0 || badPromo.length === 0, '7 折引流商品价格 = 原价 × 0.7', \`\${promo7.length} 款，异常 \${badPromo.length}\`);`).join(
    `  const badPromo = promo7.filter((p) => p.price !== Math.round(p.list * (p.promoRate || 0.7)));
  ok(
    promo7.length === 0 || badPromo.length === 0,
    '引流商品价格 = 原价 × 折扣率（' + (promo7[0] ? promo7[0].promoLabel : '-') + '）',
    \`\${promo7.length} 款，异常 \${badPromo.length}\`
  );`
  );
  fs.writeFileSync(f, t, 'utf8');
  console.log('verify：折扣断言跟随 promoRate');
}
