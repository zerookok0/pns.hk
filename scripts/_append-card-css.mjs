import fs from 'node:fs';

const css = `

/* =============================================================================
 * 商品卡：对齐原站 .preview-product（图 / 名称 / 价格 / 详情+加购 双按钮）
 * 结构照 pns.hk，样式由本站控制，避免 Angular 组件 CSS 冲突
 * ========================================================================== */
.pns-card {
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid var(--pns-line);
  border-radius: 8px;
  overflow: hidden;
  transition: box-shadow 0.18s, transform 0.18s;
}
.pns-card:hover { box-shadow: 0 8px 22px rgba(23, 28, 48, 0.12); transform: translateY(-2px); }

.pns-card .preview-image {
  position: relative;
  display: block;
  aspect-ratio: 1 / 1;
  background: #fff;
  padding: 8px;
}
.pns-card .preview-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.pns-card .preview-product-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px 12px 12px;
  flex: 1 1 auto;
}
.pns-card .preview-name {
  font-size: 13px;
  line-height: 1.4;
  color: var(--pns-ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 36px;
}
.pns-card .preview-name:hover { color: var(--pns-blue-d); }
.pns-card .preview-sub {
  display: flex;
  gap: 8px;
  font-size: 12px;
  color: var(--pns-muted);
}
.pns-card .preview-rate { color: #f5a623; }

.pns-card .preview-price { margin-top: auto; padding-top: 2px; }
.pns-card .preview-price .currentPrice {
  font-size: 19px;
  font-weight: 700;
  color: var(--pns-red);
  line-height: 1.15;
}
.pns-card .preview-price .originalPrice {
  display: inline-block;
  margin-left: 6px;
  font-size: 12.5px;
  color: var(--pns-muted);
  text-decoration: line-through;
}

.pns-card .preview-controll-btn {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.pns-card .preview-controll-btn .btn {
  flex: 1 1 0;
  height: 34px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border: 1px solid transparent;
}
.pns-card .preview-controll-btn .btn-secondary-sm {
  background: #fff;
  border-color: var(--pns-blue-d);
  color: var(--pns-blue-d);
}
.pns-card .preview-controll-btn .btn-secondary-sm:hover { background: #eef4ff; }
.pns-card .preview-controll-btn .btn-ash {
  background: var(--pns-blue-d);
  color: #fff;
}
.pns-card .preview-controll-btn .btn-ash:hover { background: var(--pns-navy); }
.pns-card .preview-controll-btn .btn-ash.sold { background: #c9ccd1; cursor: not-allowed; }

/* 角标位置（图片左上） */
.pns-card .pns-card-badges { position: absolute; left: 8px; top: 8px; display: flex; gap: 4px; z-index: 2; }

@media (max-width: 767px) {
  .pns-card .preview-name { font-size: 12.5px; min-height: 34px; }
  .pns-card .preview-price .currentPrice { font-size: 17px; }
  .pns-card .preview-controll-btn .btn { height: 36px; font-size: 12.5px; }
}
`;

fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('appended card CSS', css.length);
