#!/usr/bin/env node
/**
 * 从浏览器导出的 HAR 里导入源站真实评价
 *   node scripts/import-reviews-har.mjs path/to/pns.har
 *
 * 抓法：在自己的浏览器打开任意商品页 → 开发者工具 Network → 筛选 paginatedReviews
 *       → 右键 Save all as HAR，把文件丢给我即可。
 * 之后重跑 npm run build，这些商品的评价区就会显示真实星级分布与正文。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data', 'reviews-real.json');

const file = process.argv[2];
if (!file || !fs.existsSync(file)) {
  console.error('用法: node scripts/import-reviews-har.mjs <har 文件>');
  process.exit(1);
}

const har = JSON.parse(fs.readFileSync(file, 'utf8'));
const entries = (har.log && har.log.entries) || [];
console.log('HAR 条目', entries.length);

const unesc = (s) =>
  String(s || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');

const tag = (xml, name) => {
  const m = xml.match(new RegExp('<' + name + '>([\\s\\S]*?)</' + name + '>'));
  return m ? unesc(m[1]) : '';
};

const parse = (xml) => {
  const code = (xml.match(/<vpCode>(\d+)<\/vpCode>/) || [])[1] || '';
  return {
    code,
    totalCount: Number(tag(xml, 'totalCount')) || 0,
    averageRating: Number(tag(xml, 'averageRating')) || 0,
    distribution: {
      5: Number(tag(xml, 'rating5Count')) || 0,
      4: Number(tag(xml, 'rating4Count')) || 0,
      3: Number(tag(xml, 'rating3Count')) || 0,
      2: Number(tag(xml, 'rating2Count')) || 0,
      1: Number(tag(xml, 'rating1Count')) || 0,
    },
    reviews: [...xml.matchAll(/<reviews>([\s\S]*?)<\/reviews>/g)].map((m) => ({
      alias: tag(m[1], 'alias'),
      rating: Number(tag(m[1], 'rating')) || 0,
      date: (tag(m[1], 'date') || '').slice(0, 10),
      text: tag(m[1], 'comment') || tag(m[1], 'taggedComment') || '',
      like: Number(tag(m[1], 'like')) || 0,
    })),
  };
};

const store = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { byCode: {} };
if (!store.byCode) store.byCode = {};

let hit = 0;
let merged = 0;
for (const e of entries) {
  const url = e.request && e.request.url;
  if (!url || !/paginatedReviews/i.test(url)) continue;
  const code = (url.match(/products\/(\d+)\//) || [])[1];
  if (!code) continue;
  const text = (e.response && e.response.content && e.response.content.text) || '';
  if (!text || !text.includes('<reviewList')) continue;
  const p = parse(text);
  if (!p.code) continue;
  const prev = store.byCode[code];
  if (prev) {
    const seen = new Set((prev.reviews || []).map((r) => r.date + '|' + r.text));
    for (const r of p.reviews) if (!seen.has(r.date + '|' + r.text)) prev.reviews.push(r);
    prev.totalCount = p.totalCount || prev.totalCount;
    prev.averageRating = p.averageRating || prev.averageRating;
    const d = p.distribution;
    if (d && ['5', '4', '3', '2', '1'].some((k) => d[k] > 0)) prev.distribution = d;
    merged++;
  } else {
    store.byCode[code] = p;
    hit++;
  }
}

store.generatedAt = new Date().toISOString();
store.source = 'browser HAR import (api.pns.hk paginatedReviews)';
store.count = Object.keys(store.byCode).length;
fs.writeFileSync(OUT, JSON.stringify(store, null, 1), 'utf8');
console.log(`导入完成：新增 ${hit} 个商品，合并 ${merged} 个；库内共 ${store.count} 个商品`);
