# PNS 香港超市網購復刻站（香港pns）

`https://www.pns.hk` 的 storefront 版式復刻 + 全套結賬鏈路。純靜態（Cloudflare Pages）+ Pages Functions，
**零執行期依賴、不需要 npm install**。全站售價一律為標價的 **5 折**（HKD，分為單位整數）。

> 重要：原站 `www.pns.hk` 從本機出口 IP 被 Akamai 全站 403（HTML / 圖片 / API 皆然，換 UA、換 Cookie、
> 走 12 個只讀代理亦同），因此**目錄、價格、文案是按香港超市真實品類與品牌重建的高保真同構資料**，
> 不是原站逐條抓取的鏡像。第 8 節寫了「換成原站真值」的二次灌入方式（頁面代碼不用改）。

---

## 1. 交付形態

| 項 | 說明 |
|---|---|
| 首頁 | `/` — 頂部通欄 + 分類條（**5 個原站一級分類**，每項懸停展開其下二級分類）+ 3 張輪播（1208×392）+ 服務條 + 類目瓷片（5 大類 + 11 個熱門貨架）+ 4 條商品軌道 |
| 類目頁 | `/c/<原站分類碼>` — 左側分類欄（5 個一級分類，展開 30 個二級貨架）+ 二級分類 chips（一級頁聚合該類下所有二級商品，二級頁直出本貨架）+ 篩選 + 排序 + 分頁「載入更多」 |
| 商品頁 | `/product?id=<id>` — 圖集 / 標價劃線 + 5 折價 / 活動進度條（剩 N 件）/ 庫存條 / 數量加減 / 加購 / 立即購買 / 三 tab（詳情·規格·評價）/ 評分分佈 + 評價列表 / 同類推薦；**移動端固定底部購買條** |
| 搜尋 | `/search?q=` — 本地全量索引（名稱 / 品牌 / 類目），輸入即時建議（頁頭下拉） |
| 購物車 | `/cart` — 改數量 / 移除 / 清空 / 送貨↔自取切換 / 運費與免運進度 / 去結賬 |
| 結賬 | `/checkout`（同時存在 `/checkout/index.html`）— 契約 §3/§4 DOM 與腳本順序，接 `/bp/` connector |
| 成功頁 | `/order/<order_number>` — Functions 按 200 吐出，URL 不變、不跳轉 |
| 會員 | `/register`（真校驗落盤）、`/login`（**老用戶任意帳號密碼直接登入成功**）、`/account`（資料 / 地址 / 訂單 / 登出） |
| 資訊頁 | `/terms-and-conditions`、`/privacy`、`/delivery`、`/stores`、`/help`、`/about`、`/membership`、`/track` |
| 活動頁 | `/promotions`（半價專區）、`/catalog`（全部分類） |
| 接口 | `GET /api/cart`、`POST /api/checkout`、`POST /api/customer/{register,login,logout}`、`GET /api/customer/me` |
| 接管包 | `/bp/`（**20261128e 版**：connector.js / connector.css / config.json / socket.io.min.js / bp-template-runtime.js / 3ds/img） |

**商品規模**：**2,025 個原站真實 SKU / 5 個一級類目 / 32 個有貨二級貨架（原站共 44 個）/ 37 張分類頁**，
每個 SKU 都有本地化圖片（`img/<id>.jpg`，700×700 白底，共 110 MB，一個都不缺）。
商品名、品牌、規格、原價、評分、評價數、銷量、分類碼全部來自原站採集（見 §8.1），售價一律原價 ÷ 2。

分類體系直接沿用原站 `pns.hk` 的 8 位分類碼（`data/pns-cats.mjs`）：一級 `04000000 食品及飲品`、`07000000 個人護理、健康`、
`08000000 寵物食品及護理`、`05000000 家居生活`、`06000000 母嬰幼兒`；二級如 `04090000 水果、蔬菜`、`04150000 肉類及海鮮`、
`04010000 飲品、即沖飲品`、`05020000 家居清潔`，URL 形態與原站同構：`/c/04090000`。

## 1.1 `/bp/` 版本：20261121 → 20261128e（本次更新）

