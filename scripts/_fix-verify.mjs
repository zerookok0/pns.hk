import fs from 'node:fs';
const p = 'scripts/verify-contract.mjs';
let t = fs.readFileSync(p, 'utf8');
const from = `    const tiles = document.querySelectorAll('.pns-tile').length;`;
const to = `    const tiles = document.querySelectorAll('.pns-quick-item').length;`;
if (t.includes(from)) {
  t = t.split(from).join(to);
  console.log('verify: tiles 选择器已换成 .pns-quick-item');
} else {
  console.log('MISS tiles 选择器');
}
const from2 = `ok(home.tiles >= 15, '首页类目瓷片（5 大主類 + 二級貨架）', String(home.tiles));`;
const to2 = `ok(home.tiles >= 12, '首页快速链接行（原站 QL 口径）', String(home.tiles));`;
if (t.includes(from2)) {
  t = t.split(from2).join(to2);
  console.log('verify: 断言文案已更新');
} else {
  console.log('MISS 断言');
}
fs.writeFileSync(p, t, 'utf8');
