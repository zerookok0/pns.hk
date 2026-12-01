import fs from 'node:fs';

const f = 'site/assets/home.js';
let t = fs.readFileSync(f, 'utf8');

/* 1) 移除先前插在服务条前的静态条款条 */
const staticBar = t.match(/<div class="pns-promo-terms">[\s\S]*?<\/div>\n\n/);
if (staticBar) {
  t = t.replace(staticBar[0], '');
  console.log('已移除静态条款条');
}

/* 2) hero 之后插入「随轮播切换」的条款条容器 */
const heroEnd = `</section>

<div class="pns-services">`;
if (t.includes(heroEnd) && !t.includes('pns-hero-terms')) {
  t = t.replace(
    heroEnd,
    `</section>

<div class="pns-hero-terms" id="pns-hero-terms"></div>

<div class="pns-services">`
  );
  console.log('已插入动态条款条容器');
} else {
  console.log('条款条容器锚点未命中或已存在');
}

/* 3) initHero 里随 slide 更新条款文字 */
const goFn = `    const go = (k) => {
      i = (k + n) % n;
      track.style.transform = \`translateX(-\${i * 100}%)\`;
      dots.querySelectorAll('button').forEach((b, idx) => b.classList.toggle('on', idx === i));
    };`;
const goFnNew = `    const paintTerms = () => {
      const box = document.getElementById('pns-hero-terms');
      if (!box) return;
      const s = hero[i] || {};
      if (!s.terms && !s.end) {
        box.innerHTML = '';
        box.style.display = 'none';
        return;
      }
      box.style.display = '';
      box.innerHTML =
        '<b>優惠期至 ' + PNS.esc(s.end || '') + '</b>' +
        (s.terms ? '　' + PNS.esc(s.terms) : '') +
        '　數量有限，售／送完即止。優惠以每張發票計算；贈品及換購品除外。受條款及細則約束。';
    };

    const go = (k) => {
      i = (k + n) % n;
      track.style.transform = \`translateX(-\${i * 100}%)\`;
      dots.querySelectorAll('button').forEach((b, idx) => b.classList.toggle('on', idx === i));
      paintTerms();
    };`;

if (t.includes(goFn)) {
  t = t.replace(goFn, goFnNew);
  console.log('已改造 go() 以同步条款文字');
} else {
  console.log('MISS go()');
}

/* 4) 初始化时先画一次 */
const initTail = `    play();
  }`;
if (t.includes(initTail) && !t.includes('paintTerms();\n    play();')) {
  t = t.replace(initTail, `    paintTerms();
    play();
  }`);
  console.log('已加初始化绘制');
}

fs.writeFileSync(f, t, 'utf8');
console.log('home.js 更新完成');
