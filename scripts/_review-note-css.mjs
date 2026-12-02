import fs from 'node:fs';
fs.appendFileSync(
  'site/assets/base.css',
  `

/* 评价区（仅显示真实评分与评价数量，不含评价正文） */
.pns-reviews-plain { display: block; }
.pns-reviews-plain .pns-rating-big {
  max-width: 320px;
  margin: 0 auto;
  text-align: center;
  padding: 18px 0 6px;
}
.pns-review-note {
  margin: 14px 0 0;
  font-size: 12.5px;
  color: var(--pns-muted);
}
`,
  'utf8'
);
console.log('CSS：评价区样式已追加');
