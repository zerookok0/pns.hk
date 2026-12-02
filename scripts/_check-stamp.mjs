import fs from 'node:fs';

const idx = fs.readFileSync('dist/index.html', 'utf8');
console.log('--- dist/index.html 资源引用 ---');
[...idx.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).forEach((u) => console.log('  ', u));

const co = fs.readFileSync('dist/checkout.html', 'utf8');
const bp = [...co.matchAll(/(?:src|href)="(\/bp\/[^"]+)"/g)].map((m) => m[1]);
console.log('\n--- checkout.html 里的 /bp/ 引用（必须无 ?v=） ---');
bp.forEach((u) => console.log('  ', u));
const bad = bp.filter((u) => u.includes('?'));
console.log(bad.length ? '  ✗ 有被改写的: ' + bad.join(', ') : '  ✓ 全部保持原样');

const css = fs.readFileSync('dist/assets/base.css', 'utf8');
const imports = [...css.matchAll(/@import url\(([^)]+)\)/g)].map((m) => m[1]);
console.log('\n--- base.css @import ---');
imports.slice(0, 4).forEach((u) => console.log('  ', u));
