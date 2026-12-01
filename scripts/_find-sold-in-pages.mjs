import fs from 'node:fs';
import path from 'node:path';

const IDS = ['154127', '381651', '434810', '463118', '113998', '349187'];
const dir = 'raw/pns/pages';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.html'));
console.log('扫描', files.length, '个类目页');

const found = new Map();
for (const f of files) {
  const raw = fs.readFileSync(path.join(dir, f), 'utf8');
  const h = raw.replace(/\\u002F/g, '/').replace(/\\"/g, '"');
  for (const id of IDS) {
    if (found.has(id)) continue;
    const i = h.indexOf('"defaultVariantCode":"' + id + '"');
    if (i < 0) continue;
    const seg = h.slice(Math.max(0, i - 3000), i + 3000);
    const sold = (seg.match(/"sellQuantity":(\d+)/) || [])[1] || '0';
    const msg = (seg.match(/"sellQuantityMsg":"([^"]*)"/) || [])[1] || '';
    const rev = (seg.match(/"productNumberOfReview":(\d+)/) || [])[1] || '0';
    const name = (seg.match(/"nameHtml":"([^"]*)"/) || [])[1] || '';
    found.set(id, { sold, msg, rev, name, file: f });
  }
}
for (const id of IDS) {
  const v = found.get(id);
  console.log(id.padEnd(8), v ? `sold=${v.sold} msg=${v.msg} rev=${v.rev} @${v.file}` : '未在任何类目页出现');
}
fs.writeFileSync('raw/pns/_sold-fill.json', JSON.stringify(Object.fromEntries(found), null, 1), 'utf8');
