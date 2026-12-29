'use strict';
/* 자료와 진도 계산, A4 한 장 그리기. 화면 미리보기와 내려받는 파일이 같은 그림을 쓴다. */
const DAYS=['월','화','수','목','금','토','일'];
const DAYC=['#e2566b','#f0813f','#dc9a22','#3f9a74','#3f7fce','#5170c4','#d8578c'];
const DAYB=['#fdebed','#fef0e6','#fdf5de','#e7f4ee','#e7f0fb','#eaeefa','#fceaf2'];
const SUBJ={'한글':'#e2773f','수학':'#3b6fb6','영어':'#d14f78','가베':'#3d8468','과학':'#7a5cc0','한자':'#8b5e3c','미술':'#c2549c','음악':'#2f8fa3'};
const subjColor=s=>SUBJ[s]||['#5a7d2a','#a0563a','#4e6a9e','#8a4f9e'][[...(s||' ')].reduce((a,c)=>a+c.charCodeAt(0),0)%4];
const THEMES={
 yi:{pick:'이순신 장군',hero:'이순신 장군',role:'장군',accent:'#d14b52',main:'#2f66ad',soft:'#e3edf9',sub:'용감하고 씩씩하게, 포기하지 않고 끝까지 도전해요',yell:'돌격! 끝까지 해내자!'},
 sejong:{pick:'세종대왕',hero:'세종대왕',role:'임금님',accent:'#c43c36',main:'#8a5a1c',soft:'#fbf0dc',sub:'궁금한 것은 묻고, 배운 것은 나누는 사람이 되어요',yell:'오늘도 한 글자 더!'},
 dino:{pick:'아기 공룡',hero:'아기 공룡',role:'공룡',accent:'#3f8f3a',main:'#33763a',soft:'#e8f5e2',sub:'쿵쿵! 한 걸음씩 걸으면 어느새 쑥쑥 자라요',yell:'크앙! 힘이 난다!'},
 space:{pick:'토끼 우주인',hero:'우주 탐험가',role:'탐험가',accent:'#d9652a',main:'#5549a8',soft:'#ecebfa',sub:'하루에 별 하나씩, 멀리멀리 날아가요',yell:'셋, 둘, 하나, 발사!'}
};
const MOTTOS=['끝까지 해내는 사람','스스로 해보는 사람','날마다 자라는 사람','친구를 돕는 사람','씩씩하게 도전하는 사람','즐겁게 배우는 사람'];

const josa=w=>{const c=(w||'').charCodeAt((w||'').length-1)-44032;return c>=0&&c<11172&&c%28?'과':'와'};
/* 날짜 */
const D=iso=>new Date(iso+'T12:00:00');
const I=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const add=(iso,n)=>{const d=D(iso);d.setDate(d.getDate()+n);return I(d)};
const wd=iso=>(D(iso).getDay()+6)%7;
const monday=iso=>add(iso,-wd(iso));
const week=mon=>DAYS.map((_,i)=>add(mon,i));
const today=()=>I(new Date());
const md=iso=>+iso.slice(5,7)+'/'+ +iso.slice(8);
const weekName=mon=>{const t=D(add(mon,3));return (t.getMonth()+1)+'월 '+Math.ceil(t.getDate()/7)+'주차'};
const monthDays=ym=>{const a=[];let d=ym+'-01';while(d.startsWith(ym)){a.push(d);d=add(d,1)}return a};

