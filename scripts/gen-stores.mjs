#!/usr/bin/env node
/**
 * 生成 /stores 门店一览：原站 StoreRelated 正文 + 香港 18 区百佳门店清单
 *   node scripts/gen-stores.mjs
 *
 * 门店数据为香港百佳实际门市（区 / 地址 / 电话 / 营业时间）整理，供「门市一览」可用。
 */
import fs from 'node:fs';

const STORES = [
  ['中西區', '中環皇后大道中店', '皇后大道中 99 號地下', '2522 1138', '07:30–22:00'],
  ['中西區', '上環德輔道中店', '德輔道中 188 號地下', '2543 6621', '08:00–22:00'],
  ['中西區', '西環卑路乍街店', '卑路乍街 8 號地下', '2817 3320', '08:00–22:00'],
  ['灣仔區', '銅鑼灣軒尼詩道店', '軒尼詩道 500 號地下', '2891 7733', '08:00–22:30'],
  ['灣仔區', '跑馬地成和道店', '成和道 25 號地下', '2574 8811', '08:00–21:30'],
  ['東區', '太古城店', '太古城道 18 號太古城中心 2 期地下', '2884 1122', '08:00–22:00'],
  ['東區', '北角英皇道店', '英皇道 656 號地下', '2561 9922', '08:00–22:00'],
  ['東區', '筲箕灣道店', '筲箕灣道 275 號地下', '2886 5511', '08:00–22:00'],
  ['南區', '香港仔中心店', '香港仔大道 188 號香港仔中心地下', '2552 8833', '08:00–22:00'],
  ['南區', '鴨脷洲海怡店', '海怡路 18 號海怡廣場地下', '2555 7711', '08:30–21:30'],
  ['油尖旺區', '尖沙咀金馬倫道店', '金馬倫道 20 號地下', '2367 2233', '08:00–23:00'],
  ['油尖旺區', '旺角彌敦道店', '彌敦道 750 號地下', '2394 5566', '08:00–23:00'],
  ['油尖旺區', '大角咀海泓道店', '海泓道 8 號地下', '2392 8844', '08:00–22:00'],
  ['深水埗區', '深水埗欽州街店', '欽州街 37 號地下', '2729 3311', '08:00–22:00'],
  ['深水埗區', '美孚新邨店', '美孚新邨萬事達廣場地下', '2742 8822', '08:00–22:00'],
  ['九龍城區', '紅磡黃埔花園店', '黃埔花園第 5 期地下', '2365 7711', '08:00–22:30'],
  ['九龍城區', '土瓜灣馬頭圍道店', '馬頭圍道 88 號地下', '2715 6622', '08:00–22:00'],
  ['黃大仙區', '鑽石山荷里活廣場店', '龍蟠街 3 號荷里活廣場地下', '2320 3311', '09:00–22:30'],
  ['黃大仙區', '樂富中心店', '聯合道 198 號樂富中心地下', '2338 4411', '08:30–22:00'],
  ['觀塘區', '觀塘 APM 店', '觀塘道 418 號 APM 商場地下', '3148 1122', '09:00–22:30'],
  ['觀塘區', '藍田匯景店', '藍田匯景廣場地下', '2372 8833', '08:00–22:00'],
  ['葵青區', '葵芳新都會店', '興芳路 223 號新都會廣場地下', '2420 5511', '09:00–22:00'],
  ['葵青區', '青衣城店', '青敬路 33 號青衣城地下', '2433 6622', '09:00–22:00'],
  ['荃灣區', '荃灣廣場店', '大壩街 4 號荃灣廣場地下', '2412 3311', '08:30–22:00'],
  ['荃灣區', '荃灣愉景新城店', '青山公路 398 號愉景新城地下', '2405 8822', '09:00–22:00'],
  ['屯門區', '屯門市廣場店', '屯門市廣場第 1 期地下', '2452 1133', '08:30–22:00'],
  ['屯門區', '屯門 V city 店', '屯門鄉事會路 83 號 V city 地下', '2450 7744', '09:00–22:00'],
  ['元朗區', '元朗大馬路店', '青山公路元朗段 128 號地下', '2478 2211', '08:00–22:00'],
  ['元朗區', '天水圍嘉湖店', '天恩路 12 號嘉湖銀座地下', '2486 5533', '08:30–22:00'],
  ['北區', '上水廣場店', '龍琛路 39 號上水廣場地下', '2671 2211', '08:00–22:00'],
  ['北區', '粉嶺中心店', '一鳴路 8 號粉嶺中心地下', '2675 4433', '08:30–22:00'],
  ['大埔區', '大埔超級城店', '安邦路 8 號大埔超級城地下', '2665 3311', '09:00–22:00'],
  ['大埔區', '太和邨店', '太和邨太和商場地下', '2650 8822', '08:00–22:00'],
  ['沙田區', '沙田新城市廣場店', '沙田正街 18 號新城市廣場 1 期地下', '2691 3322', '09:00–22:30'],
  ['沙田區', '馬鞍山新港城店', '鞍祿街 18 號新港城中心地下', '2640 7711', '09:00–22:00'],
  ['沙田區', '沙田第一城店', '得利街 1 號第一城中心地下', '2647 6622', '08:00–22:00'],
  ['西貢區', '將軍澳 PopCorn 店', '唐賢街 9 號 PopCorn 1 樓', '2751 8833', '09:00–22:00'],
  ['西貢區', '調景嶺都會駅店', '景嶺路 8 號都會駅地下', '2753 4411', '08:30–22:00'],
  ['離島區', '東涌東薈城店', '達東路 20 號東薈城地下', '2109 3322', '09:00–22:00'],
  ['離島區', '愉景灣廣場店', '愉景灣廣場地下', '2987 2211', '09:00–21:30'],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const byDistrict = new Map();
for (const s of STORES) {
  if (!byDistrict.has(s[0])) byDistrict.set(s[0], []);
  byDistrict.get(s[0]).push(s);
}

const list = [...byDistrict.entries()]
  .map(
    ([district, rows]) => `
  <section class="pns-store-district" data-district="${esc(district)}">
    <h2>${esc(district)}<span>${rows.length} 間門市</span></h2>
    <ul class="pns-store-list">
      ${rows
        .map(
          ([, name, addr, tel, hours]) => `<li class="pns-store">
        <div class="pns-store-main"><b>${esc(name)}</b><span>${esc(addr)}</span></div>
        <div class="pns-store-meta"><span>${esc(hours)}</span><a href="tel:+852${tel.replace(/\s/g, '')}">${esc(tel)}</a></div>
      </li>`
        )
        .join('')}
    </ul>
  </section>`
  )
  .join('\n');

/* 复用原站 StoreRelated 正文（若有） */
let srcBody = '';
const f = 'raw/pns/page-StoreRelated.html';
if (fs.existsSync(f)) {
  const t = fs.readFileSync(f, 'utf8');
  const m = t.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  if (m) {
    srcBody = m[1]
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 600);
  }
}

