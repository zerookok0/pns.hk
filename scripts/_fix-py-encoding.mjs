import re
p = 'scripts/fetch-clean-images.py'
t = open(p, encoding='utf-8').read()
t = t.replace("print(f'{pid}: ✓ score=", "print(f'{pid}: OK score=")
t = t.replace("print(f'{pid}: ✗ 未找到合格图", "print(f'{pid}: FAIL 未找到合格图")
t = t.replace("print(f'{pid}: 未找到合格图", "print(f'{pid}: FAIL 未找到合格图")
open(p, 'w', encoding='utf-8').write(t)
print('已替换非 ASCII 标记')