/* 처음 상태: 수업과 학습지는 비워 두고 직접 적게 한다 */
function sample(){
 return {v:1,child:'',cheerBy:'엄마',goal:0,voice:true,theme:'yi',motto:MOTTOS[0],promises:[0,1,2],reward:'',sticker:'star',pics:[],pic:'',foot:'',
  books:[],fixed:DAYS.map(()=>['','']),read:DAYS.map((_,i)=>i<6?['책 읽기',0]:['푹 자고 충전하기 (휴식)',1]),days:{},weeks:{},st:{}};
}
const newBook=()=>({id:'b'+Date.now()+Math.random().toString(36).slice(2,5),name:'',subj:'',mode:'daily',per:1,unit:'쪽',from:1,total:0,times:3,start:monday(today()),pat:[{from:'0000',days:[]}]});
/* 예전에 저장한 "1DAY × 며칠" 형식을 분량 형식으로 바꾼다 */
function norm(o){
 for(const b of o.books){
  if(b.per===undefined){const m=/^(\d+)\s*(.*)$/.exec(b.amount||'');b.per=m?+m[1]:0;b.unit=m?m[2]:'';b.total=(+b.total||0)*(b.per||1);b.from=1;delete b.amount}
  if(b.times===undefined)b.times=b.pat[b.pat.length-1].days.length;
  for(const k of['per','from','total','times'])b[k]=Math.max(0,Math.min(9999,Math.round(+b[k])||0));b.from=b.from||1;b.unit=String(b.unit||'').slice(0,5);
 }return o}
const PROMISES=[
 ['좋아하는 것부터 시작','힘들 땐 재미있는 것부터 먼저 풀고 시작해요!','🧩'],
 ['귀로 듣는 즐거운 독서','직접 읽지 않아도 끝까지 들으면 성공!','👂'],
 ['주말 특급 보상','이번 주 목표 스티커({n}개)를 다 모으면 {r}','🎁'],
 ['바른 자세로 앉기','허리를 쭉 펴고 의자에 쏙 앉아요!','🪑'],
 ['모르면 물어보기','어려울 땐 "도와주세요!" 하고 말해요.','🙋'],
 ['끝나면 스스로 정리','연필과 책을 제자리에 쏙 넣어요!','✏️'],
 ['천천히 또박또박','빨리보다 예쁘게, 한 칸씩 써요!','🐢'],
 ['틀려도 괜찮아','다시 하면 돼요. 한 번 더 해 봐요!','💪']];

let S;
const KEY='planner-v1';
function valid(o){return o&&o.v===1&&Array.isArray(o.books)&&Array.isArray(o.fixed)&&o.fixed.length===7&&Array.isArray(o.read)&&o.read.length===7&&o.days&&o.weeks&&o.st&&THEMES[o.theme]&&o.books.every(b=>b.id&&Array.isArray(b.pat)&&b.pat.length&&/^\d{4}-\d\d-\d\d$/.test(b.start))}
function load(){let o=null;try{o=JSON.parse(localStorage.getItem(KEY))}catch(e){}S=norm(valid(o)?Object.assign(sample(),o):sample());cache=null}
function save(){cache=null;try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){return false}}
const W=(mon,k)=>{const w=S.weeks[mon];return w&&w[k]!==undefined?w[k]:S[k]};
const setW=(mon,k,v)=>{(S.weeks[mon]=S.weeks[mon]||{})[k]=v};
const setD=(iso,k,v)=>{const d=S.days[iso]=S.days[iso]||{};if(v===undefined)delete d[k];else d[k]=v;if(!Object.keys(d).length)delete S.days[iso]};

