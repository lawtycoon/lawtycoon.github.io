'use strict';
/* 자료와 진도 계산, A4 한 장 그리기. 화면 미리보기와 내려받는 파일이 같은 그림을 쓴다. */
const DAYS=['월','화','수','목','금','토','일'];
const DAYC=['#e2566b','#f0813f','#dc9a22','#3f9a74','#3f7fce','#5170c4','#d8578c'];
const DAYB=['#fdebed','#fef0e6','#fdf5de','#e7f4ee','#e7f0fb','#eaeefa','#fceaf2'];
const SUBJ={'한글':'#e2773f','국어':'#d9653b','사회':'#7f7a2c','글쓰기':'#5a7d2a','코딩':'#4e6a9e','수학':'#3b6fb6','영어':'#d14f78','가베':'#3d8468','과학':'#7a5cc0','한자':'#8b5e3c','미술':'#c2549c','음악':'#2f8fa3'};
const subjColor=s=>SUBJ[s]||['#5a7d2a','#a0563a','#4e6a9e','#8a4f9e'][[...(s||' ')].reduce((a,c)=>a+c.charCodeAt(0),0)%4];
const THEMES={
 yi:{pick:'이순신 장군',hero:'이순신 장군',role:'장군',accent:'#d14b52',main:'#2f66ad',soft:'#e3edf9',sub:'용감하고 씩씩하게, 포기하지 않고 끝까지 도전해요',yell:'돌격! 끝까지 해내자!'},
 sejong:{pick:'세종대왕',hero:'세종대왕',role:'임금님',accent:'#c43c36',main:'#8a5a1c',soft:'#fbf0dc',sub:'궁금한 것은 묻고, 배운 것은 나누는 사람이 되어요',yell:'오늘도 한 글자 더!'},
 dino:{pick:'아기 공룡',hero:'아기 공룡',role:'공룡',accent:'#3f8f3a',main:'#33763a',soft:'#e8f5e2',sub:'쿵쿵! 한 걸음씩 걸으면 어느새 쑥쑥 자라요',yell:'크앙! 힘이 난다!'},
 space:{pick:'토끼 우주인',hero:'우주 탐험가',role:'탐험가',accent:'#d9652a',main:'#5549a8',soft:'#ecebfa',sub:'하루에 별 하나씩, 멀리멀리 날아가요',yell:'셋, 둘, 하나, 발사!'},
 /* foot 이 있으면 꾸밈 그림을 다른 테마와 함께 쓴다. g 는 고르는 화면의 묶음 */
 saimdang:{g:1,foot:'sejong',role:'화가',hero:'신사임당',accent:'#c2456b',main:'#3d7a5c',soft:'#e6f3ec',sub:'작은 풀벌레도 오래 보고, 정성껏 그려요',yell:'천천히, 정성껏!'},
 jang:{g:1,foot:'sejong',role:'발명가',hero:'장영실',accent:'#b9791b',main:'#2c62a8',soft:'#e4edf9',sub:'왜 그럴까 생각하고, 손으로 직접 만들어 봐요',yell:'좋은 생각이 났어!'},
 yugwansun:{g:1,foot:'sejong',role:'용사',hero:'유관순',accent:'#c23b3b',main:'#3f4656',soft:'#eceef3',sub:'옳은 일이라면 씩씩하게 말하고 행동해요',yell:'용기를 내자!'},
 gwanggaeto:{g:1,foot:'yi',role:'대왕',hero:'광개토대왕',accent:'#b5771a',main:'#a5332c',soft:'#fbe9e4',sub:'넓은 세상을 향해 힘차게 달려 나가요',yell:'앞으로, 앞으로!'},
 heojun:{g:1,foot:'sejong',role:'의원',hero:'허준',accent:'#3f8a3c',main:'#1f6e6a',soft:'#e1f2f0',sub:'배운 것으로 아픈 사람을 돕는 사람이 되어요',yell:'몸도 마음도 튼튼!'},
 kimgu:{g:1,foot:'yi',role:'지킴이',hero:'김구',accent:'#2c5c9c',main:'#4b5563',soft:'#edeff3',sub:'책을 읽고 생각을 키워 나라를 사랑해요',yell:'오늘도 한 걸음!'},
 tiger:{foot:'dino',role:'호랑이',hero:'아기 호랑이',accent:'#d2691e',main:'#a3541a',soft:'#fdeedd',sub:'어흥! 겁내지 않고 씩씩하게 해 봐요',yell:'어흥! 할 수 있어!'},
 puppy:{foot:'space',role:'강아지',hero:'강아지',accent:'#b5712f',main:'#2f6cae',soft:'#e5effa',sub:'꼬리를 살랑살랑, 신나게 배워요',yell:'멍멍! 신난다!'},
 cat:{foot:'space',role:'고양이',hero:'고양이',accent:'#b8860b',main:'#566074',soft:'#eceff4',sub:'살금살금, 꼼꼼하게 하나씩 해내요',yell:'야옹! 집중!'},
 panda:{foot:'dino',role:'판다',hero:'아기 판다',accent:'#4c8f3a',main:'#3f5c3a',soft:'#e8f3e4',sub:'느려도 괜찮아요, 꾸준히 하면 돼요',yell:'천천히, 꾸준히!'},
 penguin:{foot:'yi',role:'펭귄',hero:'아기 펭귄',accent:'#dd7a1f',main:'#365a94',soft:'#e3ecf8',sub:'뒤뚱뒤뚱 넘어져도 다시 일어나요',yell:'다시 해 보자!'},
 fox:{foot:'dino',role:'여우',hero:'똑똑한 여우',accent:'#d0601f',main:'#7a4630',soft:'#f9ebe3',sub:'궁금한 것은 책에서 찾아봐요',yell:'반짝! 알았다!'}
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
 return {v:1,child:'',cheerBy:'엄마',goal:0,voice:true,theme:'yi',like:'',sub:'',motto:MOTTOS[0],promises:[0,1,2],reward:'',sticker:'star',pics:[],pic:'',foot:'',
  books:[],fixed:DAYS.map(()=>['','']),read:DAYS.map((_,i)=>i<6?['책 읽기',0]:['푹 자고 충전하기 (휴식)',1]),days:{},weeks:{},st:{}};
}
const newBook=()=>({id:'b'+Date.now()+Math.random().toString(36).slice(2,5),name:'',subj:'',mode:'daily',per:1,unit:'쪽',from:1,total:0,times:3,byDue:false,due:'',born:today(),start:monday(today()),pat:[{from:'0000',days:[]}]});
/* 예전에 저장한 "1DAY × 며칠" 형식을 분량 형식으로 바꾼다 */
function norm(o){
 /* like 는 "나는 ○○처럼"의 ○○, sub 는 그 아래 작은 문장. 비어 있으면 고른 캐릭터 것을 쓴다. 예전에 만든 주는 캐릭터 것 그대로 둔다 */
 for(const[k,n]of[['like',12],['sub',40],['pic',40]]){o[k]=String(o[k]||'').slice(0,n);for(const m in o.weeks){const w=o.weeks[m];if(!w)continue;if(w[k]!==undefined)w[k]=String(w[k]||'').slice(0,n);else if(w.motto!==undefined)w[k]=''}}
 for(const b of o.books){
  if(b.per===undefined){const m=/^(\d+)\s*(.*)$/.exec(b.amount||'');b.per=m?+m[1]:0;b.unit=m?m[2]:'';b.total=(+b.total||0)*(b.per||1);b.from=1;delete b.amount}
  if(b.times===undefined)b.times=b.pat[b.pat.length-1].days.length;
  for(const k of['per','from','total','times'])b[k]=Math.max(0,Math.min(9999,Math.round(+b[k])||0));b.from=b.from||1;b.unit=String(b.unit||'').slice(0,5);
  b.due=/^\d{4}-\d\d-\d\d$/.test(b.due)?b.due:'';b.byDue=!!b.byDue;
  if(b.pers){b.pers=(Array.isArray(b.pers)?b.pers:[]).filter(p=>p&&typeof p.from==='string'&&p.per>=0);if(!b.pers.length)delete b.pers}
 }return o}
