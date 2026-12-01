import fs from 'node:fs';

/* hero 比例改为裁切后的真实比例，避免上下留白；条款条样式 */
fs.appendFileSync(
  'site/assets/base.css',
  `

/* 轮播比例对齐裁切后的原站 banner（1308 x 636） */
.pns-hero { aspect-ratio: 1308 / 636; }
@media (max-width: 767px) { .pns-hero { aspect-ratio: 1308 / 636; } }

/* 轮播条款条（随当前 banner 切换，日期为站点控制） */
.pns-hero-terms {
  margin: 10px 0 16px;
  padding: 10px 14px;
  border-radius: 6px;
  background: #eef4ff;
  border: 1px solid #cfe0ff;
  color: #2f4a8a;
  font-size: 12.5px;
  line-height: 1.7;
}
.pns-hero-terms b { color: #d81f00; font-weight: 700; margin-right: 4px; }
@media (max-width: 767px) {
  .pns-hero-terms { font-size: 12px; padding: 8px 10px; }
}
`,
  'utf8'
);
console.log('CSS：hero 比例 + 条款条样式');