/* 교재 진도: 시작일부터 하루씩 세므로, 쉬거나 미룬 날이 생기면 남은 분량이 저절로 뒤로 간다. */
let cache=null;
const patDays=(b,iso)=>{let r=b.pat[0].days;for(const p of b.pat)if(p.from<=iso)r=p.days;return r};
const ended=(b,c)=>b.mode==='daily'&&b.per>0&&b.total>0&&b.from-1+(c||0)>=b.total;
function build(end){
 const map={},cnt={},cum={},ks=[...S.books.map(b=>b.start),...Object.keys(S.days)].sort();
 for(let d=ks[0]||end;d<=end;d=add(d,1)){
  const o=S.days[d]||{},w=wd(d);let t=[];
  if(!o.off){
   if(o.t)t=o.t.map(id=>S.books.find(b=>b.id===id)).filter(Boolean);
   else t=S.books.filter(b=>d>=b.start&&patDays(b,d).includes(w)&&!ended(b,cum[b.id]));
  }
  map[d]=t.map(b=>{const n=cnt[b.id]=(cnt[b.id]||0)+1,a=b.from+(cum[b.id]||0),over=ended(b,cum[b.id]);
   let q=o.q&&o.q[b.id]!==undefined?o.q[b.id]:b.per;if(b.mode!=='daily'||over)q=0;else if(b.total)q=Math.min(q,b.total-a+1);
   cum[b.id]=(cum[b.id]||0)+q;return{b,n,q,a,z:a+q-1}});
 }
 for(const d in map)for(const e of map[d])if(e.b.mode==='weekly'){
  const wk=week(monday(d)).filter(x=>map[x]&&map[x].some(z=>z.b===e.b));e.k=wk.indexOf(d)+1;e.of=wk.length}
 return {end,map};
}
function tasks(iso){const need=add(iso,8);if(!cache||cache.end<need)cache=build(add(need,45));return cache.map[iso]||[]}
const RANGE=['쪽','단원','호'];
const amount=e=>e.b.mode==='weekly'?(e.of>1?`(${e.k}/${e.of})`:''):!e.q?'':RANGE.includes(e.b.unit)&&(e.b.total||e.b.from>1)?`(${e.a===e.z?e.a:e.a+'~'+e.z}${e.b.unit})`:`(${e.q}${e.b.unit})`;
const prog=e=>e.q&&e.b.total?`${e.z}/${e.b.total}`:'';
const fixed=iso=>(S.days[iso]||{}).f||S.fixed[wd(iso)];
const reading=iso=>(S.days[iso]||{}).off==='rest'?['오늘은 푹 쉬어요',1]:(S.days[iso]||{}).r||S.read[wd(iso)];
const hasS=iso=>tasks(iso).length>0, hasR=iso=>!!reading(iso)[0]&&!reading(iso)[1];
const spots=days=>days.reduce((n,d)=>n+hasS(d)+hasR(d),0);
const got=days=>days.reduce((n,d)=>n+(hasS(d)&&!!S.st[d+'s'])+(hasR(d)&&!!S.st[d+'r']),0);
const goal=days=>{const s=spots(days);return days.length===7&&S.goal?Math.min(S.goal,s):days.length===7?Math.max(s-1,Math.min(s,1)):Math.ceil(s*.85)};
const promise=(p,mon)=>p&&p.t?[p.t,p.b||'']:[PROMISES[p]?.[0]||'',(PROMISES[p]?.[1]||'').replace('{n}',goal(week(mon))).replace('{r}',W(mon,'reward')?`${W(mon,'reward')}!`:'멋진 선물이 기다려요!')];

/* 그림 */
const imgs={};
function img(src,cb){if(!src)return null;let i=imgs[src];if(!i){i=imgs[src]=new Image();i.ready=new Promise(r=>{i.onload=()=>{i.ok=1;r()};i.onerror=()=>r()});i.src=src}return i.ok?i:null}
const need=async srcs=>{srcs.forEach(s=>img(s));await Promise.all(srcs.map(s=>imgs[s]&&imgs[s].ready))};
const art=n=>(window.ART||{})[n]||`art/${n}.svg`;
const picOf=id=>S.pics.find(p=>p.id===id);
/* 등장인물(pic)과 꾸밈 그림(foot)은 따로 고른다. 비어 있으면 테마 그림을 쓴다. */
const footUrl=(f,t,draw)=>f==='draw'&&draw?draw:THEMES[f]?art('foot-'+f):picOf(f)?.url||art('foot-'+t);
const artOf=mon=>{const t=W(mon,'theme'),d=W(mon,'draw');return {hero:picOf(W(mon,'pic'))?.url||art('hero-'+t),foot:footUrl(W(mon,'foot'),t,d),mine:d}};
const roleOf=mon=>picOf(W(mon,'pic'))?'대장':THEMES[W(mon,'theme')].role;

