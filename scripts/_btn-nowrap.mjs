import fs from 'node:fs';

fs.appendFileSync(
  'site/assets/base.css',
  `

/* 双按钮必须同排（原站 CSS 的 width/nowrap 会把它挤到下一行被裁掉） */
.pns-card .preview-controll-btn {
  display: flex !important;
  flex-wrap: nowrap !important;
  gap: 8px !important;
  width: 100% !important;
}
.pns-card .preview-controll-btn .btn,
.pns-card .preview-controll-btn .btn-ash,
.pns-card .preview-controll-btn .btn-secondary-sm {
  display: inline-flex !important;
  flex: 1 1 0 !important;
  min-width: 0 !important;
  width: auto !important;
  max-width: none !important;
  visibility: visible !important;
  opacity: 1 !important;
}
`,
  'utf8'
);
console.log('appended nowrap buttons CSS');
