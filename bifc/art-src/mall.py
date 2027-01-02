"""캔바의 BIFC 몰 그림(2720x1536)에서 몰만 남긴다: mall.py 그림.png. 종이색을 희게 만들어 옛 지도 위에 곱하기로 얹는다."""
import sys, os, numpy as np
from PIL import Image, ImageDraw
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); H, W, _ = a.shape
paper = np.median(a[40:600, 560:900].reshape(-1, 3), 0); b = a.copy()
# 전시관과 서점 자리를 같은 그림의 가로수로 채운다
L = a[:, 0:365]; R = a[:, 2408:2720]
b[:, 540:905] = L; b[:, 175:540] = L[:, ::-1]; b[:, 1826:2138] = R; b[:, 2138:2450] = R[:, ::-1]
y = np.arange(H)[:, None]; x = np.arange(W)[None, :]
ramp = lambda v, lo, hi: np.clip((v - lo) / (hi - lo), 0, 1)
inside = ((x >= 918) & (x < 1818) | ((y >= 866) & (y < 893) & (x >= 900) & (x < 1828))) * 1.
ground = ramp(y, 1262, 1270); soft = ramp(x, 880, 960) * (1 - ramp(x, 1780, 1850))
keep = np.maximum.reduce(np.broadcast_arrays(1 - ramp(y, 650, 710), inside * (1 - ground), soft * ground, soft * (y < 866)))[..., None]
im = Image.fromarray((a * keep + b * (1 - keep)).astype('uint8')); d = ImageDraw.Draw(im)
for v in (917, 1818): d.line((v, 893, v, 1258), fill=(122, 98, 80), width=3)
o = np.asarray(im).astype(float)
g = np.clip((o[..., 1] - np.maximum(o[..., 0], o[..., 2])) / 40, 0, 1)[..., None]; o = o + (255 - o) * .22 * g   # 초록은 연하게
o = o / paper * 255; m = o.mean(2, keepdims=True); o = np.clip((m + (o - m) * 1.4) * 1.05, 0, 255)   # 종이에 곱해지면 탁해지므로 맑게
al = ramp(x, 465, 580) * (1 - ramp(x, 2150, 2265)) * (1 - ramp(y, 1330, 1480)) * ramp(y, 0, 60); al = (al * al * (3 - 2 * al))[..., None]
o = 255 - (255 - o) * al
Image.fromarray(o.astype('uint8')).crop((165, 0, 2457, 1536)).resize((1528, 1024), Image.LANCZOS).save(os.path.dirname(os.path.abspath(__file__)) + '/canva/b_hero.webp', quality=86, method=6)
