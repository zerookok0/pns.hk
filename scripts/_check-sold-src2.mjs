import fs from 'node:fs';
const IDS = ['154127', '381651', '434810', '463118', '162147', '391461'];
for (const id of IDS) {
  const p = 'raw/pns/promo7/' + id + '.html';
  const raw = fs.readFileSync(p, 'utf8');
  const h = raw.replace(/\\u002F/g, '/').replace(/\\"/g, '"');
  const sq = [...new Set((h.match(/"sellQuantity":(\d+)/g) || []))].slice(0, 3);
  const msg = [...new Set((h.match(/"sellQuantityMsg":"([^"]*)"/g) || []))].slice(0, 3);
  const rev = [...new Set((h.match(/"productNumberOfReview":(\d+)/g) || []))].slice(0, 3);
  console.log(id.padEnd(8), 'sold:', sq.join(',') || '-', '| msg:', msg.join(',') || '-', '| rev:', rev.join(',') || '-');
}
