import fs from 'node:fs';

/* 图标已本地化，取消隐藏规则 */
const css = `

/* 导航分类图标已本地化（/assets/src/icon_*.svg），恢复显示 */
.pns-navigation-bar-container img[src*="/assets/src/icon_"],
.pns-navigation-bar-container img[src*="icon_home"],
.pns-navigation-bar-container img[src*="icon_exclusive"],
.pns-navigation-bar-container img[src*="icon_fortress"],
.pns-navigation-bar-container img[src*="icon_watsons"] {
  display: inline-block !important;
  width: 22px !important;
  height: 22px !important;
  object-fit: contain;
  margin-right: 5px;
  vertical-align: -4px;
}
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('图标显示规则已追加');

/* 重新生成 header partial */
