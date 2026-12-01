import fs from 'node:fs';

const h = fs.readFileSync('raw/pns/www-pns-hk-zh-hk.html', 'utf8');

for (const key of ['HB-Food-B1G1', 'HB-Food-Meat', 'HB-Food-Vitasoy50', 'HB-Food-Knorr', 'HB-Food-Greatwall', 'HB-Food-Garden', 'HB-Food-FV1', 'HB-DoubleHappiness', 'HB-Food-Caseoffer', 'HB-Food-redemption100', 'HB-Food-B2at1', 'HB-Food-LKKabalone', 'HB-Food-WanchaiFerry', 'HB-Food-WineCatPro', 'HB-Food-DeMaE']) {
  const i = h.indexOf(key + '-');
  if (i < 0) continue;
  const seg = h.slice(Math.max(0, i - 1400), i + 200);
  const alt = [...seg.matchAll(/alt="([^"]{6,400})"/g)].map((m) => m[1]).pop();
  console.log('• ' + key);
  console.log('   ', alt ? alt.replace(/image$/, '').trim() : '(无 alt)');
}