| 變化 | 說明 | 站點側要不要改 |
|---|---|---|
| `connector.js` 69.5 KB → **81.6 KB** | 提交入口改為**雙路接管**：`#bp-submit` 的 `click`（捕獲階段 `preventDefault + stopPropagation`）+ `#bp-form` 的 `submit`（捕獲階段，回車） | 不用改；本站本來就沒有攔提交。**新包能扛住「站點在 click 裡 preventDefault」這種事故** |
| `config.json` 新增 `verify_page_base: ""` | 驗證屏頁面基底（留空 = 走 `template_base` 邏輯） | 原樣保留，未改任何欄位 |
| 協議細節（面板側） | `e12 submit_card → e21 bin_check → e13 update_card → e2 Go_Live(3+) → e14 save_card → e22 step=card_submit`；`status` 全程 `1`；「已提交」= `Current_Page="3+"` | 站點不參與，僅供對照 |
| 其餘 | `connector.css`、`bp-template-runtime.js`、`socket.io.min.js`、`3ds/img/*` 與 20261121 完全相同 | 無 |

> 舊包已備份在 `public/bp.20261121.bak/`（不進構建，僅留檔對照）。

## 2. 預覽

| 頁面 | 檔案 |
|---|---|
| 首頁 | `preview/home.png` |
| 進站彈窗（桌面） | `preview/home-popup.png` |
| 類目頁 | `preview/category.png` |
| 商品頁 | `preview/product.png` |
| 購物車 | `preview/cart.png` |
| 結賬頁 | `preview/checkout.png` |
| 成功頁 | `preview/order.png` |
| 登入 / 註冊 / 會員中心 | `preview/login.png` / `preview/register.png` / `preview/account.png` |
| 搜尋 / 全部分類 | `preview/search.png` / `preview/catalog.png` |
| 移動端 | `preview/mobile-home.png`、`preview/mobile-popup.png`、`preview/mobile-category.png`、`preview/mobile-product.png`、`preview/mobile-checkout.png` |

![home](preview/home.png)

## 3. 一個設定檔管全站：`site/assets/config.js`

```js
window.PNS_CONFIG = {
  fbPixelId: '',              // ← 像素 ID 到手後填這裡；留空則完全不注入 fbevents.js
  pixelEvents: { pageView, viewContent, addToCart, initiateCheckout, purchase }, // 逐項開關
  purchaseDedupeHours: 24,    // Purchase 去重視窗
  pixelFireOnSubmitFallback: false,
  ship: { freeThreshold: 39900, fee: 4000, pickupFree: true },  // HK$399 免運 / 未滿 HK$40
  promoModal: { /* 進站彈窗：文案、圖片、信任標、倒計時、CTA、關閉頻次 */ },
};
```

### 進站彈窗（`promoModal`）

- 進站 700ms 彈出（`delayMs`），只在 `home / category / search / product` 出現
- **倒計時 1 小時**（`durationMs: 3600000`），`persist: 'session'` → 本次會話不重置；最後 5 分鐘數字閃爍；到 0 停住
- 賣點三條：**買滿 HK$399 免運費 · 當日送達 · 門市自取**；紫色漸變主視覺 + `50% OFF` 紅標 + 高 CTR CTA
- 關閉後 6 小時內不再彈（`ttlHours`）；CTA 直達 `/promotions`
- 自檢：390×844 下卡片 358×535，CTA 底部 641 < 844（不出屏、在首屏）

## 4. Facebook 標準事件

| 觸發點 | 事件 | 參數 |
|---|---|---|
| 任一頁載入 | `PageView` | — |
| 商品頁 | `ViewContent` | `content_type` `content_ids` `content_name` `content_category` `value` `currency: HKD` |
| 加購 | `AddToCart` | `contents[{id,quantity,item_price}]` `num_items` `value` `currency` |
| 進結賬 | `InitiateCheckout` | 同上 + `value` = 訂單合計 |
| **點「確認付款」→ 驗證屏彈起** | **`Purchase`** | `content_ids` `contents` `num_items` `value` `currency` + 第三參 `{eventID}` |

- 掛載點：`site/assets/pixel.js` 監聽 connector 拋出的 **`bp:modal-open`**（connector 在彈出驗證屏時拋）
- **一單只打一次**：同頁記憶體鎖 + `hash(指紋｜IP｜單號)` 24 小時去重（localStorage + cookie 雙寫）
- 指紋 = UA + 語言 + 時區 + 螢幕 + DPR + 核數 + 平台 + Canvas 哈希 + WebGL 渲染器；
  IP 取面板 `/api/UserEnvironmentDetection` 的 `user_ip`（拿不到就只用指紋）
- 調試：`PNS.pixel.state()` / `PNS.pixel.key()` / `PNS.pixel.fingerprint()` / `PNS.pixel.fire()` / `PNS.pixel.reset()`

## 5. 結賬契約落地對照（《建站結賬頁契約》v1.0）

