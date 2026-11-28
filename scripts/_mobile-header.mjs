import fs from 'node:fs';

const css = `

/* 手机端卡片双按钮各占一半（此前 display 覆盖导致换行） */
.pns-card .preview-controll-btn .btn { display: flex !important; }
@media (max-width: 767px) {
  .pns-card .preview-controll-btn { display: flex !important; gap: 6px; }
  .pns-card .preview-controll-btn .btn { flex: 1 1 0 !important; width: auto !important; min-width: 0 !important; }

  /* 手机端头部：搜索框单独一行，logo 收小，图标行不换行 */
  #cx-header pns-header-search-box,
  #cx-header .SearchBox {
    display: block !important;
    width: 100% !important;
    height: auto !important;
    padding: 8px 10px !important;
  }
  #cx-header pns-product-search-box,
  #cx-header pns-product-search-box .form-group { width: 100% !important; }
  #cx-header pns-product-search-box input {
    width: 100% !important;
    height: 40px !important;
    font-size: 14px !important;
    border-radius: 20px !important;
    background: #fff !important;
    color: #3e3e3e !important;
    padding: 0 16px !important;
  }
  #cx-header .header { flex-wrap: wrap !important; }

  /* logo 与 185 标记在手机上收小 */
  #cx-header e2-media.media-lg img { max-height: 34px !important; width: auto !important; }
  #cx-header .SiteLogo e2-paragraph { display: none !important; }

  /* 图标行 44px，不换行 */
  #cx-header .MoneyBack, #cx-header .StoreLocator, #cx-header .SiteLogin,
  #cx-header .HeaderMyList, #cx-header .MiniCart { display: inline-flex !important; align-items: center; min-height: 44px; }
  #cx-header .SiteLanguage { display: none !important; }
}
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('appended mobile card/header CSS');
