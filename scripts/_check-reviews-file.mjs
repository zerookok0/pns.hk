import fs from 'node:fs';
const t = fs.readFileSync('site/assets/reviews.js', 'utf8');
console.log('长度', t.length);
console.log('前 400 字：');
console.log(t.slice(0, 400));
console.log('\n含"評價"次数:', (t.match(/評價/g) || []).length);
console.log('含"半價"次数:', (t.match(/半價/g) || []).length);