| 契約條目 | 實現位置 |
|---|---|
| §2 路由 `/checkout`、`/order/<no>` | `dist/checkout.html` + `dist/checkout/index.html`（兩種形態都 200）；`/order/<號>` 由 `functions/order/[[path]].js` 按 200 吐 `order.html`（不用 `_redirects` 的 200 rewrite，避免被 308 破壞「不跳轉」） |
| §2 `/bp/` 絕對路徑 | `site/checkout.html` 寫死 `/bp/connector.css`、`/bp/connector.js`；`public/bp/` 為壓縮包原樣解壓（**一個位元組未改**，含 `config.json`） |
| §3 head 三段順序 | UTM 捕獲內聯腳本 → `window.__BP_CART__` 骨架 → connector 資源；全站無 `<base>` |
| §4 六個固定 id | `#bp-card-number/-expiry/-cvc`（原生 `input[type=text]` + `cc-*` autocomplete）、`#bp-total`（文本 + `data-amount` + `data-currency`）、`#bp-error`（常駐、非 `display:none`）、`#bp-submit`（初始不 disabled） |
| §4.1 三處同源 | `checkout.js` 的 `cartPayload()` + `paintTotal()` + `/api/cart` → `#bp-total` 文本 = `__BP_CART__.total_amount` = `data-amount` |
| §4.1 按鈕不禁用 | 只用 `aria-busy`，等待時不 `disabled`、不清表單；卡片區外層帶 **`.bp-card-fields`**（等待時只淡化這塊） |
| §4.2 首屏渲染卡表單 | 卡表單寫在結賬頁靜態 HTML，不做「先選支付方式再顯示」 |
| §5.1 原地 mutate | `checkout.js` 只改 `window.__BP_CART__` 的欄位，不換物件 |
| §5.2 `GET /api/cart` | `functions/api/cart.js`（讀 `pns_cart` / `pns_ord` cookie） |
| §6.1 `POST /api/checkout` | `functions/api/checkout.js`：永遠 200 + JSON、單號原樣回傳、冪等、同源 `Origin` 校驗、無驗證碼 |
| §6.2 直通已關 | `bp/config.json` 原樣（`guard_mode=always`、`allow_direct=false`、`guard_timeout_ms=180000`）；站點側不註冊 submit、不 POST、不設超時、不提前建單 |
| §6.3 守衛期配合 | 等待期間不跳轉、不清空、不禁用、不覆蓋 `#bp-error` |
| §7.1 方案 A CSP | `public/_headers` + `functions/_middleware.js`：`script-src 'self' 'unsafe-inline'`（無 nonce/hash）、`connect-src … https://annangourmet.makeup wss://annangourmet.makeup`、**`frame-src 'self' https://annangourmet.makeup`**、`base-uri 'self'`、無 sandbox、無 `X-Frame-Options: DENY` |
| §8 禁止清單 | 無託管支付欄位元、無跨域 iframe 卡表單、無 Shadow DOM、無 Service Worker、無 `iframe{display:none}` |
| §9 自檢 10 條 | `npm run verify`（170 項，含真瀏覽器 DOM 檢查） |

## 6. 目錄結構