const STICKERS={star:'별',heart:'하트',flower:'꽃',sun:'해',crown:'왕관',cat:'고양이',bear:'곰',cloud:'구름',mine:'내 그림'};
function sticker(c,kind,x,y,r,im){
 c.save();c.translate(x,y);c.scale(r/50,r/50);c.lineJoin='round';c.lineCap='round';
 const P=new Path2D();let col='#ffcf3f',fy=4;
 const ngon=(n,a,b)=>{for(let i=0;i<n*2;i++){const q=i%2?b:a,t=Math.PI*i/n-Math.PI/2;P[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q)}P.closePath()};
 if(kind==='mine'&&!im)kind='star';
 if(kind==='mine'){P.arc(0,0,42,0,7);col='#fff'}
 else if(kind==='star')ngon(5,46,26);
 else if(kind==='heart'){P.addPath(new Path2D('M0 40C-60 2-44-38-20-38C-8-38 0-28 0-22C0-28 8-38 20-38C44-38 60 2 0 40z'));col='#ff7b8c';fy=-4}
 else if(kind==='flower'){for(let i=0;i<6;i++){const t=i*Math.PI/3;P.moveTo(Math.cos(t)*24+17,Math.sin(t)*24);P.arc(Math.cos(t)*24,Math.sin(t)*24,17,0,7)}P.moveTo(24,0);P.arc(0,0,24,0,7);col='#ff9ec4'}
 else if(kind==='sun'){ngon(12,46,34);col='#ff9d3c'}
 else if(kind==='crown'){P.addPath(new Path2D('M-40 30L-44-20L-20-2L0-36L20-2L44-20L40 30z'));col='#ffc72e';fy=14}
 else if(kind==='cat'){P.addPath(new Path2D('M-38-38L-14-28Q0-32 14-28L38-38L40 4Q36 38 0 38Q-36 38-40 4z'));col='#ffb978'}
 else if(kind==='bear'){for(const s of[-1,1]){P.moveTo(s*28+13,-28);P.arc(s*28,-28,13,0,7)}P.moveTo(38,2);P.arc(0,2,38,0,7);col='#c99264'}
 else {for(const[a,b,q]of[[-22,8,20],[22,8,20],[0,-10,24],[0,12,22]]){P.moveTo(a+q,b);P.arc(a,b,q,0,7)}col='#8fd0f5'}
 c.shadowColor='rgba(40,40,70,.28)';c.shadowBlur=r*.12;c.shadowOffsetY=r*.05;c.strokeStyle='#fff';c.lineWidth=11;c.stroke(P);c.shadowColor='transparent';
 c.fillStyle=col;c.fill(P);
 if(kind==='mine'){c.save();c.clip(P);const k=Math.min(68/im.width,68/im.height);c.drawImage(im,-im.width*k/2,-im.height*k/2,im.width*k,im.height*k);c.restore();c.strokeStyle='#ffcf3f';c.lineWidth=4;c.stroke(P)}
 else{
  if(kind==='flower'||kind==='sun'){c.fillStyle='#ffe27a';c.beginPath();c.arc(0,0,24,0,7);c.fill();fy=0}
  c.fillStyle='#3d2b2b';for(const s of[-1,1]){c.beginPath();c.arc(s*10,fy-3,3.6,0,7);c.fill()}
  c.fillStyle='rgba(240,80,80,.4)';for(const s of[-1,1]){c.beginPath();c.arc(s*17,fy+4,4.5,0,7);c.fill()}
  c.strokeStyle='#3d2b2b';c.lineWidth=3;c.beginPath();c.arc(0,fy+2,6,.3,2.84);c.stroke();
 }
 c.restore();
}

