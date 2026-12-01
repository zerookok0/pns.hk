#!/usr/bin/env node
/**
 * 用 Bing 图片搜索补抓指定商品图（啤酒 / 維他奶）
 *   node scripts/promo7-images3.mjs
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const searchImages = (q) => {
  const url =
    'https://cn.bing.com/images/async?q=' +
    encodeURIComponent(q) +
    '&first=0&count=20&mkt=zh-HK&adlt=off&qft=';
  const args = ['-s', '--compressed', '--max-time', '30', '-A', UA, '-H', 'accept-language: zh-HK,zh;q=0.9', url];
  let html = '';
  try {
    html = execFileSync('curl.exe', args, { encoding: 'utf8' });
  } catch (e) {
    return [];
  }
  const out = [];
  for (const m of html.matchAll(/murl&quot;:&quot;(https?:\\?\/\\?\/[^&]+?)&quot;/g)) {
    out.push(m[1].replace(/\\\//g, '/'));
  }
  for (const m of html.matchAll(/"murl":"(https?:\\?\/\\?\/[^"]+?)"/g)) {
    out.push(m[1].replace(/\\\//g, '/'));
  }
  return [...new Set(out)];
};

const download = (url, out) => {
  const args = ['-s', '-L', '--max-time', '40', '-A', UA, '-e', 'https://cn.bing.com/', '-o', out, '-w', '%{http_code} %{size_download}', url];
  try {
    return execFileSync('curl.exe', args, { encoding: 'utf8' }).trim();
  } catch (e) {
    return 'ERR';
  }
};

const isImage = (f) => {
  if (!fs.existsSync(f)) return false;
  const sz = fs.statSync(f).size;
  if (sz < 8000) return false;
  const buf = fs.readFileSync(f);
  const jpg = buf[0] === 0xff && buf[1] === 0xd8;
  const png = buf[0] === 0x89 && buf[1] === 0x50;
  const webp = buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP';
  return jpg || png || (webp ? false : false);
};

const TASKS = [
  { id: '381651', q: '嘉士伯 啤酒 4 罐裝 500ml 超市' },
  { id: '154127', q: '維他奶 低糖 250ml 6 包裝' },
];

for (const t of TASKS) {
  const urls = searchImages(t.q);
  console.log(t.id, '候选图', urls.length);
  const out = 'img/' + t.id + '.jpg';
  let done = false;
  for (const u of urls.slice(0, 12)) {
    const tmp = 'raw/pns/_try-' + t.id + '.jpg';
    const r = download(u, tmp);
    if (isImage(tmp)) {
      fs.copyFileSync(tmp, out);
      fs.rmSync(tmp, { force: true });
      console.log('  ✓', r, u.slice(0, 70));
      done = true;
      break;
    }
  }
  if (!done) console.log('  ✗ 未取到可用图');
}