const PROMISES=[
 ['좋아하는 것부터 시작','힘들 땐 재미있는 것부터 먼저 풀고 시작해요!','🧩'],
 ['귀로 듣는 즐거운 독서','직접 읽지 않아도 끝까지 들으면 성공!','👂'],
 ['주말 특급 보상','이번 주 목표 스티커({n}개)를 다 모으면 {r}','🎁'],
 ['바른 자세로 앉기','허리를 쭉 펴고 의자에 쏙 앉아요!','🪑'],
 ['모르면 물어보기','어려울 땐 "도와주세요!" 하고 말해요.','🙋'],
 ['끝나면 스스로 정리','연필과 책을 제자리에 쏙 넣어요!','✏️'],
 ['천천히 또박또박','빨리보다 예쁘게, 한 칸씩 써요!','🐢'],
 ['틀려도 괜찮아','다시 하면 돼요. 한 번 더 해 봐요!','💪'],
 /* 여기부터 초등 3~6학년용 (8번~) */
 ['그날 할 일은 그날','미루지 않고 자기 전까지 끝내요.','✅'],
 ['틀린 문제 다시 풀기','이유를 적고 한 번 더 풀어요.','🔁'],
 ['공부할 땐 휴대폰 멀리','한 과목이 끝날 때까지 꺼내지 않아요.','📵'],
 ['매일 20분 책 읽기','재미있는 책으로 꾸준히 읽어요.','📖'],
 ['준비물 전날 챙기기','자기 전에 가방을 확인해요.','🎒'],
 ['어려운 것부터 하기','집중이 잘될 때 먼저 끝내요.','⛰️'],
 ['질문 하나 적기','모르는 것은 적어 두고 물어봐요.','❓'],
 ['목표를 이루면','할 일 {n}개를 끝내면 {r}','🎁']];
