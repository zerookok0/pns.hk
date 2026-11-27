/* =============================================================================
 * PNS 真实类目树（取自原站首页 SSR 传输态：5 个一级 / 44 个二级，含真实编码与在售商品数）
 *   code 与原站一致（/zh-hk/.../c/<code>），站点路由用 /c/<code>
 * ========================================================================== */

export const L1 = [
  { code: '04000000', name: '食品及飲品', en: 'Food & Beverages', count: 11938, icon: 'veg' },
  { code: '07000000', name: '個人護理、健康', en: 'Personal Care & Health', count: 4920, icon: 'care' },
  { code: '08000000', name: '寵物食品及護理', en: 'Pet Food & Care', count: 6052, icon: 'pet' },
  { code: '05000000', name: '家居生活', en: 'Household', count: 2425, icon: 'home' },
  { code: '06000000', name: '母嬰幼兒', en: 'Baby & Kids', count: 724, icon: 'baby' },
];

export const L2 = [
  // 食品及飲品
  { code: '04010000', l1: '04000000', name: '飲品、即沖飲品', count: 2918 },
  { code: '04030000', l1: '04000000', name: '美食預訂、到會', count: 103 },
  { code: '04040000', l1: '04000000', name: '米、麵、油、烘焙', count: 1358 },
  { code: '04050000', l1: '04000000', name: '罐頭、醃製食品、乾貨', count: 839 },
  { code: '04060000', l1: '04000000', name: '調味料、醬料、湯', count: 1176 },
  { code: '04070000', l1: '04000000', name: '零食、餅乾、甜品', count: 2245 },
  { code: '04080000', l1: '04000000', name: '冷凍、急凍食品', count: 1861 },
  { code: '04090000', l1: '04000000', name: '水果、蔬菜', count: 206 },
  { code: '04100000', l1: '04000000', name: '早餐、果醬', count: 669 },
  { code: '04150000', l1: '04000000', name: '肉類及海鮮', count: 563 },
  // 個人護理、健康
  { code: '07010000', l1: '07000000', name: '護膚美妝', count: 1174 },
  { code: '07020000', l1: '07000000', name: '身體護理', count: 478 },
  { code: '07030000', l1: '07000000', name: '頭髮護理', count: 565 },
  { code: '07040000', l1: '07000000', name: '口腔護理', count: 370 },
  { code: '07050000', l1: '07000000', name: '手、腳部護理', count: 146 },
  { code: '07060000', l1: '07000000', name: '女士衛生護理', count: 293 },
  { code: '07070000', l1: '07000000', name: '男士剃鬚用品', count: 47 },
  { code: '07090000', l1: '07000000', name: '醫藥產品', count: 630 },
  { code: '07100000', l1: '07000000', name: '保健產品', count: 1037 },
  // 家居生活
  { code: '05010000', l1: '05000000', name: '紙巾、廁紙', count: 450 },
  { code: '05020000', l1: '05000000', name: '家居清潔', count: 444 },
  { code: '05030000', l1: '05000000', name: '廚房清潔', count: 198 },
  { code: '05040000', l1: '05000000', name: '浴室清潔', count: 106 },
  { code: '05050000', l1: '05000000', name: '洗衣', count: 516 },
  { code: '05060000', l1: '05000000', name: '廚房用品與餐具', count: 228 },
  { code: '05080000', l1: '05000000', name: '家居用品、佈置、購物袋', count: 101 },
  // 母嬰幼兒
  { code: '06010000', l1: '06000000', name: '嬰幼兒奶粉', count: 76 },
  { code: '06020000', l1: '06000000', name: '嬰幼兒尿片', count: 124 },
  { code: '06030000', l1: '06000000', name: '嬰幼兒食品', count: 263 },
  { code: '06040000', l1: '06000000', name: '嬰幼兒護理', count: 190 },
  { code: '06050000', l1: '06000000', name: '其他嬰幼兒用品', count: 48 },
  // 寵物
  { code: '08010000', l1: '08000000', name: '貓用品', count: 4077 },
  { code: '08020000', l1: '08000000', name: '狗用品', count: 1864 },
  { code: '08050000', l1: '08000000', name: '寵物食品', count: 36 },
  { code: '08060000', l1: '08000000', name: '寵物用品', count: 18 },
];

/* ---------------- 旧 16 类 → PNS 二级编码 的映射规则 ---------------- */
export const MAP = {
  'fresh-vegetables': () => '04090000',
  'seasonal-fruit': () => '04090000',
  'meat-poultry': () => '04150000',
  seafood: () => '04150000',
  'dairy-eggs': (name) =>
    /豆漿|豆奶|豆乳|豆品|豆腐|豆乾|豆卜|百頁/.test(name) ? '04010000' : '04080000',
  pantry: (name) => {
    if (/燕麥|粟米片|果醬|蜜糖|花生醬|穀物/.test(name)) return '04100000';
    if (/米|麵|意粉|河粉|金邊粉|素麵|蕎麥|麵粉|泡打粉|酵母|粟粉|番薯粉|油/.test(name)) return '04040000';
    if (/醬|生抽|老抽|蠔油|醋|魚露|味醂|茄汁|腐乳|柱候|鹽|花椒|胡麻|燒肉汁|甜辣|Pesto|調味/.test(name)) return '04060000';
    if (/罐頭|午餐肉|冬菇|蓮子|紅豆|綠豆|杞子|陳皮|芝麻|紫菜/.test(name)) return '04050000';
    return '04040000';
  },
  drinks: () => '04010000',
  snacks: () => '04070000',
  frozen: () => '04080000',
  bakery: () => '04040000',
  'ready-meals': () => '04030000',
  'personal-care': (name) => {
    if (/牙膏|牙刷|漱口|牙線|潔齒/.test(name)) return '07040000';
    if (/洗頭水|洗髮|護髮/.test(name)) return '07030000';
    if (/沐浴|香皂|洗手|爽身/.test(name)) return '07020000';
    if (/衛生|護而雅|女性|衛生巾|衛生棉/.test(name)) return '07060000';
    if (/剃鬚|刀片|Gillette|Schick/.test(name)) return '07070000';
    return '07010000';
  },
  household: (name) => {
    if (/紙巾|廁紙|廚房紙|紙手|Tempo|得寶|維達/.test(name)) return '05010000';
    if (/洗衣|柔順|去漬/.test(name)) return '05050000';
    if (/洗潔|廚房清潔|威猛|百潔布|海綿|洗碗/.test(name)) return '05030000';
    if (/廁所|浴室|通渠/.test(name)) return '05040000';
    if (/保鮮|鋁箔|垃圾袋|手套|收納|購物袋/.test(name)) return '05080000';
    if (/餐具|廚房用品/.test(name)) return '05060000';
    return '05020000';
  },
  baby: (name) => {
    if (/奶粉/.test(name)) return '06010000';
    if (/尿片|尿布|拉拉褲/.test(name)) return '06020000';
    if (/米糊|果泥|輔食/.test(name)) return '06030000';
    if (/洗|沐浴|潤膚|濕紙巾|棉柔|爽身/.test(name)) return '06040000';
    return '06050000';
  },
  pets: (name) => {
    if (/貓/.test(name)) return '08010000';
    if (/狗|犬/.test(name)) return '08020000';
    if (/糧|罐頭|零食/.test(name)) return '08050000';
    return '08060000';
  },
  wine: () => '04010000',
};
