import fs from 'node:fs';
const f = 'scripts/gen-catalog.mjs';
let t = fs.readFileSync(f, 'utf8');

/* 1) REAL_META 增加 sold-fill.json（搜索页补的销量/评价） */
const from = `const REAL_META = (() => {
  const m = new Map();
  try {
    const r = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw', 'pns', 'real-products.json'), 'utf8'));
    for (const p of r.products || []) {
      if (p.image) m.set(String(p.id), { image: p.image, sold: Number(p.sold) || 0 });
    }
  } catch (e) {}
  return m;
})();`;

const to = `const REAL_META = (() => {
  const m = new Map();
  try {
    const r = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw', 'pns', 'real-products.json'), 'utf8'));
    for (const p of r.products || []) {
      if (p.image) m.set(String(p.id), { image: p.image, sold: Number(p.sold) || 0, rev: Number(p.reviews) || 0 });
    }
  } catch (e) {}
  /* 搜索页补抓的真实销量 / 评价（覆盖缺失项） */
  try {
    const s = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw', 'pns', 'sold-fill.json'), 'utf8'));
    for (const [id, v] of Object.entries(s)) {
      const cur = m.get(String(id)) || {};
      m.set(String(id), {
        image: cur.image || '',
        sold: Number(v.sold) || cur.sold || 0,
        rev: Number(v.rev) || cur.rev || 0,
      });
    }
  } catch (e) {}
  return m;
})();`;

if (t.includes(from)) {
  t = t.replace(from, to);
  console.log('REAL_META 已合并 sold-fill.json');
} else {
  console.log('MISS REAL_META 块');
}

/* 2) promo7 分支：评价数优先用源站搜索页的真实值 */
t = t.replace(
  `      reviews: Number(it.reviews) || 0,`,
  `      reviews: (REAL_META.get(String(it.id)) || {}).rev || Number(it.reviews) || 0,`
);

fs.writeFileSync(f, t, 'utf8');
console.log('gen-catalog：销量/评价同步逻辑已更新');
