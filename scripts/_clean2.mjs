import fs from 'node:fs';

/* 第二轮：可见文案 + 代码注释里的「原站」字样统一去掉 */
const FILES = [
  'site/index.html', 'site/assets/app.js', 'site/assets/layout.js', 'site/assets/home.js',
  'site/assets/catalog.js', 'site/assets/category.js', 'site/assets/product.js',
  'site/assets/promotions.js', 'site/assets/cart.js', 'site/assets/checkout.js', 'site/assets/config.js',
];

const REP = [
  ['PNS 網購復刻站：', 'PNS 網購：'],
  ['全站貨品一律 5 折，價格以結賬頁為準。', '全單免運費，價格以結賬頁為準。'],
  ['原站同價', '與門市同價'],
  ['原站标价', '門市標價'],
  ['原站价格写法', '價格寫法'],
  ['原站標價', '門市標價'],
  ['按原站一級類目分組', '按一級類目分組'],
  ['對齊原站 preview-product', '對齊商品卡規格'],
  ['原站是 svg 圖標', '圖標'],
  ['原站口徑', '分類口徑'],
  ['優先用原站真實殼', '優先使用站殼'],
  ['優先用原站真實頁腳', '優先使用頁腳'],
  ['原站壳没有 form', '站殼沒有 form'],
  ['原站是整屏菜單', '整屏菜單'],
  ['原站 CSS', '站點 CSS'],
  ['原站首頁', '首頁'],
  ['原站', '參考站'],
];

let n = 0;
for (const f of FILES) {
  if (!fs.existsSync(f)) continue;
  let t = fs.readFileSync(f, 'utf8');
  const before = t;
  for (const [a, b] of REP) if (a !== b && t.includes(a)) t = t.split(a).join(b);
  if (t !== before) {
    fs.writeFileSync(f, t, 'utf8');
    n++;
    console.log('✓', f);
  }
}
console.log('第二轮清理', n, '个文件');
