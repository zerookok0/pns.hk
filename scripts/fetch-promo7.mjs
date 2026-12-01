#!/usr/bin/env node
/**
 * 抓取首页 7 折引流用的指定商品（用户提供 8 个 PDP 链接）
 *   node scripts/fetch-promo7.mjs
 * → raw/pns/promo7/*.html + data/promo7-raw.json
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const URLS = [
  'https://www.pns.hk/zh-hk/%E7%81%AB%E8%85%BF%E8%B1%AC%E8%82%89/p/BP_113998',
  'https://www.pns.hk/zh-hk/%E8%88%92%E9%81%A9%E9%81%94%E5%B0%88%E6%A5%AD%E6%8A%97%E6%95%8F%E8%AD%B7%E9%BD%A6%E7%BE%8E%E7%99%BD%E7%89%99%E8%86%8F/p/BP_349187',
  'https://www.pns.hk/zh-hk/%E5%95%A4%E9%85%924%E5%B7%A8%E7%BD%90%E8%A3%9D-%E5%8C%85%E8%A3%9D%E9%9A%A8%E6%A9%9F/p/BP_381651',
  'https://www.pns.hk/zh-hk/%E5%95%A4%E9%85%924%E5%B7%A8%E7%BD%90%E8%A3%9D/p/BP_434810',
  'https://www.pns.hk/zh-hk/6%E5%8C%85%E8%A3%9D%E4%BD%8E%E7%B3%96%E7%B6%AD%E4%BB%96%E5%A5%B6/p/BP_154127',
  'https://www.pns.hk/zh-hk/%E5%8F%AF%E5%8F%A3%E5%8F%AF%E6%A8%82%E6%B1%BD%E6%B0%B4-12%E7%BD%90%E8%A3%9D/p/BP_162147',
  'https://www.pns.hk/zh-hk/%E5%8E%9F%E7%AE%B1%E9%A6%99%E6%BB%91%E5%92%96%E5%95%A1/p/BP_391461',
  'https://www.pns.hk/zh-hk/%E5%A4%A9%E7%84%B6%E7%B4%94%E7%89%A7%E5%8E%9F%E5%91%B3%E7%89%9B%E5%A5%B6%E9%A3%B2%E5%93%81-%E5%85%A8%E8%84%82%E7%89%9B%E5%A5%B6/p/BP_463118',
];

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CK = 'raw/pns/ck-fresh.txt';
const DIR = 'raw/pns/promo7';
fs.mkdirSync(DIR, { recursive: true });

const num = (u) => (u.match(/BP_(\d+)/) || [])[1];

for (const url of URLS) {
  const id = num(url);
  const out = `${DIR}/${id}.html`;
  if (fs.existsSync(out) && fs.statSync(out).size > 200000) {
    console.log('cached', id);
    continue;
  }
  const args = [
    '-s', '-L', '--compressed', '--http1.1', '--max-time', '45',
    '-A', UA, '-b', CK,
    '-H', 'accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    '-H', 'accept-language: zh-HK,zh;q=0.9,en;q=0.8',
    '-H', 'sec-fetch-dest: document', '-H', 'sec-fetch-mode: navigate',
    '-H', 'sec-fetch-site: none', '-H', 'sec-fetch-user: ?1',
    '-H', 'upgrade-insecure-requests: 1',
    '-o', out, '-w', '%{http_code} %{size_download}',
    url,
  ];
  let r = 'ERR';
  try {
    r = execFileSync('curl.exe', args, { encoding: 'utf8' }).trim();
  } catch (e) {}
  console.log(r.padEnd(16), id);
}
