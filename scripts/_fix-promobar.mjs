import fs from 'node:fs';

/* header 促销条：去掉 399 门槛文案，改成我们自己的免运/当日达 */
{
  const f = 'scripts/gen-src-header.mjs';
  let t = fs.readFileSync(f, 'utf8');
  const add = `
/* 促销条文案：改成「全單免運費 · 當日送達」（原站是滿 $399 免運，本站無門檻） */
frag = frag
  .replace(/⭐購物滿\\$399即享免費送貨；滿\\$100即可免費店取。/g, '全單免運費 · 當日送達 · 門市自取')
  .replace(/☝🏼㩒入嚟睇下我哋嘅可持續發展概覽啦！/g, '當日達：下午 4 點前落單，即日送到府上')
  .replace(/全單免運費 · 當日送達 · 門市自取/g, '全單免運費 · 當日送達 · 門市自取');
`;
  if (!t.includes('促销条文案：改成')) {
    t = t.replace('/* ---------- 只保留需要的 slot', add + '\n/* ---------- 只保留需要的 slot');
    fs.writeFileSync(f, t, 'utf8');
    console.log('gen-src-header 已加促销条改写');
  } else {
    console.log('已存在');
  }
}
