import fs from 'node:fs';
const s = fs.readFileSync('raw/pns/page-store-finder.html', 'utf8');
const un = s.replace(/\\u002F/g, '/').replace(/\\"/g, '"');
console.log('字节', s.length);
for (const kw of ['storeName', 'StoreName', 'displayName', 'address', '荃灣', '沙田', '門市', '分店', 'latitude', 'longitude', 'storeCode']) {
  console.log(kw.padEnd(12), (un.split(kw).length - 1));
}
const i = un.indexOf('荃灣');
if (i > 0) console.log('\n荃灣 上下文:', JSON.stringify(un.slice(Math.max(0, i - 200), i + 200)));