/* 나이별 모드: max 하루 공부 개수, each 할 일마다 완료 표시 */
const AGE={
 kid:{name:'유아',label:'유아 (5~7세)',desc:'어른이 적고 아이가 골라요. 하루 공부를 끝내면 스티커 하나!',max:4,s1:()=>`1단계 (${S.cheerBy}${josa(S.cheerBy)} 함께) 지면 공부`,s2:'2단계 (밤 20분) 잠자리 책읽기',read:'잠자리 책읽기',goal:'목표 스티커',promise:m=>`씩씩한 꼬마 ${roleOf(m)}의 약속`,praise:()=>`멋진 ${S.cheerBy}의 이번 주 칭찬 한마디`,rest:'쿨쿨',make:'아이와 함께 만들기',tab:'스티커',ps:[0,1,2,3,4,5,6,7],def:[0,1,2]},
 low:{name:'초등 1~2',label:'초등 1~2학년',desc:'아이가 적고 어른이 도와요. 공부 하나를 끝낼 때마다 스티커!',max:5,each:true,s1:()=>'오늘의 공부',s2:'독서와 준비물',read:'독서',note:'준비물',goal:'목표 스티커',promise:()=>'나의 약속',praise:()=>`${S.cheerBy}의 응원 한마디`,rest:'쉬는 날',make:'내 계획표 만들기',tab:'스티커',ps:[0,1,2,3,4,5,6,7],def:[0,4,2]},
 high:{name:'초등 3~6',label:'초등 3~6학년',desc:'스스로 계획하고 체크해요. 얼마나 했는지 퍼센트로 보여요.',max:7,each:true,check:true,s1:()=>'오늘 할 일',s2:'독서와 복습',read:'독서',note:'복습·메모',goal:'끝낸 할 일',promise:()=>'이번 주 목표',praise:()=>'이번 주 돌아보기',rest:'쉬는 날',make:'계획표 만들기',tab:'체크',ps:[8,9,10,11,12,13,14,15],def:[8,9,15]}};
const AG=()=>AGE[S.age]||AGE.kid;
const proms=mon=>{const l=W(mon,'promises').filter(p=>p&&p.t||AG().ps.includes(p));return l.length?l:AG().def};


let S;
const KEY='planner-v1';
function valid(o){return o&&o.v===1&&Array.isArray(o.books)&&Array.isArray(o.fixed)&&o.fixed.length===7&&Array.isArray(o.read)&&o.read.length===7&&o.days&&o.weeks&&o.st&&THEMES[o.theme]&&o.books.every(b=>b.id&&Array.isArray(b.pat)&&b.pat.length&&/^\d{4}-\d\d-\d\d$/.test(b.start))}
/* 아이마다 따로 저장한다. 첫째 아이(k1)는 예전 저장 자리를 그대로 써서 전에 적은 내용이 이어진다. */
const KIDS='planner-kids',MAXK=6,ALL={};
let kids={cur:'k1',list:[{id:'k1'}]};
const canStore=(()=>{try{localStorage.setItem('planner-t','1');localStorage.removeItem('planner-t');return true}catch(e){return false}})();
const keyOf=id=>id==='k1'?KEY:KEY+':'+id;
const readKey=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const dropKey=k=>{try{localStorage.removeItem(k)}catch(e){}};
const tidy=o=>{if(!AGE[o.age])delete o.age;return norm(Object.assign(sample(),o))};
function stateOf(id){if(!ALL[id]){const o=readKey(keyOf(id));ALL[id]=tidy(valid(o)?o:sample())}return ALL[id]}
function use(id){kids.cur=id;S=stateOf(id);cache=null}
function load(){const k=readKey(KIDS);if(k&&Array.isArray(k.list)){const l=k.list.filter(x=>x&&/^k\w+$/.test(x.id)).slice(0,MAXK);if(l.length)kids={cur:l.some(x=>x.id===k.cur)?k.cur:l[0].id,list:l}}use(kids.cur)}
/* 이름표에 쓸 요약만 목록에 같이 둔다 */
function save(){cache=null;const k=kids.list.find(x=>x.id===kids.cur);if(k){k.name=S.child;k.theme=S.theme}
 try{localStorage.setItem(keyOf(kids.cur),JSON.stringify(S));localStorage.setItem(KIDS,JSON.stringify(kids));return true}catch(e){return false}}
