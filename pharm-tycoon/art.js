/* 도트 그림. 모두 코드로 직접 찍었다. 논리 크기 180x120, 화면에서는 pixelated 로 키운다 */
(function(root){
const W=180,H=120;
const C={ink:"#1d2b3a",wall:"#d9efe4",wall2:"#c6e4d6",trim:"#0f6b4f",wood:"#c98a4b",wood2:"#a86a34",wood3:"#e3ad6d",floor:"#f3e3c3",floor2:"#e7d2a8",white:"#fff",paper:"#eef4f7",shade:"#cfdde6",red:"#e23b3b",yel:"#ffd23f",blue:"#3f7fd6",green:"#1fa36f",pink:"#f48fa5",skin:"#ffd9b8",skin2:"#efb98f",night:"#24324a"};
const box=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c}
/* 그린 모양 둘레에 한 픽셀 테두리를 두른다 */
function outline(src,col){
 const w=src.width,h=src.height,o=cv(w,h),g=o.getContext("2d");
 const d=src.getContext("2d").getImageData(0,0,w,h).data,a=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&d[(y*w+x)*4+3]>0;
 g.fillStyle=col||C.ink;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!a(x,y)&&(a(x-1,y)||a(x+1,y)||a(x,y-1)||a(x,y+1)))g.fillRect(x,y,1,1);
 g.drawImage(src,0,0);return o;
}
const LOOK={
 pharm:{hair:"#2b2430",top:C.white,shade:C.shade,inner:C.green,leg:"#3b4a5c",style:"bob",badge:1},
 insp:{hair:"#3a3a44",top:"#2f4a7a",shade:"#243a61",inner:C.white,leg:"#22304a",style:"short",glass:1,item:"clip"},
 seller:{hair:"#5b3a22",top:"#9a6a3c",shade:"#7c5230",inner:C.yel,leg:"#4a3524",style:"slick",item:"case"},
 rival:{hair:"#7a3d2a",top:"#7a55b8",shade:"#5f3f96",inner:C.pink,leg:"#3b2f55",style:"bun"},
 c0:{hair:"#6b4a2e",top:"#f08a4b",shade:"#d06f33",inner:"#fff3da",leg:"#40597a",style:"bob"},
 c1:{hair:"#2b2430",top:"#4f9ad9",shade:"#397cb5",inner:C.white,leg:"#33405a",style:"short"},
 c2:{hair:"#c9ccd3",top:"#c65b7c",shade:"#a84565",inner:"#ffe3ea",leg:"#5a4660",style:"perm"},
 c3:{hair:"#a5592a",top:"#5fb37a",shade:"#469460",inner:C.yel,leg:"#6a4b34",style:"bun"},
 c4:{hair:"#b9bcc4",top:"#8b8f76",shade:"#6f735d",inner:C.white,leg:"#4b4a42",style:"short",glass:1}
};
const memo={};
/* 22x34 인물. f: 0 서기 1,2 걷기 / mood: "", "joy", "sad" */
function person(k,f=0,mood=""){
 const id=k+f+mood;if(memo[id])return memo[id];
 const L=LOOK[k],c=cv(22,34),g=c.getContext("2d"),b=(x,y,w,h,q)=>box(g,x,y,w,h,q);
 // 다리
 const l1=f===1?-1:f===2?1:0;
 b(7+l1,27,3,5,L.leg);b(12-l1,27,3,5,L.leg);b(6+l1,31,4,2,C.ink);b(12-l1,31,4,2,C.ink);
 if(f===1)b(12,30,4,3,"rgba(0,0,0,0)");
 // 몸
 b(6,17,10,11,L.top);b(6,26,10,2,L.shade);b(9,17,4,6,L.inner);b(9,17,1,4,L.top);b(12,17,1,4,L.top);
 if(k==="pharm"){b(6,24,10,5,L.top);b(10,23,1,6,L.shade);b(7,25,2,1,L.shade);b(13,25,2,1,L.shade)}
 if(L.badge){b(13,20,2,2,C.red)}
 // 팔
 const up=mood==="joy";
 if(up){b(4,13,2,6,L.top);b(16,13,2,6,L.top);b(4,11,2,2,C.skin);b(16,11,2,2,C.skin)}
 else{b(4,18,2,6,L.shade);b(16,18,2,6,L.shade);b(4,24,2,2,C.skin);b(16,24,2,2,C.skin)}
 // 머리
 b(5,5,12,10,C.skin);b(6,15,10,1,C.skin);b(9,16,4,1,C.skin2);
 const h=L.hair;
 b(6,2,10,3,h);b(5,3,12,4,h);
 if(L.style==="bob"){b(4,5,3,10,h);b(15,5,3,10,h);b(7,7,3,1,h);b(12,7,3,1,h)}
 if(L.style==="short"){b(4,5,2,4,h);b(16,5,2,4,h);b(6,7,2,1,h)}
 if(L.style==="slick"){b(4,4,2,5,h);b(16,4,2,5,h);b(7,2,7,1,"#83603f")}
 if(L.style==="bun"){b(4,5,2,6,h);b(16,5,2,6,h);b(9,0,5,3,h);b(6,7,4,1,h)}
 if(L.style==="perm"){b(3,3,3,8,h);b(16,3,3,8,h);b(6,1,3,2,h);b(11,1,3,2,h);b(4,2,2,2,h);b(16,2,2,2,h)}
 // 얼굴
 const e=C.ink;
 if(mood==="joy"){b(7,10,1,1,e);b(8,9,1,1,e);b(9,10,1,1,e);b(12,10,1,1,e);b(13,9,1,1,e);b(14,10,1,1,e);b(10,12,3,1,"#b8404a");b(10,13,3,1,"#e2676f")}
 else if(mood==="sad"){b(8,10,2,1,e);b(12,10,2,1,e);b(10,13,3,1,e);b(9,14,1,1,e);b(13,14,1,1,e);b(15,8,1,2,"#7cc4f2")}
 else{b(8,9,1,3,e);b(13,9,1,3,e);b(10,13,2,1,"#b8404a")}
 b(6,12,2,1,C.pink);b(14,12,2,1,C.pink);
 if(L.glass){g.fillStyle=e;[[7,8,3],[12,8,3],[7,12,3],[12,12,3]].forEach(a=>g.fillRect(a[0],a[1],a[2],1));b(10,9,2,1,e);b(6,9,1,1,e);b(15,9,1,1,e)}
 if(L.item==="clip"){b(1,19,6,8,"#a86a34");b(2,20,4,6,C.white);b(3,18,2,2,C.shade);b(3,22,2,1,C.red);b(3,24,2,1,C.ink)}
 if(L.item==="case"){b(15,25,6,5,C.ink);b(16,24,4,1,C.yel);b(17,27,2,1,C.yel)}
 return memo[id]=outline(c);
}
function shelf(g,x,y,w,rows,seed){
 box(g,x,y,w,rows*15+3,C.wood2);box(g,x+2,y+2,w-4,rows*15-1,"#8a5226");
 const cols=[C.red,C.yel,C.blue,C.green,C.white,C.pink,"#f08a4b","#8f6bd0"];let n=seed;
 for(let r=0;r<rows;r++){
  let px=x+3;const base=y+14+r*15;
  while(px<x+w-6){n=(n*37+11)%101;const bw=4+n%3,bh=6+n%5,c=cols[n%8];
   if(px+bw>x+w-2)break;
   if(n%3===0){box(g,px,base-bh+2,bw,bh-2,c);box(g,px+1,base-bh,bw-2,2,C.white);box(g,px+1,base-3-(bh>8?1:0),bw-2,2,C.white)}
   else{box(g,px,base-bh,bw,bh,c);box(g,px,base-bh,1,bh,"rgba(255,255,255,.45)");box(g,px+1,base-bh+2,bw-2,2,c===C.white?C.green:C.white)}
   px+=bw+1}
  box(g,x+1,base,w-2,3,C.wood3);box(g,x+1,base+2,w-2,1,C.wood2)}
}
let inside;
function interior(){
 if(inside)return inside;
 const c=cv(W,H),g=c.getContext("2d");
 box(g,0,0,W,86,C.wall);for(let x=0;x<W;x+=12)box(g,x,0,6,86,C.wall2);
 box(g,0,0,W,4,C.trim);box(g,0,4,W,1,"#0a4d39");
 box(g,0,82,W,4,C.trim);
 box(g,0,86,W,34,C.floor);
 for(let y=86,r=0;y<H;y+=9,r++)for(let x=(r%2)*12;x<W;x+=24)box(g,x,y,12,9,C.floor2);
 box(g,0,86,W,1,"#b99e6c");
 shelf(g,3,18,38,4,7);
 // 문
 box(g,143,20,34,64,C.wood2);box(g,146,23,28,61,"#a9dcee");box(g,146,23,28,20,"#c9ecf7");
 box(g,146,66,28,18,"#8fc58d");box(g,159,23,2,61,C.wood2);box(g,155,52,2,7,C.yel);box(g,163,52,2,7,C.yel);
 box(g,149,27,2,12,C.white);box(g,152,27,1,8,C.white);
 box(g,140,84,40,2,C.wood2);
 // 화분
 box(g,132,74,8,3,"#c65b3c");box(g,133,77,6,8,"#c65b3c");box(g,133,83,6,2,"#9c4229");
 [[135,60,2,14],[131,64,4,3],[137,62,4,3],[130,68,5,3],[138,67,4,3],[133,57,3,5]].forEach(a=>box(g,...a,C.green));
 [[131,64,2,1],[137,62,2,1],[133,57,1,3]].forEach(a=>box(g,...a,"#6fd3a3"));
 // 등
 [58,122].forEach(x=>{box(g,x,4,1,3,C.ink);box(g,x-3,6,7,2,C.yel);box(g,x-2,8,5,1,"#fff3c0")});
 return inside=c;
}
function counter(g){
 box(g,30,80,66,3,C.wood3);box(g,30,80,66,1,"#f5cf9b");box(g,32,83,62,22,C.wood);
 for(let x=34;x<92;x+=15){box(g,x,86,12,16,C.wood2);box(g,x+1,87,10,14,"#b97b40")}
 box(g,32,104,62,2,C.ink);box(g,30,79,66,1,C.ink);box(g,29,80,1,3,C.ink);box(g,96,80,1,3,C.ink);box(g,31,83,1,22,C.ink);box(g,94,83,1,22,C.ink);
 // 계산기와 약봉투
 box(g,36,72,12,8,C.ink);box(g,37,73,10,4,"#9fe3c0");box(g,37,78,10,1,C.shade);
 box(g,84,73,7,7,C.ink);box(g,85,74,5,6,C.white);box(g,86,76,3,1,C.green);box(g,87,75,1,3,C.green);
}
function storefront(g,t){
 // 저녁 거리
 box(g,0,0,W,H,"#f6b07a");box(g,0,0,W,18,"#e98a6b");box(g,0,18,W,14,"#f29b70");
 [[0,30,26,60],[150,24,30,66],[22,42,14,48]].forEach(a=>{box(g,...a,"#8a5a78");for(let y=a[1]+5;y<84;y+=9)for(let x=a[0]+4;x<a[0]+a[2]-4;x+=8)box(g,x,y,4,5,(x+y)%3?"#6f4767":C.yel)});
 box(g,0,90,W,30,"#6b6f86");box(g,0,90,W,6,"#a9adbf");for(let x=6;x<W;x+=30)box(g,x,107,16,2,C.yel);
 // 가게
 box(g,29,21,122,73,C.ink);box(g,30,22,120,71,"#f7ecd5");
 box(g,30,22,120,17,C.trim);box(g,30,37,120,2,"#0a4d39");
 for(let i=0;i<12;i++){box(g,30+i*10,39,10,8,i%2?C.white:C.red);box(g,31+i*10,47,8,2,i%2?C.white:C.red)}
 box(g,36,52,74,36,C.ink);box(g,37,53,72,34,"#fff0b8");
 shelf(g,40,55,20,2,23);shelf(g,86,55,20,2,58);
 g.drawImage(person("pharm",0,Math.floor(t/900)%3===2?"joy":""),62,57);
 box(g,37,82,72,5,C.wood);box(g,37,82,72,1,C.wood3);
 box(g,117,52,27,42,C.ink);box(g,118,53,25,40,C.wood);box(g,121,56,19,22,"#fff0b8");box(g,138,76,2,6,C.yel);
 box(g,30,88,86,5,"#c9b48b");
 // 돌출 간판 걸이
 box(g,152,40,2,2,C.ink);
}
function sign(g,x,y){
 box(g,x-1,y-1,19,19,C.ink);box(g,x,y,17,17,C.white);box(g,x+1,y+1,15,15,C.green);
 // 적십자 표장과 헷갈리지 않게 초록 바탕을 쓴다
 box(g,x+7,y+3,3,11,C.white);box(g,x+3,y+7,11,3,C.white);
}
/* 장면 상태에 따라 한 장을 그린다 */
function draw(g,S,t){
 g.imageSmoothingEnabled=false;
 if(S.mode==="title"){storefront(g,t);sign(g,154,42);
  const x=((t/40)%240)-30,f=1+Math.floor(t/160)%2;
  g.drawImage(person("c0",f),Math.round(x),82);g.save();g.translate(Math.round(200-((t/55)%250))+22,0);g.scale(-1,1);g.drawImage(person("c2",f),0,84);g.restore();return}
 g.drawImage(interior(),0,0);
 const bob=Math.floor(t/500)%2;
 if(!S.closed)g.drawImage(person("pharm",0,S.mood||""),60,48+bob);
 counter(g);
 const L=(S.actors||[]).slice().sort((a,b)=>a.y-b.y);
 L.forEach(a=>{const mv=a.moving,f=mv?1+Math.floor(t/130)%2:0,p=person(a.k,f,a.mood||"");
  g.fillStyle="rgba(29,43,58,.18)";g.fillRect(Math.round(a.x)+4,Math.round(a.y)+32,14,2);
  if(a.dir<0){g.save();g.translate(Math.round(a.x)+22,0);g.scale(-1,1);g.drawImage(p,0,Math.round(a.y));g.restore()}
  else g.drawImage(p,Math.round(a.x),Math.round(a.y))});
 (S.coins||[]).forEach(c=>{const y=Math.round(c.y);box(g,c.x-3,y-3,7,7,C.ink);box(g,c.x-2,y-2,5,5,C.yel);box(g,c.x,y-1,1,3,"#c98a1b")});
 if(S.closed){box(g,0,0,W,H,"rgba(20,30,50,.62)")}
}
/* 인물 얼굴만 크게 */
function portrait(el,k,mood){el.width=22;el.height=22;const g=el.getContext("2d");g.imageSmoothingEnabled=false;g.clearRect(0,0,22,22);g.drawImage(person(k,0,mood||""),0,0)}
root.ART={W,H,draw,portrait,person,C};
})(this);
