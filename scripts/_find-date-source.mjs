import fs from 'node:fs';

const files = ['raw/pns/www-pns-hk-zh-hk.html', 'raw/pns/render-live.html'];
for (const f of files) {
  if (!fs.existsSync(f)) continue;
  const h = fs.readFileSync(f, 'utf8');
  console.log('\n=== ' + f + ' ===');
  for (const kw of ['優惠期至', '12月3日', '12月30日', '12/3', '條款及細則', '受條款', '售完即止', '送完即止', '數量有限']) {
    const n = h.split(kw).length - 1;
    if (n) console.log('  ' + kw.padEnd(10), n);
  }
  const i = h.indexOf('優惠期至');
  if (i > 0) console.log('  上下文:', JSON.stringify(h.slice(Math.max(0, i - 300), i + 200)));
}
