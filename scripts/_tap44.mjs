import fs from 'node:fs';

const css = `

/* 手机端把关键按钮抬到 44px 触控高 */
@media (max-width: 767px) {
  #pns-src-cart { min-height: 44px; min-width: 44px; }
  .pns-card .preview-controll-btn .btn { height: 44px; font-size: 13px; }
  .pns-toolbar .pns-select,
  .pns-chips .pns-chip,
  .pns-subchips .pns-subchip { min-height: 40px; }
  .pns-cart .c-qty button,
  .c-del,
  .pns-linklike { min-height: 40px; }
}
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('appended 44px tap CSS');