const setS=o=>{S=ALL[kids.cur]=o;cache=null};
const newId=()=>kids.list.length?'k'+Date.now().toString(36)+Math.random().toString(36).slice(2,5):'k1';
/* 저장 공간이 모자라면 넣지 않고 원래 아이로 돌아간다 */
function addKid(o){const id=newId(),was=kids.cur;kids.list.push({id});ALL[id]=o;use(id);if(save()||!canStore)return true;
 dropKey(keyOf(id));kids.list.pop();delete ALL[id];if(kids.list.length){use(was);save()}return false}
function dropKid(id){kids.list=kids.list.filter(x=>x.id!==id);delete ALL[id];dropKey(keyOf(id));use(kids.list[0].id);save()}
const kidName=(k,i)=>k.name||`아이 ${i+1}`;
const curName=()=>kidName({name:S.child},kids.list.findIndex(k=>k.id===kids.cur));
const W=(mon,k)=>{const w=S.weeks[mon];return w&&w[k]!==undefined?w[k]:S[k]};
const setW=(mon,k,v)=>{(S.weeks[mon]=S.weeks[mon]||{})[k]=v};
const setD=(iso,k,v)=>{const d=S.days[iso]=S.days[iso]||{};if(v===undefined)delete d[k];else d[k]=v;if(!Object.keys(d).length)delete S.days[iso]};

/* 교재 진도: 시작일부터 하루씩 세므로, 쉬거나 미룬 날이 생기면 남은 분량이 저절로 뒤로 간다. */
let cache=null;
const patDays=(b,iso)=>{let r=b.pat[0].days;for(const p of b.pat)if(p.from<=iso)r=p.days;return r};
/* 하루 분량이 중간에 바뀌어도 지난 날짜의 쪽수는 그대로 둔다 */
const perOn=(b,iso)=>{if(!b.pers)return b.per;let r=b.pers[0].per;for(const p of b.pers)if(p.from<=iso)r=p.per;return r};
const fresh=b=>!!b.born&&b.born>=monday(today());
function setPer(b,v,from){v=Math.max(0,Math.min(999,Math.round(v)||0));
 if(fresh(b)||from<=b.start){delete b.pers;b.per=v;return}
 const old=(b.pers||[{from:'0000',per:b.per}]).filter(p=>p.from<from);if(old[old.length-1].per!==v)old.push({from,per:v});b.per=v;if(old.length>1)b.pers=old;else delete b.pers}
/* 그날 전까지 끝낸 마지막 번호 */
function doneBefore(b,iso){tasks(iso);let z=b.from-1;for(const d in cache.map)if(d<iso)for(const e of cache.map[d])if(e.b===b&&e.q)z=e.z;return z}
const finished=(b,iso)=>b.mode==='daily'&&b.total>0&&b.per>0&&doneBefore(b,iso)>=b.total;
/* 끝낼 날짜에 맞추려면 하루에 얼마나 해야 하는지. n 은 남은 공부 횟수 */
function plan(b){
 const base=fresh(b)||b.start>today()?b.start:today(),rest=b.total-(base===b.start?b.from-1:doneBefore(b,base));
 if(!b.due||!b.total||b.due<base)return{base,rest,n:0,per:0};
 const set=patDays(b,b.due).length===b.times&&b.times>0;let n=0,days=0;
 for(let d=base;d<=b.due&&days<1500;d=add(d,1),days++){const o=S.days[d]||{};if(o.off)continue;if(o.t?o.t.includes(b.id):set&&patDays(b,d).includes(wd(d)))n++}
 if(!set)n=Math.floor(days/7)*b.times+Math.min(b.times,days%7);
 return{base,rest,n,per:n?Math.max(1,Math.ceil(rest/n)):0}}
