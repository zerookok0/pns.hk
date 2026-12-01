import fs from 'node:fs';
const f = 'scripts/gen-catalog.mjs';
let t = fs.readFileSync(f, 'utf8');

/* 1) 把源站元数据表提前到 promo7 分支之前 */
const hotStart = t.indexOf('/* ---- 引流专区追加：热销榜商品');
const realBlockStart = t.indexOf('const REAL_IMAGES = (() => {', hotStart);
const realBlockEnd = t.indexOf('})();', realBlockStart) + 5;
if (realBlockStart < 0 || realBlockEnd < 5) {
  console.log('MISS REAL_IMAGES 块');
  process.exit(1);
}
const realBlock = t.slice(realBlockStart, realBlockEnd);

/* 用更完整的 REAL_META 替换 */
const metaBlock = `const REAL_META = (() => {
  const m = new Map();
  try {
    const r = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw', 'pns', 'real-products.json'), 'utf8'));
    for (const p of r.products || []) {
      if (p.image) m.set(String(p.id), { image: p.image, sold: Number(p.sold) || 0 });
    }
  } catch (e) {}
  return m;
})();`;

t = t.slice(0, realBlockStart) + metaBlock + t.slice(realBlockEnd);

/* 2) promo7 分支使用 REAL_META 兜底 sold / image */
t = t.replace(
  `      sold: Number(it.sold) || 0,`,
  `      sold: Number(it.sold) || (REAL_META.get(String(it.id)) || {}).sold || 0,`
);
t = t.replace(
  `      imageSrc: it.imageSrc || '',`,
  `      imageSrc: it.imageSrc || (REAL_META.get(String(it.id)) || {}).image || '',`
);

/* 3) 热销榜块改用 REAL_META */
t = t.replace(`    p.imageSrc = p.imageSrc || REAL_IMAGES.get(sid) || '';`, `    p.imageSrc = p.imageSrc || (REAL_META.get(sid) || {}).image || '';`);

/* 4) 把 REAL_META 的定义移到 promo7 块之前（否则引用不到） */
const defIdx = t.indexOf('const REAL_META = (() => {');
const promoIdx = t.indexOf('const PROMO7_FILE = path.join(ROOT');
if (defIdx > promoIdx) {
  const end = t.indexOf('})();', defIdx) + 5;
  const block = t.slice(defIdx, end);
  t = t.slice(0, defIdx) + t.slice(end);
  const ins = t.indexOf('const PROMO7_FILE = path.join(ROOT');
  t = t.slice(0, ins) + block + '\n\n' + t.slice(ins);
  console.log('REAL_META 已前移到 promo7 之前');
}

fs.writeFileSync(f, t, 'utf8');
console.log('gen-catalog：源站元数据（图片 + 销量）已用于两个分支');
