import fs from 'node:fs';
const rr = JSON.parse(fs.readFileSync('data/reviews-real.json', 'utf8'));
const cat = JSON.parse(fs.readFileSync('data/catalog.json', 'utf8'));
const byId = new Map(cat.products.map((p) => [String(p.id), p]));

for (const [code, v] of Object.entries(rr.byCode)) {
  const ours = byId.get(code);
  const texts = v.reviews.filter((r) => r.text);
  console.log(
    code.padEnd(8),
    ours ? '★本店有' : '       ',
    '总数', String(v.totalCount).padStart(3),
    '均分', String(v.averageRating).padStart(4),
    '正文', texts.length,
    texts.length ? '| ' + texts[0].text.slice(0, 24) : ''
  );
}
