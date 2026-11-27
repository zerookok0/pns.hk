import fs from 'node:fs';

/* gen-catalog */
{
  const f = 'scripts/gen-catalog.mjs';
  let t = fs.readFileSync(f, 'utf8');
  t = t.split("imageAlt: '維他奶 半價'").join("imageAlt: '維他奶優惠'");
  t = t.split("sub: '會員專享 · 全站再 5 折'").join("sub: '會員專享價 · 每日更新'");
  fs.writeFileSync(f, t, 'utf8');
  console.log('gen-catalog 文案已改');
}

/* home.js */
{
  const f = 'site/assets/home.js';
  let t = fs.readFileSync(f, 'utf8');
  t = t.split('全站 5 折 · 買滿 $399 免運費').join('全單免運費 · 當日送達');
  t = t.split('<b>全站 5 折</b><span>所有貨品一律半價，唔使等優惠券</span>')
       .join('<b>當日達</b><span>下午 4 點前落單，即日送到府上</span>');
  fs.writeFileSync(f, t, 'utf8');
  console.log('home.js 文案已改');
}
