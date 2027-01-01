import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
from multiprocessing import Pool
W,H=1440,400; S=2
def noise(h,w,cell,seed,ax=1,ay=1):
    r=np.random.default_rng(seed); g=r.random((max(2,int(h/(cell*ay))+3),max(2,int(w/(cell*ax))+3)))
    return np.asarray(Image.fromarray((g*255).astype('uint8')).resize((w,h),Image.BICUBIC),float)/255
def fbm(h,w,c,seed,ax=1,ay=1):
    return sum(noise(h,w,c/2**i,seed+i,ax,ay)*.5**i for i in range(4))/1.875
blur=lambda a,r:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),float)/255
def mix(a,b): return 1-(1-a)*(1-b)     # 먹은 겹칠수록 진해진다
class Ink:
    def __init__(s,seed): s.a=np.zeros((H*S,W*S)); s.r=np.random.default_rng(seed); s.seed=seed; s.n=fbm(H*S,W*S,90,seed)
    def stroke(s,pts,ws,tone,dry=0,bleed=1.2):
        """pts: 지나는 점, ws: 점마다 굵기. 마른 붓자국은 획 방향 결로 낸다"""
        p=np.array(pts,float)*S; n=max(12,int(np.hypot(*np.diff(p,axis=0).T).sum()/3)); t=np.linspace(0,len(p)-1,n); i=np.minimum(t.astype(int),len(p)-2); f=(t-i)[:,None]
        g=lambda k:p[np.clip(i+k,0,len(p)-1)]; a,b,c,d=g(-1),g(0),g(1),g(2); q=.5*((2*b)+(c-a)*f+(2*a-5*b+4*c-d)*f**2+(3*b-a-3*c+d)*f**3)
        w=np.interp(t,range(len(ws)),ws)*S/2*(1+.07*np.interp(t,np.linspace(0,len(p)-1,9),s.r.normal(size=9))); tg=np.gradient(q,axis=0); tg/=np.maximum(np.hypot(*tg.T),1e-6)[:,None]; nn=np.c_[-tg[:,1],tg[:,0]]
        x0,y0=np.floor(q.min(0)-w.max()-12).astype(int); x1,y1=np.ceil(q.max(0)+w.max()+12).astype(int); x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,W*S),min(y1,H*S)
        if x1-x0<4 or y1-y0<4:return
        im=Image.new('L',(x1-x0,y1-y0)); dr=ImageDraw.Draw(im); K=9 if w.max()>7 else 1; o=np.array([x0,y0])
        bri=s.r.uniform(.72,1,K)
        for k in range(K):
            u,v=-1+2*k/K,-1+2*(k+1)/K+.02
            if dry and s.r.random()<dry*.55: bri[k]*=s.r.uniform(.12,.5)
            L=q+nn*(w*u)[:,None]-o; R=q+nn*(w*v)[:,None]-o; dr.polygon([tuple(z) for z in L]+[tuple(z) for z in R[::-1]],fill=int(255*bri[k]))
        m=np.asarray(im.filter(ImageFilter.GaussianBlur(bleed*S*(.5 if w.max()<12 else 1.1))),float)/255; nz=s.n[y0:y1,x0:x1]
        m=np.clip(m*(.72+.56*nz),0,1)
        # 가장자리에 먹이 고인다
        m=np.clip(m+.22*np.clip(m-np.asarray(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(4*S)),float)/255,0,1),0,1)*tone
        s.a[y0:y1,x0:x1]=mix(s.a[y0:y1,x0:x1],m)
    def wash(s,x,y,r,tone,seed):
        n=int(r*3*S); yy,xx=np.mgrid[-n:n,-n:n]/(r*S); rad=np.hypot(xx,yy)*(1+.35*(fbm(2*n,2*n,r*S*.9,seed)-.5)); m=np.clip((1-rad)*6,0,1)*(.45+.55*np.clip(rad,0,1)**2.2)*tone
        X,Y=int(x*S),int(y*S); a=s.a; ys,ye,xs,xe=max(Y-n,0),min(Y+n,H*S),max(X-n,0),min(X+n,W*S)
        if ye>ys and xe>xs: a[ys:ye,xs:xe]=mix(a[ys:ye,xs:xe],m[ys-Y+n:ye-Y+n,xs-X+n:xe-X+n])
    def out(s): return np.asarray(Image.fromarray((np.clip(s.a,0,1)*255).astype('uint8')).resize((W,H),Image.LANCZOS),float)/255
