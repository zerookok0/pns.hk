"""在商品图里找「日期样式的文字行」：一行里出现 >=5 个宽度相近、高度一致的小字形块"""
from PIL import Image
import os

IDS = ['113998', '154127', '162147', '349187', '381651', '391461', '434810', '463118']
IMG = r'F:\agent\落地页\香港pns\img'


def glyph_runs(binary_row):
    runs = []
    cur = 0
    for v in binary_row:
        if v:
            cur += 1
        elif cur:
            runs.append(cur)
            cur = 0
    if cur:
        runs.append(cur)
    return runs


def analyze(path):
    im = Image.open(path).convert('L')
    W, H = im.size
    px = im.load()
    # 二值化：暗像素为字
    rows = []
    for y in range(H):
        rows.append([1 if px[x, y] < 130 else 0 for x in range(W)])

    # 找文字行：墨水占比 3%~40% 且该行字形块 >= 4
    hits = []
    y = 0
    while y < H:
        frac = sum(rows[y]) / W
        if 0.03 < frac < 0.42:
            runs = glyph_runs(rows[y])
            if len(runs) >= 4:
                # 统计连续若干行
                y2 = y
                widths = []
                while y2 < H and sum(rows[y2]) / W > 0.03:
                    widths += glyph_runs(rows[y2])
                    y2 += 1
                heights = y2 - y
                if heights >= H * 0.02:
                    # 宽度相近的小块数量
                    small = [w for w in widths if 3 <= w <= W * 0.09]
                    if len(small) >= 10:
                        hits.append((y, y2, heights, len(small)))
                y = y2
                continue
        y += 1
    return W, H, hits


for i in IDS:
    p = os.path.join(IMG, i + '.jpg')
    if not os.path.exists(p):
        print(f'{i}  缺图')
        continue
    W, H, hits = analyze(p)
    verdict = 'DATE-LIKE' if hits else 'clean'
    print(f'{i}  {W}x{H}  date-like regions={len(hits)}  {hits[:3]}   -> {verdict}')
