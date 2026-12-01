#!/usr/bin/env node
/* 重新为 113998（長城牌火腿豬肉 罐頭）抓一张正确的图 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const search = (q) => {
  const url = 'https://cn.bing.com/images/async?q=' + encodeURIComponent(q) + '&first=0&count=24&mkt=zh-HK&adlt=off';
  let html = '';
  try {
    html = execFileSync('curl.exe', ['-s', '--compressed', '--max-time', '30', '-A', UA, '-H', 'accept-language: zh-HK,zh;q=0.9', url], { encoding: 'utf8' });
  } catch (e) {
    return [];
  }
  const out = [];
  for (const m of html.matchAll(/murl&quot;:&quot;(https?:\\?\/\\?\/[^&]+?)&quot;/g)) out.push(m[1].replace(/\\\//g, '/'));
  for (const m of html.matchAll(/"murl":"(https?:\\?\/\\?\/[^"]+?)"/g)) out.push(m[1].replace(/\\\//g, '/'));
  return [...new Set(out)];
};

const isJpg = (f) => {
  if (!fs.existsSync(f)) return false;
  const s = fs.statSync(f).size;
  if (s < 12000) return false;
  const b = fs.readFileSync(f);
  return b[0] === 0xff && b[1] === 0xd8;
};

const queries = ['長城牌 火腿豬肉 198g 罐頭', '長城牌 午餐肉 罐頭 198g'];
for (const q of queries) {
  const urls = search(q);
  console.log(q, '候选', urls.length);
  for (const u of urls.slice(0, 14)) {
    const tmp = 'raw/pns/_try-113998.jpg';
    try {
      execFileSync('curl.exe', ['-s', '-L', '--max-time', '40', '-A', UA, '-e', 'https://cn.bing.com/', '-o', tmp, u]);
    } catch (e) {
      continue;
    }
    if (isJpg(tmp)) {
      fs.copyFileSync(tmp, 'img/113998.jpg');
      fs.rmSync(tmp, { force: true });
      console.log('  ✓', u.slice(0, 80));
      process.exit(0);
    }
  }
}
console.log('未取到');
