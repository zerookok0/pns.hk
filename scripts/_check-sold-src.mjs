import fs from 'node:fs';
const IDS = ['154127', '381651', '434810', '463118', '162147', '391461'];
for (const id of IDS) {
  const p = 'raw/pns/promo7/' + id + '.html';
  if (!fs.existsSync(p)) {
    console.log(id, '缺文件');
    continue;
  }
  const h = fs.readFileSync(p, 'utf8');
  const sq = (h.match(/"sellQuantity":(\d+)/g) || []).slice(0, 3);
  const msg = (h.match(/"sellQuantityMsg":"([^"]*)"/g) || []).slice(0, 3);
  const rev = (h.match(/"productNumberOfReview":(\d+)/g) || []).slice(0, 3);
  const rating = (h.match(/"reviewAvgRating":"?([\d.]+)/g) || []).slice(0, 2);
  console.log(id.padEnd(8), 'sold:', sq.join(',') || '-', '| msg:', msg.join(',') || '-', '| rev:', rev.join(',') || '-', '| rating:', rating.join(',') || '-');
}