function fitDue(b){if(!b.byDue||b.mode!=='daily')return;const p=plan(b);if(p.per&&p.rest>0)setPer(b,p.per,p.base);cache=null}
/* 이대로면 끝낼 날짜를 넘기는 교재 */
function late(){return S.books.filter(b=>b.byDue&&b.mode==='daily'&&b.due>=today()&&b.total&&patDays(b,b.due).length).map(b=>{tasks(b.due);return{b,z:doneBefore(b,add(b.due,1)),p:plan(b)}}).filter(o=>o.z<o.b.total&&o.p.per&&o.p.per!==o.b.per)}
/* 만든 주와, 그보다 앞서 마지막으로 만든 주 */
const isMade=m=>{const w=S.weeks[m];return !!w&&(!!w.made||w.motto!==undefined)};
const lastMade=m=>Object.keys(S.weeks).filter(x=>x<m&&isMade(x)).sort().pop();
function copyWeek(from,m){
 for(const k of['theme','pic','like','sub','motto','promises','reward','draw','foot'])if(S.weeks[from][k]!==undefined)setW(m,k,JSON.parse(JSON.stringify(S.weeks[from][k])));
 const a=week(from),b=week(m);a.forEach((d,i)=>{const o=S.days[d],n=S.days[b[i]]||{};if(!o||n.off)return;if(o.t&&!o.off&&!n.t)setD(b[i],'t',o.t.filter(id=>{const k=S.books.find(x=>x.id===id);return k&&!finished(k,m)}));if(o.r&&!o.off&&!n.r)setD(b[i],'r',[...o.r])});cache=null}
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
   let q=o.q&&o.q[b.id]!==undefined?o.q[b.id]:perOn(b,d);if(b.mode!=='daily'||over)q=0;else if(b.total)q=Math.min(q,b.total-a+1);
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
/* 완료 표시: 날짜+'s' 하루 공부 전체, 날짜+'t:교재' 할 일 하나, 날짜+'r' 책. 모드를 바꿔도 서로 이어진다. */
const val=k=>{const d=k.slice(0,10),t=k[10];if(t==='r')return S.st[k];if(t==='t')return S.st[k]||S.st[d+'s'];const ts=tasks(d);return S.st[d+'s']||(ts.length&&ts.every(e=>S.st[d+'t:'+e.b.id])?S.st[d+'t:'+ts[0].b.id]:undefined)};
function mark(k,v){const d=k.slice(0,10),t=k[10];if(v){S.st[k]=v;return}
 if(t==='t'&&S.st[d+'s'])for(const e of tasks(d))S.st[d+'t:'+e.b.id]=S.st[d+'t:'+e.b.id]||S.st[d+'s'];
 if(t!=='r')delete S.st[d+'s'];if(t==='s')for(const x in S.st)if(x.startsWith(d+'t:'))delete S.st[x];delete S.st[k]}
const keysOf=d=>[...(AG().each?tasks(d).map(e=>d+'t:'+e.b.id):hasS(d)?[d+'s']:[]),...(hasR(d)?[d+'r']:[])];
const spots=days=>days.reduce((n,d)=>n+keysOf(d).length,0);
const got=days=>days.reduce((n,d)=>n+keysOf(d).filter(val).length,0);
const goal=days=>{const s=spots(days);return days.length===7&&S.goal?Math.min(S.goal,s):days.length===7&&!AG().each?Math.max(s-1,Math.min(s,1)):Math.ceil(s*.85)};
const promise=(p,mon)=>p&&p.t?[p.t,p.b||'']:[PROMISES[p]?.[0]||'',(PROMISES[p]?.[1]||'').replace('{n}',goal(week(mon))).replace('{r}',W(mon,'reward')?`${W(mon,'reward')}!`:'멋진 선물이 기다려요!')];

/* 그림 */
const imgs={};
function img(src,cb){if(!src)return null;let i=imgs[src];if(!i){i=imgs[src]=new Image();i.ready=new Promise(r=>{i.onload=()=>{i.ok=1;r()};i.onerror=()=>r()});i.src=src}return i.ok?i:null}
const need=async srcs=>{srcs.forEach(s=>img(s));await Promise.all(srcs.map(s=>imgs[s]&&imgs[s].ready))};
const art=n=>(window.ART||{})[n]||`art/${n}.${/^hero-(saimdang|jang|yugwansun|gwanggaeto|heojun|kimgu)$/.test(n)?'webp':'png'}`;
const footOf=t=>THEMES[t].foot||t;
const picOf=id=>S.pics.find(p=>p.id===id);
/* 등장인물(pic)과 꾸밈 그림(foot)은 따로 고른다. 비어 있으면 테마 그림을 쓴다. */
const footUrl=(f,t,draw)=>f==='draw'&&draw?draw:THEMES[f]?art('foot-'+footOf(f)):picOf(f)?.url||art('foot-'+footOf(t));
const artOf=mon=>{const t=W(mon,'theme'),d=W(mon,'draw');return {hero:picOf(W(mon,'pic'))?.url||art('hero-'+t),foot:footUrl(W(mon,'foot'),t,d),mine:d}};
const roleOf=mon=>picOf(W(mon,'pic'))?'대장':THEMES[W(mon,'theme')].role;

