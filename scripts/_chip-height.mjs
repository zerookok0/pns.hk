import fs from 'node:fs';
const css = `

/* 分类 chips：解除固定高度，手机端 40px / 桌面保持原视觉 */
.pns-subchip, .pns-chip { height: auto; }
@media (max-width: 767px) {
  .pns-subchip, .pns-chip { height: auto !important; min-height: 40px !important; padding: 8px 14px; }
}
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('appended chip height fix');
