import fs from 'node:fs';

/* 1) 原站商品卡 DOM 结构树 */
const h = fs.readFileSync('raw/pns/www-pns-hk-zh-hk.html', 'utf8');
const i = h.indexOf('ProductPreview');
console.log('ProductPreview 首次出现位置', i);
if (i > 0) console.log('上下文:', JSON.stringify(h.slice(Math.max(0, i - 300), i + 500)));

/* 找 product-preview 自定义标签 */
for (const tag of ['e2-product-preview', 'product-preview', 'e2-product-thumbnail', 'pns-product-card']) {
  const n = (h.split(tag).length - 1);
  console.log(tag.padEnd(24), n);
}

/* 2) CSS 里 ProductPreview 结构（输出前 60 条选择器） */
const css = fs.readFileSync('raw/pns/inline-styles.css', 'utf8');
const sels = [...css.matchAll(/([^{}]+)\{[^}]*\}/g)].map((m) => m[1].trim()).filter((s) => /ProductPreview|product-preview/i.test(s));
console.log('\nProductPreview 选择器', sels.length);
console.log([...new Set(sels)].slice(0, 40).join('\n'));