const STICKERS={star:'별',heart:'하트',flower:'꽃',sun:'해',crown:'왕관',cat:'고양이',bear:'곰',cloud:'구름',mine:'내 그림'};
function sticker(c,kind,x,y,r,im){
 c.save();c.translate(x,y);c.scale(r/50,r/50);c.lineJoin='round';c.lineCap='round';
 const P=new Path2D();let col='#ffcf3f',fy=4;
 const ngon=(n,a,b)=>{for(let i=0;i<n*2;i++){const q=i%2?b:a,t=Math.PI*i/n-Math.PI/2;P[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q)}P.closePath()};
 if(!STICKERS[kind]||(kind==='mine'&&!im))kind='star';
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
  im(i,x,y,w,h){if(!i)return;const k=Math.min(w/i.width,h/i.height),a=i.width*k,b=i.height*k;c.imageSmoothingQuality='high';c.drawImage(i,x+(w-a)/2,y+(h-b)/2,a,b)},
  dot(x1,x2,y,col){c.save();c.strokeStyle=col;c.setLineDash([3,3]);c.lineWidth=1;c.beginPath();c.moveTo(x1,y);c.lineTo(x2,y);c.stroke();c.restore()},
  spot(x,y,r){c.save();c.beginPath();c.arc(x,y,r,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle='#a9b1c2';c.lineWidth=1.1;c.setLineDash([3,2.5]);c.stroke();c.restore();c.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.18:r*.4,t=Math.PI*i/5-Math.PI/2;c[i?'lineTo':'moveTo'](x+Math.cos(t)*q,y+Math.sin(t)*q)}c.closePath();c.fillStyle='#d9dde6';c.fill()},
  box(x,y,r,on,col){c.beginPath();c.roundRect(x-r,y-r,r*2,r*2,r*.4);c.fillStyle=on?col:'#fff';c.fill();c.strokeStyle=on?col:'#8d96a8';c.lineWidth=1.3;c.stroke();if(on){c.beginPath();c.moveTo(x-r*.5,y);c.lineTo(x-r*.1,y+r*.42);c.lineTo(x+r*.55,y-r*.42);c.strokeStyle='#fff';c.lineWidth=r*.28;c.lineCap='round';c.lineJoin='round';c.stroke()}},
  tag(s,x,y,z=11.5){const w=Math.max(z*2.9,o.w(s,z,1)+z*1.1);o.rr(x,y-z*1.12,w,z*1.55,z*.8,subjColor(s));o.t(s,x+w/2,y,z,{b:1,col:'#fff',al:'center'});return w}
 };return o;
}
/* 붙인 스티커는 날짜마다 조금씩 기울어진다 */
const tilt=k=>((k.charCodeAt(9)*7+k.charCodeAt(8)*3+k.charCodeAt(10))%9-4)*.06;
function putSticker(c,k,x,y,r,mine){c.save();c.translate(x,y);c.rotate(tilt(k));sticker(c,val(k),0,0,r,mine);c.restore()}

