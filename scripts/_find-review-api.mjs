import fs from 'node:fs';
const h = fs.readFileSync('raw/pns/_search-test.html', 'utf8');
const scripts = [...new Set([...h.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]))];
console.log('搜索页引用的脚本:');
scripts.slice(0, 20).forEach((s) => console.log('  ', s.slice(0, 110)));

const links = [...new Set([...h.matchAll(/<link[^>]*href="([^"]+\.(?:js|css))"/g)].map((m) => m[1]))];
console.log('\n预加载资源:');
links.slice(0, 12).forEach((s) => console.log('  ', s.slice(0, 110)));

/* 在 HTML 内联脚本里找 API 路径线索 */
const apis = [...new Set([...h.matchAll(/["'](\/(?:rest|api|occ)\/[^"']{4,90})["']/g)].map((m) => m[1]))];
console.log('\n内联出现的 API 路径:', apis.length);
apis.slice(0, 20).forEach((a) => console.log('  ', a));
