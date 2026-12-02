#!/usr/bin/env node
/**
 * 模拟 Cloudflare Pages 的干净构建：按 git ls-files 复制跟踪文件到空目录，再跑 build
 *   node scripts/test-clean-build.mjs
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TMP = path.resolve(ROOT, '..', '_cleanbuild_test');

fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean);
console.log('1) 跟踪文件', files.length, '个，复制到临时目录');

let copied = 0;
let bytes = 0;
for (const rel of files) {
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) continue;
  const dst = path.join(TMP, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  copied++;
  bytes += fs.statSync(src).size;
}
console.log(`   复制 ${copied} 个 / ${(bytes / 1048576).toFixed(1)} MB`);

console.log('\n2) 执行 node scripts/build.mjs（干净目录）');
let ok = true;
try {
  const out = execFileSync('node', ['scripts/build.mjs'], { cwd: TMP, encoding: 'utf8' });
  console.log(out.trim());
} catch (e) {
  ok = false;
  console.log('   ✗ 构建失败');
  console.log(String(e.stdout || '').slice(-1200));
  console.log(String(e.stderr || '').slice(-1200));
}

if (ok) {
  const dist = path.join(TMP, 'dist');
  let n = 0;
  let b = 0;
  const walk = (p) => {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const f = path.join(p, e.name);
      if (e.isDirectory()) walk(f);
      else {
        n++;
        b += fs.statSync(f).size;
      }
    }
  };
  if (fs.existsSync(dist)) walk(dist);
  console.log(`\n3) dist: ${n} 个文件 / ${(b / 1048576).toFixed(1)} MB`);
  for (const need of ['index.html', 'checkout.html', 'order/index.html', 'assets/base.css', 'data/home.json', 'data/reviews-real.json', '_headers', '_redirects', 'bp/connector.js']) {
    console.log('   ', fs.existsSync(path.join(dist, need)) ? 'OK ' : '缺失', need);
  }
  /* 最大单文件（Pages 单文件上限 25MB） */
  let max = { size: 0, file: '' };
  const walkMax = (p) => {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const f = path.join(p, e.name);
      if (e.isDirectory()) walkMax(f);
      else {
        const s = fs.statSync(f).size;
        if (s > max.size) max = { size: s, file: path.relative(dist, f) };
      }
    }
  };
  walkMax(dist);
  console.log(`    最大单文件: ${max.file} ${(max.size / 1048576).toFixed(2)} MB`);
} else {
  console.log('\n构建在干净检出上跑不通，需要修');
}
console.log('\n临时目录:', TMP);