def leaf(k,x,y,ang,L,w,t,dry=.25):
    a=math.radians(ang); c=k.r.uniform(-.12,.12); P=[(x+math.cos(a+c*f)*L*f,y+math.sin(a+c*f)*L*f) for f in(0,.25,.55,.82,1)]; k.stroke(P,[w*.25,w*.85,w,w*.5,.4],t,dry,.8)
def bamboo(k):
    for x,w,t in((1342,24,.50),(1262,13,.26),(1404,9,.17)):   # 줄기: 마디마다 끊어 친다
        y=430
        while y>-60:
            h=k.r.uniform(92,118); dx=(430-y)*-.05; k.stroke([(x+dx,y),(x+dx-3,y-h/2),(x+dx-5,y-h+6)],[w*1.12,w*.94,w*1.1],t,.8); k.stroke([(x+dx-5-w*.55,y-h+3),(x+dx-5,y-h+5),(x+dx-5+w*.55,y-h+2)],[2,3.2,1.4],t+.25); y-=h
    def spray(x,y,base,n,L,t):
        for i in range(n): leaf(k,x+k.r.normal()*4,y+k.r.normal()*3,base+(i-(n-1)/2)*k.r.uniform(21,27)+k.r.normal()*4,L*k.r.uniform(.72,1.12),L*.135,t*k.r.uniform(.8,1.1))
    for (a,b,c),t in(((1325,96),(1240,62),(1130,70)),.62),(((1318,215),(1250,196),(1180,214)),.5),(((1255,60),(1190,26),(1090,18)),.25): k.stroke([a,b,c],[3.6,2.6,1.6],t)
    spray(1130,70,118,5,118,.84); spray(1196,62,104,4,100,.72); spray(1262,70,98,3,92,.6); spray(1182,214,116,4,92,.62); spray(1250,198,96,3,80,.5); spray(1092,18,112,4,86,.3); spray(1010,40,120,3,62,.16)
def plum(k):
    k.stroke([(1460,392),(1390,300),(1352,214),(1268,168),(1196,116)],[52,40,31,21,11],.62,1); k.stroke([(1352,216),(1330,130),(1346,62),(1310,-10)],[22,15,11,6],.55,.9)
    tw=[((1268,168),(1176,186),(1094,164),(1010,182)),((1196,116),(1120,74),(1046,70),(960,36)),((1330,130),(1256,84),(1232,30)),((1120,74),(1096,34),(1104,2)),((1390,300),(1300,292),(1236,312))]
    for p in tw: k.stroke(p,[9,6,4,1.6][:len(p)],.66,.4)
    i=0
    for p in tw:
        for f in np.linspace(.22,1,5):
            j=f*(len(p)-1); m=min(int(j),len(p)-2); g=j-m; x=p[m][0]*(1-g)+p[m+1][0]*g+k.r.normal()*9; y=p[m][1]*(1-g)+p[m+1][1]*g+k.r.normal()*9; i+=1; r=k.r.uniform(6.5,9.5)
            if k.r.random()<.26: k.wash(x,y,r*.85,.5,i*7); continue
            o=k.r.random()*6.28
            for q in range(5): k.wash(x+math.cos(o+q*1.257)*r*1.08,y+math.sin(o+q*1.257)*r*1.08,r*.92,.2,i*31+q)
            for q in range(7): z=o+q*.9; k.stroke([(x,y),(x+math.cos(z)*r*1.05,y+math.sin(z)*r*1.05)],[1,1.1],.6); k.wash(x+math.cos(z)*r*1.1,y+math.sin(z)*r*1.1,1.7,.9,q)