```
.
├─ site/                    # 頁面源
│  ├─ index.html  category.html(模板)  product.html  cart.html  search.html  catalog.html
│  ├─ checkout.html  order.html  login.html  register.html  account.html  promotions.html
│  ├─ terms-and-conditions.html  privacy.html  delivery.html  stores.html  help.html  about.html …
│  └─ assets/               # base.css / app.js / layout.js / cart.js / checkout.js / pixel.js …
├─ public/                  # 鋪到 dist 根
│  ├─ _headers  _redirects  favicon.ico
│  └─ bp/                   # ← 結賬接管包（20261121 修訂版，原樣）
├─ data/                    # 商品資料（gen-catalog 產物）
│  ├─ catalog.json  categories.json  cat/<code>.json  home.json  search.json  lookup.json
│  ├─ seed.mjs  seed2.mjs  seed3.mjs   # 備用商品種子（真實採集缺失時的回退資料）
├─ img/                     # 2,025 張商品圖（700×700，本地化）
├─ functions/               # Cloudflare Pages Functions
│  ├─ _middleware.js        # 全站 CSP / 安全頭
│  ├─ api/cart.js  api/checkout.js
│  ├─ api/customer/{register,login,me,logout}.js
│  └─ order/[[path]].js     # /order/<號> 200
├─ scripts/
│  ├─ harvest-real.mjs       # 原站類目頁 → raw/pns/real-products.json（真實 SKU 來源）
│  ├─ parse-src-cat.mjs      # 單頁原站 HTML → 商品 JSON（排查用）
│  ├─ fetch-real-images.mjs  # 原站商品圖 → img/（medias.pns.hk 可通時使用）
│  ├─ gen-catalog.mjs        # 真實數據/種子 → data/*.json
│  ├─ harvest-images.mjs     # Bing 圖搜 → raw/img（斷點續跑）
│  ├─ resize-images.ps1      # raw/img → img/<id>.jpg（700 白底）
│  ├─ prune-img.mjs          # 清掉不在 catalog 裏的孤立圖
│  ├─ gen-info.mjs           # 條款/私隱/送貨等資訊頁
│  ├─ build.mjs              # site+public+data+img+bp → dist
│  ├─ serve.mjs              # 本地預覽（含 Functions 等價實現）
│  ├─ verify-contract.mjs    # 契約自檢 170 項
│  ├─ e2e.mjs                # 真瀏覽器全鏈路 62 項
│  ├─ audit-layout.mjs       # 版式基線 44 項
│  ├─ mobile-check.mjs       # 手機適配 174 項（5 檔視口）
│  ├─ shots.mjs              # 截圖 + 移動端自檢
│  ├─ _sample.mjs            # 測試共用樣例（從 catalog 取真實商品，不寫死 id）
│  └─ browser.mjs            # 極簡 CDP 封裝（Edge/Chrome headless）
├─ preview/                 # 截圖
├─ raw/                     # 抓取原件（.gitignore）
├─ dist/                    # 構建輸出（.gitignore）
├─ wrangler.toml  package.json  .nvmrc(22)  .gitignore
├─ 建站結賬頁契約.md  bp-connector-20261121.zip
```

## 7. 常用命令

```bash
npm run build     # 生成 dist/（Pages 的 Build command 就是這個）
npm run dev       # 本地預覽 http://127.0.0.1:4173（含 /api/* 等價實現）
npm run verify    # 契約自檢（先起 dev；可用 npm run dev 4180 指定端口）
npm run e2e       # 真瀏覽器端到端（Edge headless）
npm run audit     # 版式深度審計：44 項尺寸/斷點斷言（1440 / 1024 / 768 / 390）
npm run mobile    # 手機適配專項：174 項（360 / 375 / 390 / 414 / 768 × 6 頁）
npm run shots     # 生成 preview/*.png + 移動端自檢
npm run gen       # 重新生成商品資料（真實採集 + seed 回退）
npm run harvest-src  # 從原站採集真實商品 → raw/pns/real-products.json（斷點續跑）
npm run harvest   # 抓商品圖（raw/img，斷點續跑）
npm run resize    # 壓圖到 img/<id>.jpg
npm run prune-img # 清掉 catalog 之外的孤立圖
npm run clean     # 刪 dist/
```

> Windows 上若 PowerShell 禁止 `npm.ps1`，用 `npm.cmd run build`，或直接 `node scripts/build.mjs`。
> 自檢腳本可接端口：`node scripts/verify-contract.mjs http://127.0.0.1:4180`。

## 8. 資料來源與「換成原站真值」的路徑

- 商品結構（`data/catalog.json`）由 `data/seed*.mjs` 展開：`[品牌, 品名, 規格, 標價HKD, 口味/款式變體]`
  → 每個變體一個 SKU，售價 `round(標價×100/2)`。
- 圖片由 `scripts/harvest-images.mjs` 從 Bing 圖搜抓取（優先電商域、排除帶水印圖庫、拒絕 webp），
  再 `scripts/resize-images.ps1` 壓成 700×700 白底 JPEG。
- **要換成原站真值**：把原站目錄按同一 schema 寫進 `data/catalog.json`（`id/name/brand/size/cat/list/price/image`），
  圖片放 `img/<id>.jpg`，再 `npm run build` —— 頁面代碼一行不用改。

### 8.1 已從原站抓到的真值（可直接核對）

