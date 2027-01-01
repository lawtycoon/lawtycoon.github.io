# 낱말 사전 words.gz 만들기: pip download --no-deps mecab-ko-dic (1.0.0, Apache-2.0) 안의 sys.dic에서 뽑는다
# 쓰는 법: python3 words.make.py 경로/sys.dic
import struct,collections,sys
b=open(sys.argv[1],'rb').read()
h=struct.unpack('<10I',b[:40]); ds,ts,fs=h[6],h[7],h[8]; 
o=72; import array
da=array.array('i'); da.frombytes(b[o:o+ds]); tk=b[o+ds:o+ds+ts]; ft=b[o+ds+ts:]
N=len(da)//2; out=collections.defaultdict(set); cost={}
st=[(da[0],b'')]
while st:
    base,key=st.pop()
    if 0<=base<N and da[2*base+1]==base and da[2*base]<0 and key:
        v=-da[2*base]-1; n=v&0xff; p=v>>8
        try: w=key.decode()
        except: w=None
        if w:
            for i in range(p,p+n):
                l,r,pos,c,f,_=struct.unpack('<HHHhII',tk[i*16:i*16+16]); e=ft.index(b'\0',f); F=ft[f:e].decode().split(','); out[w].add((F[0],F[1],c))
    for ch in range(256):
        q=base+ch+1
        if 0<=q<N and da[2*q+1]==base and q!=0: st.append((da[2*q],key+bytes([ch])))
print(len(out)); import pickle; pickle.dump(dict(out),open('d.pkl','wb'))

import pickle,re,collections,gzip,json
d=pickle.load(open('d.pkl','rb'))
H=re.compile('^[가-힣]+$')
N,V,W,E,A,G,X,P=set(),set(),set(),set(),set(),collections.Counter(),set(),set()
free={'NNG','NNP','MAG','MAJ','IC','NP','NR','XR','MM','NNB','NNBC'}
tails=('J','E','VCP','XSV','XSA')
for w,v in d.items():
    if not H.match(w): continue
    tags={(t[0],t[1]) for t in v}
    nonp={t for t in tags if t[1]!='인명'}
    if len(w)==3 and any(t[1]=='인명' for t in tags): 
        G[w[1:]]+=1
        if nonp and all(t[0]=='NNP' for t in nonp): A.add(w); continue   # 이름이기도 한 고유명사
    if nonp and all(t[0]=='NNP' for t in nonp) and 2<=len(w)<=7: P.add(w); continue
    for p,_ in nonp:
        h=p.split('+')[0]
        if p in free:
            if 2<=len(w)<=7: N.add(w)
        elif h in('VV','VA','VX','VCN'):
            (V if '+' not in p else W).add(w)
        elif h.startswith(tails): E.add(w)
        elif h=='XSN': X.add(w)
        elif h in free and len(w)>=2: W.add(w)
g={k:c for k,c in G.items() if c>=1}
print({k:len(x) for k,x in dict(P=P,N=N,V=V,W=W,E=E,A=A,G=g,X=X).items()}); print(sorted(X)[:400]); print(sorted(e for e in E if len(e)==1))
g2=[k for k,c in g.items() if c>=2]; print('g>=2',len(g2))
j='\n'.join('|'.join(sorted(s)) for s in (N,V,W,E,X,A,[k for k in g2],[k for k in g if g[k]<2],P))
z=gzip.compress(j.encode(),9,mtime=0); print(len(j.encode()),len(z)); open('words.gz','wb').write(z)