def pine(k):
    k.stroke([(1470,250),(1386,206),(1310,196),(1230,148),(1140,142)],[50,38,28,18,8],.5,1); k.stroke([(1386,206),(1350,120),(1278,76),(1190,62)],[24,17,10,5],.48,.9); k.stroke([(1310,196),(1240,226),(1150,222),(1080,240)],[18,12,7,3],.48,.7); k.stroke([(1230,148),(1150,104),(1060,112)],[10,6,3],.46,.5)
    T=[(1140,140,.72),(1190,126,.6),(1066,110,.66),(1112,104,.5),(1190,58,.66),(1250,66,.55),(1310,82,.45),(1082,236,.66),(1150,218,.58),(1216,218,.46),(1290,172,.42),(1360,110,.38),(1010,126,.2),(1030,238,.2)]
    for x,y,t in T:
        k.wash(x,y-16,38,t*.2,int(x))
        for a in np.linspace(188,352,25): a=math.radians(a+k.r.normal()*3); L=k.r.uniform(36,52); k.stroke([(x,y),(x+math.cos(a)*L*.5,y+math.sin(a)*L*.46),(x+math.cos(a)*L,y+math.sin(a)*L*.84)],[2.2,1.9,.6],t,.1,.5)
def orchid(k):
    for (dx,h,L,w,t) in((0,250,-430,11,.8),(8,310,-280,10,.7),(-6,170,-520,9,.6),(14,330,-120,9,.74),(20,270,70,9,.62),(4,120,-360,8,.45),(-12,345,-400,7,.28),(26,180,120,8,.4),(10,210,-200,7,.5)):
        x,y=1318+dx,410; k.stroke([(x,y),(x+L*.16,y-h*.62),(x+L*.48,y-h),(x+L*.8,y-h*.86),(x+L,y-h*.56)],[w*.6,w,w*.55,w*.95,.5],t,.35,.8)
    for x,y,s in((1130,118,1),(1206,70,.85),(1262,176,.9)):
        k.stroke([(1322,400),((x+1322)/2+24,(y+400)/2),(x,y+6)],[3.5,3,2],.34)
        for a,l in((200,46),(246,40),(300,44),(340,36),(95,24)): a=math.radians(a); l*=s; k.stroke([(x,y),(x+math.cos(a)*l*.5,y+math.sin(a)*l*.5-3),(x+math.cos(a)*l,y+math.sin(a)*l)],[3,11*s,1],.32,.2)
        for q in(-5,0,5): k.stroke([(x+q,y+2),(x+q*1.5,y-5)],[3.4,2],.92)
def mount(_=0):
    a=np.zeros((H,W)); X=np.arange(W); Y=np.arange(H)[:,None]
    for i,(base,amp,t,dep,c) in enumerate(((150,92,.20,150,300),(212,104,.30,140,230),(282,82,.42,120,170))):
        r=sum(noise(4,W,c/2**j,i*50+j+11)[1]*.5**j for j in range(6))/1.97; peak=np.exp(-((X-(900+i*190))/(330+40*i))**2); top=base-(r-.38)*amp*1.6-peak*amp*.62
        d=Y-top; m=np.clip(d/2.2,0,1)*np.exp(-np.clip(d,0,None)/dep*2.1); tex=fbm(H,W,46,i+5,.45,1.7); m=m*t*(.55+.9*tex); m+=np.clip(d/1.6,0,1)*np.exp(-np.clip(d,0,None)/9)*t*.55*noise(H,W,60,i+70)
        a=a*(1-np.clip(d/40,0,1)*.55)+m
    return blur(a,.7)*np.clip((X-330)/520,0,1)**1.3*np.clip((H-Y)/110,0,1)
def job(n):
    if n=='mount': a=mount()
    else:
        k=Ink(len(n)*13+3); globals()[n](k); a=k.out(); a=a*np.clip((H-np.arange(H))/70,0,1)[:,None] if n!='plum' else a
    g=Image.fromarray((np.clip(a,0,1)*255).astype('uint8')); z=Image.new('RGBA',(W,H),(0,0,0,0)); z.putalpha(g); z.save(n+'.webp',quality=50,alpha_quality=92,method=6); return n
if __name__=='__main__':
    N=['mount','bamboo','plum','pine','orchid']
    with Pool(4) as p: print(p.map(job,N,chunksize=1))
    import os; print([(n,os.path.getsize(n+'.webp')) for n in N]); o=Image.new('RGB',(W,H*4+30),'white')
    for i,n in enumerate(N[1:]):
        c=Image.new('RGB',(W,H),'#fbfaf6')
        for q,f in(('mount',.8),(n,.85)): c.paste(Image.new('RGB',(W,H),'#262b33'),(0,0),Image.open(q+'.webp').getchannel('A').point(lambda v:int(v*f)))
        o.paste(c,(0,i*(H+10)))
    o.save('sheet.png')