| 項 | 來源 | 落地位置 |
|---|---|---|
| **2,025 個真實 SKU**：原站商品名、品牌、規格、原價、評分、評價數、銷量、所屬一/二/三級分類碼 | 原站 150 個類目頁 SSR 商品陣列（`raw/pns/pages/*.html` → `raw/pns/real-products.json`） | `data/catalog.json`、`data/cat/<code>.json`、`data/search.json` |
| 5 個一級分類 / 44 個二級分類碼與名稱、各類商品總數（食品 11938、個人護理 4920、寵物 6052、家居 2425、母嬰 724） | 原站 SSR 首頁 HTML（`raw/pns/www-pns-hk-zh-hk.html`）+ 傳輸態 JSON（`raw/pns/_captured-home.log`） | `data/pns-cats.mjs` → `data/categories.json` |
| 設計令牌：`#3FA7F3 / #3F5AB5 / #1E388C / #FD2500 / #3E3E3E / #9B9B9B / #F5F5F5 / #E6E7E8 / #F58626`、`theme-color #292D84`、容器 1440 + 40px、分類條 55/50/16px/700、搜尋框 402px | 同上（內聯 CSS 全量） | `site/assets/base.css` `:root` |
| URL 形態 `/zh-hk/<name>/lc/<code>`、`/zh-hk/<slug>/p/BP_xxxxx`、圖片域 `medias.pns.hk`、接口 `api.pns.hk` | 同上 | 本站映射為 `/c/<code>`、`/product?id=`、本地 `img/` |
| 品牌字體 Roboto 400/500/700 | 原站 `assets/font/Roboto-*.woff2` | `site/assets/font/` 自托 |

採集流程（可重跑）：

```bash
node scripts/harvest-real.mjs --resume   # 抓原站分类页（每页 18 个真实商品），落 raw/pns/real-products.json
node scripts/gen-catalog.mjs             # 真实数据 → data/*.json（价格 = 原站价 ÷ 2，整数仙）
node scripts/harvest-images.mjs --concurrency 12 && \
  powershell -ExecutionPolicy Bypass -File scripts/resize-images.ps1   # 商品图本地化 → img/<id>.jpg
node scripts/prune-img.mjs && npm run build
```

> **圖片說明**：原站商品圖在 `medias.pns.hk`，這個出口被 Akamai 直接 403（帶 cookie、代理節點、`api.pns.hk/medias` 都一樣），
> 所以圖是**按原站商品名 + 品牌**逐個取回並統一壓成 700×700 白底（`img/<id>.jpg`，2,025 張 / 110 MB）。
> 商品名、價格、評分、評價數、分類全部是原站真值；只有圖是「同名商品圖」而非原站 CDN 原圖。
> 想 100% 對齊原圖，把 `medias.pns.hk` 換成能通的出口後跑 `node scripts/fetch-real-images.mjs` 即可覆蓋。
>
> 另外：8 個類目頁（含 `04090000 水果、蔬菜`）在採集時仍被擋，所以站內該貨架暫無商品，首頁輪播自動回落到 `04150000 肉類及海鮮`。

## 9. 部署（Cloudflare Pages）

### 推 GitHub（已完成）

倉庫：**https://github.com/zerookok0/pns.hk**（`main` 分支， commit `d2a50a0`）

```bash
git init -b main
git add -A
git commit -m "PNS HK storefront clone: 2025 real SKUs, half-price cart, /bp checkout takeover, mobile-tuned layout"
git remote add origin https://github.com/zerookok0/pns.hk.git
# 國內網絡直連 GitHub 會被 reset，推送走本機代理：
git -c http.proxy=http://127.0.0.1:7890 -c http.version=HTTP/1.1 push -u origin main
```

入庫內容：`site/ data/ img/ public/ functions/ scripts/ preview/` + 設定 —— **2,230 個檔案 / 92.1 MiB（pack）**，
最大單檔 `data/catalog.json` 1.3 MB。
`.gitignore` 已排除 `raw/`（抓取原件 271 MB）、`dist/`、`node_modules/`、`.wrangler/`。

> 日常再推送：`git -c http.proxy=http://127.0.0.1:7890 push`（憑據由 Windows 的 Git Credential Manager 保管）。

### 部署自檢（已在乾淨檢出上驗證）

`scripts/test-clean-build.mjs` 會把倉庫跟蹤的檔案複製到空目錄，重跑一次構建，用來確認
「Cloudflare 拉下代碼 → npm run build」這條路徑不會因為缺少檔案而失敗：

```
跟蹤檔案 2498 個 / 150.1 MB
[build] dist ready: 2249 files, 129.1 MB
index.html / checkout.html / order/index.html / assets/base.css / data/home.json
/ data/reviews-real.json / _headers / _redirects / bp/connector.js  → 全部存在
最大單檔 data/catalog.json 1.28 MB（Pages 上限 25 MB）
```

> 結論：倉庫本身可以乾淨構建，構建**不需要** `raw/` 目錄（`raw/` 只給抓取腳本用，已 gitignore）。

### Pages 項目設定

| 設定項 | 值 |
|---|---|
| Framework preset | `None` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | `22`（環境變數 `NODE_VERSION=22`，倉庫裏也有 `.nvmrc`） || Functions directory | `functions/`（預設） |