const likeOf=mon=>W(mon,'like')||picOf(W(mon,'pic'))?.name||THEMES[W(mon,'theme')].hero;
function head(c,p,mon,pill,wide,hh){
 const T=THEMES[W(mon,'theme')],a=artOf(mon);
 if(AG().check&&hh===150){/* 고학년 주간표는 머리 부분을 줄이고 표를 키운다 */
  p.im(img(a.hero),44,14,74,100);const w=p.w(pill,13.5,1)+30;p.rr(130,24,w,25,12.5,T.main);p.t(pill,130+w/2,41.5,13.5,{b:1,col:'#fff',al:'center'});
  const n=likeOf(mon),mt=W(mon,'motto')+'!';let q=28,x=130;while(p.w('나는 '+n+'처럼 '+mt,q,0,1)>690)q-=.5;x+=p.t('나는 ',x,88,q,{j:1});x+=p.t(n,x,88,q,{j:1,col:T.accent});x+=p.t('처럼 ',x,88,q,{j:1});p.t(mt,x,88,q,{j:1});return T}
 p.im(img(a.hero),44,16,104,hh);
 const pw=p.w(pill,14,1)+34;p.rr(166,28,pw,27,14,T.main);p.t(pill,166+pw/2,46.5,14,{b:1,col:'#fff',al:'center'});
 const mot=W(mon,'motto')+'!';let z=37;const A='나는 ',B=likeOf(mon),C='처럼 ',tot=()=>p.w(A+B+C+mot,z,0,1);while(tot()>wide)z-=.5;
 let x=166;x+=p.t(A,x,102,z,{j:1});x+=p.t(B,x,102,z,{j:1,col:T.accent});x+=p.t(C,x,102,z,{j:1});
 p.rr(x-3,91,p.w(mot,z,0,1)+6,14,3,'#ffdf8c');p.t(mot,x,102,z,{j:1});
 p.t(W(mon,'sub')||T.sub,167,130,15.5,{col:T.main,max:wide});
 return T;
}
function drawWeek(c,mon,withSt){
 const p=pen(c),ds=week(mon),a=artOf(mon),mine=img(a.mine),hits=[],A=AG(),up=A.check;
 c.fillStyle='#fff';c.fillRect(0,0,PW,PH);
 const T=head(c,p,mon,`주간 일정  ${weekName(mon)} (${md(mon)} ~ ${md(ds[6])})`,650,150);
 const nm=A.each?'이름':`꼬마 ${roleOf(mon)} 이름`,G=goal(ds),by=up?24:48;
 p.rr(842,by,241,86,14,'#fff6dc','#e3c983',[4,3]);p.t(nm,858,by+33,14,{b:1});
 const nx=858+p.w(nm,14,1)+10;p.dot(nx,1068,by+38,'#9a8a5a');p.t(S.child,(nx+1068)/2,by+32,17,{j:1,al:'center',max:1064-nx});
 p.t(A.goal,858,by+68,14,{b:1});p.dot(938,1000,by+72,'#9a8a5a');p.t(`/ ${G}개`,1008,by+68,14,{b:1});if(withSt&&got(ds))p.t(got(ds),969,by+68,17,{j:1,al:'center',col:T.accent});
 hits.push({x:842,y:by,w:241,h:86,k:'set',l:'이름과 목표 고치기'});
 const hy=up?122:162,sx=A.each?306:384,y0=up?153:193,step=up?71:65,h=step-5;
 p.t('요일',50,hy+17,12.5,{col:MUTE});p.t('오늘 일정',150,hy+17,12.5,{col:MUTE});
 p.rr(sx,hy,784-sx,25,12.5,T.soft);p.t(A.s1(),(sx+784)/2,hy+17,13.5,{b:1,col:T.main,al:'center'});
 p.rr(794,hy,289,25,12.5,'#e2f2ea');p.t(A.s2,938,hy+17,13.5,{b:1,col:'#2f7d5b',al:'center'});
 const cap=A.each?8:4,sw=A.each?146:222;
 ds.forEach((d,i)=>{
  const y=y0+i*step,m=y+h/2,ts=tasks(d),o=S.days[d]||{},off=o.off,[ft,fs]=fixed(d),[rt,rest]=reading(d),spot=[];
  p.rr(40,y,1043,h,13,DAYB[i]);c.beginPath();c.arc(71,m,24,0,7);c.fillStyle=DAYC[i];c.fill();p.t(DAYS[i],71,m+8,23,{j:1,col:'#fff',al:'center'});
  p.t(md(d),103,m+5,13.5,{b:1,col:DAYC[i]});
  p.t(ft,150,fs?m-2:m+6,A.each?15:16,{b:1,max:sw});if(fs)p.t(fs,150,m+17,12.5,{col:MUTE,max:sw});
  const more=ts.length>cap?ts.length-cap+1:0,show=more?ts.slice(0,cap-1):ts;
  if(off)p.t(off==='missed'?'다음 공부 날로 미뤘어요. 괜찮아요!':'쉬는 날이에요. 푹 쉬어요!',sx+10,m+6,15.5,{col:MUTE});
  else if(!ts.length)p.t(S.books.length?(A.each?'할 일이 없는 날':'마음껏 노는 날!'):'',sx+10,m+6,15.5,{col:MUTE});
  else if(A.each){
   /* 두 줄로 나눠 할 일마다 완료 칸을 둔다 */
   const n=show.length+(more?1:0),two=n>2,rows=two?Math.ceil(n/2):n,z=[0,15.5,15,13.5,11.5][rows],st=[0,0,26,19.5,15.2][rows]*(h/60),r=Math.min(11.5,st?st*.47:11.5),cw=(784-sx-14)/(two?2:1);
   show.forEach((e,j)=>{const cx=sx+8+(two?(j/rows|0)*cw:0),my=m+((two?j%rows:j)-(rows-1)/2)*st,ty=my+z*.36,k=d+'t:'+e.b.id;
    if(up)p.box(cx+r,my,r*.86,withSt&&!!val(k),T.main);else{p.spot(cx+r,my,r);if(withSt&&val(k))putSticker(c,k,cx+r,my,r*1.25,mine)}
    hits.push({x:cx-3,y:my-Math.max(st,24)/2,w:r*2+6,h:Math.max(st,24),k:'st',d:k,l:`${DAYS[i]}요일 ${e.b.name} ${up?'체크':'스티커'}`});
    let x=cx+r*2+6;if(e.b.subj)x+=p.tag(e.b.subj,x,ty-z*.05,z*.76)+6;const am=amount(e),aw=am?p.w(am,z)+5:0,left=cx+cw-8-x;
    x+=p.t(e.b.name,x,ty,z,{b:1,max:Math.max(40,left-aw)});p.t(am,x+5,ty,z,{col:'#4a5160',max:Math.max(30,cx+cw-8-x-5)})});
   if(more)p.t(`외 ${more}개`,sx+8+cw+r*2+6,m+(rows-1)/2*st+z*.36,z,{col:MUTE});
  }else{const n=Math.min(ts.length,4),z=[0,16.5,15.5,13,10.5][n],st=[0,0,26,18.5,14][n];
   show.forEach((e,j)=>{const ty=m+z*.36+(j-(n-1)/2)*st,tw=e.b.subj?p.tag(e.b.subj,394,ty-(z-z*.75)*.2,z*.76)+9:0,pr=prog(e);
    p.t(`${e.b.name} ${amount(e)}`,394+tw,ty,z,{max:(pr?291:335)-tw});if(pr)p.t(pr,722,ty,z*.76,{col:MUTE,al:'right'})});
   if(more)p.t(`외 ${more}개`,394,m+z*.36+(n-1)/2*st,z,{col:MUTE});spot.push(['s',756,'공부'])}
  const nt=A.note&&off!=='rest';p.t(rt,804,nt?m-5:m+6,nt?14.5:15.5,{max:rest?200:220});
  if(nt){p.t(A.note,804,m+18,11.5,{col:MUTE});const q=804+p.w(A.note,11.5)+7;if(o.n)p.t(o.n,q,m+18,12.5,{b:1,max:1022-q});else p.dot(q,1022,m+20,'#9aa3b5')}
  if(rest)p.t(A.rest,1053,m+6,A.each?12.5:14,{j:1,col:DAYC[i],al:'center'});
  hits.unshift({x:40,y,w:1043,h,k:'day',d,l:`${md(d)} ${DAYS[i]}요일 고치기`});
  if(hasR(d))spot.push(['r',1053,'책 읽기']);
  for(const[k,x,l]of spot){if(up)p.box(x,m,13,withSt&&!!val(d+k),T.main);else{p.spot(x,m,A.each?19:22);if(withSt&&val(d+k))putSticker(c,d+k,x,m,A.each?23:26,mine)}hits.push({x:x-28,y,w:56,h,k:'st',d:d+k,l:`${DAYS[i]}요일 ${l} ${up?'체크':'스티커'}`})}
 });
 const y=654,h2=112;
 p.rr(40,y,544,h2,15,T.soft);p.t(A.promise(mon),58,y+27,17,{j:1,col:T.main});
 proms(mon).slice(0,3).forEach((q,i)=>{const[t,b]=promise(q,mon),ty=y+51+i*23;c.beginPath();c.arc(66,ty-4.5,9,0,7);c.fillStyle=T.main;c.fill();p.t(i+1,66,ty,12,{b:1,col:'#fff',al:'center'});
  const w=p.t(t+(b?':':''),83,ty,13.5,{b:1,max:b?200:485});p.t(b,83+w+6,ty,13.5,{max:480-w})});
 hits.push({x:40,y,w:544,h:h2,k:'kid',l:'약속 고르기'});
 const pw=up?366:260;p.rr(598,y,pw,h2,15,'#fdebf0');p.t(A.praise(),612,y+27,15.5,{j:1,col:'#c4466f',max:pw-26});
 const pr=W(mon,'praise');if(pr)p.lines(pr,14,0,pw-28).slice(0,3).forEach((l,i)=>p.t(l,612,y+53+i*22,14));
 else[58,88].forEach((q,i)=>{const lb=up?['잘한 점','바꿀 점'][i]:'';if(lb)p.t(lb,612,y+q-3,12.5,{b:1,col:'#8d4a63'});p.dot(lb?664:614,582+pw,y+q,'#d59bb0')});
 hits.push({x:598,y,w:pw,h:h2,k:'praise',l:A.praise()+' 쓰기'});
 const fx=612+pw;p.im(img(a.foot),fx,y-2,1083-fx,h2+4);hits.push({x:fx,y,w:1083-fx,h:h2,k:'draw',l:'그림 고르기'});hits.push({x:up?126:160,y:58,w:up?700:660,h:up?44:80,k:'motto',l:'다짐 고치기'});
 p.t(A.each?'주간 학습 계획표':'우리 아이 주간 학습 계획표',PW/2,785,10,{col:MUTE,al:'center'});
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
  for(const[k,ok]of[['r',hasR(d)],['s',hasS(d)]])if(ok&&AG().check){p.box(px,y+13,6.5,withSt&&!!val(d+k),T.main);px-=19}else if(ok){p.spot(px,y+13,8.5);if(withSt&&val(d+k))putSticker(c,d+k,px,y+13,10.5,img(artOf(monday(d)).mine));px-=21}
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
 let y=152+bh+10;p.rr(rx,y,rw,58,14,'#fff6dc','#e3c983',[4,3]);p.t(AG().check?'이달에 끝낼 할 일':'이달의 목표 스티커',rx+16,y+24,13.5,{b:1});p.t(`${withSt&&got(ds)?got(ds):'____'} / ${goal(ds)}개`,rx+rw-16,y+45,18,{j:1,al:'right',col:T.accent});p.t(S.child?S.child:'이름 ________',rx+16,y+45,14,{max:110});
 y+=68;const ah=766-5-y,note=ah>170;
 if(note){p.rr(rx,y,rw,ah-124,14,'#fdebf0');p.t('이달에 꼭 해보고 싶은 것',rx+16,y+24,14.5,{j:1,col:'#c4466f'});for(let q=y+50;q<y+ah-134;q+=26)p.dot(rx+16,rx+rw-16,q,'#d59bb0');y+=ah-120}
 p.im(img(artOf(mon).foot),rx+10,y,rw-20,761-y);
 p.t(AG().each?'월간 학습 계획표':'우리 아이 월간 학습 계획표',PW/2,785,10,{col:MUTE,al:'center'});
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
