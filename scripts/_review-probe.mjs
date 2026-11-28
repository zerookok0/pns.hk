import fs from 'node:fs';

const f = 'raw/pns/pdp-104204.html';
if (!fs.existsSync(f)) {
  console.log('缺 PDP 样本');
  process.exit(0);
}
const raw = fs.readFileSync(f, 'utf8');
const h = raw.replace(/\\u002F/g, '/').replace(/\\"/g, '"');

for (const kw of ['reviewText', 'reviewerName', 'reviewDate', 'rating', 'reviewer', 'comment', 'helpful', 'totalReview', 'reviews']) {
  console.log(kw.padEnd(14), h.split(kw).length - 1);
}

const i = h.indexOf('reviewText');
console.log('\nreviewText 上下文:');
console.log(i > 0 ? JSON.stringify(h.slice(Math.max(0, i - 400), i + 300)) : '(none)');
