import fs from 'node:fs';

const p = 'raw/pns/_search-test.html';
const h = fs.readFileSync(p, 'utf8').replace(/\\u002F/g, '/').replace(/\\"/g, '"');

const re = /"code":"(BP_\d+)"[\s\S]{0,6000}?"sellQuantity":(\d+)/g;
const found = [];
let m;
while ((m = re.exec(h))) {
  found.push({ id: m[1], sold: Number(m[2]) });
  if (found.length > 400) break;
}
console.log('提取到带销量的商品:', found.length);
console.log(found.slice(0, 15).map((f) => f.id + '=' + f.sold).join(', '));

const re2 = /"sellQuantity":(\d+)/g;
const all = [];
while ((m = re2.exec(h))) all.push(Number(m[1]));
console.log('sellQuantity 数字总数:', all.length);

/* 找我们要的 4 个 id */
const WANT = ['154127', '381651', '434810', '463118'];
for (const id of WANT) {
  const i = h.indexOf('"defaultVariantCode":"' + id + '"');
  if (i < 0) {
    console.log(id, '未出现');
    continue;
  }
  const seg = h.slice(Math.max(0, i - 4000), i + 4000);
  const sold = (seg.match(/"sellQuantity":(\d+)/) || [])[1] || '?';
  const msg = (seg.match(/"sellQuantityMsg":"([^"]*)"/) || [])[1] || '';
  const rev = (seg.match(/"productNumberOfReview":(\d+)/) || [])[1] || '?';
  console.log(id, 'sold=' + sold, 'msg=' + msg, 'rev=' + rev);
}
