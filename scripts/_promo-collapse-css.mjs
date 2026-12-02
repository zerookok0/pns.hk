import fs from 'node:fs';

fs.appendFileSync(
  'site/assets/base.css',
  `

/* ---------------- 引流专区：默认前 10 款，其余折叠 ---------------- */
.pns-promo7-grid.pns-promo7-collapsed .pns-card:nth-child(n + 11) { display: none; }
.pns-promo7-more { display: flex; justify-content: center; margin: 18px 0 4px; }
.pns-promo7-toggle {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  min-height: 42px; padding: 0 26px;
  border: 1.5px solid var(--pns-blue-d); border-radius: 999px;
  background: #fff; color: var(--pns-blue-d);
  font-size: 14px; font-weight: 700; cursor: pointer;
}
.pns-promo7-toggle:hover { background: #eef4ff; }
.pns-promo7-toggle::after {
  content: '▾'; font-size: 12px; transform: translateY(-1px); transition: transform 0.2s;
}
.pns-promo7-toggle[aria-expanded='true']::after { transform: rotate(180deg) translateY(1px); }
@media (max-width: 767px) {
  .pns-promo7-toggle { width: 100%; min-height: 44px; font-size: 13.5px; }
}
`,
  'utf8'
);
console.log('CSS：引流折叠样式已追加');
