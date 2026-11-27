import fs from 'node:fs';

const file = 'site/assets/base.css';
const add = `

/* hero 图完整显示（不裁字），按原站 banner 比例留白 */
.pns-hero { aspect-ratio: 1360 / 620; background: #e9f4fd; }
.pns-slide-link img { object-fit: contain; background: #e9f4fd; }
@media (max-width: 767px) {
  .pns-hero { aspect-ratio: 4 / 3; background: #e9f4fd; }
  .pns-slide-link img { object-fit: contain; }
}

/* ---------------- 首页快速链接行（原站 QL：圆形图标 + 文字，横排可滑） ---------------- */
.pns-quick { margin: 4px 0 22px; background: #fff; border-radius: 8px; padding: 14px 8px 10px; }
.pns-quick-row {
  display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.pns-quick-row::-webkit-scrollbar { height: 0; }
.pns-quick-item {
  flex: 1 0 84px; max-width: 120px; display: flex; flex-direction: column; align-items: center;
  gap: 6px; padding: 6px 2px; text-align: center; color: var(--pns-ink);
}
.pns-quick-item .ic {
  width: 52px; height: 52px; border-radius: 50%; background: #f2f8fd;
  display: flex; align-items: center; justify-content: center; font-size: 24px;
}
.pns-quick-item b { font-size: 12.5px; font-weight: 500; line-height: 1.3; }
.pns-quick-item:hover .ic { background: #e2f0fb; }
.pns-quick-head {
  display: flex; align-items: center; gap: 10px; padding: 0 6px 10px;
  font-size: 18px; font-weight: 700; color: var(--pns-ink);
}
@media (max-width: 767px) {
  .pns-quick-item { flex: 0 0 76px; }
  .pns-quick-item .ic { width: 46px; height: 46px; font-size: 21px; }
  .pns-quick-item b { font-size: 12px; }
}
`;

fs.appendFileSync(file, add, 'utf8');
console.log('appended', add.length);
