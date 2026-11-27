import fs from 'node:fs';

const FILES = [
  'site/index.html', 'site/cart.html', 'site/catalog.html', 'site/category.html', 'site/checkout.html',
  'site/membership.html', 'site/product.html', 'site/promotions.html', 'site/register.html', 'site/search.html',
  'site/assets/app.js', 'site/assets/cart.js', 'site/assets/category.js', 'site/assets/promotions.js',
];

const REP = [
  ['｜PNS 網購 5 折', '｜PNS 網購'],
  ['全站 5 折 · 買滿 HK$399 免運費', '全單免運費 · 當日送達'],
  ['全站 5 折 · 買滿 HK$399 免運費 · 當日送達', '全單免運費 · 當日送達 · 門市自取'],
  ['全站 5 折、買滿 HK$399 免運費、門市自取、會員專屬優惠', '全單免運費、當日送達、門市自取、會員專屬優惠'],
  ['全站貨品一律 5 折 · 免運費 · 當日送達', '每日更新 · 全單免運費 · 當日送達'],
  ['全站貨品一律 5 折', '每日更新優惠'],
  ['全站貨品', '全站貨品'],
  ['全站 5 折：原價', '售價'],
  ['全站 5 折', '原站同價'],
  ['16 個類目 · 全站 5 折', '5 大類目 · 32 個貨架'],
  ['半價專區', '精選優惠'],
  ['半價', '優惠'],
  ['買滿 HK$399 免運費；未滿加 HK$40 送貨費', '全單免運費 · 當日送達'],
  ['買滿 HK$399 免運費', '全單免運費'],
  ['未滿亦可加 $40 送貨', '落單即免運'],
];

let touched = 0;
for (const f of FILES) {
  if (!fs.existsSync(f)) continue;
  let t = fs.readFileSync(f, 'utf8');
  const before = t;
  for (const [a, b] of REP) if (a !== b) t = t.split(a).join(b);
  if (t !== before) {
    fs.writeFileSync(f, t, 'utf8');
    touched++;
    console.log('✓', f);
  }
}

/* cart.js 的「5 折優惠」整行删除 */
{
  const f = 'site/assets/cart.js';
  let t = fs.readFileSync(f, 'utf8');
  const line = t.match(/\s*<div class="pns-sum-row"><span>5 折優惠<\/span>[\s\S]*?<\/div>\n/);
  if (line) {
    t = t.replace(line[0], '\n');
    fs.writeFileSync(f, t, 'utf8');
    console.log('✓ cart.js 去掉 5 折优惠行');
  }
}

/* promotions.js：不再按半价筛选，改为有促销标记的优先 */
{
  const f = 'site/assets/promotions.js';
  let t = fs.readFileSync(f, 'utf8');
  const old = ".filter((p) => p.promo || p.price <= p.list / 2)";
  if (t.includes(old)) {
    t = t.split(old).join('.filter((p) => p.promo || p.rating >= 4.3)');
    fs.writeFileSync(f, t, 'utf8');
    console.log('✓ promotions.js 筛选条件改为促销/高分');
  }
}

/* app.js 角标 */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');
  t = t.split(`const out = ['<span class="pns-badge off">半價</span>'];`).join(`const out = ['<span class="pns-badge off">熱賣</span>'];`);
  fs.writeFileSync(f, t, 'utf8');
  console.log('✓ app.js 角标');
}

console.log('共修改', touched, '个文件');
