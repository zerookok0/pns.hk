"""定位 hero banner 底部条款条中的文字簇（用于替换日期）"""
from PIL import Image
import os, sys

path = sys.argv[1] if len(sys.argv) > 1 else r'F:\agent\落地页\香港pns\site\assets\src\HB-Food-B1G1-20261203-C.png'
im = Image.open(path).convert('RGB')
W, H = im.size
px = im.load()

# 1) 自底向上找条款条顶部（背景色 ≈ (27,2,171)）
BG = (27, 2, 171)
def row_flat(y, tol=40):
    cnt = 0
    for x in range(0, W, 4):
        r, g, b = px[x, y]
        if abs(r - BG[0]) < tol and abs(g - BG[1]) < tol and abs(b - BG[2]) < tol:
            cnt += 1
    return cnt / (W // 4)

top = None
for y in range(H - 1, max(H - 400, 0), -1):
    f = row_flat(y)
    if f < 0.55:          # 该行大部分不是背景色 → 已进入非条款区
        top = y + 1
        break
print(f'条款条区域: y = {top} .. {H-1}  高度 {H-top}px  (宽 {W})')

# 2) 条内亮色像素（文字）→ 逐列统计
strip_top = top
text_mask = []
for y in range(strip_top, H):
    row = []
    for x in range(W):
        r, g, b = px[x, y]
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        row.append(1 if lum > 120 else 0)
    text_mask.append(row)

col = [sum(text_mask[y - strip_top][x] for y in range(strip_top, H)) for x in range(W)]

# 3) 列簇切分（连续非空列视为一个簇，允许 6px 内的小间隙）
clusters = []
cur = None
gap = 0
for x in range(W):
    if col[x] > 0:
        if cur is None:
            cur = [x, x]
        else:
            cur[1] = x
        gap = 0
    else:
        if cur is not None:
            gap += 1
            if gap > 8:
                clusters.append(cur)
                cur = None
                gap = 0
if cur:
    clusters.append(cur)

print(f'文字簇数量: {len(clusters)}')
for i, (x0, x1) in enumerate(clusters):
    # 该簇的 y 范围
    ys = [y for y in range(strip_top, H) if any(text_mask[y - strip_top][x] for x in range(x0, x1 + 1))]
    y0, y1 = (min(ys), max(ys)) if ys else (0, 0)
    print(f'  #{i:2d}  x={x0:5d}..{x1:5d} (w={x1-x0+1:4d})  y={y0}..{y1} (h={y1-y0+1})')

# 4) 取样文字颜色（最亮像素）
best = None
for y in range(strip_top, H):
    for x in range(W):
        r, g, b = px[x, y]
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        if best is None or lum > best[0]:
            best = (lum, (r, g, b), x, y)
print('最亮文字像素:', best)
