import fs from 'node:fs';
const p = 'scripts/e2e.mjs';
let t = fs.readFileSync(p, 'utf8');

const from = `  const navOk = await b.eval(\`
    const links = [...document.querySelectorAll('.pns-nav a')].map(a=>a.getAttribute('href'));
    return { n: links.length, hasPromo: links.includes('/promotions'), hasCat: links.some(h=>h&&h.startsWith('/c/')) };\`);
  ok(navOk.n >= 16, '頂部導航含全部分類', String(navOk.n));
  ok(navOk.hasPromo && navOk.hasCat, '導航含半價專區與類目連結');`;

const to = `  const navOk = await b.eval(\`
    const links = [...document.querySelectorAll('.pns-navigation-bar-container a')].map(a=>a.getAttribute('href'));
    return {
      n: links.length,
      hasCat: links.some(h=>h&&h.startsWith('/c/')),
      hasSearch: !!document.querySelector('#pns-search-input'),
      hasCart: !!document.querySelector('#pns-src-cart'),
      hasLogo: !!document.querySelector('#cx-header img[src*="logo"]'),
    };\`);
  ok(navOk.n >= 8, '頂部導航（原站二級分類條）', String(navOk.n));
  ok(navOk.hasCat && navOk.hasSearch && navOk.hasCart && navOk.hasLogo, '導航含類目 / 搜索框 / 購物車 / logo');`;

if (!t.includes(from)) {
  console.log('MISS nav block');
  process.exit(1);
}
t = t.split(from).join(to);
fs.writeFileSync(p, t, 'utf8');
console.log('e2e 导航断言已改为原站壳选择器');
