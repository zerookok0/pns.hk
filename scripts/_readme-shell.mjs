import fs from 'node:fs';
const p = 'README.md';
let t = fs.readFileSync(p, 'utf8');
const marker = '## 10. 版式基線與深度審計';
const section = `## 9.5 「原站殼」改造（2026-11-28）

首頁頂欄 / 二級導航 / 輪播 / 頁腳**不再手寫**，改成直接搬 pns.hk 的真實 DOM + 真实 CSS：

| 部件 | 來源 | 落地 |
|---|---|---|
| 全局 CSS（213 KB） | \`styles-ABF57WF4.css\`（Akamai 對直接請求 403，改從 Wayback 同 hash 快照取） | \`site/assets/pns-src.css\` |
| 組件內聯 CSS（283 KB） | 原站 SSR HTML 內的 24 段 \`<style>\` | 同上（合併） |
| 頂欄 + 二級導航 DOM | 原站 SSR \`<header id="cx-header">\` | \`site/partials/header.html\`（\`scripts/gen-src-header.mjs\` 生成） |
| 頁腳 DOM | 原站 SSR \`<footer>\` | \`site/partials/footer.html\`（\`scripts/gen-src-footer.mjs\`） |
| logo / 185 週年標 | \`185-pns-desktop-logo-zt.png\` | \`site/assets/src/\` |
| 首頁輪播 | 原站 \`HB-*\` banner（872×480 基準，6 張） | \`site/assets/src/\` + \`data/home.json\` |
| 加載順序 | \`fonts.css → pns-src.css → base.css\` | \`base.css\` 頂部 \`@import\` |

交互仍由我們接管：\`layout.js\` 注入 partial 後綁定搜索（Enter / 按鈕 → \`/search\`）、購物車（\`#pns-src-cart\` → \`/cart\` + 角標）、
漢堡（→ \`/catalog\`）、當前分類高亮、進站彈窗照舊。

`;
if (!t.includes(marker)) {
  console.log('MISS marker');
  process.exit(1);
}
t = t.replace(marker, section + marker);
fs.writeFileSync(p, t, 'utf8');
console.log('README 增加 §9.5');
