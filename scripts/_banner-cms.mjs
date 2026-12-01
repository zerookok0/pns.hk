import fs from 'node:fs';
const h = fs.readFileSync('raw/pns/www-pns-hk-zh-hk.html', 'utf8');
const u = h.replace(/\\u002F/g, '/').replace(/\\"/g, '"').replace(/\\u003C/g, '<').replace(/\\u003E/g, '>');

for (const key of ['HB-Food-B1G1-20261203-C', 'HB-Food-Vitasoy50', 'HB-Food-Meat-20261203']) {
  const i = u.indexOf(key);
  if (i < 0) { console.log('未找到', key); continue; }
  console.log('\n===== ' + key + ' =====');
  console.log(u.slice(Math.max(0, i - 2200), i + 900));
}
