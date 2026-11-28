import fs from 'node:fs';
fs.appendFileSync(
  'site/assets/base.css',
  `

/* 手机购物车角标字号抬到 12px */
@media (max-width: 767px) {
  .pns-mcart b[data-pns-cart-count] { font-size: 12px !important; min-width: 18px; height: 18px; }
}
`,
  'utf8'
);
console.log('appended cart badge font fix');
