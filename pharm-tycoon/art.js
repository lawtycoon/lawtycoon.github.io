/* 배경은 art.webp(Pixelcore, MIT로 그려 xBRjs, MIT로 4배 키움), 제주 바다는 jeju.webp, 캐릭터는 chars.webp(둘 다 캔바). 좌표는 288×192 기준이고 실제로는 K배로 그린다 */
(function(root){
const K=4,W=288,H=192,img=new Image();
img.src="art.webp";
/* 첫 화면 풍경은 캔바로 그린 제주 바다 */
const sea=new Image();sea.src="jeju.webp";
/* 캐릭터: [x, 너비, 높이] 픽셀. 7픽셀이 그림 한 칸. 그림은 한 장씩이고 움직임은 기울이고 눌러서 만든다 */
const cast=new Image(),U=7;cast.src="chars.webp";
const C={kb:[0,252,483],pharm:[258,307,483],hn:[571,301,504],insp:[878,285,448],c0:[1169,249,483],c1:[1424,294,441],c2:[1724,266,434],c3:[1996,311,427],c4:[2313,283,406],seller:[2602,288,462]};
const q4=v=>Math.round(v*K)/K,di=(g,a,b,w,h,x,y)=>g.drawImage(img,a*K,b*K,w*K,h*K,x,y,w,h);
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
const SEA=[["#fff","#e4f2ff"],["#ff9fb8","#ffd0da"],["#fff6a8","#c8f080"],["#e8772e","#f0b43c"]];
function season(g,m,t){const i=m===12||m<3?0:m<6?1:m<9?2:3,c=SEA[i];
 for(let j=0;j<13;j++){const v=(.006+j%4*.002)*(i===0?1.2:1),y=(j*29+t*v)%78,x=(j*17+Math.sin(t/900+j)*4+44)%42;g.fillStyle=c[j%2];dot(g,q4(237+x),q4(42+y),i===2?.6:1.1)}
 g.fillStyle="#7a4826";g.fillRect(256,40,2,84);g.fillStyle="#fcc43c";g.fillRect(260,92,3,9)}
/* 바다 위 반짝임 */
function glint(g,x,y,w,h,n,t){g.fillStyle="rgba(255,250,225,.85)";for(let i=0;i<n;i++){const c=Math.floor(t/700+i*.37),q=Math.abs(Math.sin(c*12.9+i*78.2)*43758)%1,v=Math.abs(Math.sin(c*39.3+i*11.1)*24634)%1;if((t/700+i*.37)%1<.55)g.fillRect(Math.round(x+q*(w-4)),Math.round(y+v*(h-2)),2+i%3,1)}}
function gull(g,x,y,t){const u=Math.sin(t/190)*1.6;g.strokeStyle="#fff";g.lineWidth=1.1;g.lineCap="round";g.beginPath();g.moveTo(x-5,y-2+u);g.quadraticCurveTo(x-2,y-2.5,x,y);g.quadraticCurveTo(x+2,y-2.5,x+5,y-2+u);g.stroke()}
const dark=document.createElement("canvas");dark.width=W*K;dark.height=H*K;
/* 첫 화면: 제주 바다 그림을 깔고, 아래에 나무 바닥을 놓아 가게와 식구들을 세운다. S.deck은 바닥이 시작하는 높이 */
const Z=.74;
function poster(g,S,t){const h=g.canvas.height/K,d=S.deck||h-120;
 if(sea.complete&&sea.naturalWidth){const q=sea.naturalHeight/sea.naturalWidth,w=Math.max(W,(d+30)/(q*.8)),b=w*q,y=Math.max(Math.min(0,d-b*.8),(S.tx||0)+8-b*.325);
  // 일출봉이 글자에 가리지 않게 내리고, 모자란 하늘은 맨 윗줄을 늘려 채운다
  if(y>0)g.drawImage(sea,0,0,sea.naturalWidth,8,(W-w)/2,0,w,y+1);g.drawImage(sea,(W-w)/2,y,w,b)}
 const e=(S.tx||h*.25)+10,v=g.createLinearGradient(0,0,0,e);v.addColorStop(0,"rgba(14,22,84,.92)");v.addColorStop(.6,"rgba(24,34,112,.62)");v.addColorStop(1,"rgba(40,40,120,0)");g.fillStyle=v;g.fillRect(0,0,W,e);
 for(let i=0;i<30;i++){const a=Math.abs(Math.sin(i*12.9)*43758)%1,b=Math.abs(Math.sin(i*39.3)*24634)%1,y=3+b*e*.85,x=y<(S.tx||0)?(a<.5?3+a*40:285-(1-a)*40):4+a*280;g.fillStyle=`rgba(255,250,225,${.35+.5*Math.abs(Math.sin(t/1100+i))})`;dot(g,x,y,i%5?.55:.95)}
 gull(g,(t*.011+20)%330-20,e+50+Math.sin(t/900)*4,t);gull(g,(t*.008+150)%330-20,e+36+Math.sin(t/700)*3,t+200);
 g.fillStyle="#d4a068";g.fillRect(0,d,W,h);g.fillStyle="#f0c48c";g.fillRect(0,d,W,1.6);g.fillStyle="#8d5830";g.fillRect(0,d-1.2,W,1.2);
 for(let y=d+17,i=0;y<h;y+=17,i++){g.fillStyle="#c08d57";g.fillRect(0,y,W,.8);g.fillStyle="#b78250";for(let x=(i*37)%60-20;x<W;x+=62)g.fillRect(x,y+8,11,1)}
 g.drawImage(img,84*K,204*K,204*K,142*K,W-204*Z,d+5-142*Z,204*Z,142*Z);
 put(g,"kb",40,d+22,t);put(g,"pharm",92,d+26,t,{joy:t%4200>2800});put(g,"hn",147,d+22,t)}
function draw(g,S,t){
 if(!img.complete||!img.naturalWidth)return;
 g.setTransform(K,0,0,K,0,0);g.imageSmoothingEnabled=true;
 if(S.mode==="title")return poster(g,S,t);
 di(g,S.closed?W:0,0,W,H,0,0);
 if(!S.closed){season(g,S.month||1,t);glint(g,73,106,42,17,3,t);glint(g,161,106,38,17,3,t+300)}
 if(S.closed){const d=dark.getContext("2d");d.setTransform(K,0,0,K,0,0);d.globalCompositeOperation="source-over";d.clearRect(0,0,W,H);put(d,"pharm",124,149,t,{sad:1});di(d,W,192,W,H,0,0);
  d.globalCompositeOperation="source-atop";d.fillStyle="rgba(18,24,54,.58)";d.fillRect(0,0,W,H);g.drawImage(dark,0,0,W,H);return}
 put(g,"pharm",124,149,t,{joy:S.mood==="joy",sad:S.mood==="sad"});
 di(g,W,192,W,H,0,0);
 S.actors.slice().sort((a,b)=>a.y-b.y).forEach(a=>put(g,a.k,a.x,a.y,t,{walk:a.moving,joy:a.mood==="joy"}));
 S.coins.forEach(c=>{const x=q4(c.x)+4,y=q4(c.y)+4;g.fillStyle="#7c4c10";dot(g,x,y,5.2);g.fillStyle="#fcc43c";dot(g,x,y,4.2);g.fillStyle="#fff4c0";dot(g,x-1.5,y-.8,.9,2)})}
/* 대화창 얼굴 */
function portrait(el,k,mood){const N=216;el.width=el.height=N;const g=el.getContext("2d"),[a,w]=C[k];
 const go=()=>{g.imageSmoothingQuality="high";g.fillStyle="#cfeadd";g.fillRect(0,0,N,N);const s=Math.max(w,k==="hn"||k==="c0"?300:270),z=N/s;g.drawImage(cast,a,0,w,s,(N-w*z)/2,6,w*z,N);if(mood==="sad"){g.setTransform(4,0,0,4,0,0);drop(g,46,16)}};
 cast.complete&&cast.naturalWidth?go():cast.addEventListener("load",go)}
root.ART={W,H,K,draw,portrait,img};
})(this);
