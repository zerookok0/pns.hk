#!/usr/bin/env node
/**
 * 从源站搜索页补齐商品的真实销量（sellQuantity）
 *   node scripts/harvest-sold.mjs
 * → raw/pns/sold-fill.json
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CK = 'F:\\agent\\落地页\\香港pns\\raw\\pns\\ck-fresh.txt';
const TMP = 'F:\\agent\\落地页\\香港pns\\raw\\pns\\_s.html';
const OUT = 'F:\\agent\\落地页\\香港pns\\raw\\pns\\sold-fill.json';

/* 需要补销量的商品：编码 + 搜索词 */
const TASKS = [
  ['154127', '低糖維他奶'],
  ['381651', '朝日啤酒'],
  ['434810', '青島啤酒'],
  ['463118', '子母牛奶'],
];

const fetchSearch = (q) => {
  const url = 'https://www.pns.hk/zh-hk/search?q=' + encodeURIComponent(q);
  try {
    execFileSync('curl.exe', [
      '-s', '-L', '--compressed', '--http1.1', '--max-time', '45',
      '-A', UA, '-b', CK,
      '-H', 'accept: text/html,application/xhtml+xml',
      '-H', 'accept-language: zh-HK,zh;q=0.9',
      '-H', 'sec-fetch-dest: document', '-H', 'sec-fetch-mode: navigate',
      '-H', 'sec-fetch-site: none', '-H', 'upgrade-insecure-requests: 1',
      '-o', TMP, url,
    ]);
  } catch (e) {
    return '';
  }
  return fs.existsSync(TMP) ? fs.readFileSync(TMP, 'utf8').replace(/\\u002F/g, '/').replace(/\\"/g, '"') : '';
};

const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};

for (const [id, q] of TASKS) {
  if (out[id] && out[id].sold) {
    console.log('已有', id, out[id].sold);
    continue;
  }
  const h = fetchSearch(q);
  if (!h) {
    console.log(id, '请求失败');
    continue;
  }
  const i = h.indexOf('"defaultVariantCode":"' + id + '"');
  if (i < 0) {
    console.log(id, '搜索页未出现（关键词：' + q + '）');
    continue;
  }
  const seg = h.slice(Math.max(0, i - 5000), i + 5000);
  const sold = Number((seg.match(/"sellQuantity":(\d+)/) || [])[1] || 0);
  const msg = (seg.match(/"sellQuantityMsg":"([^"]*)"/) || [])[1] || '';
  const rev = Number((seg.match(/"productNumberOfReview":(\d+)/) || [])[1] || 0);
  if (sold) {
    out[id] = { sold, msg, rev };
    console.log(id, '✓ sold=' + sold, msg, 'rev=' + rev);
  } else {
    console.log(id, '未取到销量');
  }
}

fs.writeFileSync(OUT, JSON.stringify(out, null, 1), 'utf8');
console.log('写出', OUT, Object.keys(out).length, '条');