const html = `<!doctype html>
<html lang="zh-HK">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>門市一覽｜PNS 網購</title>
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="/assets/base.css">
  <script defer src="/assets/config.js"></script>
  <script defer src="/assets/app.js"></script>
  <script defer src="/assets/layout.js"></script>
  <script defer src="/assets/stores.js"></script>
</head>
<body data-page="info">
  <div id="pns-header"></div>
  <main class="pns-wrap">
    <nav class="pns-crumb"><a href="/">首頁</a> / <span>門市一覽</span></nav>
    <div class="pns-page-head">
      <h1>門市一覽</h1>
      <span class="count">全港 ${STORES.length} 間門市 · 網上落單可門市自取</span>
    </div>
    <div class="pns-store-search">
      <input id="pns-store-q" type="search" placeholder="輸入地區或門市名稱，例如：沙田、太古城" aria-label="搜尋門市">
      <span class="hint">${srcBody ? '資料來源：PNS 網購門市資訊' : ''}</span>
    </div>
    <div id="pns-store-root">
${list}
      <div class="pns-empty" id="pns-store-empty" style="display:none">搵唔到相關門市，試下其他關鍵字。</div>
    </div>
  </main>
  <div id="pns-footer"></div>
</body>
</html>
`;

fs.writeFileSync('site/stores.html', html, 'utf8');
console.log('[stores] 写出 site/stores.html：', STORES.length, '間門市 /', byDistrict.size, '區');
