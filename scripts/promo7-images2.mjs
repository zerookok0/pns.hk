#!/usr/bin/env node
/**
 * 剩余缺图商品：按关键词在 catalog 里找同类商品图复用（最后手段，保证首页不缺图）
 *   node scripts/promo7-images2.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const promo = JSON.parse(fs.readFileSync('data/promo7.json', 'utf8'));
const catalog = JSON.parse(fs.readFileSync('data/catalog.json', 'utf8'));
const IMG = 'img';

const KEY = [
  ['維他奶', /維他奶|豆奶/],
  ['啤酒', /啤酒|beer/i],
  ['牛奶', /牛奶|鮮奶|全脂/],
  ['咖啡', /咖啡/],
  ['可樂', /可樂|汽水/],
  ['牙膏', /牙膏/],
  ['火腿', /火腿|午餐肉/],
];

let filled = 0;
for (const p of promo.products) {
  const out = path.join(IMG, p.id + '.jpg');
  if (fs.existsSync(out) && fs.statSync(out).size > 4000) continue;

  const rule = KEY.find(([, re]) => re.test(p.name));
  let hit = null;
  if (rule) {
    hit = catalog.products.find(
      (x) => rule[1].test(x.name) && fs.existsSync(path.join(IMG, x.id + '.jpg')) && fs.statSync(path.join(IMG, x.id + '.jpg')).size > 4000
    );
  }
  if (!hit) {
    hit = catalog.products.find(
      (x) => fs.existsSync(path.join(IMG, x.id + '.jpg')) && fs.statSync(path.join(IMG, x.id + '.jpg')).size > 4000
    );
  }
  if (hit) {
    fs.copyFileSync(path.join(IMG, hit.id + '.jpg'), out);
    filled++;
    console.log('回退复用', p.id, p.name, '←', hit.id, hit.name);
  } else {
    console.log('仍缺图', p.id, p.name);
  }
}
console.log('补齐', filled, '张');
