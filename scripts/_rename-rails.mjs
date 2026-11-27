import fs from 'node:fs';
const p = 'scripts/gen-catalog.mjs';
let t = fs.readFileSync(p, 'utf8');
const rep = [
  ["title: '本週熱賣 Top 20'", "title: '易賞錢會員價'"],
  ["sub: '全港最多人買嘅超市貨品'", "sub: '會員專享 · 全站再 5 折'"],
  ["title: '新鮮直送 · 今日到'", "title: '新貨上架'"],
  ["sub: '每日清晨上架'", "sub: '最新到貨 · 今日落單今日送'"],
];
for (const [a, b] of rep) {
  if (!t.includes(a)) console.log('MISS', a);
  t = t.split(a).join(b);
}
fs.writeFileSync(p, t, 'utf8');
console.log('rails renamed');
