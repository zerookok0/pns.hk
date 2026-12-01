import fs from 'node:fs';

/* 1) gen-catalog：promo7 数组放完整商品对象（供 PNS.card 直接用） */
{
  const f = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const from = `    promo7.push({
      id: rec.id,
      name: rec.name,
      brand: rec.brand,
      size: rec.size,
      image: rec.image,
      price: rec.price,
      list: rec.list,
      priceText: rec.priceText,
      listText: rec.listText,
      href: '/product?id=' + rec.id,
    });`;
  const to = `    promo7.push(rec);`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('gen-catalog: promo7 改为完整对象');
  } else console.log('MISS promo7.push');
}

/* 2) app.js：7 折商品角标显示「7折」 */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');
  const from = `    const out = ['<span class="pns-badge off">優惠</span>'];`;
  const to = `    const out = [p.promo7 ? '<span class="pns-badge off">7折</span>' : '<span class="pns-badge off">優惠</span>'];`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    fs.writeFileSync(f, t, 'utf8');
    console.log('app.js: 7折角标');
  } else console.log('MISS badge');
}

/* 3) home.js：hero 之后插入 7 折专区 */
{
  const f = 'site/assets/home.js';
  let t = fs.readFileSync(f, 'utf8');
  const anchor = `\${(data.focus || []).length`;
  const block = `\${(data.promo7 || []).length
      ? \`<section class="pns-section pns-promo7">
  <div class="pns-section-head">
    <h2>限時 7 折專區</h2>
    <span class="sub">精選 \${data.promo7.length} 款 · 全單免運 · 當日送達</span>
    <a class="more" href="/promotions">睇全部 \${PNS.layout.icon('chevron')}</a>
  </div>
  <div class="pns-grid pns-promo7-grid">
    \${data.promo7.map((p) => PNS.card(p)).join('')}
  </div>
</section>\`
      : ''}

\${(data.focus || []).length`;
  if (t.includes(anchor) && !t.includes('pns-promo7')) {
    t = t.replace(anchor, block);
    fs.writeFileSync(f, t, 'utf8');
    console.log('home.js: 7 折专区已插入');
  } else console.log('home.js 跳过（已存在或锚点缺失）');
}
