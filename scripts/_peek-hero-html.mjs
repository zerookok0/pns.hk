import fs from 'node:fs';
const t = fs.readFileSync('site/assets/home.js', 'utf8');
const i = t.indexOf('pns-hero-dots');
console.log('--- hero 区块结尾附近 ---');
console.log(t.slice(i - 100, i + 500));
console.log('\n--- services 附近 ---');
const j = t.indexOf('pns-services');
console.log(t.slice(Math.max(0, j - 260), j + 120));
