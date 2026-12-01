#!/usr/bin/env node
/**
 * 源站热销分析：按真实销量 / 评价数 / 评分筛出热销商品
 *   node scripts/analyze-hot.mjs
 * 产出：raw/pns/hot-report.md（可读报告）+ data/hot.json（结构化，供首页/引流选品）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'catalog.json'), 'utf8'));
const P = catalog.products;

const fmtSold = (n) => (n >= 10000 ? (n / 1000).toFixed(0) + 'K' : n >= 1000 ? (n / 1000).toFixed(1) + 'K' : String(n));
const money = (c) => '$' + (c / 100).toFixed(2);

/* 综合热度：销量权重 0.6 + 评价数权重 0.4（都取对数，避免个别爆款压过全部） */
const maxSold = Math.max(...P.map((p) => p.sold || 0), 1);
const maxRev = Math.max(...P.map((p) => p.reviews || 0), 1);
const heat = (p) =>
  Math.log10((p.sold || 0) + 1) / Math.log10(maxSold + 1) * 0.6 +
  Math.log10((p.reviews || 0) + 1) / Math.log10(maxRev + 1) * 0.4;

const rows = P.map((p) => ({
  id: p.id,
  name: p.name,
  brand: p.brand,
  size: p.size,
  price: p.price,
  list: p.list,
  sold: p.sold || 0,
  reviews: p.reviews || 0,
  rating: p.rating || 0,
  cat: p.catName,
  l1: p.l1Name,
  stock: p.stock,
  heat: heat(p),
}));

const bySold = [...rows].sort((a, b) => b.sold - a.sold);
const byRev = [...rows].sort((a, b) => b.reviews - a.reviews);
const byHeat = [...rows].sort((a, b) => b.heat - a.heat);

/* 高分且评价多（可信度高） */
const solid = rows.filter((r) => r.reviews >= 100 && r.rating >= 4.6).sort((a, b) => b.sold - a.sold);

const pad = (s, n) => {
  const str = String(s == null ? '' : s);
  let w = 0;
  for (const ch of str) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 2 : 1;
  return str + ' '.repeat(Math.max(0, n - w));
};

const table = (list, n, title, mode) => {
  let out = `\n### ${title}\n\n`;
  out += `| # | 商品 | 品牌 | 規格 | 售價 | 累計銷量 | 評價數 | 評分 | 分類 |\n`;
  out += `|---|---|---|---|---|---|---|---|---|\n`;
  list.slice(0, n).forEach((r, i) => {
    out += `| ${i + 1} | ${r.name} | ${r.brand} | ${r.size} | ${money(r.price)} | ${fmtSold(r.sold)} | ${r.reviews} | ${r.rating} | ${r.cat} |\n`;
  });
  return out;
};

let md = `# 源站热销榜（依据采集到的真实数据）\n\n`;
md += `> 数据来源：pns.hk 类目页 SSR 商品数据，共 ${P.length} 个 SKU。\n`;
md += `> 「累計銷量」= 源站 sellQuantity（含历史累计），「評價數」= 源站 productNumberOfReview，「評分」= reviewAvgRating。\n`;
md += `> 源站没有公开「近 7/30 天销量」字段，因此以「累计销量 + 评价数」配合站内排序作为热销代理指标。\n`;

md += table(bySold, 40, '一、按累计销量 Top 40', 'sold');
md += table(byRev, 40, '二、按评价数量 Top 40（口碑最厚）', 'rev');
md += table(byHeat, 40, '三、综合热度 Top 40（销量 60% + 评价 40%）', 'heat');
md += table(solid, 30, '四、高口碑 + 有销量（评分 ≥4.6 且评价 ≥100）Top 30', 'solid');

/* 分类维度 */
const byCat = {};
for (const r of rows) {
  byCat[r.cat] = byCat[r.cat] || { n: 0, sold: 0, rev: 0 };
  byCat[r.cat].n++;
  byCat[r.cat].sold += r.sold;
  byCat[r.cat].rev += r.reviews;
}
md += `\n### 五、各分类平均热度（看哪些类目整体卖得好）\n\n| 分类 | SKU 数 | 累计销量 | 平均销量/SKU | 评价总数 |\n|---|---|---|---|---|\n`;
Object.entries(byCat)
  .map(([c, v]) => [c, v])
  .sort((a, b) => b[1].sold / b[1].n - a[1].sold / a[1].n)
  .forEach(([c, v]) => {
    md += `| ${c} | ${v.n} | ${fmtSold(v.sold)} | ${fmtSold(Math.round(v.sold / v.n))} | ${v.rev} |\n`;
  });

fs.writeFileSync(path.join(ROOT, 'raw', 'pns', 'hot-report.md'), md, 'utf8');
fs.writeFileSync(
  path.join(ROOT, 'data', 'hot.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      source: 'pns.hk SSR category pages',
      note: '依累計銷量 / 評價數 / 綜合熱度排序；源站無近 7-30 天銷量欄位',
      topSold: bySold.slice(0, 60).map((r) => r.id),
      topReviews: byRev.slice(0, 60).map((r) => r.id),
      topHeat: byHeat.slice(0, 60).map((r) => r.id),
      solid: solid.slice(0, 60).map((r) => r.id),
    },
    null,
    1
  ),
  'utf8'
);

console.log('[hot] SKU', P.length);
console.log('\n== 累计销量 Top 15 ==');
bySold.slice(0, 15).forEach((r, i) => console.log(` ${String(i + 1).padStart(2)}  ${pad(r.name, 30)} ${pad(r.brand, 10)} 销 ${fmtSold(r.sold).padStart(7)}  评 ${String(r.reviews).padStart(5)}  ${r.rating}  ${money(r.price)}`));
console.log('\n== 评价数 Top 15 ==');
byRev.slice(0, 15).forEach((r, i) => console.log(` ${String(i + 1).padStart(2)}  ${pad(r.name, 30)} ${pad(r.brand, 10)} 评 ${String(r.reviews).padStart(5)}  销 ${fmtSold(r.sold).padStart(7)}  ${r.rating}  ${money(r.price)}`));
console.log('\n报告 → raw/pns/hot-report.md ；结构化 → data/hot.json');