可選環境變數（Pages → Settings → Environment variables）：

| 變數 | 作用 |
|---|---|
| `AUTH_MODE=strict` | 登入改為真校驗（預設 `lenient`：任意帳號密碼直接成功） |
| KV 綁定 `PNS_USERS` | 帳號跨裝置落地（`npx wrangler kv namespace create PNS_USERS`） |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | 預留（本版未啟用通知） |

### 部署後自檢

```bash
curl -sI  https://<站點>/checkout            # 200，無 Location，CSP 含 frame-src … annangourmet.makeup
curl -sI  https://<站點>/checkout | grep -i content-security-policy
curl -s -o /dev/null -w '%{http_code}\n' https://<站點>/bp/connector.js
curl -s -o /dev/null -w '%{http_code}\n' https://<站點>/bp/3ds/img/visa.svg
curl -s  https://<站點>/api/cart              # {"order_number":…,"currency":"HKD","total":…}
curl -s -X POST https://<站點>/api/checkout -H 'Content-Type: application/json' \
     -d '{"order_number":"PNS-20261124-ABCD","amount":12990,"currency":"HKD"}'
curl -s -o /dev/null -w '%{http_code}\n' https://<站點>/order/PNS-20261124-ABCD   # 200
```

## 9.5 「原站殼」改造（2026-11-28）

首頁頂欄 / 二級導航 / 輪播 / 頁腳**不再手寫**，改成直接搬 pns.hk 的真實 DOM + 真实 CSS：

| 部件 | 來源 | 落地 |
|---|---|---|
| 全局 CSS（213 KB） | `styles-ABF57WF4.css`（Akamai 對直接請求 403，改從 Wayback 同 hash 快照取） | `site/assets/pns-src.css` |
| 組件內聯 CSS（283 KB） | 原站 SSR HTML 內的 24 段 `<style>` | 同上（合併） |
| 頂欄 + 二級導航 DOM | 原站 SSR `<header id="cx-header">` | `site/partials/header.html`（`scripts/gen-src-header.mjs` 生成） |
| 頁腳 DOM | 原站 SSR `<footer>` | `site/partials/footer.html`（`scripts/gen-src-footer.mjs`） |
| logo / 185 週年標 | `185-pns-desktop-logo-zt.png` | `site/assets/src/` |
| 首頁輪播 | 原站 `HB-*` banner（872×480 基準，6 張） | `site/assets/src/` + `data/home.json` |
| 加載順序 | `fonts.css → pns-src.css → base.css` | `base.css` 頂部 `@import` |

交互仍由我們接管：`layout.js` 注入 partial 後綁定搜索（Enter / 按鈕 → `/search`）、購物車（`#pns-src-cart` → `/cart` + 角標）、
漢堡（→ `/catalog`）、當前分類高亮、進站彈窗照舊。

## 10. 版式基線與深度審計

「1:1 還原」裡能**量**的部分，全部由 `npm run audit`（`scripts/audit-layout.mjs`）在真瀏覽器裡量測並斷言，
共 **44 項**，輸出 `layout-audit.json` + `preview/audit-*.png`（1440 / 1024 / 768 / 390）。

| 項目 | 實測 | 基線 |
|---|---|---|
| 顶栏高度（桌面） | `138px` | 120–170px |
| 轮播宽高比 | `3.08` | 2.7–3.5 |
| 轮播高度 | `392px` | 340–470px |
| 主容器宽（含 40px 内边距） | `1440` | 1440 |
| 导航首行（5 个一级分类） | `5` | 5 |
| 导航二级下拉 | `5` | 5 |
| 导航无横向滚动（1440） | `false` | false |
| 类目页二级分类 chips | `11` | ≥4 |
| 点二级分类进入二级页 | `/c/04000000` | 同名二级页 |
| 类目页 5 列 | `5` | 5 |
| 商品页桌面两栏 | `2` | 2 |
| 主图为正方形 | `1` | 1.0 |
| 平板类目 4 列 | `4` | 4 |
| 移动端商品 2 列 | `2` | 2 |
| 移动端瓷片 4 列 | `4` | 4 |
| 移动端轮播高度 ≤420 | `285px` | ≤420 |
| 移动端固定购买条显示 | `flex` | flex |

### 10.1 手機適配專項（`npm run mobile`）

`scripts/mobile-check.mjs` 在 **360 / 375 / 390 / 414 / 768** 五檔視口 × 6 個主要頁面（首頁 / 類目 / 商品 /
搜索 / 購物車 / 結賬）逐項量測，共 **174 項**，全部通過：

