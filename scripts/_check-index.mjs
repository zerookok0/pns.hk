import fs from 'node:fs';
const h = fs.readFileSync('dist/index.html', 'utf8');
console.log('dist/index.html 大小', h.length);
console.log('含 pns-home:', h.includes('pns-home'));
console.log(h.slice(0, 700));
console.log('\n--- body 部分 ---');
const i = h.indexOf('<body');
console.log(h.slice(i, i + 600));
