#!/usr/bin/env node
/**
 * 下载原站真实资源：logo、首页 banner、外链 CSS
 *   node scripts/fetch-src-assets.mjs
 * 落到 raw/pns/assets/ 下，供「像素级还原」比对与直接引用
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'raw/pns/assets';
fs.mkdirSync(OUT, { recursive: true });
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CK = 'F:\\agent\\落地页\\香港pns\\raw\\pns\\cookies2.txt';

const get = (url, out, referer = 'https://www.pns.hk/zh-hk/') => {
  if (fs.existsSync(out) && fs.statSync(out).size > 1500) return 'cached';
  const args = [
    '-s', '-L', '--compressed', '--http1.1', '--max-time', '45',
    '-A', UA, '-b', CK,
    '-H', 'accept: */*',
    '-H', `referer: ${referer}`,
    '-H', 'sec-ch-ua: "Chromium";v="131", "Not_A Brand";v="24"',
    '-H', 'sec-ch-ua-mobile: ?0', '-H', 'sec-ch-ua-platform: "Windows"',
    '-H', 'sec-fetch-dest: image', '-H', 'sec-fetch-mode: no-cors', '-H', 'sec-fetch-site: cross-site',
    '-o', out, '-w', '%{http_code} %{size_download}', url,
  ];
  try {
    return execFileSync('curl.exe', args, { encoding: 'utf8' }).trim();
  } catch (e) {
    return 'ERR';
  }
};

const assets = JSON.parse(fs.readFileSync('raw/pns/src-assets.json', 'utf8'));
const imgs = assets.imgs.filter((u) => /api\.pns\.hk\/medias\//.test(u));

const wanted = [];
for (const u of imgs) {
  const base = decodeURIComponent(u.split('/').pop().split('?')[0]).replace(/[^\w.\-]/g, '_');
  if (/logo/i.test(base) || /^HB-/.test(base) || /872x480|image-14/.test(base)) wanted.push([u, base]);
}

console.log('候选资源:', wanted.length);
for (const [url, name] of wanted.slice(0, 20)) {
  const out = path.join(OUT, name);
  const r = get(url, out);
  const size = fs.existsSync(out) ? fs.statSync(out).size : 0;
  console.log(' ', r.padEnd(16), String(size).padStart(8), name.slice(0, 46));
}

/* 外链 CSS：试三种头组合 */
const cssTargets = [
  ['https://www.pns.hk/styles-ABF57WF4.css', 'styles-ABF57WF4.css'],
  ['https://www.pns.hk/e2-home-page.css?version=2026102306lu', 'e2-home-page.css'],
];
for (const [url, name] of cssTargets) {
  const out = path.join(OUT, name);
  const variants = [
    ['doc', ['-H', 'accept: text/css,*/*;q=0.1', '-H', 'sec-fetch-dest: style', '-H', 'sec-fetch-mode: no-cors', '-H', 'sec-fetch-site: same-origin', '-H', 'sec-fetch-user: ?1', '-H', 'upgrade-insecure-requests: 1']],
    ['nav', ['-H', 'accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', '-H', 'sec-fetch-dest: document', '-H', 'sec-fetch-mode: navigate', '-H', 'sec-fetch-site: none', '-H', 'sec-fetch-user: ?1', '-H', 'upgrade-insecure-requests: 1']],
  ];
  for (const [tag, headers] of variants) {
    const args = ['-s', '-L', '--compressed', '--http1.1', '--max-time', '45', '-A', UA, '-b', CK, ...headers, '-o', out, '-w', '%{http_code} %{size_download}', url];
    let r = 'ERR';
    try {
      r = execFileSync('curl.exe', args, { encoding: 'utf8' }).trim();
    } catch (e) {}
    const size = fs.existsSync(out) ? fs.statSync(out).size : 0;
    console.log('  CSS', tag.padEnd(4), r.padEnd(14), String(size).padStart(8), name);
    if (size > 20000) break;
  }
}
