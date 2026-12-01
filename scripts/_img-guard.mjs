import fs from 'node:fs';

/* 1) app.js：卡片图改 eager + data-local，并加全局图片守护 */
{
  const f = 'site/assets/app.js';
  let t = fs.readFileSync(f, 'utf8');

  const from = `    <img src="\${p.imageSrc || p.image}" alt="\${esc(p.name)}" loading="lazy" width="300" height="300"
         onerror="this.onerror=null;this.src='\${p.image}'">`;
  const to = `    <img src="\${p.imageSrc || p.image}" alt="\${esc(p.name)}" loading="eager" width="300" height="300"
         data-local="\${p.image}" onerror="this.onerror=null;this.src='\${p.image}'">`;
  if (t.includes(from)) {
    t = t.split(from).join(to);
    console.log('卡片图：eager + data-local');
  } else console.log('MISS 卡片图');

  /* 图片守护：请求挂起（既不成功也不失败）时 1.2s 后回退本地 */
  const anchor = `  /* ---------------- 星级 ---------------- */`;
  const guard = `  /* ---------------- 图片守护（源站原图挂起时回退本地） ---------------- */
  PNS.fixImages = () => {
    document.querySelectorAll('img[data-local]').forEach((img) => {
      if (img.dataset.fixed) return;
      const swap = () => {
        img.dataset.fixed = '1';
        if (img.getAttribute('src') !== img.dataset.local) img.src = img.dataset.local;
      };
      img.addEventListener('error', swap);
      setTimeout(() => {
        if (!img.complete || img.naturalWidth === 0) swap();
      }, 1200);
    });
  };

  /* ---------------- 星级 ---------------- */`;
  if (!t.includes('PNS.fixImages')) {
    t = t.replace(anchor, guard);
    console.log('app.js：已加 PNS.fixImages');
  }

  /* byId 之后调用一次 */
  const byIdAnchor = `  PNS.byId = (list) => {`;
  if (t.includes(byIdAnchor) && !t.includes('PNS.fixImages();')) {
    const idx = t.indexOf(byIdAnchor);
    const end = t.indexOf('};', idx) + 2;
    t = t.slice(0, end) + '\n  if (PNS.fixImages) setTimeout(PNS.fixImages, 80);' + t.slice(end);
    console.log('app.js：byId 渲染后触发守护');
  }

  fs.writeFileSync(f, t, 'utf8');
}

/* 2) product.js：主图渲染后也触发守护 */
{
  const f = 'site/assets/product.js';
  let t = fs.readFileSync(f, 'utf8');
  if (!t.includes('PNS.fixImages')) {
    t = t.replace(
      `    PNS.byId([p].concat(siblings));`,
      `    PNS.byId([p].concat(siblings));
    if (PNS.fixImages) PNS.fixImages();`
    );
    fs.writeFileSync(f, t, 'utf8');
    console.log('product.js：主图守护已挂');
  } else console.log('product.js 已有守护');
}
