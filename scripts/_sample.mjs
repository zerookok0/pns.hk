#!/usr/bin/env node
/**
 * 测试脚本共用的样例外挂：从 data/catalog.json 取第一个真实商品，
 * 让 verify / e2e / audit / shots 不依赖写死的商品 id。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'catalog.json'), 'utf8'));

export const PRODUCTS = catalog.products;

/** 优先挑一个有库存、价格正常的第一件 */
export const SAMPLE =
  PRODUCTS.find((p) => p.stock > 2 && p.price > 0) || PRODUCTS[0];

export const PID = String(SAMPLE.id);
export const PNAME = SAMPLE.name;
export const PCAT = SAMPLE.cat;
export const PCATNAME = SAMPLE.catName;
export const PPRICE = SAMPLE.price;
export const PLIST = SAMPLE.list;

/** 购物车条目（客户端 localStorage 结构） */
export const CART_ITEM = {
  i: PID,
  n: PNAME,
  q: 2,
  p: PPRICE,
  l: PLIST,
};
