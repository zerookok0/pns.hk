import fs from 'node:fs';
// 修复 _check-dates.mjs 与 _shot-promo7b.mjs 里被错误替换的 BASE 用法
for (const f of ['scripts/_check-dates.mjs', 'scripts/_shot-promo7b.mjs', 'scripts/_shot3.mjs']) {
  if (!fs.existsSync(f)) continue;
  let t = fs.readFileSync(f, 'utf8');
  const before = t;
  t = t.replace(/b\.goto\('\\?\$\{BASE\}/g, "b.goto(BASE + '");
  t = t.replace(/b\.goto\('\$\{BASE\}/g, "b.goto(BASE + '");
  t = t.replace(/await b\.goto\(BASE \+ '([^']*)',/g, "await b.goto(BASE + '$1',");
  fs.writeFileSync(f, t, 'utf8');
  console.log(f, before === t ? '(未变)' : '已修复');
  const m = t.match(/b\.goto\([^\n]*/g) || [];
  m.slice(0, 2).forEach((x) => console.log('   ', x.trim().slice(0, 90)));
}
