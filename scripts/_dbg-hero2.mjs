import fs from 'node:fs';
const t = fs.readFileSync('scripts/gen-catalog.mjs', 'utf8');
console.log('非 trim 引用:', t.split('HB-Food-B1G1-20261203-C.png').length - 1);
console.log('trim 引用:', t.split('-trim.png').length - 1);
console.log('hero 变量引用:', t.split(/\bhero\b/).length - 1);
// 打印 hero 变量所有出现位置
const re = /\bhero\b/g;
let m;
while ((m = re.exec(t))) {
  const line = t.slice(t.lastIndexOf('\n', m.index) + 1, t.indexOf('\n', m.index));
  console.log('  @' + m.index, line.trim().slice(0, 90));
}
