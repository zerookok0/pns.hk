import fs from 'node:fs';
const f = 'scripts/e2e.mjs';
let t = fs.readFileSync(f, 'utf8');
const from = `        const el=c.querySelector('.pns-price');`;
const to = `        const el=c.querySelector('.currentPrice')||c.querySelector('.pns-price');`;
if (!t.includes(from)) console.log('MISS selector');
else {
  t = t.split(from).join(to);
  fs.writeFileSync(f, t, 'utf8');
  console.log('e2e 价格选择器已更新为 .currentPrice');
}
