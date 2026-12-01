"""分析 hero banner：找出底部条款条（baked-in 日期文字）的位置与配色"""
from PIL import Image
import sys

path = r'F:\agent\落地页\香港pns\site\assets\src\HB-Food-B1G1-20261203-C.png'
im = Image.open(path).convert('RGB')
W, H = im.size
print('size', W, H)

px = im.load()

# 逐行统计：该行是否为“近乎单色”的条带（条款条）
for y in range(H - 1, max(H - 200, 0), -1):
    row = [px[x, y] for x in range(0, W, 8)]
    avg = tuple(sum(c[i] for c in row) // len(row) for i in range(3))
    # 行的颜色方差（判断是否单色）
    var = sum(abs(c[0] - avg[0]) + abs(c[1] - avg[1]) + abs(c[2] - avg[2]) for c in row) / len(row)
    if y % 6 == 0 or y > H - 30:
        print(f'y={y:4d} avg={avg} var={var:6.1f}')

# 找分界：从底部往上，出现第一行 var 突然变大（进入照片区）的位置
print('\n--- 逐行平均色（每行取样）---')
prev = None
for y in range(H - 1, H - 160, -1):
    row = [px[x, y] for x in range(0, W, 16)]
    avg = tuple(sum(c[i] for c in row) // len(row) for i in range(3))
    var = sum(abs(c[0] - avg[0]) + abs(c[1] - avg[1]) + abs(c[2] - avg[2]) for c in row) / len(row)
    flag = 'FLAT' if var < 12 else '     '
    if y % 4 == 0:
        print(f'y={y} avg={avg} var={var:.1f} {flag}')
