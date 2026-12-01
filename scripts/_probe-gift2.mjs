import fs from 'node:fs';

/* 看每个 promo 商品的 topPromotion（满赠）与可用原图 URL */
for (const f of fs.readdirSync('raw/pns/promo7').filter((x) => x.endsWith('.html'))) {
  const id = f.replace('.html', '');
  const h = fs.readFileSync('raw/pns/promo7/' + f, 'utf8').replace(/\\u002F/g, '/').replace(/\\"/g, '"');

  const tp = h.indexOf('"topPromotion"');
  let promotion = null;
  if (tp > 0) {
    const seg = h.slice(tp, tp + 900);
    const desc = (seg.match(/"description":"([^"]*)"/) || [])[1] || '';
    const long = (seg.match(/"longDescription":"([^"]*)"/) || [])[1] || '';
    const end = (seg.match(/"endDate":"([^"]*)"/) || [])[1] || '';
    const title = (seg.match(/"title":"([^"]*)"/) || [])[1] || '';
    if (desc || long) promotion = { desc, long, end, title };
  }

  /* 主图（zoom / product 优先，其次 thumbnail） */
  const zoom = (h.match(new RegExp(`"zoom":\\{[^}]*"url":"(https://medias\\.pns\\.hk/publishing/[^"]*${id}[^"]*)"`)) || [])[1];
  const prod = (h.match(new RegExp(`(https://medias\\.pns\\.hk/publishing/[^"]*${id}[^"]*-prod\\.jpg[^"]*)`)) || [])[1];
  const thumb = (h.match(new RegExp(`(https://medias\\.pns\\.hk/publishing/[^"]*${id}[^"]*thumbnail[^"]*)`)) || [])[1];

  console.log(
    id.padEnd(8),
    promotion ? '滿贈: ' + (promotion.desc || promotion.long).slice(0, 30) : '無滿贈',
    '| img:', (zoom || prod || thumb || '').split('/').pop()
  );
}
