import fs from 'node:fs';
const f = 'site/assets/product.js';
let t = fs.readFileSync(f, 'utf8');

/* 主图优先源站原图，失败回退本地 */
const from = `    <div class="pns-pdp-main"><img id="pns-pdp-img" src="\${p.image}" alt="\${PNS.esc(p.name)}" width="600" height="600"></div>`;
const to = `    <div class="pns-pdp-main"><img id="pns-pdp-img" src="\${p.imageSrc || p.image}" alt="\${PNS.esc(
      p.name
    )}" width="600" height="600" onerror="this.onerror=null;this.src='\${p.image}'" data-local="\${p.image}"></div>`;

let n = 0;
if (t.includes(from)) {
  t = t.split(from).join(to);
  n++;
  console.log('主图已改为源站原图优先');
} else console.log('MISS 主图');

/* 缩略图同步（三张同源，也走原图） */
const from2 = `    \${[p.image, p.image, p.image]`;
const to2 = `    \${[p.imageSrc || p.image, p.imageSrc || p.image, p.imageSrc || p.image]`;
if (t.includes(from2)) {
  t = t.split(from2).join(to2);
  n++;
  console.log('缩略图已同步');
} else console.log('MISS 缩略图');

fs.writeFileSync(f, t, 'utf8');
console.log('完成', n, '处');
