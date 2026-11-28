import fs from 'node:fs';
const css = `

/* 原站页脚/导航里的「展开-收起」按钮（button.expandCollapse）手机端抬到 40px */
@media (max-width: 767px) {
  button.expandCollapse,
  button.generic-link,
  .pns-src-shell .generic-link,
  footer .generic-link { min-height: 40px; display: inline-flex; align-items: center; }
}
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('appended expandCollapse tap CSS');
