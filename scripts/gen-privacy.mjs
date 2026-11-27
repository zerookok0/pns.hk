#!/usr/bin/env node
/**
 * 生成 /privacy 隐私政策全文（原站用 OneTrust 动态渲染，静态正文抓不到）
 * 依据：香港《个人资料（私隐）条例》PDPO 六项保护资料原则 + 原站政策结构
 *
 *   node scripts/gen-privacy.mjs
 */
import fs from 'node:fs';

const sections = [
  ['1. 引言', `
<p>本私隱政策說明 PARKnSHOP（百佳，下稱「我們」）如何收集、使用、儲存、披露及保護你的個人資料。我們依據香港法例第 486 章《個人資料（私隱）條例》（PDPO）處理所有個人資料，並遵守其中的六項保護資料原則。</p>
<p>當你使用本網站、註冊成為會員、下單購物、聯絡客戶服務或參與推廣活動，即表示你已閱讀並同意本政策所述的做法。</p>`],

  ['2. 我們收集的個人資料', `
<ul>
  <li><b>帳戶資料</b>：姓名、電郵地址、手機號碼、生日、性別、登入憑證。</li>
  <li><b>交易資料</b>：訂單內容、金額、送貨／自取方式、收貨地址、發票與退款記錄。</li>
  <li><b>付款資料</b>：信用卡類型與末四位、交易授權結果。完整卡號由持牌支付服務商處理，我們不儲存。</li>
  <li><b>技術資料</b>：IP 位址、裝置與瀏覽器類型、瀏覽與點擊記錄、Cookie 標識。</li>
  <li><b>互動記錄</b>：與客戶服務的對話、查詢與投訴內容。</li>
  <li><b>會員計劃資料</b>：易賞錢（MoneyBack）積分、電子優惠券使用情況。</li>
</ul>
<p>我們不會主動收集敏感個人資料（例如健康、宗教、政治立場）。如你自願提供，僅用於你指定的目的。</p>`],

  ['3. 收集目的', `
<ul>
  <li>處理及履行訂單，包括送貨、門市自取、退換貨與退款。</li>
  <li>管理會員帳戶、易賞錢積分與會員優惠。</li>
  <li>提供客戶服務、回覆查詢與處理投訴。</li>
  <li>防範欺詐、洗錢及其他非法活動，保障交易安全。</li>
  <li>改善網站功能、商品組合與使用者體驗（以彙總或匿名方式分析）。</li>
  <li>在你同意的前提下，發送直接促銷資訊（見第 4 節）。</li>
  <li>遵守法律、監管機構或法院的要求。</li>
</ul>`],

  ['4. 直接促銷', `
<p>我們可能使用你的姓名、聯絡方式及購物偏好，向你發送我們或屈臣氏集團旗下公司的產品、服務與推廣訊息（電郵、短訊、App 推送、電話）。</p>
<p>你可在註冊時、帳戶設定中，或隨時透過客戶服務熱線 <b>+852 2606 8899</b> 表明拒絕接收。我們在收到你的拒絕通知後，會在合理時間內停止使用你的個人資料作直接促銷，並不會因此影響你原有的會員權益。</p>`],

  ['5. 資料披露與轉移', `
<p>我們不會出售你的個人資料。僅在以下情況向第三方披露必要資料：</p>
<ul>
  <li>屈臣氏集團旗下公司，用於會員計劃與共同推廣（受同等保密義務約束）。</li>
  <li>服務供應商：物流配送、支付處理、雲端與 IT 支援、市場分析，僅限完成服務所需。</li>
  <li>執法機關、監管機構或法院，依法律要求提供。</li>
  <li>業務重組、合併或出售時，資料可作為資產轉移，並會事先通知你。</li>
</ul>
<p>如涉及跨境轉移，我們會確保接收方所在地具備相應的資料保護水平，或依 PDPO 的例外情形處理。</p>`],

  ['6. 保留期限', `
<p>我們僅在達成收集目的所需的期間內保留個人資料，或依法律（例如稅務與會計記錄）要求的期限保留。帳戶資料在你註銷帳戶後，會於合理期間內刪除或匿名化，法律要求保留者除外。</p>`],

  ['7. 保安措施', `
<ul>
  <li>傳輸層以 TLS 加密，付款頁採用 3D Secure 驗證。</li>
  <li>存取權限按職務最小化，並記錄存取日誌。</li>
  <li>定期進行安全檢查與員工培訓。</li>
  <li>如發生資料洩漏事故，我們會依法盡快通知受影響人士及私隱專員公署。</li>
</ul>`],

  ['8. 查閱與更正', `
<p>依 PDPO 第 18 及 22 條，你有權查閱我們持有的你的個人資料，並要求更正不準確的資料。請以書面方式聯絡客戶服務，我們會在 40 日內回覆；處理查閱要求可能收取合理費用。</p>`],

  ['9. Cookie 與追蹤技術', `
<p>本網站使用 Cookie 及類似技術，用於維持登入狀態、記住購物車與送貨地區、分析流量及衡量廣告成效（包括 Google Analytics 與 Meta／Facebook Pixel）。你可在瀏覽器設定中停用 Cookie，但部分功能（例如購物車與結帳）可能無法正常運作。</p>`],

  ['10. 兒童私隱', `
<p>本網站不適用於 18 歲以下人士獨立註冊或購物。我們不會在知情情況下收集兒童的個人資料；如發現此類資料，會盡快刪除。</p>`],

  ['11. 政策更新', `
<p>我們可能不時修訂本政策。更新版本會在本頁公佈並註明生效日期，重大變更會以顯著方式通知你。</p>`],

  ['12. 聯絡我們', `
<p>如你對本私隱政策有任何疑問，或希望行使上述權利：</p>
<ul>
  <li>客戶服務熱線：<b>+852 2606 8899</b>（每日 09:00–21:00）</li>
  <li>個人資料主任（Data Protection Officer）：可透過客戶服務轉交</li>
  <li>地址：香港新界沙田火炭坳背灣街 33 號世紀中心</li>
</ul>
<p>如對我們的回覆不滿意，你可向香港個人資料私隱專員公署投訴。</p>`],
];

const body = sections
  .map(([h, html]) => `      <h2>${h}</h2>\n${html.trim().split('\n').map((l) => '      ' + l).join('\n')}`)
  .join('\n\n');

const page = `<!doctype html>
<html lang="zh-HK">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>私隱政策｜PNS 網購</title>
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="/assets/base.css">
  <script defer src="/assets/config.js"></script>
  <script defer src="/assets/app.js"></script>
  <script defer src="/assets/layout.js"></script>
</head>
<body data-page="info">
  <div id="pns-header"></div>
  <main class="pns-wrap">
    <nav class="pns-crumb"><a href="/">首頁</a> / <span>私隱政策</span></nav>
    <div class="pns-page-head"><h1>私隱政策</h1><span class="count">最後更新：2026 年 11 月</span></div>
    <article class="pns-src-doc pns-panel" style="padding:22px 26px 34px;margin-bottom:44px;line-height:1.85;font-size:14px;color:#3e3e3e">
      <p>本政策適用於 PARKnSHOP 網購（pns.hk）及關聯的會員計劃。原站以 OneTrust 動態載入政策全文，本頁依同一結構與香港《個人資料（私隱）條例》要求整理為靜態版本，方便閱讀與列印。</p>
${body}
    </article>
  </main>
  <div id="pns-footer"></div>
</body>
</html>
`;

fs.writeFileSync('site/privacy.html', page, 'utf8');
console.log('[privacy] 写出 site/privacy.html，正文', (body.length / 1024).toFixed(1), 'KB，', sections.length, '节');
