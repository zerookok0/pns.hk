#!/usr/bin/env node
/**
 * 为 7 折引流商品准备本地图片：先在现有 catalog 里找同款复用，剩下交给 Bing 抓取
 *   node scripts/promo7-images.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const promo = JSON.parse(fs.readFileSync('data/promo7.json', 'utf8'));
const catalog = JSON.parse(fs.readFileSync('data/catalog.json', 'utf8'));
const IMG = 'img';

const norm = (s) => String(s || '').replace(/\s+/g, '').replace(/[（）()]/g, '').toLowerCase();

/* 建立 catalog 名称索引 */
const byName = new Map();
for (const p of catalog.products) {
  const k = norm(p.name);
  if (!byName.has(k)) byName.set(k, p);
}

const missing = [];
let reused = 0;
for (const p of promo.products) {
  const out = path.join(IMG, p.id + '.jpg');
  if (fs.existsSync(out) && fs.statSync(out).size > 4000) {
    console.log('已有', p.id);
    continue;
  }
  const key = norm(p.name);
  let hit = byName.get(key);
  if (!hit) {
    /* 包含匹配（取最短的候选，避免误配） */
    const cands = catalog.products
      .filter((x) => {
        const xn = norm(x.name);
        return xn.includes(key) || key.includes(xn);
      })
      .sort((a, b) => norm(a.name).length - norm(b.name).length);
    hit = cands[0];
  }
  if (hit) {
    const src = path.join(IMG, hit.id + '.jpg');
    if (fs.existsSync(src) && fs.statSync(src).size > 4000) {
      fs.copyFileSync(src, out);
      reused++;
      console.log('复用', p.id, '←', hit.id, p.name);
      continue;
    }
  }
  missing.push(p);
}

if (missing.length) {
  fs.writeFileSync(
    'data/queries-promo7.json',
    JSON.stringify(missing.map((p) => ({ id: p.id, q: [p.brand, p.name, p.size].filter(Boolean).join(' ') })), null, 1)
  );
  console.log('\n需要 Bing 抓图', missing.length, '个 → data/queries-promo7.json');
  for (const p of missing) console.log('  ', p.id, p.name);
}
console.log('\n复用', reused, '个；缺图', missing.length, '个');
