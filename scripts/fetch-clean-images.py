"""为 7 折引流商品抓取「干净的商品图」：方形、白底、无促销文字带
   评分拒绝：竖版海报 / 深色文字带 / 边框非白底
"""
from PIL import Image
import subprocess, os, io, re, sys, json, tempfile, urllib.parse

UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
ROOT = r'F:\agent\落地页\香港pns'
IMG = os.path.join(ROOT, 'img')
TMP = os.path.join(ROOT, 'raw', 'pns', '_imgtmp')
os.makedirs(TMP, exist_ok=True)


def curl(args, timeout=60):
    try:
        p = subprocess.run(['curl.exe'] + args, capture_output=True, timeout=timeout)
        return p.stdout
    except Exception:
        return b''


def search(q, count=30):
    url = ('https://cn.bing.com/images/async?q=' + urllib.parse.quote(q) +
           f'&first=0&count={count}&mkt=zh-HK&adlt=off')
    html = curl(['-s', '--compressed', '--max-time', '30', '-A', UA,
                 '-H', 'accept-language: zh-HK,zh;q=0.9', url]).decode('utf-8', 'ignore')
    out = []
    for m in re.finditer(r'murl&quot;:&quot;(https?:\\?/\\?/[^&]+?)&quot;', html):
        out.append(m.group(1).replace('\\/', '/'))
    for m in re.finditer(r'"murl":"(https?:\\?/\\?/[^"]+?)"', html):
        out.append(m.group(1).replace('\\/', '/'))
    seen, uniq = set(), []
    for u in out:
        if u not in seen:
            seen.add(u)
            uniq.append(u)
    return uniq


def download(url, dest):
    data = curl(['-s', '-L', '--max-time', '40', '-A', UA,
                 '-H', 'referer: https://cn.bing.com/', '-o', dest,
                 '-w', '%{http_code}', url])
    return os.path.exists(dest) and os.path.getsize(dest) > 6000


def score(path):
    """返回值越高越像干净的商品图；不合格返回 None"""
    try:
        im = Image.open(path).convert('RGB')
    except Exception:
        return None
    W, H = im.size
    if W < 260 or H < 260:
        return None
    ar = W / H
    if ar < 0.78 or ar > 1.28:          # 拒绝海报/长图
        return None
    px = im.load()

    def lum(p):
        return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]

    # 边框白底比例
    ring = 0
    light = 0
    step = max(1, W // 60)
    for x in range(0, W, step):
        for y in (0, 1, 2, H - 3, H - 2, H - 1):
            ring += 1
            if lum(px[x, y]) > 200:
                light += 1
    for y in range(0, H, step):
        for x in (0, 1, 2, W - 3, W - 2, W - 1):
            ring += 1
            if lum(px[x, y]) > 200:
                light += 1
    edge_light = light / max(1, ring)
    if edge_light < 0.72:
        return None

    # 文字带：连续深色行占比高且横跨较宽 → 促销文案
    dark_rows = []
    for y in range(H):
        c = 0
        for x in range(0, W, 3):
            if lum(px[x, y]) < 110:
                c += 1
        dark_rows.append(c / (W // 3))
    bands, cur = [], None
    for y, v in enumerate(dark_rows):
        if v > 0.45:
            cur = [y, y] if cur is None else [cur[0], y]
        else:
            if cur and cur[1] - cur[0] >= H * 0.05:
                bands.append(cur)
            cur = None
    if cur and cur[1] - cur[0] >= H * 0.05:
        bands.append(cur)
    if len(bands) >= 2:                 # 两条以上横贯黑带 = 海报文字
        return None

    # 综合评分：白底优先、正方形优先、清晰度优先
    s = edge_light * 100 - abs(ar - 1) * 40 + min(W, 1400) / 60
    return s, im


def to_square(im, size=700):
    im = im.convert('RGB')
    im.thumbnail((size, size), Image.LANCZOS)
    canvas = Image.new('RGB', (size, size), (255, 255, 255))
    canvas.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    return canvas


TASKS = [
    ('113998', ['長城牌 火腿豬肉 198克 罐頭 商品圖', '長城牌 午餐肉 198g 白底', 'Great Wall chopped pork ham 198g']),
    ('154127', ['維他奶 低糖 豆奶 250毫升 6包 商品圖', 'Vitasoy low sugar soymilk 250ml pack of 6', '維他奶 250ml 六包裝 白底']),
    ('381651', ['Asahi 朝日 啤酒 500毫升 4罐 商品圖', '朝日啤酒 罐裝 500ml 四罐', 'Asahi Super Dry 500ml can 4 pack']),
    ('434810', ['青島啤酒 500毫升 4罐 商品圖', 'Tsingtao beer 500ml can 4 pack', '青島啤酒 罐裝 500ml 白底']),
]

summary = []
for pid, queries in TASKS:
    best = None
    tried = 0
    for q in queries:
        urls = search(q)
        for u in urls[:18]:
            tried += 1
            dest = os.path.join(TMP, f'{pid}_{tried}.img')
            if not download(u, dest):
                continue
            r = score(dest)
            if r and (best is None or r[0] > best[0]):
                best = (r[0], dest, u)
        if best and best[0] > 120:
            break
    if thebest := best:
        s, path, url = thebest
        im = Image.open(path)
        out = os.path.join(IMG, pid + '.jpg')
        to_square(im).save(out, 'JPEG', quality=88)
        print(f'{pid}: ✓ score={s:.1f}  {im.size}  <- {url[:80]}')
        summary.append((pid, 'ok', im.size))
    else:
        print(f'{pid}: ✗ 未找到合格图（尝试 {tried} 张）')
        summary.append((pid, 'fail', None))

print()
for pid, st, sz in summary:
    print(f'  {pid}  {st}  {sz}')
