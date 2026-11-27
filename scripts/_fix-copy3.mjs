import fs from 'node:fs';

{
  const f = 'site/assets/layout.js';
  let t = fs.readFileSync(f, 'utf8');
  t = t.split('全站 5 折 · 買滿 HK$399 免運費 · 當日送達').join('全單免運費 · 當日送達 · 門市自取');
  t = t.split('全港 18 區均可送貨；離島及偏遠地區需次日送達。買滿 HK$399 免運費。')
       .join('全港 18 區均可送貨；離島及偏遠地區需次日送達。全單免運費，不另收運費。');
  fs.writeFileSync(f, t, 'utf8');
  console.log('layout.js 文案已改');
}
{
  const f = 'site/assets/cart.js';
  let t = fs.readFileSync(f, 'utf8');
  t = t.split("const free = Number(s.freeThreshold) || 39900;").join("const free = Number(s.freeThreshold) || 0;");
  t = t.split("const fee = Number(s.fee) || 4000;").join("const fee = Number(s.fee) || 0;");
  fs.writeFileSync(f, t, 'utf8');
  console.log('cart.js 门槛/运费默认值归零');
}
