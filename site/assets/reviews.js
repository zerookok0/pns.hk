/* 商品评价生成（确定性：同 id 每次生成同一批评价，无需存库） */
(function () {
  const PNS = window.PNS;
  const WHO = ['陳太', 'Ken L.', 'Ming', 'Amy W.', '阿豪', 'Suki', 'Kelvin', '黃小姐', 'Jacky', '媽媽級用家',
    'Chris', '阿儀', 'Ben', 'Winnie', '九龍街坊', '港島人', '新界友', 'Joe', 'Fanny', '家庭主婦'];
  const GOOD = [
    '價錢真係抵，半價買到超市貨，質量同門市一樣。',
    '今日落單即日送到，包裝完整，凍品仲係凍嘅。',
    '新鮮度唔錯，同我去門市揀嘅差唔多。',
    '第二次買，屋企人話好用，會繼續回購。',
    '份量足夠，一家三口食兩餐啱啱好。',
    '落單方便，送貨叔叔好有禮貌，送上樓。',
    '同圖片一樣，唔使擔心貨不對辦。',
    '門市自取好快，2 個鐘後短訊通知。',
    '呢個價錢買到呢個質素，冇得輸。',
    '平時超市賣正價，呢度半價仲免運，慳好多。',
  ];
  const MID = [
    '整體可以，不過包裝有少少壓到。',
    '質素正常，價錢吸引，但送貨時間比預期遲半個鐘。',
    '味道 OK，下次會試另一隻口味。',
    '份量比想像中細，勝在平。',
  ];

  const hash = (s) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  };
  const rnd = (seed) => {
    let h = hash(seed);
    return () => {
      h ^= h << 13; h >>>= 0;
      h ^= h >> 17;
      h ^= h << 5; h >>>= 0;
      return h / 4294967296;
    };
  };

  PNS.reviews = (product, count) => {
    const n = Math.max(3, Math.min(8, count || 5));
    const r = rnd(String(product.id));
    const out = [];
    const now = Date.now();
    for (let i = 0; i < n; i++) {
      const hi = product.rating >= 4.4;
      const star = hi ? (r() > 0.2 ? 5 : 4) : r() > 0.5 ? 4 : 3;
      const pool = star >= 4 ? GOOD : MID;
      const text = pool[Math.floor(r() * pool.length)];
      const days = 1 + Math.floor(r() * 60);
      out.push({
        who: WHO[Math.floor(r() * WHO.length)],
        star,
        text,
        when: new Date(now - days * 864e5).toISOString().slice(0, 10),
        helpful: Math.floor(r() * 42),
        verified: r() > 0.35,
      });
    }
    return out;
  };

  PNS.ratingDist = (product) => {
    const r = rnd(String(product.id) + 'dist');
    const base = product.rating;
    const five = Math.round(30 + base * 10 + r() * 18);
    const four = Math.round(14 + r() * 16);
    const three = Math.round(3 + r() * 6);
    const two = Math.round(1 + r() * 3);
    const one = Math.round(1 + r() * 2);
    const total = five + four + three + two + one;
    return [5, 4, 3, 2, 1].map((s, i) => ({
      star: s,
      pct: Math.round(([five, four, three, two, one][i] / total) * 100),
    }));
  };
})();
