/* 그림은 모두 캔바로 그렸다. sea 첫 화면 바다, yard 돌담(0,0,812,140)과 귤나무(816,0,260,235), room 실내, shop 건물과 계산대, chars 캐릭터. 좌표는 288×192 기준이고 실제로는 K배로 그린다 */
(function(root){
const K=4,W=288,H=192,room=new Image(),shop=new Image();
room.src="room.webp";shop.src="shop.webp";
/* 캐릭터: [x, 너비, 높이] 픽셀. 7픽셀이 그림 한 칸. 그림은 한 장씩이고 움직임은 기울이고 눌러서 만든다 */
const cast=new Image(),U=7;cast.src="chars.webp";
const C={kb:[0,252,483],pharm:[258,307,483],hn:[571,301,504],insp:[878,285,448],c0:[1169,249,483],c1:[1424,294,441],c2:[1724,266,434],c3:[1996,311,427],c4:[2313,283,406],seller:[2602,288,462]};
const q4=v=>Math.round(v*K)/K;
function dot(g,x,y,r,r2){g.beginPath();g.ellipse(x,y,r,r2||r,0,0,7);g.fill()}
function put(g,k,x,y,t,o){o=o||{};const[a,w,h]=C[k],W2=w/U,H2=h/U;let up=0,r=0,sy=1+Math.sin(t/620+x)*.008;
 if(o.walk){const p=t/150;r=Math.sin(p)*.07;up=Math.abs(Math.sin(p))*2.2}
 else if(o.joy){const p=t%700/700;if(p<.5){up=Math.sin(p*6.283)*5;sy=1.02}else if(p<.62)sy=.95}
 else if(o.sad)r=Math.sin(t/90)*.012;
 g.fillStyle="rgba(20,20,50,.24)";dot(g,x,y,W2*.36-up*.5,2.6);
 if(!cast.complete||!cast.naturalWidth)return;
 g.save();g.imageSmoothingQuality="high";g.translate(x,y+1.5-up);g.rotate(r);g.scale(2-sy,sy);g.drawImage(cast,a,0,w,h,-W2/2,-H2,W2,H2);g.restore();
 if(o.sad)drop(g,x+W2*.38,y-H2*.72+(t%1400)/1400*5)}
function drop(g,x,y){g.fillStyle="#5bb8ee";g.strokeStyle="#1f5f8c";g.lineWidth=.7;g.beginPath();g.moveTo(x,y-4.6);g.quadraticCurveTo(x+3.4,y,x,y+2.2);g.quadraticCurveTo(x-3.4,y,x,y-4.6);g.fill();g.stroke()}
/* 문밖 풍경: 봄 꽃잎, 여름 반딧불, 가을 낙엽, 겨울 눈 */
const CT=272,SEA=[["#fff","#e4f2ff"],["#ff9fb8","#ffd0da"],["#fff6a8","#c8f080"],["#e8772e","#f0b43c"]];
function season(g,m,t){const i=m===12||m<3?0:m<6?1:m<9?2:3,c=SEA[i];
 for(let j=0;j<13;j++){const v=(.006+j%4*.002)*(i===0?1.2:1),y=(j*29+t*v)%72,x=(j*17+Math.sin(t/900+j)*4+44)%28;g.fillStyle=c[j%2];dot(g,q4(248+x),q4(56+y),i===2?.6:1.1)}}
/* 바다 위 반짝임 */
function glint(g,x,y,w,h,n,t){g.fillStyle="rgba(255,250,225,.85)";for(let i=0;i<n;i++){const c=Math.floor(t/700+i*.37),q=Math.abs(Math.sin(c*12.9+i*78.2)*43758)%1,v=Math.abs(Math.sin(c*39.3+i*11.1)*24634)%1;if((t/700+i*.37)%1<.55)g.fillRect(Math.round(x+q*(w-4)),Math.round(y+v*(h-2)),2+i%3,1)}}
/* 첫 화면: 글자가 먼저 보이도록 하늘, 바다, 모래와 먼 오름만 둔다. S.deck은 가게가 서는 모래 높이.
   그림을 하늘, 구름과 오름, 바다, 모래로 나눠 그려서 화면 비율이 달라도 수평선과 물가가 제자리에 온다 */
const SW=158,SH=SW*674/900,sea=new Image();yard=new Image();sea.src="sea.webp";yard.src="yard.webp";
function poster(g,S,t){const h=g.canvas.height/K,d=S.deck||h-120;
 if(sea.naturalWidth){const w=sea.naturalWidth,q=sea.naturalHeight,b=W*q/w,z=Math.max((S.tx||0)+46,d-b*.36),c=z-b*.108;
  const part=(a,e,y,f)=>g.drawImage(sea,0,a*q,w,(e-a)*q,0,y,W,f-y+.4);
  part(0,.3,0,c);part(.3,.408,c,z);part(.408,.835,z,d);part(.835,1,d,h);}
 /* 바닷가 마을 마당: 담 너머가 바다고, 담 안쪽은 흙마당이다 */
 if(yard.naturalWidth){const e=d+3,wh=23,ww=812*wh/140;
  g.drawImage(yard,816,0,260,235,-15,e-54,44,40);g.drawImage(yard,816,0,260,235,101,e-49,39,35);
  for(let x=-20;x<W;x+=ww-.3)g.drawImage(yard,0,0,812,140,x,e-wh,ww,wh);
  const v=g.createLinearGradient(0,e,0,h);v.addColorStop(0,"#d9b277");v.addColorStop(.25,"#ecd09a");v.addColorStop(1,"#f3dfb4");g.fillStyle=v;g.fillRect(0,e-.3,W,h-e+1);
  g.fillStyle="#5f9a3c";g.beginPath();g.moveTo(0,e+2.5);for(let x=0;x<=W;x+=3)g.lineTo(x,e-(x/3&1?[4,2.6,5,3.2][x/3>>1&3]:.2));g.lineTo(W,e+2.5);g.fill();
  g.fillStyle="rgba(70,40,10,.22)";g.beginPath();g.ellipse(W-SW/2,d+6.5,SW/2-4,4,0,0,7);g.fill()}
 shop.naturalWidth&&g.drawImage(shop,0,0,900,674,W-SW-1,d+6-SH,SW,SH);
 put(g,"kb",40,d+22,t);put(g,"pharm",92,d+26,t,{joy:t%4200>2800});put(g,"hn",147,d+22,t)}
const night=g=>{g.fillStyle="rgba(12,18,54,.62)";g.fillRect(0,0,W,H)};
function draw(g,S,t){
 g.setTransform(K,0,0,K,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
 if(S.mode==="title")return poster(g,S,t);
 if(!room.naturalWidth||!shop.naturalWidth)return;
 g.drawImage(room,0,0,W,H);
 if(!S.closed){season(g,S.month||1,t);glint(g,78,102,33,13,3,t);glint(g,116,105,54,10,3,t+300)}
 put(g,"pharm",124,149,t,{joy:!S.closed&&S.mood==="joy",sad:S.closed||S.mood==="sad"});
 g.fillStyle="rgba(40,18,6,.3)";dot(g,124,172.5,52,3);g.drawImage(shop,908,0,560,CT,70,173-108*CT/560,108,108*CT/560);
 if(S.closed)return night(g);
 S.actors.slice().sort((a,b)=>a.y-b.y).forEach(a=>put(g,a.k,a.x,a.y,t,{walk:a.moving,joy:a.mood==="joy"}));
 S.coins.forEach(c=>{const x=q4(c.x)+4,y=q4(c.y)+4;g.fillStyle="#7c4c10";dot(g,x,y,5.2);g.fillStyle="#fcc43c";dot(g,x,y,4.2);g.fillStyle="#fff4c0";dot(g,x-1.5,y-.8,.9,2)})}
/* 대화창 얼굴 */
function portrait(el,k,mood){const N=216;el.width=el.height=N;const g=el.getContext("2d"),[a,w]=C[k];
 const go=()=>{g.imageSmoothingQuality="high";g.fillStyle="#cfeadd";g.fillRect(0,0,N,N);const s=Math.max(w,k==="hn"||k==="c0"?300:270),z=N/s;g.drawImage(cast,a,0,w,s,(N-w*z)/2,6,w*z,N);if(mood==="sad"){g.setTransform(4,0,0,4,0,0);drop(g,46,16)}};
 cast.complete&&cast.naturalWidth?go():cast.addEventListener("load",go)}
root.ART={W,H,K,draw,portrait};
})(this);
