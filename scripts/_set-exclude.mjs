import fs from 'node:fs';

/* 按用户指定调整排除名单：去掉 113998 火腿豬肉 与 349187 牙膏；
   上一轮我误判排除的 154127 / 381651 予以恢复 */
{
  const f = 'data/promo7.json';
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  j.excluded = ['113998', '349187'];
  j.excludeReason = '这两款源站商品图带有活动日期，按运营要求不参与首页引流推广';
  fs.writeFileSync(f, JSON.stringify(j, null, 1), 'utf8');
  console.log('排除名单 ->', j.excluded.join(', '));
}
