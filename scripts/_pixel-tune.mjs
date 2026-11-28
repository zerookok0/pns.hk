import fs from 'node:fs';

const css = `

/* ---------------- 像素微调：对齐基准实测（搜索框 757px、导航项 123px） ---------------- */
@media (min-width: 1024px) {
  #cx-header pns-header-search-box,
  #cx-header .SearchBox { flex: 1 1 757px; max-width: 757px; }
  .pns-navigation-bar-container a { padding-left: 12px !important; padding-right: 12px !important; }
}
`;
fs.appendFileSync('site/assets/base.css', css, 'utf8');
console.log('像素微调已追加');
