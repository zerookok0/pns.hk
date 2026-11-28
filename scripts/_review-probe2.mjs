import fs from 'node:fs';
const h = fs.readFileSync('raw/pns/pdp-104204.html', 'utf8').replace(/\\u002F/g, '/').replace(/\\"/g, '"');
for (const kw of ['pns-review', 'product-review', 'ProductReview', 'review-', 'star', 'Star', '評價', '評論', 'verified', 'Verified', 'reviewCount', 'averageRating']) {
  console.log(kw.padEnd(16), h.split(kw).length - 1);
}
const i = h.indexOf('pns-review');
if (i > 0) console.log('\ncontext:', JSON.stringify(h.slice(i - 200, i + 600)));
else {
  const j = h.indexOf('averageRating');
  console.log('\naverageRating ctx:', j > 0 ? JSON.stringify(h.slice(j - 300, j + 300)) : 'none');
}
