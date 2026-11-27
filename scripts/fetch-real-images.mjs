#!/usr/bin/env node
/**
 * 下载原站商品图到 img/<id>.jpg（720×720 白底），供 dist 本地化使用
 *
 *   node scripts/fetch-real-images.mjs            # 只下缺的
 *   node scripts/fetch-real-images.mjs --force    # 全部重下
 *
 * 用 curl 的 parallel + config 文件，比逐张 child_process 快得多。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REAL = path.join(ROOT, 'raw', 'pns', 'real-products.json');
const IMG = path.join(ROOT, 'img');
const CFG = path.join(ROOT, 'raw', 'pns', 'curl-images.cfg');
const FORCE = process.argv.includes('--force');
const SIZE = process.argv.find((a) => a.startsWith('--size='))?.split('=')[1] || '720_720';

if (!fs.existsSync(REAL)) {
  console.error('缺少 raw/pns/real-products.json，先跑 node scripts/harvest-real.mjs');
  process.exit(1);
}
fs.mkdirSync(IMG, { recursive: true });

const { products } = JSON.parse(fs.readFileSync(REAL, 'utf8'));
const lines = [];
let todo = 0;
let skip = 0;
const seen = new Set();
for (const p of products) {
  const id = String(p.id || '').replace(/^BP_/, '');
  if (!/^\d{4,9}$/.test(id) || seen.has(id)) continue;
  seen.add(id);
  const out = path.join(IMG, id + '.jpg');
  if (!FORCE && fs.existsSync(out) && fs.statSync(out).size > 2000) {
    skip++;
    continue;
  }
  if (!p.image) continue;
  const url = `${p.image}${p.image.includes('?') ? '&' : '?'}imageresize=${SIZE}`;
  lines.push('url = "' + url + '"');
  lines.push('output = "' + out.replace(/\\/g, '\\\\') + '"');
  todo++;
}

fs.writeFileSync(CFG, lines.join('\n') + '\n', 'utf8');
console.log(`[img] 需要下载 ${todo} 张，已有 ${skip} 张`);

if (todo) {
  try {
    execFileSync(
      'curl.exe',
      [
        '-s', '-Z', '--parallel-max', '8', '--retry', '3', '--retry-delay', '1',
        '--max-time', '60',
        '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
        '-H', 'accept: image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        '-H', 'referer: https://www.pns.hk/',
        '-K', CFG,
      ],
      { stdio: 'inherit', timeout: 1800000 }
    );
  } catch (e) {
    console.warn('[img] curl 部分失败（继续校验）:', String(e.message || '').slice(0, 120));
  }
}

/* 校验：数量 / 空文件 / 平均大小 */
let files = 0;
let bytes = 0;
let empty = 0;
for (const p of products) {
  const id = String(p.id || '').replace(/^BP_/, '');
  const f = path.join(IMG, id + '.jpg');
  if (!fs.existsSync(f)) continue;
  const s = fs.statSync(f).size;
  if (s < 2000) {
    empty++;
    continue;
  }
  files++;
  bytes += s;
}
console.log(`[img] 完成：有效 ${files} 张，异常 ${empty} 张，合计 ${(bytes / 1024 / 1024).toFixed(1)} MB`);
