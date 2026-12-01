import fs from 'node:fs';
const h = fs.readFileSync('raw/pns/www-pns-hk-zh-hk.html', 'utf8');
const i = h.indexOf('12月3日');
console.log('原始上下文（未转义）:');
console.log(JSON.stringify(h.slice(Math.max(0, i - 900), i + 300)));
console.log('\n--- 转义后的可读版 ---');
const u = h.slice(Math.max(0, i - 900), i + 300).replace(/\\u002F/g, '/').replace(/\\"/g, '"');
console.log(u);
