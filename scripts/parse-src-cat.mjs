#!/usr/bin/env node
/**
 * 解析原站类目页 HTML（SSR + 传输态 JSON），抽出商品条目。
 *
 *   node scripts/parse-src-cat.mjs raw/pns/cat-04090000.html
 *
 * 只做读取与统计，不写业务数据。输出：控制台摘要 + raw/pns/parsed-<file>.json
 */
import fs from 'node:fs';
import path from 'node:path';

const file = process.argv[2];
if (!file) {
  console.error('用法: node scripts/parse-src-cat.mjs <html>');
  process.exit(1);
}
const rawHtml = fs.readFileSync(file, 'utf8');
// 传输态被包在 <script> 里，引号与斜杠都是转义过的：先还原，再当普通 JSON 抓
const html = rawHtml
  .replace(/\\u002F/g, '/')
  .replace(/\\u0022/g, '"')
  .replace(/\\"/g, '"');

/* ---------- 1. 从传输态脚本里取出所有商品对象 ---------- */
const products = new Map();

/* 传输态里商品数组挂在 "products":[...] 上；按括号配平截取后整体 JSON.parse */
const cutBalanced = (text, openIdx, open = '[', close = ']') => {
  let depth = 0;
  for (let i = openIdx; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      // 跳过字符串，避免里面的括号干扰配平
      for (let j = i + 1; j < text.length; j++) {
        if (text[j] === '\\') {
          j++;
          continue;
        }
        if (text[j] === '"') {
          i = j;
          break;
        }
      }
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return text.slice(openIdx, i + 1);
    }
  }
  return null;
};

const collect = (text) => {
  let from = 0;
  for (;;) {
    const at = text.indexOf('"products":[', from);
    if (at < 0) break;
    const openIdx = text.indexOf('[', at);
    const arrText = cutBalanced(text, openIdx);
    from = at + 12;
    if (!arrText) continue;
    let arr;
    try {
      arr = JSON.parse(arrText);
    } catch (e) {
      continue;
    }
    if (!Array.isArray(arr)) continue;
    for (const p of arr) if (p && /^BP_\d+$/.test(String(p.code || ''))) products.set(p.code, p);
  }
};
collect(html);

/* ---------- 2. 归一 ---------- */
const pick = (o, ...keys) => {
  for (const k of keys) if (o && o[k] != null) return o[k];
  return null;
};

const norm = (p) => {
  const price = Number(pick(p.price, 'value') ?? pick(p.elabPrice, 'value') ?? 0);
  const oldPrice = Number(pick(p.elabOldPrice, 'value') ?? p.strikeThroughPrice ?? price);
  const levels = p.categoryNameLevels || [];
  return {
    code: p.code,
    id: String(p.code || '').replace(/^BP_/, ''),
    name: p.name || p.elabProductName || '',
    brand: (p.masterBrand && p.masterBrand.name) || '',
    size: p.contentSizeUnit || '',
    price,
    list: oldPrice,
    rating: Number(p.reviewAvgRating ?? p.averageRating ?? 0) || 0,
    reviews: Number(p.productNumberOfReview ?? 0) || 0,
    sold: p.sellQuantity || 0,
    soldMsg: p.sellQuantityMsg || '',
    cat: (levels.find((l) => l.level === 2) || {}).code || '',
    catName: (levels.find((l) => l.level === 2) || {}).name || '',
    l1: (levels.find((l) => l.level === 1) || {}).code || '',
    l1Name: (levels.find((l) => l.level === 1) || {}).name || '',
    l3Name: (levels.find((l) => l.level === 3) || {}).name || '',
    image: (p.images && p.images.PRIMARY && p.images.PRIMARY.thumbnail && p.images.PRIMARY.thumbnail.url) || '',
    stockStatus: (p.stock && p.stock.stockLevelStatus) || '',
    purchaseable: !!p.purchasable,
    promise: (p.deliveryPromises || p.deliveryPromise || null) && true,
  };
};

const list = [...products.values()].map(norm);
const withImage = list.filter((p) => p.image);
const cats = {};
for (const p of list) cats[p.cat + ' ' + p.catName] = (cats[p.cat + ' ' + p.catName] || 0) + 1;

const out = path.join(path.dirname(file), 'parsed-' + path.basename(file, '.html') + '.json');
fs.writeFileSync(out, JSON.stringify(list, null, 1));

console.log('[parse] file      :', path.basename(file), (html.length / 1024 / 1024).toFixed(2) + ' MB');
console.log('[parse] 商品对象  :', list.length, '（去重后）');
console.log('[parse] 有图      :', withImage.length);
console.log('[parse] 有价格    :', list.filter((p) => p.price > 0).length);
console.log('[parse] 有评分    :', list.filter((p) => p.rating > 0).length);
console.log('[parse] 分类分布  :', Object.entries(cats).slice(0, 10).map(([k, v]) => k + '=' + v).join(' | '));
if (list[0]) {
  const s = list[0];
  console.log('[parse] 样例      :', JSON.stringify({ code: s.code, name: s.name, brand: s.brand, size: s.size, price: s.price, list: s.list, rating: s.rating, reviews: s.reviews, cat: s.cat + ' ' + s.catName, image: s.image.slice(0, 70) }, null, 1));
}
console.log('[parse] 写出      :', out);
