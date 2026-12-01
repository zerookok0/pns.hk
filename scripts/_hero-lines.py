"""对 hero banner 底部条款条做行/簇分析，定位日期文字"""
from PIL import Image
import sys, os

path = sys.argv[1] if len(sys.argv) > 1 else r'F:\agent\落地页\香港pns\site\assets\src\HB-Food-B1G1-20261203-C.png'
im = Image.open(path).convert('RGB')
W, H = im.size
px = im.load()

def lum(p):
    return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]

# 找“深色条”区域：每行暗像素占比
dark_frac = []
for y in range(H):
    d = sum(1 for x in range(0, W, 2) if lum(px[x, y]) < 80)
    dark_frac.append(d / (W // 2))

strip_top = None
for y in range(H - 1, 0, -1):
    if dark_frac[y] > 0.9:
        strip_top = y
    else:
        # 找到连续深色区间的顶端
        break
# 从底部上溯，第一个 dark_frac < 0.9 的行之后就是条带顶部
top = None
y = H - 1
while y > 0 and dark_frac[y] > 0.85:
    y -= 1
top = y + 1
print(f'深色条款条: y = {top} .. {H-1}  (高 {H-top}px)  背景色取样 = {px[5, H-5]}')

strip = im.crop((0, top, W, H))
sw, sh = strip.size
spx = strip.load()

# 条款条内找文字行（亮像素）
rows = []
for yy in range(sh):
    c = sum(1 for x in range(0, sw, 2) if lum(spx[x, yy]) > 150)
    rows.append(c)

lines = []
cur = None
for yy in range(sh):
    if rows[yy] > 3:
        cur = [yy, yy] if cur is None else [cur[0], yy]
    else:
        if cur is not None:
            if cur[1] - cur[0] >= 3:
                lines.append(cur)
            cur = None
if cur:
    lines.append(cur)
print(f'文字行数: {len(lines)}  ->  {lines}')

for li, (y0, y1) in enumerate(lines):
    cols = []
    for x in range(sw):
        c = sum(1 for yy in range(y0, y1 + 1) if lum(spx[x, yy]) > 150)
        cols.append(c)
    # 按间隙切簇
    clusters = []
    cur = None
    gap = 0
    for x in range(sw):
        if cols[x] > 0:
            cur = [x, x] if cur is None else [cur[0], x]
            gap = 0
        else:
            if cur is not None:
                gap += 1
                if gap > 7:
                    clusters.append(cur)
                    cur = None
    if cur:
        clusters.append(cur)
    print(f'  行{li}: y={y0}..{y1} (文本高 {y1-y0+1})  簇数={len(clusters)}')
    for ci, (x0, x1) in enumerate(clusters):
        print(f'     #{ci:2d} x={x0:5d}..{x1:5d} w={x1-x0+1:4d}')
