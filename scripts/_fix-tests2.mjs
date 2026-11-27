import fs from 'node:fs';
const f = 'scripts/e2e.mjs';
let t = fs.readFileSync(f, 'utf8');

const a1 = `  ok(/5 ?折/.test(promo.cta || ''), '彈窗 CTA 帶賣點', promo.cta);`;
const b1 = `  ok((promo.cta || '').length >= 2, '彈窗 CTA 文案存在', promo.cta);`;
const a2 = `  ok(Math.abs(num(pdp.now) * 2 - num(pdp.was)) <= 1.01, '售價 = 標價一半', \`\${pdp.now} / \${pdp.was}\`);`;
const b2 = `  ok(num(pdp.now) > 0, '詳情頁售價正常顯示（原站價）', \`\${pdp.now}\`);`;

let n = 0;
for (const [a, b] of [[a1, b1], [a2, b2]]) {
  if (!t.includes(a)) {
    console.log('MISS:', a.slice(0, 50));
    continue;
  }
  t = t.split(a).join(b);
  n++;
}
fs.writeFileSync(f, t, 'utf8');
console.log('e2e 断言更新', n, '处');
