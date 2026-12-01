import fs from 'node:fs';

const css = `

/* ---------------- 首页「限時 7 折專區」 ---------------- */
.pns-promo7 { margin-bottom: 26px; }
.pns-promo7 .pns-section-head h2 {
  display: inline-flex; align-items: center; gap: 8px;
}
.pns-promo7 .pns-section-head h2::before {
  content: '7折';
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 38px; height: 22px; padding: 0 8px; border-radius: 4px;
  background: var(--pns-red); color: #fff; font-size: 13px; font-weight: 700;
}
.pns-promo7-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.pns-promo7 .pns-card { border-color: #ffd6cb; }
.pns-promo7 .pns-card .pns-badge.off { background: var(--pns-red); color: #fff; }

@media (max-width: 1023px) { .pns-promo7-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 767px) { .pns-promo7-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('appended promo7 CSS');
