import fs from 'node:fs';

/* 下架名单：这 4 款源站图上带活动日期，要求从店里去掉 */
{
  const f = 'data/removed.json';
  fs.writeFileSync(
    f,
    JSON.stringify(
      {
        reason: '源站商品图带活动日期，按要求下架（不出现在分类/搜索/引流）',
        ids: ['113998', '349187', '154127', '381651'],
      },
      null,
      1
    ),
    'utf8'
  );
  console.log('已写出', f);
}

/* gen-catalog：构建完 products 后剔除下架商品 */
{
  const f = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(f, 'utf8');

  const anchor = `fs.mkdirSync(DATA, { recursive: true });`;
  const block = `/* ---- 下架商品：从整站移除（分类 / 搜索 / 引流都不再出现） ---- */
const REMOVED_FILE = path.join(ROOT, 'data', 'removed.json');
if (fs.existsSync(REMOVED_FILE)) {
  const removed = new Set((JSON.parse(fs.readFileSync(REMOVED_FILE, 'utf8')).ids || []).map(String));
  const before = products.length;
  for (let i = products.length - 1; i >= 0; i--) {
    if (removed.has(String(products[i].id))) products.splice(i, 1);
  }
  if (promo7) promo7 = promo7.filter((p) => !removed.has(String(p.id)));
  console.log('[gen] 下架', before - products.length, '款：', [...removed].join(', '));
}

fs.mkdirSync(DATA, { recursive: true });`;

  if (t.includes(anchor) && !t.includes('REMOVED_FILE')) {
    t = t.replace(anchor, block);
    fs.writeFileSync(f, t, 'utf8');
    console.log('gen-catalog：已加入下架剔除');
  } else {
    console.log('gen-catalog 跳过（已存在或未命中）');
  }
}
