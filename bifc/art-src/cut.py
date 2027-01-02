import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
# 흰 바탕 시트를 격자대로 오린다: cut.py 시트 가로칸 이름...
sheet,cols,names=sys.argv[1],int(sys.argv[2]),sys.argv[3:]
a=np.asarray(Image.open(sheet).convert('RGB')).astype(float);print(a.shape)
d=255-a.min(2)                       # 흰색에서 먼 정도
import os
white=d<float(os.environ.get('T',14))  # 스티커 테두리가 있으면 T=46
lab,n=nd.label(white);edge=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]);edge.discard(0)
bg=np.isin(lab,list(edge))
fg=nd.binary_opening(~bg,iterations=1)
L,m=nd.label(nd.binary_dilation(fg,iterations=6));H,W=bg.shape;rows=-(-len(names)//cols)
com=nd.center_of_mass(fg,L,range(1,m+1));size=nd.sum(fg,L,range(1,m+1))
near=nd.distance_transform_edt(~bg)
for k,name in enumerate(names):
    r,c=divmod(k,cols);ids=[i+1 for i in range(m) if size[i]>150 and int(com[i][0]*rows/H)==r and int(com[i][1]*cols/W)==c]
    M=np.isin(L,ids)&~bg;ys,xs=np.where(M);y0,y1,x0,x1=ys.min()-3,ys.max()+4,xs.min()-3,xs.max()+4
    y0,x0=max(y0,0),max(x0,0)
    m2=M[y0:y1,x0:x1];rgb=a[y0:y1,x0:x1];nn=near[y0:y1,x0:x1]
    al=np.where(m2,1.,0.);rim=m2&(nn<4);al[rim]=np.clip(d[y0:y1,x0:x1][rim]/110,0,1)
    col=np.where(al[...,None]>0,(rgb-255*(1-al[...,None]))/np.maximum(al[...,None],.08),rgb).clip(0,255)
    im=Image.fromarray(np.dstack([col,al*255]).astype('uint8'),'RGBA');w,h=im.size;q=max(w,h)
    sq=Image.new('RGBA',(q,q));sq.paste(im,((q-w)//2,(q-h)))
    sq=sq.resize((340,340),Image.LANCZOS);sq.save(f'{os.environ.get("OUT","cv")}/{name}.png')
    holes=[int(s) for s in nd.sum(white&~bg,nd.label(white&~bg&M)[0],range(1,200)) if s>400]
    print(name,(w,h),'parts',len(ids),'inner white',holes[:8])