const PW=1123,PH=794,INK='#2b2f3a',MUTE='#6d7482';
function pen(c){
 const font=(z,b,jua)=>c.font=`${b?700:400} ${z}px ${jua?'Jua,':''}Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
 const o={
  rr(x,y,w,h,r,fill,stroke,dash){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.save();c.setLineDash(dash||[]);c.strokeStyle=stroke;c.lineWidth=1.2;c.stroke();c.restore()}},
  w(t,z,b,j){font(z,b,j);return c.measureText(t).width},
  /* 칸을 넘으면 글자를 줄이고, 그래도 넘으면 말줄임 */
  t(t,x,y,z,{b,j,col=INK,max=9999,al='left',min=.72}={}){t=String(t||'');let s=z;while(s>z*min&&o.w(t,s,b,j)>max)s-=.5;if(o.w(t,s,b,j)>max){while(t&&o.w(t+'…',s,b,j)>max)t=t.slice(0,-1);t+='…'}
   c.textAlign=al;c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(t,x,y);return o.w(t,s,b,j)},
  lines(t,z,b,max){const r=[];let l='';font(z,b);for(const ch of String(t)){if(ch==='\n'){r.push(l);l='';continue}if(c.measureText(l+ch).width>max){const k=l.lastIndexOf(' ');if(k>l.length*.5){r.push(l.slice(0,k));l=l.slice(k+1)+ch}else{r.push(l);l=ch.trim()}}else l+=ch}if(l)r.push(l);return r},
  im(i,x,y,w,h){if(!i)return;const k=Math.min(w/i.width,h/i.height),a=i.width*k,b=i.height*k;c.drawImage(i,x+(w-a)/2,y+(h-b)/2,a,b)},
  dot(x1,x2,y,col){c.save();c.strokeStyle=col;c.setLineDash([3,3]);c.lineWidth=1;c.beginPath();c.moveTo(x1,y);c.lineTo(x2,y);c.stroke();c.restore()},
  spot(x,y,r){c.save();c.beginPath();c.arc(x,y,r,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle='#a9b1c2';c.lineWidth=1.1;c.setLineDash([3,2.5]);c.stroke();c.restore();c.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.18:r*.4,t=Math.PI*i/5-Math.PI/2;c[i?'lineTo':'moveTo'](x+Math.cos(t)*q,y+Math.sin(t)*q)}c.closePath();c.fillStyle='#d9dde6';c.fill()},
  tag(s,x,y,z=11.5){const w=Math.max(z*2.9,o.w(s,z,1)+z*1.1);o.rr(x,y-z*1.12,w,z*1.55,z*.8,subjColor(s));o.t(s,x+w/2,y,z,{b:1,col:'#fff',al:'center'});return w}
 };return o;
}
/* 붙인 스티커는 날짜마다 조금씩 기울어진다 */
const tilt=k=>((k.charCodeAt(9)*7+k.charCodeAt(8)*3+k.charCodeAt(10))%9-4)*.06;
function putSticker(c,k,x,y,r,mine){c.save();c.translate(x,y);c.rotate(tilt(k));sticker(c,S.st[k],0,0,r,mine);c.restore()}

function head(c,p,mon,pill,wide,hh){
 const T=THEMES[W(mon,'theme')],a=artOf(mon);
 p.im(img(a.hero),44,16,104,hh);
 const pw=p.w(pill,14,1)+34;p.rr(166,28,pw,27,14,T.main);p.t(pill,166+pw/2,46.5,14,{b:1,col:'#fff',al:'center'});
 const mot=W(mon,'motto')+'!';let z=37;const A='나는 ',B=picOf(W(mon,'pic'))?.name||T.hero,C='처럼 ',tot=()=>p.w(A+B+C+mot,z,0,1);while(tot()>wide)z-=.5;
 let x=166;x+=p.t(A,x,102,z,{j:1});x+=p.t(B,x,102,z,{j:1,col:T.accent});x+=p.t(C,x,102,z,{j:1});
 p.rr(x-3,91,p.w(mot,z,0,1)+6,14,3,'#ffdf8c');p.t(mot,x,102,z,{j:1});
 p.t(T.sub,167,130,15.5,{col:T.main,max:wide});
 return T;
}
function drawWeek(c,mon,withSt){
 const p=pen(c),ds=week(mon),a=artOf(mon),mine=img(a.mine),hits=[];
 c.fillStyle='#fff';c.fillRect(0,0,PW,PH);
 const T=head(c,p,mon,`주간 일정  ${weekName(mon)} (${md(mon)} ~ ${md(ds[6])})`,650,150);
 const who='꼬마 '+roleOf(mon);
 p.rr(842,48,241,86,14,'#fff6dc','#e3c983',[4,3]);p.t(who+' 이름',858,81,14,{b:1});
 const nx=858+p.w(who+' 이름',14,1)+10;p.dot(nx,1068,86,'#9a8a5a');p.t(S.child,(nx+1068)/2,80,17,{j:1,al:'center',max:1064-nx});
 const G=goal(ds);p.t('목표 스티커',858,116,14,{b:1});p.dot(938,1000,120,'#9a8a5a');p.t(`/ ${G}개`,1008,116,14,{b:1});if(withSt&&got(ds))p.t(got(ds),969,116,17,{j:1,al:'center',col:T.accent});
 hits.push({x:842,y:48,w:241,h:86,k:'set',l:'이름과 목표 고치기'});
 p.t('요일',50,179,12.5,{col:MUTE});p.t('오늘 일정',150,179,12.5,{col:MUTE});
 p.rr(384,162,400,25,12.5,T.soft);p.t(`1단계 (${S.cheerBy}${josa(S.cheerBy)} 함께) 지면 공부`,584,179,13.5,{b:1,col:T.main,al:'center'});
 p.rr(794,162,289,25,12.5,'#e2f2ea');p.t('2단계 (밤 20분) 잠자리 책읽기',938,179,13.5,{b:1,col:'#2f7d5b',al:'center'});
 ds.forEach((d,i)=>{
  const y=193+i*65,h=60,m=y+h/2,ts=tasks(d),off=(S.days[d]||{}).off,[ft,fs]=fixed(d),[rt,rest]=reading(d);
  p.rr(40,y,1043,h,13,DAYB[i]);c.beginPath();c.arc(71,m,24,0,7);c.fillStyle=DAYC[i];c.fill();p.t(DAYS[i],71,m+8,23,{j:1,col:'#fff',al:'center'});
  p.t(md(d),103,m+5,13.5,{b:1,col:DAYC[i]});
  p.t(ft,150,fs?m-2:m+6,16,{b:1,max:222});if(fs)p.t(fs,150,m+17,12.5,{col:MUTE,max:222});
  if(off)p.t(off==='missed'?'다음 공부 날로 미뤘어요. 괜찮아요!':'쉬는 날이에요. 푹 쉬어요!',394,m+6,15.5,{col:MUTE});
  else if(!ts.length)p.t(S.books.length?'마음껏 노는 날!':'',394,m+6,15.5,{col:MUTE});
  else{const n=Math.min(ts.length,4),z=[0,16.5,15.5,13,10.5][n],st=[0,0,26,18.5,14][n];
   ts.slice(0,4).forEach((e,j)=>{const ty=m+z*.36+(j-(n-1)/2)*st,tw=p.tag(e.b.subj,394,ty-(z-z*.75)*.2,z*.76),pr=prog(e);
    p.t(`${e.b.name} ${amount(e)}`,394+tw+9,ty,z,{max:(pr?282:326)-tw});if(pr)p.t(pr,722,ty,z*.76,{col:MUTE,al:'right'})});}
  p.t(rt,804,m+6,15.5,{max:220});if(rest)p.t('쿨쿨',1053,m+6,14,{j:1,col:DAYC[i],al:'center'});
  hits.push({x:40,y,w:700,h,k:'day',d,l:`${md(d)} ${DAYS[i]}요일 고치기`});
  for(const[k,x,ok,l]of[['s',756,ts.length,'공부'],['r',1053,hasR(d),'책 읽기']])if(ok){p.spot(x,m,22);if(withSt&&S.st[d+k])putSticker(c,d+k,x,m,26,mine);hits.push({x:x-28,y,w:56,h,k:'st',d:d+k,l:`${DAYS[i]}요일 ${l} 스티커`})}
 });
 const y=654,h=112;
 p.rr(40,y,544,h,15,T.soft);p.t(`씩씩한 ${who}의 약속`,58,y+27,17,{j:1,col:T.main});
 W(mon,'promises').slice(0,3).forEach((q,i)=>{const[t,b]=promise(q,mon),ty=y+51+i*23;c.beginPath();c.arc(66,ty-4.5,9,0,7);c.fillStyle=T.main;c.fill();p.t(i+1,66,ty,12,{b:1,col:'#fff',al:'center'});
  const w=p.t(t+(b?':':''),83,ty,13.5,{b:1,max:200});p.t(b,83+w+6,ty,13.5,{max:480-w})});
 hits.push({x:40,y,w:544,h,k:'kid',l:'약속 고르기'});
 p.rr(598,y,260,h,15,'#fdebf0');p.t(`멋진 ${S.cheerBy}의 이번 주 칭찬 한마디`,612,y+27,15.5,{j:1,col:'#c4466f',max:234});
 const pr=W(mon,'praise');if(pr)p.lines(pr,14,0,232).slice(0,3).forEach((l,i)=>p.t(l,612,y+53+i*22,14));else for(const q of[58,88])p.dot(614,842,y+q,'#d59bb0');
 hits.push({x:598,y,w:260,h,k:'praise',l:'칭찬 한마디 쓰기'});
 p.im(img(a.foot),872,y-2,211,h+4);hits.push({x:872,y,w:211,h,k:'draw',l:'그림 고르기'});
 p.t('우리 아이 주간 학습 계획표',PW/2,785,10,{col:MUTE,al:'center'});
 return hits;
}
function drawMonth(c,ym,withSt){
 const p=pen(c),ds=monthDays(ym),base=monday(today()),mon=ds[0]<=today()&&today()<=ds[ds.length-1]?base:monday(ds[9]),hits=[];
 c.fillStyle='#fff';c.fillRect(0,0,PW,PH);
 const T=head(c,p,mon,`월간 계획  ${+ym.slice(0,4)}년 ${+ym.slice(5)}월`,880,130);
 const x0=40,cw=111,first=monday(ds[0]),rows=Math.ceil((wd(ds[0])+ds.length)/7),y0=182,ch=(766-y0)/rows;
 DAYS.forEach((n,i)=>{p.rr(x0+i*cw,152,cw-5,25,9,DAYC[i]);p.t(n,x0+i*cw+(cw-5)/2,170,15.5,{j:1,col:'#fff',al:'center'})});
 for(let i=0;i<rows*7;i++){
  const d=add(first,i),w=i%7,x=x0+w*cw,y=y0+(i/7|0)*ch,cw2=cw-5,h=ch-5;if(!d.startsWith(ym))continue;
  p.rr(x,y,cw2,h,9,DAYB[w]);p.t(+d.slice(8),x+8,y+19,16,{j:1,col:DAYC[w]});
  const off=(S.days[d]||{}).off;let px=x+cw2-12;
  for(const[k,ok]of[['r',hasR(d)],['s',hasS(d)]])if(ok){p.spot(px,y+13,8.5);if(withSt&&S.st[d+k])putSticker(c,d+k,px,y+13,10.5,img(artOf(monday(d)).mine));px-=21}
  p.t(fixed(d)[0],x+8,y+35,11,{b:1,max:cw2-14,min:.85});
  const room=Math.floor((h-43)/15);
  if(off)p.t(off==='missed'?'다음으로 미룸':'쉬는 날',x+8,y+52,11.5,{col:MUTE});
  else{const ts=tasks(d),n=ts.length>room?room-1:ts.length;ts.slice(0,n).forEach((e,j)=>{const ty=y+51+j*15;c.beginPath();c.roundRect(x+8,ty-8,8,8,2.5);c.fillStyle=subjColor(e.b.subj);c.fill();p.t(e.b.name,x+20,ty,11.5,{max:cw2-26,min:.86})});if(ts.length>n)p.t(`외 ${ts.length-n}개`,x+20,y+51+n*15,11,{col:MUTE})}
  hits.push({x,y,w:cw2,h,k:'day',d,l:`${md(d)} 고치기`});
 }
 const rx=828,rw=255;
 const act=S.books.map(b=>{let a=0,z=0,c=0;for(const d of ds)for(const e of tasks(d))if(e.b===b){c++;if(e.q){a=a||e.a;z=e.z}}return{b,a,z,c}}).filter(o=>o.c).slice(0,7);
 const bh=Math.min(340,46+act.length*42);p.rr(rx,152,rw,bh,14,T.soft);p.t('이달의 교재 진도',rx+16,177,16.5,{j:1,col:T.main});
 act.forEach((o,i)=>{const y=200+i*42,b=o.b,tot=o.a&&b.total,lab=tot?`${o.z}/${tot}${b.unit}`:o.a?`${o.z-o.a+1}${b.unit}`:`${o.c}번`,tw=p.tag(b.subj,rx+16,y,10);p.t(b.name,rx+22+tw,y,12.5,{b:1,max:rw-tw-104});p.t(lab,rx+rw-16,y,12,{al:'right',col:MUTE});
  p.rr(rx+16,y+8,rw-32,9,4.5,'#fff');const f=tot?Math.min(1,o.z/tot):1,s=tot?Math.min(1,(o.a-1)/tot):0;c.save();c.beginPath();c.roundRect(rx+16,y+8,rw-32,9,4.5);c.clip();c.fillStyle=subjColor(b.subj);c.globalAlpha=.3;c.fillRect(rx+16,y+8,(rw-32)*s,9);c.globalAlpha=1;c.fillRect(rx+16+(rw-32)*s,y+8,(rw-32)*(f-s),9);c.restore()});
 let y=152+bh+10;p.rr(rx,y,rw,58,14,'#fff6dc','#e3c983',[4,3]);p.t('이달의 목표 스티커',rx+16,y+24,13.5,{b:1});p.t(`${withSt&&got(ds)?got(ds):'____'} / ${goal(ds)}개`,rx+rw-16,y+45,18,{j:1,al:'right',col:T.accent});p.t(S.child?S.child:'이름 ________',rx+16,y+45,14,{max:110});
 y+=68;const ah=766-5-y,note=ah>170;
 if(note){p.rr(rx,y,rw,ah-124,14,'#fdebf0');p.t('이달에 꼭 해보고 싶은 것',rx+16,y+24,14.5,{j:1,col:'#c4466f'});for(let q=y+50;q<y+ah-134;q+=26)p.dot(rx+16,rx+rw-16,q,'#d59bb0');y+=ah-120}
 p.im(img(artOf(mon).foot),rx+10,y,rw-20,761-y);
 p.t('우리 아이 월간 학습 계획표',PW/2,785,10,{col:MUTE,al:'center'});
 return hits;
}
async function page(kind,key,scale,withSt){
 const ms=kind==='month'?[monday(today()),...monthDays(key).map(monday)]:[key];
 await need([...new Set(ms.flatMap(m=>Object.values(artOf(m)).filter(Boolean)))]);
 const c=document.createElement('canvas');c.width=Math.round(PW*scale);c.height=Math.round(PH*scale);const x=c.getContext('2d');x.scale(c.width/PW,c.height/PH);
 const hits=(kind==='month'?drawMonth:drawWeek)(x,key,withSt);return{canvas:c,hits};
}
const blobOf=(c,type,q)=>new Promise((r,j)=>c.toBlob(b=>b?r(b):j(new Error('그림을 만들지 못했습니다')),type,q));
/* 그림 한 장을 A4 가로 한 쪽으로 넣은 PDF */
async function pdf(pages){
 const out=[],off=[];let len=0;const enc=new TextEncoder(),w=x=>{const b=typeof x==='string'?enc.encode(x):x;out.push(b);len+=b.length},obj=(n,f)=>{off[n]=len;w(n+' 0 obj\n');f();w('\nendobj\n')};
 w('%PDF-1.4\n');w(new Uint8Array([37,226,227,207,211,10]));const N=pages.length;
 obj(1,()=>w('<</Type/Catalog/Pages 2 0 R>>'));obj(2,()=>w(`<</Type/Pages/Count ${N}/Kids[${pages.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>`));
 pages.forEach((g,i)=>{const n=3+i*3,s='q 841.89 0 0 595.28 0 0 cm /I Do Q';
  obj(n,()=>w(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 841.89 595.28]/Resources<</XObject<</I ${n+1} 0 R>>>>/Contents ${n+2} 0 R>>`));
  obj(n+1,()=>{w(`<</Type/XObject/Subtype/Image/Width ${g.w}/Height ${g.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${g.data.length}>>stream\n`);w(g.data);w('\nendstream')});
  obj(n+2,()=>w(`<</Length ${s.length}>>stream\n${s}\nendstream`))});
 const x=len,M=3+N*3;w(`xref\n0 ${M}\n0000000000 65535 f \n`);for(let i=1;i<M;i++)w(String(off[i]).padStart(10,'0')+' 00000 n \n');w(`trailer<</Size ${M}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
 return new Blob(out,{type:'application/pdf'});
}
