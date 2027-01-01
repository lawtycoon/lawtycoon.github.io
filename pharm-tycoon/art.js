/* art.webp 한 장에서 잘라 그린다. 그림은 Pixelcore(MIT, https://github.com/xikhar/pixelcore)로 그리고 xBRjs(MIT)로 4배 키운 것. 좌표는 288×192 기준이고 실제로는 K배로 그린다 */
(function(root){
const K=4,W=288,H=192,CW=54,CH=75,Y0=384,img=new Image();
img.src="art.webp";
// [서기, 걷기1, 걷기2, 기쁨, 슬픔]
const SEQ={pharm:[0,4,5,2,3],kb:[8,8,8,10,8],insp:[11,12,13,14,11],seller:[16,17,18,19,16],rival:[20,21,22,23,20]};
for(let i=0;i<5;i++){const n=24+i*4;SEQ["c"+i]=[n,n+1,n+2,n+3,n]}
const cell=n=>[n%8*CW,Y0+Math.floor(n/8)*CH];
const q4=v=>Math.round(v*K)/K,di=(g,a,b,w,h,x,y)=>g.drawImage(img,a*K,b*K,w*K,h*K,x,y,w,h);
function dot(g,x,y,r,r2){g.beginPath();g.ellipse(x,y,r,r2||r,0,0,7);g.fill()}
function put(g,n,x,y){const[a,b]=cell(n);x=q4(x);y=q4(y);
 g.fillStyle="rgba(20,20,50,.22)";dot(g,x,y,15,3);di(g,a,b,CW,CH,x-CW/2,y-CH+2)}
const idle=(k,t)=>k==="pharm"&&t%2600>2050?1:SEQ[k][0];
/* 문밖 풍경: 봄 꽃잎, 여름 반딧불, 가을 낙엽, 겨울 눈 */
const SEA=[["#fff","#e4f2ff"],["#ff9fb8","#ffd0da"],["#fff6a8","#c8f080"],["#e8772e","#f0b43c"]];
function season(g,m,t){const i=m===12||m<3?0:m<6?1:m<9?2:3,c=SEA[i];
 for(let j=0;j<13;j++){const v=(.006+j%4*.002)*(i===0?1.2:1),y=(j*29+t*v)%78,x=(j*17+Math.sin(t/900+j)*4+44)%42;g.fillStyle=c[j%2];dot(g,q4(237+x),q4(42+y),i===2?.6:1.1)}
 g.fillStyle="#7a4826";g.fillRect(256,40,2,84);g.fillStyle="#fcc43c";g.fillRect(260,92,3,9)}
/* 바다 위 반짝임 */
function glint(g,x,y,w,h,n,t){g.fillStyle="rgba(255,250,225,.85)";for(let i=0;i<n;i++){const c=Math.floor(t/700+i*.37),q=Math.abs(Math.sin(c*12.9+i*78.2)*43758)%1,v=Math.abs(Math.sin(c*39.3+i*11.1)*24634)%1;if((t/700+i*.37)%1<.55)g.fillRect(Math.round(x+q*(w-4)),Math.round(y+v*(h-2)),2+i%3,1)}}
function gull(g,x,y,t){const u=Math.sin(t/190)*1.6;g.strokeStyle="#fff";g.lineWidth=1.1;g.lineCap="round";g.beginPath();g.moveTo(x-5,y-2+u);g.quadraticCurveTo(x-2,y-2.5,x,y);g.quadraticCurveTo(x+2,y-2.5,x+5,y-2+u);g.stroke()}
const dark=document.createElement("canvas");dark.width=W*K;dark.height=H*K;
/* 첫 화면: 가게 그림 위로 하늘을, 아래로 나무 바닥을 이어 그려 화면을 채운다 */
function poster(g,S,t){const h=g.canvas.height/K,o=S.oy||0,B=["#4d3573","#3f2e69","#33275e","#282052"];
 if(o>0){B.forEach((c,i)=>{g.fillStyle=c;const y=o-o*i/4;g.fillRect(0,0,W,Math.ceil(y))});
  for(let i=0;i<26;i++){const a=Math.abs(Math.sin(i*12.9)*43758)%1,b=Math.abs(Math.sin(i*39.3)*24634)%1;g.fillStyle=`rgba(255,250,225,${.35+.5*Math.abs(Math.sin(t/1100+i))})`;const y=3+b*(o-4),x=y<(S.tx||0)?(a<.5?3+a*50:285-(1-a)*50):4+a*280;dot(g,x,y,i%5?.6:1)}}
 g.fillStyle="#d4a068";g.fillRect(0,o+H-1,W,h);
 for(let y=o+H+6,i=0;y<h;y+=17,i++){g.fillStyle="#c08d57";g.fillRect(0,y,W,.8);g.fillStyle="#b78250";for(let x=(i*37)%60-20;x<W;x+=62)g.fillRect(x,y+8,11,1)}
 g.save();g.translate(0,o);di(g,0,192,W,H,0,0);glint(g,36,100,56,34,7,t);gull(g,(t*.011+20)%110-10,58+Math.sin(t/900)*4,t);gull(g,(t*.008+70)%110-10,44+Math.sin(t/700)*3,t+200);di(g,94,204,30,60,94,12);
 put(g,8+(t%4200>3300?1:0),66,186);put(g,t%3000>2000?2:7,124,188);put(g,t%2600>1900?27:24,186,186);g.restore()}
function draw(g,S,t){
 if(!img.complete||!img.naturalWidth)return;
 g.setTransform(K,0,0,K,0,0);g.imageSmoothingEnabled=true;
 if(S.mode==="title")return poster(g,S,t);
 di(g,S.closed?W:0,0,W,H,0,0);
 if(!S.closed){season(g,S.month||1,t);glint(g,73,106,42,17,3,t);glint(g,161,106,38,17,3,t+300)}
 if(S.closed){const d=dark.getContext("2d");d.setTransform(K,0,0,K,0,0);d.globalCompositeOperation="source-over";d.clearRect(0,0,W,H);put(d,3,124,149);di(d,W,192,W,H,0,0);
  d.globalCompositeOperation="source-atop";d.fillStyle="rgba(18,24,54,.58)";d.fillRect(0,0,W,H);g.drawImage(dark,0,0,W,H);return}
 put(g,S.mood==="joy"?(t%700<350?2:6):S.mood==="sad"?3:idle("pharm",t),124,149);
 di(g,W,192,W,H,0,0);
 S.actors.slice().sort((a,b)=>a.y-b.y).forEach(a=>{const q=SEQ[a.k],up=a.mood==="joy"&&t%700<350?2:0;
  put(g,a.moving?q[1+Math.floor(t/150)%2]:a.mood==="joy"?q[3]:q[0],a.x,a.y-up)});
 S.coins.forEach(c=>{const x=q4(c.x)+4,y=q4(c.y)+4;g.fillStyle="#7c4c10";dot(g,x,y,5.2);g.fillStyle="#fcc43c";dot(g,x,y,4.2);g.fillStyle="#fff4c0";dot(g,x-1.5,y-.8,.9,2)})}
/* 대화창 얼굴 */
function portrait(el,k,mood){el.width=el.height=48*K;const g=el.getContext("2d"),q=SEQ[k],n=mood==="joy"?q[3]:mood==="sad"?q[4]:q[0],[a,b]=cell(n);
 const go=()=>{g.setTransform(K,0,0,K,0,0);g.fillStyle="#cfeadd";g.fillRect(0,0,48,48);di(g,a+3,b+(k==="pharm"||k==="kb"?1:6),48,48,0,0)};
 img.complete&&img.naturalWidth?go():img.addEventListener("load",go)}
root.ART={W,H,K,draw,portrait,img};
})(this);
