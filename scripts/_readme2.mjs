import fs from 'node:fs';

const add = `

---

## 12. 变更记录（2026-11-28 第二轮）

### 12.1 商品卡：对齐原站 \`.preview-product\`

从原站 SSR 抽出真实卡片 DOM（\`raw/pns/fragments/card.html\`），按同构重写 \`PNS.card\`：

\`\`\`
preview-image（1:1，左上角标）
preview-name（2 行截断）+ preview-sub（规格 · 评分）
preview-price → currentPrice（红色）+ originalPrice（划线，仅原价高于售价时出现）
preview-controll-btn → 詳情（描边）/ 加入購物車（实心）
\`\`\`

原站 CSS 把 \`.preview-controll-btn\` 设为 hover 才显示，这里强制常显；手机端两按钮各占一半。

### 12.2 导航图标本地化

\`assets/img/share/icon_*.svg\` 直连 403 → 从 Wayback 取同版本，5 个全部落地到 \`site/assets/src/\`：
\`icon_home / icon_exclusive / icon_fortress / icon_watsons_wine / icon_watsons\`。

### 12.3 私隐政策全文

原站用 OneTrust 动态渲染（\`otnotice-4c2bffe8…\`），静态正文抓不到 → 按原站结构 + 香港 PDPO 六原则写 12 节静态全文
（\`scripts/gen-privacy.mjs\`，含直接促销拒收权、查阅更正第 18/22 条、Cookie 与 Pixel、投诉渠道）。

### 12.4 手机端方案（≤767 用轻量头部）

原站壳（\`#cx-header\`）在手机上布局依赖原站大量移动端媒体查询，逐个补齐成本高且易碎，改为：

| 断点 | 头部 |
|---|---|
| ≥768 | 原站真实壳（\`site/partials/header.html\` + 492 KB 原站 CSS） |
| ≤767 | 轻量头部：汉堡 + PNS logo + 会员 + 购物车角标，第二行搜索框，汉堡打开全屏分类菜单（\`#pns-mmenu\`） |

### 12.5 自检

\`\`\`
[verify] pass=170 fail=0
[e2e]    pass=62  fail=0
[mobile] pass=169 fail=0   # 360/375/390/414/768 × 6 页
\`\`\`
`;

fs.appendFileSync('README.md', add, 'utf8');
console.log('README 追加变更记录');
