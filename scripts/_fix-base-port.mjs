import fs from 'node:fs';
for (const f of ['scripts/_check-hero-terms.mjs', 'scripts/_check-dates.mjs', 'scripts/_shot-promo7b.mjs', 'scripts/_shot3.mjs']) {
  if (!fs.existsSync(f)) continue;
  let t = fs.readFileSync(f, 'utf8');
  if (t.includes('process.argv[2]')) {
    console.log('已有参数', f);
    continue;
  }
  t = t.replace(
    /const BASE = '[^']*';/,
    "const BASE = process.argv[2] || 'http://127.0.0.1:4200';"
  );
  t = t.replace(/http:\/\/127\.0\.0\.1:4182/g, '${BASE}');
  t = t.replace(/b\.goto\('http:\/\/127\.0\.0\.1:4200'/g, "b.goto(BASE + '");
  fs.writeFileSync(f, t, 'utf8');
  console.log('已参数化', f);
}
