#!/usr/bin/env node
/** 清理 img/ 里不在 catalog 中的孤立图片，控制 dist 体积与文件数 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMG = path.join(ROOT, 'img');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'catalog.json'), 'utf8'));
const keep = new Set(catalog.products.map((p) => String(p.id) + '.jpg'));

let removed = 0;
let bytes = 0;
for (const f of fs.readdirSync(IMG)) {
  if (!f.endsWith('.jpg')) continue;
  if (keep.has(f)) continue;
  const full = path.join(IMG, f);
  bytes += fs.statSync(full).size;
  fs.rmSync(full);
  removed++;
}
let kept = 0;
let keptBytes = 0;
for (const f of fs.readdirSync(IMG)) {
  if (!f.endsWith('.jpg')) continue;
  kept++;
  keptBytes += fs.statSync(path.join(IMG, f)).size;
}
const missing = [...keep].filter((f) => !fs.existsSync(path.join(IMG, f)));
console.log(`[prune] 删除 ${removed} 张（${(bytes / 1048576).toFixed(1)} MB），保留 ${kept} 张（${(keptBytes / 1048576).toFixed(1)} MB）`);
if (missing.length) console.log(`[prune] 缺图 ${missing.length} 张：${missing.slice(0, 10).join(',')}`);
