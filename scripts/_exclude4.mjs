import fs from 'node:fs';

/* 排除名单补全为 4 款：先按「带日期」撤下的 2 款（154127 / 381651）
   加上后来点名的 2 款（113998 / 349187） */
{
  const f = 'data/promo7.json';
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  j.excluded = ['113998', '349187', '154127', '381651'];
  j.excludeReason = '源站商品图/档期带活动日期，统一不参与首页引流推广';
  fs.writeFileSync(f, JSON.stringify(j, null, 1), 'utf8');
  console.log('排除名单 ->', j.excluded.join(', '));
}

/* 热销榜名单里同步剔除这 4 款 */
{
  const f = 'data/promo-hot.json';
  if (fs.existsSync(f)) {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    const ban = new Set(['113998', '349187', '154127', '381651']);
    const before = j.ids.length;
    j.ids = j.ids.filter((id) => !ban.has(String(id)));
    fs.writeFileSync(f, JSON.stringify(j, null, 1), 'utf8');
    console.log('热销榜名单', before, '->', j.ids.length);
  }
}
