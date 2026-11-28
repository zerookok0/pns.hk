import fs from 'node:fs';
fs.appendFileSync(
  'site/assets/base.css',
  `

/* 手机端 chips 计数抬到 12px */
@media (max-width: 767px) {
  .pns-subchip em,
  .pns-chips .pns-chip em { font-size: 12px !important; }
}
`,
  'utf8'
);
console.log('appended chip em font fix');
