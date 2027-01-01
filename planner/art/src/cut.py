# 도감 그림 한 장을 칸마다 잘라 투명 PNG 로 만든다
from PIL import Image
import os
H='dino space tiger puppy cat panda penguin fox yi sejong saimdang jang yugwansun gwanggaeto heojun kimgu'.split(); F='yi sejong dino space'.split()
s=Image.open('sheet.png').convert('RGB'); print(s.size)
cells=[('hero-'+k,(i%8)*112,i//8*132,112,132) for i,k in enumerate(H)]+[('foot-'+k,i*150,272,150,104) for i,k in enumerate(F)]
out='../'; tot=0
for n,x,y,w,h in cells:
    c=s.crop((x,y,x+w,y+h)).convert('RGBA'); d=[(0,0,0,0) if p[:3]==(255,0,255) else p for p in c.getdata()]; c.putdata(d)
    bb=c.getbbox(); edge=bb[0]==0 or bb[1]==0 or bb[2]==w or bb[3]==h
    c=c.crop(bb); cols=len(c.getcolors()); c=c.resize((c.width*6,c.height*6),0)
    px=list(c.getdata()); pal=sorted(set(px)); ix={q:i for i,q in enumerate(pal)}
    p=Image.new('P',c.size); p.putpalette([v for q in pal for v in q[:3]]); p.putdata([ix[q] for q in px]); assert pal[0][3]==0
    p.info['transparency']=0
    assert p.convert('RGBA').tobytes()==c.tobytes(),n
    p.save(out+n+'.png',optimize=True,transparency=0); z=os.path.getsize(out+n+'.png'); tot+=z; print(n,c.size,cols,z,'EDGE' if edge else '')
print(tot)
