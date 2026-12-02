#!/usr/bin/env node
/**
 * 从 Wayback 抓取源站真实评价接口快照（XML），解析成 data/reviews-real.json
 *   node scripts/harvest-reviews-real.mjs
 *
 * 接口形态：https://api.pns.hk/api/v2/pnshk/products/<code>/paginatedReviews?...
 * 返回：pagination / ratingSummary（5-1 星真实分布）/ reviews[]（真实昵称、正文、日期、星级、点赞）
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const PROXY = 'http://127.0.0.1:7890';
const CDX = 'raw/pns/_cdx-reviews.json';
const OUT = 'data/reviews-real.json';
const DIR = 'raw/pns/reviews-wb';
fs.mkdirSync(DIR, { recursive: true });

const rows = JSON.parse(fs.readFileSync(CDX, 'utf8')).slice(1);
console.log('快照条数', rows.length);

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
  const totalCount = Number(tag(xml, 'totalCount')) || 0;
  const avg = Number(tag(xml, 'averageRating')) || 0;
  const dist = {
    5: Number(tag(xml, 'rating5Count')) || 0,
    4: Number(tag(xml, 'rating4Count')) || 0,
    3: Number(tag(xml, 'rating3Count')) || 0,
    2: Number(tag(xml, 'rating2Count')) || 0,
    1: Number(tag(xml, 'rating1Count')) || 0,
  };
  const reviews = [];
  for (const m of xml.matchAll(/<reviews>([\s\S]*?)<\/reviews>/g)) {
    const b = m[1];
    reviews.push({
      alias: tag(b, 'alias'),
      rating: Number(tag(b, 'rating')) || 0,
      date: (tag(b, 'date') || '').slice(0, 10),
      text: tag(b, 'comment') || tag(b, 'taggedComment') || '',
      like: Number(tag(b, 'like')) || 0,
      status: tag(b, 'approvalStatus'),
    });
  }
  return { code, totalCount, averageRating: avg, distribution: dist, reviews };
};

const store = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { byCode: {} };
if (!store.byCode) store.byCode = {};

let ok = 0;
for (const r of rows) {
  const ts = r[1];
  const url = r[2];
  const code = (url.match(/products\/(\d+)\//) || [])[1];
  if (!code) continue;
  if (store.byCode[code] && store.byCode[code].reviews && store.byCode[code].reviews.length) {
    console.log('已有', code);
    continue;
  }
  const file = `${DIR}/${code}.xml`;
  if (!fs.existsSync(file)) {
    try {
      execFileSync('curl.exe', [
        '-s', '-L', '--compressed', '--max-time', '70', '-x', PROXY,
        '-o', file, '-w', '%{http_code}',
        `https://web.archive.org/web/${ts}id_/${url}`,
      ], { encoding: 'utf8' });
    } catch (e) {}
    await new Promise((res) => setTimeout(res, 800));
  }
  if (!fs.existsSync(file) || fs.statSync(file).size < 100) {
    console.log('抓取失败', code);
    continue;
  }
  const xml = fs.readFileSync(file, 'utf8');
  if (!xml.includes('<reviewList')) {
    console.log('非评价 XML', code, xml.slice(0, 60).replace(/\s+/g, ' '));
    continue;
  }
  const p = parse(xml);
  store.byCode[code] = p;
  ok++;
  console.log(`✓ ${code}  总数 ${p.totalCount}  均分 ${p.averageRating}  本页 ${p.reviews.length} 条  分布 5★${p.distribution[5]} 4★${p.distribution[4]} 3★${p.distribution[3]} 2★${p.distribution[2]} 1★${p.distribution[1]}`);
}

store.generatedAt = new Date().toISOString();
store.source = 'Wayback archived api.pns.hk paginatedReviews snapshots';
store.count = Object.keys(store.byCode).length;
fs.writeFileSync(OUT, JSON.stringify(store, null, 1), 'utf8');
console.log(`\n[reviews-real] 写入 ${OUT}：${store.count} 个商品，本次新增 ${ok}`);
