import fs from 'node:fs';

const files = fs.readdirSync('raw/pns/promo7').filter((f) => f.endsWith('.html'));
for (const f of files.slice(0, 2)) {
  const raw = fs.readFileSync('raw/pns/promo7/' + f, 'utf8');
  const h = raw.replace(/\\u002F/g, '/').replace(/\\"/g, '"');
  const id = f.replace('.html', '');
  console.log('\n=== ' + id + ' ===');
  const urls = [...new Set([...h.matchAll(/"(https?:\/\/[^"]*(?:medias|dms)\.pns\.hk[^"]*)"/g)].map((m) => m[1]))];
  console.log('媒体 URL', urls.length);
  urls.slice(0, 6).forEach((u) => console.log('  ', u.slice(0, 160)));
  for (const kw of ['gift', 'Gift', 'freeItem', 'promotionTags', 'topPromotion', 'basketPromotion', '滿', '贈']) {
    console.log('  ' + kw.padEnd(16), h.split(kw).length - 1);
  }
  const gi = h.indexOf('"gift');
  if (gi > 0) console.log('  gift 上下文:', JSON.stringify(h.slice(gi - 100, gi + 300)));
  const ti = h.indexOf('"topPromotion"');
  if (ti > 0) console.log('  topPromotion:', JSON.stringify(h.slice(ti, ti + 320)));
}
