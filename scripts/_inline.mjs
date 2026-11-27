import fs from 'node:fs';
const h = fs.readFileSync('raw/pns/www-pns-hk-zh-hk.html', 'utf8');
const styles = [...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
const total = styles.reduce((n, s) => n + s.length, 0);
console.log('inline <style> blocks:', styles.length, 'total chars:', total);
styles.forEach((s, i) => console.log(String(i).padStart(2), s.length, 'chars |', s.slice(0, 70).replace(/\s+/g, ' ')));
fs.writeFileSync('raw/pns/inline-styles.css', styles.join('\n\n'), 'utf8');
console.log('→ raw/pns/inline-styles.css');
