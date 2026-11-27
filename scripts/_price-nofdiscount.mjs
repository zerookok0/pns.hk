import fs from 'node:fs';

/* 1) gen-catalog：售价 = 原站价（不再打折） */
{
  const p = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(p, 'utf8');
  const before = t;
  // real 分支
  t = t.split(`    const sale = Math.round(listCents / 2);`).join(`    const sale = listCents; // 按原站价格，不再打折`);
  // seed 分支
  t = t.split(`      const sale = Math.round(listCents / 2);`).join(`      const sale = listCents; // 按原站价格，不再打折`);
  // 首页服务条文案
  t = t.split(`{ icon: 'tag', title: '全站 5 折', text: '所有貨品一律半價，唔使等優惠券' }`)
       .join(`{ icon: 'clock', title: '當日達', text: '下午 4 點前落單，即日送到府上' }`);
  t = t.split(`{ icon: 'truck', title: '買滿 $399 免運費', text: '未滿亦可加 $40 送貨' }`)
       .join(`{ icon: 'truck', title: '全單免運費', text: '落單即免運，無門檻' }`);
  t = t.split(`sub: '全站貨品一律 5 折'`).join(`sub: '精選優惠 · 每日更新'`);
  t = t.split(`title: '半價專區 · 慳到盡'`).join(`title: '精選優惠 · 每日更新'`);
  fs.writeFileSync(p, t, 'utf8');
  console.log('gen-catalog 改写:', before !== t ? 'ok' : '未变（检查匹配）');
}

/* 2) 卡片：售价=原价时不再显示划线价 */
{
  const p = 'site/assets/app.js';
  let t = fs.readFileSync(p, 'utf8');
  const oldLine = `      <span class="pns-price">${PNS.money(p.price)}</span>
        <span class="pns-price-list">${PNS.money(p.list)}</span>`;
  const newLine = `      <span class="pns-price">${PNS.money(p.price)}</span>
        ${p.list > p.price ? `<span class="pns-price-list">${PNS.money(p.list)}</span>` : ''}`;
  if (!t.includes(oldLine)) console.log('  app.js 卡片划线价：未匹配');
  else t = t.split(oldLine).join(newLine);
  fs.writeFileSync(p, t, 'utf8');
  console.log('app.js 处理完成');
}
