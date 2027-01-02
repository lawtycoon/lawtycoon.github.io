# 캔바 이야기 그림에서 건물만 오려 집을 지운다: python3 art-src/tower.py <그림.png> tower.webp   (맞춤 좌표는 655x764 기준)
import sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps
i = Image.open(sys.argv[1]).convert('RGB').crop((1922, 37, 2577, 801)); o = i.copy()
def soft(poly, r=1.2):
    m = Image.new('L', i.size, 0); ImageDraw.Draw(m).polygon(poly, fill=255); return m.filter(ImageFilter.GaussianBlur(r))
# 오른쪽 나무와 집, 풀밭을 비운다
o.paste('white', (0, 0), soft([(410, 530), (655, 530), (655, 764), (340, 764), (340, 698), (410, 698)], .6))
# 집에 가린 유리벽은 두 줄 위의 유리로 채운다
up = Image.new('RGB', i.size, 'white'); up.paste(i, (2, 73)); o.paste(up, (0, 0), soft([(352, 690), (352, 655), (398, 616), (412, 616), (412, 690)]))
o.paste(i.crop((346, 685, 362, 698)).resize((64, 13)), (346, 685)); ImageDraw.Draw(o).rectangle((411, 600, 655, 764), fill='white')
ImageDraw.Draw(o).polygon([(407, 530), (420, 530), (420, 700), (411, 700)], fill='white'); ImageDraw.Draw(o).line([(405, 530), (410, 690)], fill='#a9a29a', width=2)
# 왼쪽 덤불을 뒤집어 오른쪽에 둔다
b = ImageOps.mirror(i.crop((48, 620, 194, 700))); o.paste(b, (411, 620))
ImageEnhance.Color(o.resize((982, 1146), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 90, 2))).enhance(.72).save(sys.argv[2], quality=86, method=6)
