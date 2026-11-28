import fs from 'node:fs';
const css = `

/* 手机端：筛选 chips 与下拉统一 40px */
@media (max-width: 767px) {
  .pns-chip, .pns-subchip, .pns-toolbar .pns-chip { min-height: 40px; }
  .pns-select, .pns-toolbar .pns-select, .pns-field select, .pns-field input {
    min-height: 40px;
    height: 40px;
  }
}
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('appended 40px chips/select CSS');
