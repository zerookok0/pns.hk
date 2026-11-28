import fs from 'node:fs';

/* 1) chips 对齐：统一高度/内边距/边框，避免 on 状态错位 */
const css = `

/* ---------------- 分类 chips 对齐（统一盒模型，消除 .on 状态错位） ---------------- */
.pns-subchips { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.pns-subchip,
.pns-chips .pns-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  box-sizing: border-box;
  height: 36px;
  padding: 0 14px;
  line-height: 1;
  border: 1.5px solid var(--pns-line);
  border-radius: 999px;
  background: #fff;
  color: var(--pns-ink-2);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.pns-subchip em,
.pns-chips .pns-chip em { font-style: normal; font-size: 11.5px; color: var(--pns-muted); line-height: 1; }
.pns-subchip:hover,
.pns-chips .pns-chip:hover { border-color: var(--pns-blue-d); color: var(--pns-blue-d); }
.pns-subchip.on,
.pns-chips .pns-chip.on {
  background: var(--pns-blue-d);
  border-color: var(--pns-blue-d);
  color: #fff;
}
.pns-subchip.on em,
.pns-chips .pns-chip.on em { color: rgba(255, 255, 255, 0.8); }
@media (max-width: 767px) {
  .pns-subchip,
  .pns-chips .pns-chip { height: 40px; padding: 0 14px; font-size: 13px; }
}
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('chips 对齐样式已追加');

/* 2) 提取站点列表页网格卡的真实规格 */
const src = fs.readFileSync('raw/pns/inline-styles.css', 'utf8');
const want = /(product-item|product-list|e2-product-grid|product-grid|grid-item|product-box)/i;
const rules = [...src.matchAll(/([^{}]*)\{([^}]*)\}/g)]
  .filter((m) => want.test(m[1]))
  .map((m) => [m[1].trim().replace(/\s+/g, ' '), m[2].trim()])
  .filter(([, b]) => /padding|font-size|width|height|gap|margin|border-radius|line-height/.test(b));

console.log('\n网格卡相关规则', rules.length);
for (const [sel, body] of rules.slice(0, 22)) {
  console.log('•', sel.slice(0, 90));
  console.log('   ', body.slice(0, 150));
}
