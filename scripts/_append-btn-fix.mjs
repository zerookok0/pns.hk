import fs from 'node:fs';
const css = `

/* 原站 CSS 让 .preview-controll-btn 仅 hover 显示，这里强制常显 */
.pns-card .preview-controll-btn,
.pns-card .preview-controll-btn .btn {
  opacity: 1 !important;
  visibility: visible !important;
  transform: none !important;
  display: inline-flex !important;
}
.pns-card .preview-controll-btn { display: flex !important; }
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('appended btn visibility fix');
