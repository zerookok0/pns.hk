import fs from 'node:fs';
const f = 'site/assets/home.js';
let t = fs.readFileSync(f, 'utf8');

const anchor = `  </div>
</section>

\${(data.promo7 || []).length`;

if (t.includes('pns-hero-terms')) {
  console.log('已存在条款条容器');
} else if (t.includes(anchor)) {
  t = t.replace(
    anchor,
    `  </div>
</section>

<div class="pns-hero-terms" id="pns-hero-terms"></div>

\${(data.promo7 || []).length`
  );
  fs.writeFileSync(f, t, 'utf8');
  console.log('条款条容器已插入 hero 之后');
} else {
  console.log('MISS 锚点');
}
