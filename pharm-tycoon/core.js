/* 게임 규칙. 화면과 분리해 두어 node 로도 돌려 볼 수 있다. 돈 단위는 만원 */
(function(root){
const D=typeof module!=="undefined"?require("./data.js"):root.DATA;
const RENT=130,CHECK=20,MONTHS=12,PER=5,START=250;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ACTS={
 consult:{name:"꼼꼼히 상담하기",note:"신뢰가 올라요"},
 care:{name:"손님 안부 챙기기",note:"단골이 늘어요"},
 flyer:{name:"광고 더 퍼뜨리기",note:"손님도 단속도 늘어요"}
};
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
/* 약사와 판매자가 가장 궁금해할 것부터. 1~4월의 카드와 2, 4월의 사건은 정해 두고 그 뒤로는 섞는다
   1월 SNS, 2월 약사 추천과 약국 블로그, 3월 AI 약사와 후기, 4월 다이어트와 비대면진료 약 배송(새 법), 가짜 후기 대행 */
const FIRST={s:[[36,23,38],[1,17,8],[6,20,33],[12,54,30]],b:[[36,37,38],[1,17,8],[6,20,21],[12,54,34]],o:[[37,23,21],[1,17,31],[6,20,34],[12,35,33]]},FIRST_EV=["blog","agency"];
/* who: s 약국만, b 약국과 온라인몰, o 약국 없는 판매자. 카드와 사건의 x 에 적힌 상황에는 내지 않는다 */
/* all 을 켜면 상황을 가리지 않고 모든 카드와 사건에서 뽑는다 */
const fits=(c,who,all)=>all||!(c.x||"").includes(who);
function create(rand,who="b",all=false){
 const r=rand||Math.random;
 const open=FIRST[who].map(a=>a.map(id=>D.CARDS.find(c=>c.id===id))),fit=D.CARDS.filter(c=>fits(c,who,all)),pool=fit.filter(c=>!open.flat().includes(c)),reds=shuffle(pool.filter(c=>c.v==="r"),r),safe=shuffle(pool.filter(c=>c.v!=="r"),r);
 // 약국만 하면 약사법 문제를, 온라인몰을 같이 하면 그 상황 전용 문제를 먼저 낸다. 뒤에서부터 꺼내므로 뒤로 옮긴다
 const mine=c=>who==="s"?["name","med","shop"].includes(c.p):who==="b"&&c.x==="so";
 if(!all)[reds,safe].forEach(a=>a.sort((x,y)=>mine(x)-mine(y)));
 // 한 해에 만나는 사건 다섯. 셋은 블로그·SNS·홈페이지 일이고, 같은 종류의 위반은 두 번까지만 나온다
 let ev=[];const cnt={},web=e=>["블로그","SNS","홈페이지"].includes(D.CASES[e.c].m);
 const take=(a,n)=>a.forEach(e=>{const k=e.bad.k;if(ev.length<n&&!ev.includes(e)&&(cnt[k]||0)<2){cnt[k]=(cnt[k]||0)+1;ev.push(e)}});
 const evs=shuffle(D.EVENTS.filter(e=>fits(e,who,all)),r),top=FIRST_EV.map(id=>D.EVENTS.find(e=>e.id===id));take(top,2);take(evs.filter(web),3);take(evs,5);ev=top.concat(shuffle(ev.slice(2),r));
 const s={r,who,all,month:1,money:START,trust:30,regular:6,heat:0,susp:0,strikes:{},caught:[],log:[],seen:{},closed:null,hands:[],events:{},crack:6+Math.floor(r()*3)};
 const any=c=>c[Math.floor(r()*c.length)];
 for(let i=0;i<MONTHS;i++)s.hands.push(open[i]?shuffle(open[i],r):[reds.pop(),safe.pop()||any(fit.filter(c=>c.v!=="r"))]);
 const rest=shuffle(reds.concat(safe),r);
 // 세 번째 장은 남은 카드에서 섞어 준다. 모자라면 앞서 나온 카드를 다시 쓴다
 s.hands.forEach((h,i)=>{if(open[i])return;h.push(rest.pop()||any(pool.filter(c=>!h.includes(c))));s.hands[i]=shuffle(h,r)});
 [2,4,6,8,10].forEach((m,i)=>s.events[m]=ev[i]);
 return s;
}
const openDays=s=>30-Math.min(30,s.susp);
/* 광고 한 장이 더 데려오는 손님 수. 화면의 예상 숫자와 실제 계산이 같은 식을 쓴다 */
const fixPull=p=>Math.max(3,Math.round(p*.6));
const draw=(s,p,days)=>p*2.1*(.75+s.trust/200)*days/30;
const guests=(s,p)=>Math.round(draw(s,p,openDays(s)));
/* pick:{card,checked}, evBad:true|false|undefined, act */
function play(s,pick,evBad,act){
 const r=s.r,days=openDays(s),c=pick&&pick.card,ev=s.events[s.month],res={month:s.month,days,c,checked:!!(pick&&pick.checked),ev,evBad,act};
 s.susp-=30-days;
 let pull=0,viol=[],dTrust=0;
 if(c){
  const fixed=pick.checked&&c.v==="r";
  res.fixed=fixed;
  pull=fixed?fixPull(c.pull):c.pull;
  if(pick.checked)s.money-=CHECK,res.check=CHECK;
  const illegal=(c.v==="r"||c.v==="y")&&!pick.checked;
  res.illegal=illegal;
  if(illegal){viol.push({k:c.k,p:c.v==="r"?.34:.22,card:c});dTrust-=c.v==="r"?4:1}
  else dTrust+=c.trust||2;
  s.seen[c.id]=1;
 }
 if(ev&&evBad!==undefined){
  const o=evBad?ev.bad:ev.good;pull+=o.pull;dTrust+=o.trust||0;
  if(evBad){viol.push({k:ev.bad.k,p:ev.bad.p,ev});dTrust-=3}
 }
 if(act==="flyer")pull=Math.round(pull*1.35)+1;
 if(act==="consult")dTrust+=9;
 s.trust=clamp(s.trust+dTrust,0,100);
 let newReg=0;
 if(act==="care")newReg=Math.round(2+s.trust/14);
 else newReg=Math.round(s.trust/40);
 if(res.illegal)newReg=Math.min(newReg,1);
 const visitors=Math.max(0,Math.round(9*days/30+draw(s,pull,days))),regs=Math.round(s.regular*days/30);
 res.visitors=visitors;res.regs=regs;res.income=(visitors+regs)*PER;res.rent=RENT;
 if(days){s.regular+=newReg;res.newReg=newReg}else res.newReg=0;
 // 단속
 const crack=s.month===s.crack;res.crack=crack;
 const hits=viol.filter(v=>r()<v.p+s.heat+(act==="flyer"?.1:0)+(crack?.25:0));
 if(viol.length&&!hits.length)s.heat=Math.min(.24,s.heat+.06);
 res.hits=[];
 if(hits.length){
  const ds=[];let accused=0;
  hits.forEach(h=>{const K=D.KIND[h.k],n=(s.strikes[h.k]||0);s.strikes[h.k]=n+1;
   // 판매업 신고를 하지 않은 약국은 식품 광고로 영업정지를 받지 않고 형사 고발로 이어진다
   const d=s.who==="s"&&!K.src.startsWith("약사법")?"case":K.days[Math.min(n,K.days.length-1)];
   res.hits.push({...h,n:n+1,d});s.caught.push({k:h.k,n:n+1,d,month:s.month});
   if(d==="close"||d==="cancel")s.closed="law",s.by=d;else if(d==="case")accused++;else if(d!=="warn") ds.push({d,src:K.src})});
  // 같은 법의 위반이 여럿이면 가장 무거운 기간에 나머지의 절반씩을 더하고, 법이 다르면 따로 센다
  const by={};ds.forEach(x=>(by[x.src]=by[x.src]||[]).push(x.d));
  let tot=0;Object.values(by).forEach(a=>{a.sort((x,y)=>y-x);if(a.length>1&&a[1])res.halved=true;a.forEach((d,i)=>tot+=i?Math.floor(d/2):d)});
  res.susp=tot;s.susp+=tot;
  res.accused=accused;const lost=6+4*hits.length+8*accused;s.trust=clamp(s.trust-lost,0,100);dTrust-=lost;
  const gone=Math.round(s.regular*(accused?.25:.12));s.regular-=gone;res.gone=gone;
  s.heat=0;
 }
 res.viol=viol.length;res.dTrust=dTrust;
 s.money+=res.income-RENT;res.net=res.income-RENT-(res.check||0);
 s.log.push(res);
 if(!s.closed&&s.money<0)s.closed="money";
 s.month++;
 res.over=!!s.closed||s.month>MONTHS;
 return res;
}
function ending(s){
 if(s.closed==="law")return{id:"law",t:"문 닫은 가게",d:s.by==="cancel"?"약국 밖에서 약을 또 팔다가 약국 등록이 취소됐어요.":"같은 위반이 거듭돼 영업소 폐쇄 처분을 받았어요."};
 if(s.closed==="money")return{id:"money",t:"텅 빈 금고",d:"임대료를 낼 돈이 떨어졌어요. 단골부터 만들어 보세요."};
 const n=s.caught.length;
 if(!n&&s.regular>=50)return{id:"best",t:"동네가 믿는 가게",d:"한 번도 안 걸리고 단골로 가게를 채웠어요."};
 if(!n)return{id:"clean",t:"반듯한 가게",d:"단속에 안 걸렸어요. 안부를 챙기면 단골이 더 늘어요."};
 if(n>=3)return{id:"risky",t:"아슬아슬한 가게",d:"문은 열려 있지만 단속에 "+n+"번 걸렸어요. 걸기 전에 확인하세요."};
 return{id:"ok",t:"배우는 가게",d:"단속을 겪고도 한 해를 버텼어요."};
}
const CORE={create,fits,guests,fixPull,play,ending,openDays,ACTS,RENT,CHECK,MONTHS,START,PER};
if(typeof module!=="undefined")module.exports=CORE;else root.CORE=CORE;
})(this);
