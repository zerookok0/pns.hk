import fs from 'node:fs';

/* 平板（768）控件高度补齐 */
const css = `
@media (max-width: 1023px) {
  .pns-toolbar .pns-select,
  .pns-toolbar .pns-chip,
  .pns-chips .pns-chip,
  .pns-subchips .pns-subchip { min-height: 36px; }
}
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('appended tablet tap CSS');

/* 从原站 CSS 提取 .preview-product 的真实度量，供像素对齐参考 */
const src = fs.readFileSync('raw/pns/inline-styles.css', 'utf8');
const rules = [...src.matchAll(/([^{}]*preview-product[^{}]*)\{([^}]*)\}/g)].map((m) => [m[1].trim(), m[2].trim()]);
console.log('\n.preview-product 规则数', rules.length);
for (const [sel, body] of rules.slice(0, 14)) {
  if (/padding|font-size|margin|width|height|gap/.test(body)) {
    console.log(sel.replace(/\s+/g, ' ').slice(-70));
    console.log('   ', body.slice(0, 160));
  }
}
