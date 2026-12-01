#!/usr/bin/env node
/**
 * 解析火山 PDP（raw/pns/promo7/*.html）→ data/promo7.json
 * 用字段级正则抽取，兼容 OCC 的多种嵌套结构
 *   node scripts/parse-promo7.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'raw/pns/promo7';
const OUT = 'data/promo7.json';

const one = (h, re, dflt = '') => {
  const m = h.match(re);
  return m ? m[1] : dflt;
};
const numOf = (h, re, dflt = 0) => {
  const m = h.match(re);
  return m ? Number(m[1]) : dflt;
};

const products = [];
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.html'))) {
  const id = f.replace('.html', '');
  const raw = fs.readFileSync(path.join(DIR, f), 'utf8');
  if (raw.length < 50000) {
    console.log('跳过（疑似被拦）', id, raw.length);
    continue;
  }
  const h = raw.replace(/\\u002F/g, '/').replace(/\\u0022/g, '"').replace(/\\"/g, '"');

  const name =
    one(h, new RegExp(`"nameHtml":"([^"]{2,60})"`)) ||
    one(h, /"elabProductName":"([^"]{2,60})"/) ||
    one(h, /<h1[^>]*>([^<]{2,60})<\/h1>/);
  const brand =
    one(h, /"masterBrand":\{[^}]*?"name":"([^"]{1,40})"/) ||
    one(h, /"brand":\{[^}]*?"name":"([^"]{1,40})"/);
  const size = one(h, /"contentSizeUnit":"([^"]{1,20})"/) || one(h, /"size":"([^"]{1,20})"/);

  /* 价格：优先 variant 的 price，其次任一 formattedValue */
  const price =
    numOf(h, /"price":\{"currencyIso":"HKD","formattedValue":"\$([\d.]+)"/) ||
    numOf(h, /"elabPrice":\{[^}]*?"value":([\d.]+)/) ||
    numOf(h, /"priceData":\{[^}]*?"value":([\d.]+)/);
  const old =
    numOf(h, /"elabOldPrice":\{[^}]*?"value":([\d.]+)/) ||
    numOf(h, /"strikeThroughPrice":([\d.]+)/) ||
    price;

  const rating =
    Number(one(h, /"averageRating":([\d.]+)/, '0')) ||
    Number(one(h, /"reviewAvgRating":"?([\d.]+)/, '0')) ||
    0;
  const reviews =
    numOf(h, /"numberOfReviews":(\d+)/) ||
    numOf(h, /"productNumberOfReview":(\d+)/) ||
    0;
  const sold = numOf(h, /"sellQuantity":(\d+)/);
  const stock = numOf(h, /"stockLevel":(\d+)/);

  const img =
    one(h, new RegExp(`(https://medias\\.pns\\.hk/publishing/PNSHK-${id}-front-(?:prod|prodcat)\\.jpg[^"]*)`)) ||
    one(h, new RegExp(`(https://medias\\.pns\\.hk/publishing/[^"]*${id}[^"]*)`)) ||
    one(h, /"(https:\/\/medias\.pns\.hk\/publishing\/[^"]+-thumbnail\.jpg[^"]*)"/);

  const lv2name = one(h, /"level":2,"name":"([^"]{2,20})"/);
  const lv1name = one(h, /"level":1,"name":"([^"]{2,20})"/);
  const lv2code = one(h, /"code":"(0[4-8]\d{6})","level":2/) || one(h, /"level":2[\s\S]{0,80}?"code":"(\d{8})"/);

  const p = {
    code: 'BP_' + id,
    id,
    name,
    brand,
    size,
    priceReal: price,
    listReal: old > price ? old : price,
    rating: Math.round(rating * 10) / 10,
    reviews,
    sold,
    stock,
    cat: lv2code,
    catName: lv2name,
    l1Name: lv1name,
    image: img.split('?')[0],
  };
  if (!p.name || !p.priceReal) {
    console.log('解析不完整', id, JSON.stringify({ name: p.name, price: p.priceReal }));
    continue;
  }
  products.push(p);
}

fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), count: products.length, products }, null, 1));
console.log('[promo7] 解析', products.length, '个 →', OUT);
for (const p of products) {
  console.log(
    ' ',
    p.id.padEnd(7),
    ('$' + p.priceReal).padEnd(8),
    ('原 $' + p.listReal).padEnd(10),
    String(p.rating).padEnd(4),
    p.name.slice(0, 24).padEnd(26),
    p.size.padEnd(8),
    p.image ? 'img✓' : 'img✗'
  );
}
