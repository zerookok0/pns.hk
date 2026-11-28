import fs from 'node:fs';

const FILES = [
  'site/index.html', 'site/catalog.html', 'site/category.html', 'site/product.html', 'site/cart.html',
  'site/checkout.html', 'site/search.html', 'site/promotions.html', 'site/privacy.html',
  'site/assets/category.js', 'site/assets/layout.js', 'site/assets/product.js', 'site/assets/home.js',
  'site/assets/catalog.js', 'site/assets/app.js',
];

const REP = [
  // 页面可见文案
  ['16 個類目 · 原站同價', '5 大類目 · 32 個貨架'],
  ['PARKnSHOP 網購｜原站同價 · 免運費 · 當日送達', 'PARKnSHOP 網購｜免運費 · 當日送達 · 門市自取'],
  ['PNS 網購復刻站：新鮮蔬菜、時令水果、肉類海鮮、糧油雜貨、飲品零食過千款貨品，全站一律 5 折。全單免運費，當日送達，門市自取。',
   'PNS 網購：新鮮蔬菜、時令水果、肉類海鮮、糧油雜貨、飲品零食過千款貨品。全單免運費，當日送達，門市自取。'],
  ['PNS 網購 __NAME__ 分類，原站同價，全單免運費，當日送達，門市自取。', 'PNS 網購 __NAME__ 分類，全單免運費，當日送達，門市自取。'],
  ['${PNS.money(p.price)}（與原站同價）', '${PNS.money(p.price)}'],
  ['原站分類 ${code} · 原站同價', '同類貨品'],
  ['原站以 OneTrust 動態載入政策全文，本頁依同一結構與香港《個人資料（私隱）條例》要求整理為靜態版本，方便閱讀與列印。',
   '本頁按香港《個人資料（私隱）條例》要求整理為靜態版本，方便閱讀與列印。'],
  // 旧 footer 兜底文案
  ['PARKnSHOP 網購（本站為版式復刻展示站）', 'PARKnSHOP 網購'],
  ['© ${new Date().getFullYear()} PNS 網購復刻站', '© ${new Date().getFullYear()} PNS 網購'],
  ['<span>本頁面僅作版式與流程示範，並非 PARKnSHOP 官方網站。</span>', ''],
  // 描述性文字
  ['本站為版式復刻展示站', ''],
  ['全站 5 折', '免運費'],
  ['全站一律 5 折', '全單免運費'],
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
console.log('共清理', n, '个文件的「原站/复刻/示范/5折」字样');
