#!/usr/bin/env node
/**
 * 由热销榜生成「引流专区」名单：data/promo-hot.json
 *   node scripts/build-hot-promo.mjs [数量]
 *
 * 取 hot.json 里「综合热度 / 评价数 / 累计销量」各前 N（默认 24）的并集，
 * 扣除 promo7.json 的 excluded 与已经在 promo7 手选名单里的商品。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const N = Number(process.argv[2]) || 24;

const hot = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'hot.json'), 'utf8'));
const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'catalog.json'), 'utf8'));
const hand = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'promo7.json'), 'utf8'));

const byId = new Map(cat.products.map((p) => [String(p.id), p]));
const excluded = new Set((hand.excluded || []).map(String));
const handIds = new Set((hand.products || []).map((p) => String(p.id)));

const union = [];
const push = (id) => {
  const s = String(id);
  if (excluded.has(s) || handIds.has(s)) return;
  if (!byId.has(s)) return;
  if (!union.includes(s)) union.push(s);
};
for (let i = 0; i < N; i++) {
  push(hot.topHeat[i]);
  push(hot.topReviews[i]);
  push(hot.topSold[i]);
}

const out = {
  generatedAt: new Date().toISOString(),
  rate: Number(hand.rate) || 0.6,
  label: hand.label || '6折',
  source: `hot.json: topHeat/topReviews/topSold 各前 ${N} 并集`,
  count: union.length,
  ids: union,
};
fs.writeFileSync(path.join(ROOT, 'data', 'promo-hot.json'), JSON.stringify(out, null, 1), 'utf8');

console.log(`[hot-promo] 入选 ${union.length} 款（每榜前 ${N} 并集，已扣除排除名单与手选名单）`);
for (const id of union.slice(0, 12)) {
  const p = byId.get(id);
  console.log('  ', id.padEnd(8), (p.name || '').slice(0, 20).padEnd(22), '销', p.sold, '评', p.reviews, p.rating);
}
if (union.length > 12) console.log('   … 其余', union.length - 12, '款');
