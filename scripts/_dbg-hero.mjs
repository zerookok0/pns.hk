import fs from 'node:fs';
const t = fs.readFileSync('scripts/gen-catalog.mjs', 'utf8');
const marks = ['const hero = [', 'const home = {', "write('home.json'", 'promo7: promo7', 'tiles,', 'hero,'];
for (const m of marks) {
  const i = t.indexOf(m);
  console.log(m.padEnd(22), 'idx', i, i > 0 ? JSON.stringify(t.slice(i, i + 60).replace(/\s+/g, ' ')) : '');
}
console.log('\n--- home 对象定义区 ---');
const hi = t.indexOf('const home = {');
console.log(t.slice(hi, hi + 400));
