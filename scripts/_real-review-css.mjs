import fs from 'node:fs';
fs.appendFileSync(
  'site/assets/base.css',
  `

/* 真实评价区（数据来自源站评价接口快照） */
.pns-reviews-real {
  display: grid;
  grid-template-columns: 190px 1fr;
  gap: 26px;
  align-items: start;
  padding: 6px 0 4px;
}
.pns-reviews-real .pns-rating-big-inline { text-align: center; }
.pns-reviews-real .pns-rating-big-inline .n {
  font-size: 42px; font-weight: 800; line-height: 1.1; color: var(--pns-ink);
}
.pns-reviews-real .pns-rating-big-inline .c { margin-top: 6px; font-size: 12.5px; color: var(--pns-muted); }
.pns-reviews-real .pns-rating-dist { margin: 0; }
.pns-reviews-real .pns-review-list { grid-column: 1 / -1; margin-top: 8px; }
@media (max-width: 767px) {
  .pns-reviews-real { grid-template-columns: 1fr; gap: 14px; }
}
`,
  'utf8'
);
console.log('CSS：真实评价区样式已追加');
