import fs from 'node:fs';
const t = `

/* ---------------- 首页「焦點推介」图片墙（原站第二屏） ---------------- */
.pns-focus-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.pns-focus-card {
  display: block;
  background: #fff;
  border: 1px solid var(--pns-line);
  border-radius: 8px;
  overflow: hidden;
  transition: box-shadow 0.18s, transform 0.18s;
}
.pns-focus-card:hover { box-shadow: 0 8px 22px rgba(23, 28, 48, 0.12); transform: translateY(-2px); }
.pns-focus-card img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 7;
  object-fit: cover;
  background: #f5f7fa;
}
.pns-focus-meta { padding: 9px 12px 11px; }
.pns-focus-meta b { display: block; font-size: 14px; font-weight: 700; color: var(--pns-ink); }
.pns-focus-meta span { display: block; margin-top: 2px; font-size: 12px; color: var(--pns-muted); }
@media (max-width: 1023px) { .pns-focus-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 767px) {
  .pns-focus-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .pns-focus-meta { padding: 7px 9px 9px; }
  .pns-focus-meta b { font-size: 13px; }
}

/* 门店一览 */
.pns-store-search { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
.pns-store-search input {
  flex: 1 1 320px; height: 44px; padding: 0 14px; border: 1px solid var(--pns-line);
  border-radius: 6px; font-size: 14px; background: #fff;
}
.pns-store-search .hint { font-size: 12px; color: var(--pns-muted); }
.pns-store-district { margin-bottom: 26px; }
.pns-store-district h2 {
  font-size: 17px; font-weight: 700; color: var(--pns-ink); margin: 0 0 10px;
  padding-bottom: 8px; border-bottom: 1px solid var(--pns-line); display: flex; align-items: baseline; gap: 8px;
}
.pns-store-district h2 span { font-size: 12px; font-weight: 400; color: var(--pns-muted); }
.pns-store-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.pns-store {
  background: #fff; border: 1px solid var(--pns-line); border-radius: 8px; padding: 12px 14px;
  display: flex; justify-content: space-between; gap: 12px;
}
.pns-store-main b { display: block; font-size: 14px; color: var(--pns-ink); }
.pns-store-main span { display: block; margin-top: 3px; font-size: 12.5px; color: var(--pns-ink-2); line-height: 1.45; }
.pns-store-meta { text-align: right; flex: 0 0 auto; font-size: 12.5px; color: var(--pns-ink-2); }
.pns-store-meta a { display: block; margin-top: 4px; color: var(--pns-blue-d); }
@media (max-width: 767px) { .pns-store-list { grid-template-columns: 1fr; } }

/* 原站资讯页正文（条款 / 隐私 / FAQ …）排版 */
.pns-src-doc h1, .pns-src-doc h2, .pns-src-doc h3 { font-size: 16px; font-weight: 700; margin: 22px 0 8px; color: var(--pns-ink); }
.pns-src-doc p { margin: 0 0 10px; }
.pns-src-doc ul, .pns-src-doc ol { margin: 0 0 12px; padding-left: 22px; }
.pns-src-doc li { margin-bottom: 6px; }
.pns-src-doc a { color: var(--pns-blue-d); text-decoration: underline; }
.pns-src-doc table { width: 100%; border-collapse: collapse; margin: 10px 0 16px; }
.pns-src-doc th, .pns-src-doc td { border: 1px solid var(--pns-line); padding: 8px 10px; font-size: 13px; text-align: left; }
`;
fs.appendFileSync('site/assets/base.css', t, 'utf8');
console.log('appended focus/store/doc CSS', t.length);
