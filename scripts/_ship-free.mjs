import fs from 'node:fs';

/* checkout.js：运费恒 0，去掉 5 折/原价行 */
{
  const p = 'site/assets/checkout.js';
  let t = fs.readFileSync(p, 'utf8');
  const rep = [
    ["const freeThreshold = Number(shipCfg.freeThreshold) || 39900;", "const freeThreshold = 0; // 全场免运"],
    ["const shipFee = Number(shipCfg.fee) || 4000;", "const shipFee = 0; // 无运费"],
    ["const shipping = mode === 'pickup' || sub === 0 || sub >= freeThreshold ? 0 : shipFee;", "const shipping = 0; // 全单免运"],
    ["      setText('pns-checkout-list', money(listTotal));\n", ''],
    ["      setText('pns-checkout-saved', '-' + money(listTotal - sub));\n", ''],
    ["  setText('pns-checkout-list', money(listTotal));\n", ''],
    ["  setText('pns-checkout-saved', '-' + money(listTotal - sub));\n", ''],
  ];
  for (const [a, b] of rep) {
    if (t.includes(a)) t = t.split(a).join(b);
  }
  fs.writeFileSync(p, t, 'utf8');
  console.log('checkout.js 更新');
}

/* cart.js：运费恒 0 */
{
  const p = 'site/assets/cart.js';
  let t = fs.readFileSync(p, 'utf8');
  t = t.split('const shipping = mode === \'pickup\' || sub === 0 || sub >= free ? 0 : fee;')
       .join('const shipping = 0; // 全单免运');
  fs.writeFileSync(p, t, 'utf8');
  console.log('cart.js 更新');
}