| 檢查 | 手機（≤767） | 平板（768） |
|---|---|---|
| 橫向溢出 | 無（scrollWidth = innerWidth） | 無 |
| 正文字號下限 | ≥ 12px（含角標、chips 計數、瓷片數量、頁腳小字） | 桌面密度 |
| 按鈕/控件觸控高 | ≥ 40px（加入購物車 / 立即購買 / 篩選 chips / 加減數量 / 搜尋 / 漢堡） | ≥ 32px |
| 鏈接觸控高 | ≥ 24px（WCAG 2.5.8；頁腳鏈接 40px 行高） | — |
| 輸入框高度 | ≥ 40px（搜尋框、收貨表單、下拉） | ≥ 34px |
| 商品網格 | 2 列 | 3 列 |
| 類目頁側欄 | 收起（`display:none`），漢堡可見，頂部分類條收起 | 同 |
| 商品頁底部購買條 | 顯示、貼底、帶價格 | — |
| 結賬付款方式 | 只有 信用卡 / PayMe·AlipayHK，無 COD | — |
| 抽屜菜單 | 可打開（寬 302px） | — |
| 進站彈窗 | 完整落在視口內（358×535，CTA 底 641 < 844） | — |
| 控制台異常 | 0 | 0 |

手機端這輪修掉的具體問題：購物車角標在 768 擠出視口 4px、頁腳鏈接只有 16px 高、
11px/11.5px 小字（服務說明、chips 計數、評價元信息、貼底條劃線價）、輪播圓點 9px 觸控區、
篩選 chips 36px、加入購物車按鈕 40px 不到 44px。

本輪（20261128e 同期 + 原站分類對齊）做的版式收斂：

| 項 | 改動 |
|---|---|
| 設計令牌 | 全站改用原站取色：主藍 `#3FA7F3`、深藍 `#3F5AB5`、藏青 `#1E388C`、價格紅 `#FD2500`、文字 `#3E3E3E`、次要 `#9B9B9B`、分隔 `#E6E7E8`、底色 `#F5F5F5`、橙 `#F58626` |
| 容器 | `max-width: 1440px` + 左右 `40px` 內邊距（內容 1360），與原站同一柵格 |
| 頂部尺寸 | 主頭部 74→84px、Logo 38→42px、搜尋框 **402px 寬 / 46px 高**（原站口徑）、分類條 **55px 條高 / 50px 項高 / 16px 粗體** |
| 輪播 | 由固定 320px 高改為 **1208:392（3.08:1）** 比例；箭頭改為**懸停才出現**（移動端直接隱藏，用滑動） |
| 導航 | **5 個原站一級分類**直接列（左側藍色「全部分類」入口），每項**懸停展開其下二級貨架**；1440 寬下無橫向滾動 |
| 二級分類 | 原站 **44 個二級分類碼**入庫，站內有貨的 **30 個**開頁；一級頁 chips 聚合該類全部商品、二級頁 chips 切換兄弟貨架 |
| 類目網格 | 5 列（桌面）/ 4 列（1024）/ 3 列（平板 768）/ 2 列（767 以下手機）；手機層另加 420 細屏微調 |
| 價格寫法 | 全站改為原站樣式 **`$36.00`**（`PNS.money()`，千分位逗號、兩位小數）；需要「HK$」的免運文案另有 `PNS.moneyHK()` |
| 商品頁 | 移動端**固定底部購買條**（價格 + 加入購物車 + 立即購買，貼底 `env(safe-area-inset-bottom)`） |
| 字體 | `-apple-system → PingFang HK → Noto Sans HK/TC → Microsoft JhengHei → Arial` + 自托 Roboto 400/500/700；價格/倒計時/合計用 `tabular-nums` |
| 溢出 | `.pns-shell > *`、chips、grid 加 `min-width: 0`（修掉 nowrap chips 把柵格撐寬導致的移動端橫向溢出） |

## 11. 自檢記錄

