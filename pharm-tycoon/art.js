/* 도트 그림. art.png 한 장에서 잘라 그린다. 그림은 Pixelcore(MIT, https://github.com/xikhar/pixelcore)로 그려 내보낸 것 */
(function(root){
const W=288,H=192,CW=54,CH=75,Y0=384,img=new Image();
img.src="art.png";
// [서기, 걷기1, 걷기2, 기쁨, 슬픔]
const SEQ={pharm:[0,4,5,2,3],kb:[8,8,8,10,8],insp:[11,12,13,14,11],seller:[16,17,18,19,16],rival:[20,21,22,23,20]};
for(let i=0;i<5;i++){const n=24+i*4;SEQ["c"+i]=[n,n+1,n+2,n+3,n]}
const cell=n=>[n%8*CW,Y0+Math.floor(n/8)*CH];
function put(g,n,x,y){const[a,b]=cell(n);x=Math.round(x);y=Math.round(y);
 g.fillStyle="rgba(20,20,50,.22)";g.fillRect(x-14,y-1,28,3);g.fillRect(x-11,y-2,22,5);
 g.drawImage(img,a,b,CW,CH,x-CW/2,y-CH+2,CW,CH)}
const idle=(k,t)=>k==="pharm"&&t%2600>2050?1:SEQ[k][0];
/* 문밖 풍경: 봄 꽃잎, 여름 반딧불, 가을 낙엽, 겨울 눈 */
const SEA=[["#fff","#e4f2ff"],["#ff9fb8","#ffd0da"],["#fff6a8","#c8f080"],["#e8772e","#f0b43c"]];
function season(g,m,t){const i=m===12||m<3?0:m<6?1:m<9?2:3,c=SEA[i];
 for(let j=0;j<13;j++){const v=(.006+j%4*.002)*(i===0?1.2:1),y=(j*29+t*v)%78,x=(j*17+Math.sin(t/900+j)*4+44)%42;g.fillStyle=c[j%2];g.fillRect(Math.round(236+x),Math.round(41+y),i===2?1:2,i===2?1:2)}
 g.fillStyle="#7a4826";g.fillRect(256,40,2,84)}
const dark=document.createElement("canvas");dark.width=W;dark.height=H;
function draw(g,S,t){
 if(!img.complete||!img.naturalWidth)return;
 g.imageSmoothingEnabled=false;
 if(S.mode==="title"){g.drawImage(img,0,192,W,H,0,0,W,H);
  put(g,8+(t%4200>3300?1:0),66,184);put(g,t%3000>2000?2:7,128,186);put(g,t%2600>1900?27:24,204,184);return}
 g.drawImage(img,S.closed?W:0,0,W,H,0,0,W,H);
 if(!S.closed)season(g,S.month||1,t);
 if(S.closed){const d=dark.getContext("2d");d.imageSmoothingEnabled=false;d.globalCompositeOperation="source-over";d.clearRect(0,0,W,H);put(d,3,124,149);d.drawImage(img,W,192,W,H,0,0,W,H);
  d.globalCompositeOperation="source-atop";d.fillStyle="rgba(18,24,54,.58)";d.fillRect(0,0,W,H);g.drawImage(dark,0,0);return}
 put(g,S.mood==="joy"?(t%700<350?2:6):S.mood==="sad"?3:idle("pharm",t),124,149);
 g.drawImage(img,W,192,W,H,0,0,W,H);
 S.actors.slice().sort((a,b)=>a.y-b.y).forEach(a=>{const q=SEQ[a.k],up=a.mood==="joy"&&t%700<350?2:0;
  put(g,a.moving?q[1+Math.floor(t/150)%2]:a.mood==="joy"?q[3]:q[0],a.x,a.y-up)});
 S.coins.forEach(c=>{const x=Math.round(c.x),y=Math.round(c.y);g.fillStyle="#7c4c10";g.fillRect(x-1,y,10,8);g.fillRect(x,y-1,8,10);g.fillStyle="#fcc43c";g.fillRect(x,y,8,8);g.fillStyle="#fff4c0";g.fillRect(x+1,y+1,2,5)})}
/* 대화창 얼굴 */
function portrait(el,k,mood){el.width=48;el.height=48;const g=el.getContext("2d"),q=SEQ[k],n=mood==="joy"?q[3]:mood==="sad"?q[4]:q[0],[a,b]=cell(n);
 const go=()=>{g.imageSmoothingEnabled=false;g.fillStyle="#cfeadd";g.fillRect(0,0,48,48);g.drawImage(img,a+3,b+(k==="pharm"||k==="kb"?1:6),48,48,0,0,48,48)};
 img.complete&&img.naturalWidth?go():img.addEventListener("load",go)}
root.ART={W,H,draw,portrait,img};
})(this);
