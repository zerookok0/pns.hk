import fs from 'node:fs';
const f = 'site/assets/base.css';
let t = fs.readFileSync(f, 'utf8');
const start = t.indexOf('/* ---------------- 像素微调：对齐基准实测');
if (start < 0) {
  console.log('没找到微调块');
} else {
  const end = t.indexOf('}', t.indexOf('}', t.indexOf('}', start) + 1) + 1) + 1; // 到 media 块结束
  t = t.slice(0, start) + t.slice(end);
  fs.writeFileSync(f, t, 'utf8');
  console.log('已回退像素微调块（该调整导致 header 换行 +35px）');
}