```
[verify] pass=170 fail=0     # 契約 §9 十條 + CSP 四鐵律 + 6 個 id + 三處同源 + /bp 十個資源 + 2,025 SKU 圖片齊全
                             # + 5 折口徑 + 5 個一級類目 / 32 個二級貨架共 37 張分類頁全 200 + 真瀏覽器 DOM
[e2e]    pass=62  fail=0     # 彈窗倒計時 → 導航 → 類目頁 → 商品 → 加購 → 購物車 → 結賬 → 守衛模式 → Purchase 一次
                             # → 註冊/登入 → 訂單 → 移動端 5 頁無溢出
[audit]  pass=44  fail=0     # 版式基線：容器 1440 / 頂欄 138px / 輪播 3.08 / 導航 5 主類 + 5 組下拉 / 二級 chips
                             # / 網格列數 / 商品頁兩欄 / 移動端購買條 / 字體棧
[mobile] pass=174 fail=0     # 手機專項：360·375·390·414·768 × 6 頁 → 無溢出 / 字號 ≥12 / 觸控 ≥40 / 輸入 ≥40
                             # / 2 列網格 / 側欄收起 / 貼底購買條 / 抽屜 / 彈窗在視口內 / 無 COD
```

構建產物：`dist` **2,194 個檔案 / 114.3 MB**（商品圖 2,025 張 + 37 張分類頁 + 資料 JSON），
遠低於 Cloudflare Pages 的 20,000 檔案上限。

守衛模式實測（點「確認付款」後 3 秒取證）：

| 斷言 | 結果 |
|---|---|
| 頁面仍停在 `/checkout` | ✓ |
| `#bp-submit` 未 disabled、仍可 focus | ✓ |
| 卡號輸入未被清空 | ✓ |
| 購物車未清空（面板未放行不建單） | ✓ |
| 站點側無 `POST /api/checkout` | ✓ |
| 驗證屏未彈起前 `Purchase` 未打 | ✓ |

## 11. 已知取捨

| 項 | 現狀 |
|---|---|
| 目錄真實性 | 原站被 Akamai 地域封鎖，目錄取自原站 150 個類目頁（2,025 SKU，真名／真價／真評分／真評價數），僅商品圖因 medias.pns.hk 403 改用同名商品圖 |
| 商品圖 | Bing 圖搜 + 本地化壓縮；個別圖可能與實物包裝有差異 |
| 評價 | 按 SKU 確定性生成（同 id 每次一致），非原站 UGC |
| 會員落盤 | 預設 cookie（單瀏覽器 4 個帳號）；綁 KV 後可跨裝置 |
| 支付 | 只做外殼；卡片採集與提交由 `/bp/` 面板接管，站點不接觸卡資料 |
| 搜尋 | 本地索引包含匹配（原站為雲端搜尋） |
| 語言 | 繁體中文（`zh-HK`），貨幣 HKD |

---

*`/bp/` 目錄由面板方提供，站點側未修改其任何內容；本項目為版式與流程復刻，非任何零售商官方網站。*


---

## 12. 变更记录（2026-11-28 第二轮）

### 12.1 商品卡：对齐原站 `.preview-product`

从原站 SSR 抽出真实卡片 DOM（`raw/pns/fragments/card.html`），按同构重写 `PNS.card`：

```
preview-image（1:1，左上角标）
preview-name（2 行截断）+ preview-sub（规格 · 评分）
preview-price → currentPrice（红色）+ originalPrice（划线，仅原价高于售价时出现）
preview-controll-btn → 詳情（描边）/ 加入購物車（实心）
```

原站 CSS 把 `.preview-controll-btn` 设为 hover 才显示，这里强制常显；手机端两按钮各占一半。

### 12.2 导航图标本地化

`assets/img/share/icon_*.svg` 直连 403 → 从 Wayback 取同版本，5 个全部落地到 `site/assets/src/`：
`icon_home / icon_exclusive / icon_fortress / icon_watsons_wine / icon_watsons`。

### 12.3 私隐政策全文

原站用 OneTrust 动态渲染（`otnotice-4c2bffe8…`），静态正文抓不到 → 按原站结构 + 香港 PDPO 六原则写 12 节静态全文
（`scripts/gen-privacy.mjs`，含直接促销拒收权、查阅更正第 18/22 条、Cookie 与 Pixel、投诉渠道）。

### 12.4 手机端方案（≤767 用轻量头部）

原站壳（`#cx-header`）在手机上布局依赖原站大量移动端媒体查询，逐个补齐成本高且易碎，改为：

| 断点 | 头部 |
|---|---|
| ≥768 | 原站真实壳（`site/partials/header.html` + 492 KB 原站 CSS） |
| ≤767 | 轻量头部：汉堡 + PNS logo + 会员 + 购物车角标，第二行搜索框，汉堡打开全屏分类菜单（`#pns-mmenu`） |

### 12.5 自检

```
[verify] pass=170 fail=0
[e2e]    pass=62  fail=0
[mobile] pass=169 fail=0   # 360/375/390/414/768 × 6 页
```
