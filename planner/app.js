'use strict';
const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const main=$('#main'),dlg=$('#dlg'),wiz=$('#wiz');
let tab='week',cur=today(),sday=today(),run=0;
const mon=()=>monday(cur),ym=()=>cur.slice(0,7);
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3200)}
let warned=false;
function keep(){if(!save()&&(canStore||!warned)&&(warned=true))toast('이 기기에 저장하지 못했어요. 저장 공간이나 비공개 모드를 확인해 주세요.');kidBar()}

/* 소리 */
let ac;function chime(n){if(!S.voice)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();n.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.1;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.36)})}catch(e){}}
function speak(t,force){if(!('speechSynthesis'in window)||(!S.voice&&!force))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ko-KR';u.rate=.95;speechSynthesis.speak(u)}

const stc={};function stUrl(k,m){const mine=k==='mine'?W(m,'draw'):'',key=k+mine;if(stc[key])return stc[key];const im=mine?img(mine):null;if(mine&&!im)return stUrl('star',m);const c=document.createElement('canvas');c.width=c.height=256;sticker(c.getContext('2d'),k,128,128,112,im);return stc[key]=c.toDataURL()}
function toggleSt(k){const ds=week(monday(k.slice(0,10))),b=got(ds),G=goal(ds),on=!val(k);mark(k,on?(AG().check?'check':S.sticker==='mine'&&!W(ds[0],'draw')?'star':S.sticker):0);if(on)chime([660,880]);keep();if(on&&b<G&&got(ds)>=G)party(ds[0])}
function party(m){chime([523,659,784,1047]);const r=W(m,'reward');speak(AG().check?'이번 주 목표를 이뤘어요!':'목표 스티커를 다 모았어요! 정말 멋져요!');for(let i=0;i<34;i++){const e=new Image();e.src=stUrl(['star','heart','flower','sun','crown'][i%5],m);e.style.left=Math.random()*96+'%';e.style.animationDelay=Math.random()+'s';$('#fx').append(e);setTimeout(()=>e.remove(),4000)}
 open_(`<h2>${AG().check?'이번 주 목표를 이뤘어요!':'목표 스티커를 다 모았어요!'}</h2><p style="font-size:19px">${r?`약속한 선물: <b>${esc(r)}</b>`:'약속한 선물을 받을 시간이에요.'}</p><div class="acts"><button class="btn pri" data-x>신난다!</button></div>`)}
function tray(m){const ks=Object.keys(STICKERS).filter(k=>k!=='mine'||W(m,'draw'));return `<div class="tray" role="group" aria-label="붙일 스티커">${ks.map(k=>`<button data-stk="${k}" aria-label="${STICKERS[k]}" aria-pressed="${S.sticker===k}"><img alt="" src="${stUrl(k,m)}"></button>`).join('')}${W(m,'draw')?'':'<button class="btn" style="line-height:1.4;border:1.5px solid var(--line);padding:8px 12px" data-draw>내 그림 스티커 만들기</button>'}</div>`}
function bindTray(re){$$('[data-stk]',main).forEach(b=>b.onclick=()=>{S.sticker=b.dataset.stk;keep();re()});const d=$('[data-draw]',main);if(d)d.onclick=()=>drawDlg(mon())}

/* 창 */
const inClaude=!!(window.claude&&window.claude.use);
function ask(t,yes='네',no='아니요'){return new Promise(r=>{const d=document.createElement('dialog');d.innerHTML=`<p style="font-size:18px;margin:0">${esc(t)}</p><div class="acts"><button class="btn pri">${yes}</button><button class="btn">${no}</button></div>`;document.body.append(d);const[a,b]=$$('button',d);let v=false;a.onclick=()=>{v=true;d.close()};b.onclick=()=>d.close();d.onclose=()=>{d.remove();r(v)};d.showModal()})}
/* 넣은 그림은 흰 가장자리를 잘라 내고 줄여서 보관한다 */
async function addPic(f){
 const u=URL.createObjectURL(f),i=new Image();i.src=u;try{await i.decode()}catch(e){URL.revokeObjectURL(u);throw e}
 const k=Math.min(1,900/Math.max(i.width,i.height)),w=Math.max(1,Math.round(i.width*k)),h=Math.max(1,Math.round(i.height*k)),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(i,0,0,w,h);URL.revokeObjectURL(u);
 const a=x.getImageData(0,0,w,h).data;let l=w,t=h,r=-1,b=-1;for(let Y=0;Y<h;Y++)for(let X=0;X<w;X++){const q=(Y*w+X)*4;if(Math.min(a[q],a[q+1],a[q+2])<238){if(X<l)l=X;if(X>r)r=X;if(Y<t)t=Y;if(Y>b)b=Y}}if(r<0){l=t=0;r=w-1;b=h-1}
 const W2=r-l+1,H2=b-t+1,z=Math.min(1,640/Math.max(W2,H2)),o=document.createElement('canvas');o.width=Math.max(1,Math.round(W2*z));o.height=Math.max(1,Math.round(H2*z));const y=o.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,o.width,o.height);y.imageSmoothingQuality='high';y.drawImage(c,l,t,W2,H2,0,0,o.width,o.height);
 const p={id:'g'+Date.now()+Math.random().toString(36).slice(2,6),name:'내 친구',url:o.toDataURL('image/jpeg',.88)};S.pics.push(p);
 if(!save()&&canStore){S.pics.pop();save();throw new Error('full')}await need([p.url]);return p}
/* 그린 친구는 넣은 그림과 똑같이 다룬다. id 가 있으면 그 그림을 고친다 */
async function saveDrawn(url,id){const g=picOf(id),was=g&&g.url;if(g)g.url=url;else S.pics.push({id:'g'+Date.now()+Math.random().toString(36).slice(2,6),name:'내 친구',url,drawn:1});
 const r=g||S.pics[S.pics.length-1];if(!save()&&canStore){if(g)g.url=was;else S.pics.pop();save();return null}await need([url]);return r}
function open_(h){dlg.onchange=null;dlg.innerHTML=h;$$('[data-x]',dlg).forEach(b=>b.onclick=()=>dlg.close());if(!dlg.open)dlg.showModal()}
dlg.addEventListener('click',e=>{if(e.target===dlg&&!$('input,textarea,canvas',dlg))dlg.close()});

/* 아이 바꾸기 */
let barKey='';
function kidBar(){
 const h=kids.list.map((k,i)=>{const on=k.id===kids.cur,t=on?S.theme:k.theme;return `<button data-kidid="${k.id}" aria-pressed="${on}"><img alt="" src="${art('hero-'+(THEMES[t]?t:'yi'))}"><span>${esc(on?curName():kidName(k,i))}</span></button>`}).join('')+(kids.list.length<MAXK?'<button class="plus" data-addkid aria-label="아이 추가" title="아이 추가">+</button>':'');
 if(h===barKey)return;barKey=h;$('#kids').innerHTML=h;
 $$('[data-kidid]').forEach(b=>b.onclick=()=>{if(b.dataset.kidid===kids.cur)return renameKid();switchKid(b.dataset.kidid);$('#kids [aria-pressed=true]').focus()});
 const a=$('[data-addkid]');if(a)a.onclick=newKid;
}
function renameKid(){
 open_(`<h2>${esc(curName())}</h2><label class="f">이름<input id="kn" maxlength="10" value="${esc(S.child)}" placeholder="예: 별이"></label><div class="acts"><button class="btn pri" id="ok">저장</button><button class="btn" id="kag">나이 바꾸기 (${AG().name})</button><button class="btn" data-x>닫기</button></div>`);
 const put=()=>{S.child=$('#kn').value.trim();keep()};$('#ok').onclick=()=>{put();dlg.close();render()};$('#kag').onclick=()=>{put();pickAge()};
}
function switchKid(id){save();use(id);save();window.speechSynthesis?.cancel();render();toast(curName()+' 계획표예요')}
function newKid(){
 open_(`<h2>아이 추가</h2><label class="f">이름<input id="kn" maxlength="10" placeholder="예: 별이"></label><p style="font-weight:700;margin:14px 0 6px">나이</p><div class="ages">${Object.entries(AGE).map(([k,a])=>`<button data-age="${k}"><b>${a.label}</b><span>${a.desc}</span></button>`).join('')}</div><div class="acts"><button class="btn" data-x>닫기</button></div><p class="hint">이름을 적고 나이를 누르면 새 계획표가 생겨요. 지금 계획표는 그대로 있어요.</p>`);$('#kn').focus();
 $$('[data-age]',dlg).forEach(b=>b.onclick=()=>{const n=$('#kn').value.trim();if(!n){toast('이름을 먼저 적어 주세요.');return $('#kn').focus()}
  save();const o=sample();o.child=n;o.age=b.dataset.age;if(!addKid(o))return toast('저장 공간이 부족해서 추가하지 못했어요.');dlg.close();cur=sday=today();go('week')});
}

/* 화면 */
function go(t){tab=t;try{history.replaceState(null,'','#'+t)}catch(e){}render();scrollTo(0,0)}
$$('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
const nav=(l,isM)=>`<div class="go"><button class="btn sq" data-mv="-1" aria-label="이전 ${isM?'달':'주'}">‹</button><b>${l}</b><button class="btn sq" data-mv="1" aria-label="다음 ${isM?'달':'주'}">›</button></div>`;
function bindNav(isM){$$('[data-mv]',main).forEach(b=>b.onclick=()=>{const n=+b.dataset.mv;if(isM){const d=D(ym()+'-15');d.setMonth(d.getMonth()+n);cur=I(d).slice(0,7)===today().slice(0,7)?today():I(d)}else cur=add(cur,n*7);sday=add(mon(),wd(sday));render()});const t=$('[data-now]',main);if(t)t.onclick=()=>{cur=sday=today();render()}}
/* 아직 아무것도 적지 않은 아이에게는 빈 표 대신 시작 화면을 보여 준다 */
const isNew=()=>!S.books.length&&!S.fixed.some(f=>f[0])&&!Object.keys(S.weeks).some(isMade);
function hello(){
 main.innerHTML=`<section class="hello"><div class="crowd" aria-hidden="true">${['saimdang','jang','yugwansun','heojun','kimgu'].map(k=>`<img alt="" src="${art('hero-'+k)}">`).join('')}</div><h2>${S.child?esc(S.child)+'의 ':''}계획표를 만들어 볼까요?</h2><p>묻는 대로 고르기만 하면 한 주 계획표가 완성돼요.</p><button class="btn sun huge" data-first>시작하기</button>
 <ol><li><b>1</b>수업과 공부를 적어요</li><li><b>2</b>아이가 친구와 약속을 골라요</li><li><b>3</b>스티커를 붙이고 A4로 뽑아요</li></ol><button class="link" data-bk>저장해 둔 백업 파일이 있어요</button></section>`;
 $('[data-first]').onclick=()=>make(0);$('[data-bk]').onclick=()=>{openSec.add('bk');go('set');$('#bki').scrollIntoView({block:'center'})};
}
const small=matchMedia('(max-width:720px)');small.onchange=()=>{if(wiz.hidden&&!dlg.open&&tab==='week')render()};
function dayList(ds){const A=AG();return `<div class="days">${ds.map((d,i)=>{const[f,t]=fixed(d),ts=tasks(d),[r,rest]=reading(d),ks=keysOf(d),n=ks.filter(val).length,off=(S.days[d]||{}).off;return `<button class="day ${d===today()?'now':''}" data-dd="${d}" style="background:${DAYB[i]}"><span class="dn" style="background:${DAYC[i]}">${DAYS[i]}<small>${+d.slice(8)}</small></span><span class="dt">${f?`<b>${esc(f)}${t?` <small>${esc(t)}</small>`:''}</b>`:''}${ts.map(e=>`<span>${e.b.subj?`<i class="tg" style="background:${subjColor(e.b.subj)}">${esc(e.b.subj)}</i>`:''}${esc(e.b.name)} ${esc(amount(e))}</span>`).join('')||(off?`<span>${off==='missed'?'다음으로 미뤘어요':'쉬는 날'}</span>`:'')}${r&&!rest?`<span class="rd">${esc(r)}</span>`:''}</span><span class="dc" aria-label="${ks.length}개 가운데 ${n}개 끝냄">${n&&n===ks.length?(A.check?'✅':'🌟'):ks.length?`${n}/${ks.length}`:''}</span></button>`}).join('')}</div>`}
async function render(){
 kidBar();
 $$('[data-tab]').forEach(b=>b.toggleAttribute('aria-current',b.dataset.tab===tab));const id=++run;document.body.classList.toggle('hello',isNew()&&tab!=='set');
 if(tab==='set')return settings();if(isNew())return hello();if(tab==='stick')return stick();
 const isM=tab==='month',y=scrollY;
 const {canvas,hits}=await page(tab,isM?ym():mon(),2,true);if(id!==run)return;
 main.innerHTML=`<div class="bar">${nav(isM?`${+ym().slice(0,4)}년 ${+ym().slice(5)}월`:weekName(mon()),isM)}${(isM?cur.slice(0,7)===today().slice(0,7):mon()===monday(today()))?'':`<button class="btn" data-now>${isM?'이번 달':'이번 주'}</button>`}<span class="sp"></span>${isM?'':`<button class="btn sun" data-kid>${isMade(mon())?'계획표 고치기':AG().make}</button>`}<button class="btn pri" data-dl>A4로 뽑기</button></div>${isM?'':notes()+(small.matches?dayList(week(mon()))+'<h2 class="ph">종이에는 이렇게 나와요</h2>':'')}<div class="sheet"></div>${isM?'<p class="hint">날짜를 누르면 그날 공부를 바꾸거나 쉬는 날로 정할 수 있어요.</p>':(S.books.length?'':'<section class="card" style="margin-top:14px"><h2>수업과 학습지부터 적어 볼까요?</h2><p>이름과 하루 분량을 적으면 계획표에 바로 들어가요.</p><button class="btn sun" data-first>수업·학습지 적기</button></section>')+(AG().check||small.matches?'':tray(mon()))+(small.matches?'':'<p class="hint">'+(AG().check?'네모 칸을 누르면 체크돼요.':'스티커를 고르고 별 자리를 누르면 붙어요.')+' 제목, 요일, 약속, 그림을 누르면 그 자리에서 고칠 수 있어요.</p>')}`;
 const sh=$('.sheet',main);canvas.setAttribute('role','img');canvas.setAttribute('aria-label',(isM?'월간':'주간')+' 학습계획표');sh.append(canvas);
 for(const h of hits){const b=document.createElement('button');b.setAttribute('aria-label',h.l);b.style.cssText=`left:${h.x/PW*100}%;top:${h.y/PH*100}%;width:${h.w/PW*100}%;height:${h.h/PH*100}%`;b.onclick=()=>hit(h);sh.append(b)}
 bindNav(isM);if(!isM){bindTray(render);$('[data-kid]').onclick=()=>make(0);$$('[data-dd]').forEach(b=>b.onclick=()=>{sday=b.dataset.dd;go('stick')});const f=$('[data-first]');if(f)f.onclick=()=>make(0);bindNotes()}$('[data-dl]').onclick=()=>download(isM);scrollTo(0,y);
}
/* 주간표 아래 알림: 지난주처럼 만들기, 끝낼 날짜를 넘길 교재 */
function notes(){
 const m=mon();let h='';
 if(S.books.length&&m>=monday(today())&&!isMade(m)&&lastMade(m))h+=`<section class="card note"><div><h2>이 주도 지난번처럼 만들까요?</h2><p>그대로 쓰거나, 바꾸고 싶은 것만 골라 바꿔요.</p></div><button class="btn sun" data-again>지난번처럼 만들기</button></section>`;
 for(const o of late().slice(0,3))h+=`<section class="card note"><div><h2>${esc(o.b.name)}</h2><p>이대로면 ${korDate(o.b.due)}까지 ${o.z}${esc(o.b.unit)}까지만 해요. 오늘부터 하루 ${o.p.per}${esc(o.b.unit)}씩 하면 ${o.b.total}${esc(o.b.unit)}까지 끝나요.</p></div><button class="btn" data-fit="${esc(o.b.id)}">하루 ${o.p.per}${esc(o.b.unit)}로 바꾸기</button></section>`;
 return h}
function bindNotes(){const a=$('[data-again]');if(a)a.onclick=()=>make(0);$$('[data-fit]').forEach(x=>x.onclick=()=>{const b=S.books.find(y=>y.id===x.dataset.fit);fitDue(b);keep();render();toast('오늘부터 하루 분량을 바꿨어요')})}
function hit(h){
 if(h.k==='st'){if($('.sheet').clientWidth<760){sday=h.d.slice(0,10);return go('stick')}toggleSt(h.d);return render()}
 if(h.k==='day')return dayDlg(h.d);if(h.k==='set')return go('set');if(h.k==='kid')return make(6,1);if(h.k==='motto')return make(3,1);if(h.k==='draw')return make(8,1);
 const m=mon();open_(`<h2>${esc(AG().praise())}</h2><label class="f">${AG().check?'잘한 점과 바꿀 점':esc(S.cheerBy)+'의 말'}<textarea id="pr" rows="4" maxlength="60" placeholder="비워 두면 손으로 쓰는 줄이 인쇄돼요">${esc(W(m,'praise'))}</textarea></label><div class="acts"><button class="btn pri" id="ok">저장</button><button class="btn" data-x>닫기</button></div>`);
 $('#ok').onclick=()=>{setW(m,'praise',$('#pr').value.trim());keep();dlg.close();render()};
}
function dayDlg(d){
 const o=S.days[d]||{},on=o.t||tasks(d).map(e=>e.b.id),f=fixed(d),r=o.r||S.read[wd(d)];
 open_(`<h2>${md(d)} ${DAYS[wd(d)]}요일</h2><fieldset style="border:0;padding:0;margin:0"><legend class="f" style="font-weight:700">이날은</legend>
 ${[['','공부하는 날'],['rest','쉬는 날 (여행, 아픈 날)'],['missed','못 했어요. 다음으로 미룰래요']].map(([v,l])=>`<label class="ck"><input type="radio" name="off" value="${v}" ${(o.off||'')===v?'checked':''}>${l}</label>`).join('')}</fieldset>
 <p class="hint" style="margin:0 0 8px">쉬거나 미룬 날의 교재 진도는 다음 공부 날로 저절로 넘어가요.</p>
 <div id="bk"><b>공부 (${AG().max}개까지)</b>${S.books.map(b=>`<label class="ck"><input type="checkbox" value="${esc(b.id)}" ${on.includes(b.id)?'checked':''}><span><span class="tg" style="background:${subjColor(b.subj)}">${esc(b.subj)}</span>${esc(b.name)}</span>${b.mode==='daily'&&b.per?`<span class="dq"><input type="number" inputmode="numeric" min="0" max="999" data-q="${esc(b.id)}" aria-label="${esc(b.name)} 이날 분량" value="${o.q&&o.q[b.id]!==undefined?o.q[b.id]:perOn(b,d)}">${esc(b.unit)}</span>`:''}</label>`).join('')}</div>
 <label class="f">일정<input id="f0" maxlength="24" value="${esc(f[0])}"></label><label class="f">시간이나 메모<input id="f1" maxlength="30" value="${esc(f[1])}"></label><label class="f">${AG().read}<input id="r0" maxlength="26" value="${esc(r[0])}"></label>${AG().note?`<label class="f">${AG().note}<input id="n0" maxlength="24" value="${esc(o.n)}"></label>`:''}
 <div class="acts"><button class="btn pri" id="ok">이날만 저장</button><button class="btn" id="un">원래대로</button><button class="btn" data-x>닫기</button></div>`);
 const cs=$$('#bk input[type=checkbox]'),sy=()=>{const off=$('[name=off]:checked').value,n=cs.filter(c=>c.checked).length;cs.forEach(c=>c.disabled=!!off||(!c.checked&&n>=AG().max))};dlg.onchange=sy;sy();const was=on.join();
 $('#ok').onclick=()=>{const off=$('[name=off]:checked').value,t=cs.filter(c=>c.checked).map(c=>c.value);setD(d,'off',off||undefined);if(!off&&[...t].sort().join()!==was.split(',').sort().join())setD(d,'t',t);
  const q={};$$('[data-q]',dlg).forEach(e=>{const b=S.books.find(x=>x.id===e.dataset.q),v=Math.max(0,Math.min(999,Math.round(+e.value)||0));if(v!==perOn(b,d))q[b.id]=v});setD(d,'q',Object.keys(q).length?q:undefined);
  const nf=[$('#f0').value.trim(),$('#f1').value.trim()];setD(d,'f',nf.join('\n')===S.fixed[wd(d)].join('\n')?undefined:nf);const nr=$('#r0').value.trim();setD(d,'r',nr===S.read[wd(d)][0]?undefined:[nr,nr===r[0]?r[1]:0]);if($('#n0'))setD(d,'n',$('#n0').value.trim()||undefined);if(off)mark(d+'s',0);keep();dlg.close();render()};
 $('#un').onclick=()=>{delete S.days[d];keep();dlg.close();render()};
}

/* 스티커 화면 */
function stick(popK){
 const m=mon(),ds=week(m),A=AG();if(!ds.includes(sday))sday=ds[wd(sday)];const w=wd(sday),ts=tasks(sday),[r,rest]=reading(sday),G=goal(ds),n=got(ds),off=(S.days[sday]||{}).off,note=(S.days[sday]||{}).n,main2=THEMES[W(m,'theme')].main;
 const big=(k,l,sm)=>{const v=val(k);return `<button class="big ${sm?'sm':''} ${A.check?'ck2':''} ${popK===k?'pop':''}" data-st="${esc(k)}" aria-label="${esc(l)} ${A.check?'체크':'스티커'}" aria-pressed="${!!v}" ${A.check&&v?`style="background:${main2};border-color:${main2}"`:''}>${A.check?(v?'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l5 5L19.5 7"/></svg>':''):v?`<img alt="" src="${stUrl(v,m)}">`:sm?'':'여기에<br>붙여요'}</button>`};
 const all=ds.flatMap(keysOf).filter(val),tot=spots(ds),line=e=>`<span class="tg" style="background:${subjColor(e.b.subj)}">${esc(e.b.subj||'공부')}</span>${esc(e.b.name)} ${esc(amount(e))}`,none=`<p>${off==='missed'?'다음으로 미뤘어요.':'공부가 없는 날이에요.'}</p>`;
 const left=G-n,done=n>=G&&G;
 main.innerHTML=`<div class="bar">${nav(weekName(m))}${sday===today()?'':'<button class="btn" data-now>오늘로</button>'}<span class="sp"></span><button class="btn" data-ed>${DAYS[w]}요일 고치기</button></div>
 ${notes()}<div class="strip">${ds.map((d,i)=>`<button data-d="${d}" aria-pressed="${d===sday}" style="color:${DAYC[i]};${d===sday?'background:'+DAYC[i]:''}">${DAYS[i]}<small>${d===today()?'오늘':md(d)}</small></button>`).join('')}</div>${fixed(sday)[0]?`<p class="cls"><b>${esc(fixed(sday)[0])}</b> ${esc(fixed(sday)[1]||'')}</p>`:''}
 <div class="miss"><section class="card" style="background:${DAYB[w]}">${A.each?`<div><h2>${A.check?'오늘 할 일':'오늘의 공부'}</h2>${ts.length?ts.map(e=>`<div class="todo">${big(sday+'t:'+e.b.id,e.b.name,1)}<span>${line(e)}</span></div>`).join(''):none}</div>`:`<div><h2>오늘의 공부</h2>${ts.length?ts.map(e=>`<p>${line(e)}</p>`).join(''):none}</div>${ts.length?big(sday+'s','공부'):''}`}</section>
 <section class="card" style="background:${DAYB[w]}"><div><h2>${A.read}</h2>${A.each&&hasR(sday)?`<div class="todo">${big(sday+'r','책 읽기',1)}<span>${esc(r)}</span></div>`:`<p>${esc(r||'책읽기가 없는 날이에요.')}</p>`}${A.note?`<label class="f">${A.note}<input id="nt" maxlength="24" value="${esc(note)}" placeholder="${A.check?'예: 사회 2단원 복습':'예: 색연필, 체육복'}"></label>`:''}</div>${!A.each&&hasR(sday)?big(sday+'r','책 읽기'):rest?`<b style="font:24px Jua">${A.rest}</b>`:''}</section></div>
 ${A.check?'':tray(m)}<section class="card" style="margin-top:14px"><h2>${done?(A.check?'이번 주 목표를 이뤘어요!':'목표를 다 모았어요!'):A.check?`이번 주에 ${tot?Math.round(n/tot*100):0}% 했어요`:`목표까지 ${left}개 남았어요`}</h2>${W(m,'reward')?`<p style="margin:4px 0">${A.check?'목표를 이루면':'다 모으면'}: <b>${esc(W(m,'reward'))}</b></p>`:''}${A.check?`<div class="meter" role="img" aria-label="${tot}개 가운데 ${n}개 끝냄"><i style="width:${tot?n/tot*100:0}%;background:${main2}"></i><b style="left:${tot?G/tot*100:0}%"></b></div><p style="margin:6px 0 0">할 일 ${tot}개 가운데 ${n}개를 끝냈어요. 목표는 ${G}개예요.</p>`:`<div class="path">${Array.from({length:Math.max(G,n)},(_,i)=>all[i]?`<i class="on"><img alt="" src="${stUrl(val(all[i]),m)}"></i>`:`<i>${i+1}</i>`).join('')}</div>`}</section>`;
 bindNav();bindNotes();$('[data-ed]').onclick=()=>dayDlg(sday);if(!A.check)bindTray(()=>stick());$$('[data-d]').forEach(b=>b.onclick=()=>{sday=b.dataset.d;stick()});$$('[data-st]').forEach(b=>b.onclick=()=>{const k=b.dataset.st;toggleSt(k);stick(k);$$('[data-st]',main).find(x=>x.dataset.st===k)?.focus()});
 const nt=$('#nt');if(nt)nt.onchange=()=>{setD(sday,'n',nt.value.trim()||undefined);keep()};
}
/* 나이 고르기 */
function pickAge(then){open_(`<h2>누가 쓰는 계획표인가요?</h2><div class="ages">${Object.entries(AGE).map(([k,a])=>`<button data-age="${k}" aria-pressed="${S.age===k}"><b>${a.label}</b><span>${a.desc}</span></button>`).join('')}</div><p class="hint">언제든 바꿀 수 있고, 적어 둔 내용과 붙인 표시는 그대로 남아요.</p>`);$$('[data-age]',dlg).forEach(b=>b.onclick=()=>{S.age=b.dataset.age;keep();dlg.close();render();if(then)then()})}
/* 교재가 있으면 바꿀 것만 고르는 화면부터, 처음이면 차례대로. only 는 한 가지만 고칠 때 */
const make=(n,only)=>{const f=()=>only?kid(n,closeWiz):S.books.length?hub():kid(n);S.age?f():pickAge(f)};
let wizBack=null;
function openWiz(){if(!wiz.hidden)return;wizBack=document.activeElement;wiz.hidden=false;document.body.style.overflow='hidden';for(const e of[$('header'),main])e.inert=true}
function closeWiz(){wiz.hidden=true;wiz.innerHTML='';wiz.onkeydown=null;document.body.style.overflow='';for(const e of[$('header'),main])e.inert=false;window.speechSynthesis?.cancel();render();wizBack?.focus?.()}
const wizHead=(m,h,sub)=>`<div class="wh"><img alt="" src="${artOf(m).hero}"><div class="say" aria-live="polite"><h2>${h}</h2><p>${sub}</p></div><button class="btn" data-say>듣기</button><button class="btn sq" data-q aria-label="닫기">×</button></div>`;
/* 바꿀 것만 고르기 */
function hub(back){
 const m=mon(),ds=week(m),A=AG(),from=lastMade(m),copy=!back&&!isMade(m)&&from;
 /* 확인하기 전에 닫으면 되돌릴 수 있게 이 주 내용을 떠 둔다 */
 const snap=back?back.snap:JSON.stringify([S.weeks[m]||null,ds.map(d=>S.days[d]||null)]),st=back||{snap,copied:!!copy,edited:false};
 if(copy)copyWeek(from,m);
 const undo=()=>{const[w,l]=JSON.parse(st.snap);if(w)S.weeks[m]=w;else delete S.weeks[m];ds.forEach((d,i)=>{if(l[i])S.days[d]=l[i];else delete S.days[d]});cache=null};
 const over=S.books.filter(b=>b.name&&finished(b,m)).map(b=>b.name);
 const h=st.copied?'지난번처럼 준비했어요!':'무엇을 바꿀까요?',sub=st.copied?'그대로 써도 되고, 바꾸고 싶은 것만 눌러도 돼요.':'바꾸고 싶은 것만 눌러요.';
 openWiz();
 wiz.innerHTML=wizHead(m,h,sub)+`<div class="wb hub"><div class="sheet"></div><div class="menu">${[[1,'📚','공부와 분량'],[4,'🗓️','공부하는 요일'],[0,'🏫','수업과 일정'],[5,'📖',A.read],[2,'🧑‍🚀',A.check?'표지 그림':'함께할 친구'],[3,'🚩','다짐과 이름'],[6,'🤙',A.check?'이번 주 목표':'약속 세 가지'],[7,'🎁','받고 싶은 선물'],[8,'🎨','꾸밈 그림']].map(([n,e,t])=>`<button class="pick" data-n="${n}"><em>${e}</em>${t}</button>`).join('')}</div>${over.length?`<p class="over">다 끝낸 교재: <b>${over.map(esc).join(', ')}</b>. "공부와 분량"에서 새 교재를 적을 수 있어요.</p>`:''}</div>
 <div class="wf"><button class="btn" data-all>처음부터 차례대로</button><div class="dots"></div><button class="btn sun" data-ok>이대로 좋아요!</button></div>`;
 if(!back&&!A.check)speak(h+' '+sub);$('[data-say]',wiz).onclick=()=>speak(h+' '+sub,true);
 const quit=()=>{if(st.copied&&!st.edited){undo();keep()}closeWiz()};$('[data-q]',wiz).onclick=quit;wiz.onkeydown=e=>{if(e.key==='Escape')quit()};
 $$('[data-n]',wiz).forEach(b=>b.onclick=()=>kid(+b.dataset.n,ch=>{if(ch)st.edited=true;hub(st)}));
 $('[data-all]',wiz).onclick=()=>kid(0);
 $('[data-ok]',wiz).onclick=()=>{setW(m,'made',1);keep();chime([523,659,784]);kid(9)};
 page('week',m,2,true).then(r=>$('.hub .sheet',wiz)?.append(r.canvas));
}

/* 내려받기 */
function download(isM){
 const m=mon(),y=ym(),ws=[...new Set(monthDays(y).map(monday))];
 open_(`<h2>A4로 내려받기</h2>${[['week',`${weekName(m)} 주간표 (1장)`],['month',`${+y.slice(5)}월 월간표 (1장)`],['all',`${+y.slice(5)}월 월간표와 주간표 모두 (${ws.length+1}장)`],...(kids.list.length>1?[['kids',`모든 아이의 ${weekName(m)} 주간표 (${kids.list.length}장)`]]:[])].map(([v,l])=>`<label class="ck"><input type="radio" name="w" value="${v}" ${v===(isM?'month':'week')?'checked':''}>${l}</label>`).join('')}
 <label class="ck" style="border-top:1.5px solid var(--line);margin-top:6px"><input type="checkbox" id="wst">${AG().check?'화면에서 체크한 표시도 넣기':'화면에서 붙인 스티커도 넣기'}</label>
 <div class="acts"><button class="btn pri" data-o="pdf">PDF 내려받기</button><button class="btn" data-o="png">그림(PNG)</button><button class="btn" data-o="print" ${inClaude?'hidden':''}>바로 인쇄</button><button class="btn" data-o="share" hidden>보내기</button><button class="btn" data-x>닫기</button></div><p class="hint" id="dm">용지는 A4 가로 방향이에요.</p>`);
 try{$('[data-o=share]').hidden=!(navigator.canShare&&navigator.canShare({files:[new File(['x'],'a.pdf',{type:'application/pdf'})]}))}catch(e){}
 dlg.onchange=()=>{$('[data-o=png]').disabled=['all','kids'].includes($('[name=w]:checked').value)};
 $$('[data-o]').forEach(b=>b.onclick=async()=>{
  const o=b.dataset.o,v=$('[name=w]:checked').value,st=$('#wst').checked,bs=$$('[data-o]');bs.forEach(x=>x.disabled=true);$('#dm').textContent='A4 종이에 맞춰 그리는 중이에요.';
  const me=kids.cur,jobs=v==='kids'?kids.list.map(k=>['week',m,k.id]):v==='week'?[['week',m]]:v==='month'?[['month',y]]:[['month',y],...ws.map(w=>['week',w])],name=(v==='kids'?'모든아이_':S.child?fileName(S.child)+'_':'')+'학습계획표_'+(v==='week'||v==='kids'?weekName(m).replace(' ','_'):`${y}${v==='all'?'_전체':'_월간'}`);
  try{
   const pages=[];for(const[k,key,kid]of jobs){let c;try{if(kid)use(kid);c=(await page(k,key,3,st)).canvas}finally{if(kid)use(me)}if(o==='png'){await give(await blobOf(c,'image/png'),name+'.png')}else{const bl=await blobOf(c,'image/jpeg',.93);pages.push({w:c.width,h:c.height,bl,data:new Uint8Array(await bl.arrayBuffer())})}c.width=c.height=0}
   if(o==='pdf')await give(await pdf(pages),name+'.pdf');
   if(o==='share')await navigator.share({files:[new File([await pdf(pages)],name+'.pdf',{type:'application/pdf'})]}).catch(e=>{if(e.name!=='AbortError')throw e});
   if(o==='print'){const p=$('#print');p.replaceChildren(...pages.map(g=>{const i=new Image();i.src=URL.createObjectURL(g.bl);return i}));await Promise.all([...p.children].map(i=>i.decode()));dlg.close();window.print();return}
   if($('#dm'))$('#dm').textContent=o==='share'?'보내기를 마쳤어요.':'내려받았어요. 인쇄할 때 용지는 A4 가로로 골라 주세요. 카카오톡 안에서 저장되지 않으면 크롬이나 사파리로 열어 주세요.';
  }catch(e){if($('#dm'))$('#dm').textContent='파일을 저장하지 못했어요. 다시 눌러 주세요.'}
  bs.forEach(x=>x.disabled=false);if(dlg.onchange)dlg.onchange();
 });
}
async function give(b,n){if(inClaude){const d=await window.claude.use('downloads');if(!d)throw new Error('no');return d.save({filename:n,data:b})}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}

/* 교재 적기: 설정과 "함께 만들기" 첫 단계가 같이 쓴다 */
const UNITS=['쪽','장','개','번','분','권','단원','DAY'];
const lastP=b=>b.pat[b.pat.length-1].days;
const korDate=d=>`${+d.slice(5,7)}월 ${+d.slice(8)}일`;
function sayBook(b){if(b.mode==='weekly')return '';
 if(b.byDue){if(!b.total)return '어디까지 할지 적어 주세요.';if(!b.due)return '언제까지 끝낼지 골라 주세요.';const p=plan(b);if(p.rest<=0)return '이미 다 끝냈어요.';if(!p.n)return '그날까지 공부하는 날이 없어요. 날짜나 횟수를 바꿔 주세요.';return `${korDate(b.due)}까지 끝내려면 하루 ${p.per}${b.unit}씩, 앞으로 ${Math.ceil(p.rest/p.per)}번`+(p.per>=999?' (너무 많아요)':'')}
 if(!b.per)return '';const n=b.total?Math.ceil((b.total-b.from+1)/b.per):0;const one=b.per===1||!RANGE.includes(b.unit)||!(b.total||b.from>1);
 return `첫날 ${RANGE.includes(b.unit)&&(b.total||b.from>1)?(one?b.from:b.from+'~'+(b.total?Math.min(b.total,b.from+b.per-1):b.from+b.per-1)):b.per}${b.unit}`+(n>0?`, 모두 ${n}번이면 끝나요${b.times?` (약 ${Math.ceil(n/b.times)}주)`:''}`:'')}
let openB='';
const sumBook=(b,days)=>[b.mode==='weekly'?'한 주 숙제 나누기':b.byDue&&b.due?`${korDate(b.due)}까지, 하루 ${b.per}${b.unit}`:b.per?`하루 ${b.per}${b.unit}`:'분량을 정해 주세요',days?(lastP(b).map(j=>DAYS[j]).join(' ')||'요일을 정해 주세요'):`일주일에 ${b.times}번`].map(esc).join(' · ');
function bookForms(days){return S.books.map((b,i)=>b.name&&openB!==b.id?`<button class="bk" data-ob="${i}">${b.subj?`<i class="tg" style="background:${subjColor(b.subj)}">${esc(b.subj)}</i>`:''}<span><b>${esc(b.name)}</b><small>${sumBook(b,days)}</small></span><u>고치기</u></button>`:`<div class="book" data-b="${i}"><label class="f c5 wide">수업·학습지 이름<input data-k="name" maxlength="24" value="${esc(b.name)}" placeholder="예: 계산 문제집 3권"></label><label class="f c3">과목<input data-k="subj" list="sj" maxlength="5" value="${esc(b.subj)}" placeholder="예: 수학"></label>
 <label class="f c4">나누는 방법<select data-k="mode"><option value="daily">하루 분량 정하기</option><option value="due" ${b.mode==='daily'&&b.byDue?'selected':''}>끝낼 날짜 정하기</option><option value="weekly" ${b.mode==='weekly'?'selected':''}>한 주 숙제 나누기</option></select></label>
 ${b.mode==='daily'?`<div class="f c5 wide"><b>${b.byDue?'언제까지, 단위':'하루 분량'}</b><div class="qty">${b.byDue?`<input data-k="due" type="date" aria-label="끝낼 날짜" value="${esc(b.due)}" min="${b.start}">`:`<input data-k="per" type="number" inputmode="numeric" min="0" max="999" aria-label="하루 분량 숫자" value="${b.per||''}" placeholder="0">`}${b.cu||(b.unit&&!UNITS.includes(b.unit))?`<input data-k="unit" maxlength="5" aria-label="단위" value="${esc(b.unit)}" placeholder="단위">`:`<select data-k="unit" aria-label="단위">${UNITS.map(u=>`<option ${u===b.unit?'selected':''}>${u}</option>`).join('')}<option value="" ${b.unit?'':'selected'}>단위 없음</option><option value="*">직접 쓰기</option></select>`}</div></div>
 <label class="f c3">어디부터<input data-k="from" type="number" inputmode="numeric" min="1" max="9999" value="${b.from}"></label><label class="f c4">어디까지<input data-k="total" type="number" inputmode="numeric" min="0" max="9999" value="${b.total||''}" placeholder="${b.byDue?'꼭 적어 주세요':'정하지 않음'}"></label>`:''}
 ${days?`<div class="c5 wide dd" role="group" aria-label="공부하는 요일">${DAYS.map((d,j)=>`<button data-w="${j}" aria-pressed="${lastP(b).includes(j)}" style="${lastP(b).includes(j)?'background:'+DAYC[j]:''}">${d}</button>`).join('')}</div><label class="f c4">시작하는 날<input type="date" data-k="start" value="${b.start}"></label>`:`<label class="f c5">일주일에 몇 번<select data-k="times">${[1,2,3,4,5,6,7].map(n=>`<option value="${n}" ${n===b.times?'selected':''}>${n}번</option>`).join('')}</select></label><span class="c4 hide"></span>`}
 <button class="btn red c3" data-del aria-label="${esc(b.name||'이름 없는 교재')} 지우기">지우기</button><button class="btn sun c3" data-cb>다 적었어요</button><p class="calc">${esc(sayBook(b))}</p></div>`).join('')+`<datalist id="sj">${Object.keys(SUBJ).map(s=>`<option value="${s}">`).join('')}</datalist><button class="btn pri" data-addb>${S.books.length?'하나 더 적기':'수업·학습지 적기'}</button>`}
function bookChange(t,re){
 const box=t.closest('[data-b]'),b=S.books[+box.dataset.b],k=t.dataset.k,num={per:[0,999],from:[1,9999],total:[0,9999],times:[1,7]}[k];
 if(k==='start'&&!t.value){t.value=b.start;return}
 if(k==='mode'){b.mode=t.value==='weekly'?'weekly':'daily';b.byDue=t.value==='due';fitDue(b);keep();return re()}
 if(k==='per'){setPer(b,+t.value,monday(today()));t.value=b.per||'';keep();$('.calc',box).textContent=sayBook(b);return}
 if(num){b[k]=Math.max(num[0],Math.min(num[1],Math.round(+t.value)||0));t.value=b[k]||''}
 else if(k==='unit'){if(t.value==='*'){b.cu=1;b.unit=''}else b.unit=t.value.trim()}else b[k]=t.value.trim();
 if(b.total&&b.total<b.from){b.total=0;toast('"어디까지"는 "어디부터"보다 커야 해요.');keep();return re()}
 fitDue(b);keep();if(t.value==='*')re();else $('.calc',box).textContent=sayBook(b);
}
function bindBooks(root,re){
 $$('[data-w]',root).forEach(x=>x.onclick=()=>{const b=S.books[+x.closest('[data-b]').dataset.b],j=+x.dataset.w,s=new Set(lastP(b));s.has(j)?s.delete(j):s.add(j);b.times=s.size;newPat(b,[...s].sort(),monday(today()));fitDue(b);keep();re()});
 $$('[data-ob]',root).forEach(x=>x.onclick=()=>{openB=S.books[+x.dataset.ob].id;re()});$$('[data-cb]',root).forEach(x=>x.onclick=()=>{const b=S.books[+x.closest('[data-b]').dataset.b];if(!b.name){toast('이름을 먼저 적어 주세요.');return $('[data-k=name]',x.closest('[data-b]')).focus()}openB='';re()});
 $$('[data-del]',root).forEach(x=>x.onclick=async()=>{const i=+x.closest('[data-b]').dataset.b,b=S.books[i];if(!b.name||await ask(`"${b.name}"을(를) 지울까요? 지난 계획표에서도 사라져요.`,'지우기')){S.books.splice(i,1);keep();re()}});
 $('[data-addb]',root).onclick=()=>{const nb=newBook();S.books.push(nb);openB=nb.id;keep();re();const i=$$('[data-k=name]',root).pop();i.focus();i.scrollIntoView({block:'center'})};
}
const fixedForm=()=>S.fixed.map((f,i)=>`<div class="r7"><b style="color:${DAYC[i]}">${DAYS[i]}</b><input data-f="${i},0" maxlength="24" aria-label="${DAYS[i]} 수업" value="${esc(f[0])}" placeholder="예: 태권도"><input data-f="${i},1" maxlength="30" aria-label="${DAYS[i]} 시간" value="${esc(f[1])}" placeholder="예: 4시~5시"></div>`).join('');

/* 설정 */
const openSec=new Set(['book']);
function settings(){
  main.innerHTML=`<div class="set"><details class="card" data-sec="book" ${openSec.has('book')?'open':''}><summary><h2>교재와 숙제</h2></summary><p class="hint">하루 분량과 요일을 정하면 날짜마다 저절로 들어가요. 요일을 바꾸면 이번 주부터 적용돼요.</p>
 ${bookForms(true)}</details>
 <details class="card" data-sec="fix" ${openSec.has('fix')?'open':''}><summary><h2>매주 가는 수업과 일정</h2></summary><p class="hint">학원, 운동처럼 매주 반복되는 일이에요.</p>${fixedForm()}</details>
 <details class="card" data-sec="read" ${openSec.has('read')?'open':''}><summary><h2>${AG().read}</h2></summary><p class="hint">쉬는 날로 표시하면 표시할 자리 대신 "${AG().rest}"이 나와요.</p>${S.read.map((r,i)=>`<div class="r8"><b style="color:${DAYC[i]}">${DAYS[i]}</b><input data-r="${i}" maxlength="26" aria-label="${DAYS[i]} 책읽기" value="${esc(r[0])}"><label class="ck"><input type="checkbox" data-rr="${i}" ${r[1]?'checked':''}>쉬는 날</label></div>`).join('')}</details>
 <details class="card" data-sec="kid" ${openSec.has('kid')?'open':''}><summary><h2>우리 아이</h2></summary><div class="f"><b>나이별 모드</b><div><button class="btn" id="ag">${AG().label} · 바꾸기</button></div></div><label class="f">이름<input data-s="child" maxlength="10" value="${esc(S.child)}" placeholder="비워 두면 손으로 쓰는 줄이 인쇄돼요"></label><label class="f">함께 공부하는 사람<input data-s="cheerBy" maxlength="6" value="${esc(S.cheerBy)}"></label><label class="f">한 주 목표 개수<input data-s="goal" type="number" min="0" max="60" value="${S.goal||''}" placeholder="비워 두면 알맞게 정해져요"></label><label class="ck"><input type="checkbox" data-s="voice" ${S.voice?'checked':''}>효과음과 읽어 주는 목소리 켜기</label></details>
 <details class="card" data-sec="bk" ${openSec.has('bk')?'open':''}><summary><h2>백업</h2></summary><p class="hint">지금 보고 있는 계획표: <b>${esc(curName())}</b>. 입력한 내용은 이 기기의 브라우저에만 저장돼요. 다른 기기로 옮기거나 보관하려면 파일로 저장하세요.</p><div class="acts" style="margin-top:0"><button class="btn" id="bko">${kids.list.length>1?esc(curName())+' 것만 저장':'백업 파일 저장'}</button>${kids.list.length>1?'<button class="btn" id="bka">모든 아이 저장</button>':''}<button class="btn" id="bki">백업 파일 불러오기</button><input type="file" id="bkf" accept=".json,application/json" hidden><button class="btn red" id="rst">${kids.list.length>1?esc(curName())+' 내용 비우기':'모두 지우고 처음부터'}</button>${kids.list.length>1?`<button class="btn red" id="rmk">${esc(curName())} 지우기</button>`:''}</div></details><p class="hint">그림은 <a href="https://github.com/xikhar/pixelcore" target="_blank" rel="noopener">Pixelcore</a>(MIT)로 그렸어요.</p></div>`;
 $$('[data-sec]').forEach(d=>d.ontoggle=()=>{d.open?openSec.add(d.dataset.sec):openSec.delete(d.dataset.sec)});
 main.onchange=e=>{if(tab!=='set')return;const t=e.target,k=t.dataset;if(k.k)return bookChange(t,settings);
  if(k.f){const[i,j]=k.f.split(',');S.fixed[i][j]=t.value.trim()}else if(k.r)S.read[k.r][0]=t.value.trim();else if(k.rr)S.read[k.rr][1]=t.checked?1:0;else if(k.s)S[k.s]=k.s==='voice'?t.checked:k.s==='goal'?Math.max(0,Math.min(60,+t.value|0)):t.value.trim()||(k.s==='cheerBy'?(t.value='엄마'):'');else return;keep();toast('저장했어요')};
 bindBooks(main,()=>{const y=scrollY;settings();scrollTo(0,y)});
 $('#ag').onclick=()=>pickAge();
 const out=(o,n)=>Promise.resolve(give(new Blob([JSON.stringify(o)],{type:'application/json'}),n)).catch(()=>toast('백업 파일을 저장하지 못했어요.'));
 $('#bko').onclick=()=>out(S,`학습계획표_백업_${fileName(curName())}_${today()}.json`);$('#bki').onclick=()=>$('#bkf').click();
 const ba=$('#bka');if(ba)ba.onclick=()=>out({v:2,kids:kids.list.map(k=>stateOf(k.id))},`학습계획표_백업_모두_${today()}.json`);
 $('#bkf').onchange=async e=>{const el=e.target,f=el.files[0];if(!f)return;let o;try{o=JSON.parse(await f.text())}catch(x){}el.value='';const l=o&&o.v===2&&Array.isArray(o.kids)?o.kids.slice(0,MAXK):[o];if(!l.length||!l.every(valid))return toast('학습계획표 백업 파일이 아니에요.');bring(l.map(safe))};
 $('#rst').onclick=async()=>{if(await ask(`${curName()}의 교재, 스티커, 그림이 모두 지워지고 되돌릴 수 없어요. 비울까요?`,'비우기')){const o=sample();if(kids.list.length>1){o.child=S.child;o.age=S.age}setS(o);keep();go('week')}};
 const rm=$('#rmk');if(rm)rm.onclick=async()=>{const n=curName();if(await ask(`${n}의 계획표를 통째로 지울까요? 되돌릴 수 없어요. 다른 아이 것은 그대로 있어요.`,'지우기')){dropKid(kids.cur);go('week');toast(n+' 계획표를 지웠어요')}};
}
const fileName=t=>t.replace(/[\\/:*?"<>|]/g,'');
/* 백업 파일 안의 그림은 정해진 형식만 받는다 */
function safe(o){for(const m in o.weeks){const w=o.weeks[m];if(w&&w.draw&&!/^data:image\/png;base64,/.test(w.draw))delete w.draw}o.pics=(Array.isArray(o.pics)?o.pics:[]).filter(p=>p&&/^g\w+$/.test(p.id)&&/^data:image\/(jpeg|png);base64,/.test(p.url));return tidy(o)}
function bring(l){
 const one=l.length===1,room=MAXK-kids.list.length,ns=l.map((o,i)=>esc(o.child||(one?'이름 없음':`아이 ${i+1}`))).join(', '),full='저장 공간이 부족해서 불러오지 못했어요.';
 const fin=t=>{dlg.close();cur=sday=today();go('week');toast(t)};
 open_(`<h2>백업 불러오기</h2><p>파일에 든 계획표: <b>${ns}</b></p><div class="acts" style="flex-direction:column;align-items:stretch">${one?`<button class="btn pri" id="b1">${esc(curName())} 계획표를 이 내용으로 바꾸기</button>`:''}${l.length<=room?`<button class="btn ${one?'':'pri'}" id="b2">새 아이로 추가하기</button>`:''}<button class="btn" data-x>닫기</button></div>${l.length>room?`<p class="hint">아이는 ${MAXK}명까지예요. 추가하려면 안 쓰는 아이를 먼저 지워 주세요.</p>`:''}`);
 if($('#b1'))$('#b1').onclick=()=>{const old=S,o=l[0];o.child=o.child||S.child;if(!o.age&&S.age)o.age=S.age;setS(o);if(!save()&&canStore){setS(old);save();return toast(full)}fin('백업을 불러왔어요')};
 if($('#b2'))$('#b2').onclick=()=>{save();let n=0;for(const o of l){if(!addKid(o))break;n++}fin(n===l.length?'새 아이로 추가했어요':n?`저장 공간이 부족해서 ${n}명만 추가했어요.`:full)};
}
/* 요일이 바뀌어도 지난주 계획표는 그대로 둔다 */
function newPat(b,days,from){const f=b.pat.filter(p=>p.from<from);b.pat=f.length&&b.start<from?[...f,{from,days}]:[{from:'0000',days}]}

/* 손가락 그림 */
function pad(cv,src){
 const c=cv.getContext('2d');cv.width=720;cv.height=480;c.lineCap=c.lineJoin='round';const st={col:'#3d2b2b',w:12,dirty:false,un:[]};
 if(src){const i=new Image();i.onload=()=>{const k=Math.min(640/i.width,400/i.height,1.5);c.drawImage(i,(720-i.width*k)/2,(480-i.height*k)/2,i.width*k,i.height*k)};i.src=src;st.dirty=true}
 let on=null;const P=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*720,(e.clientY-r.top)/r.height*480]};
 cv.onpointerdown=e=>{if(on!==null)return;on=e.pointerId;cv.setPointerCapture(on);st.un.push(c.getImageData(0,0,720,480));if(st.un.length>12)st.un.shift();st.dirty=true;const[x,y]=P(e);c.strokeStyle=st.col;c.lineWidth=st.w;c.beginPath();c.moveTo(x,y);c.lineTo(x+.1,y);c.stroke();e.preventDefault()};
 cv.onpointermove=e=>{if(e.pointerId!==on)return;for(const q of(e.getCoalescedEvents?.()||[e])){const[x,y]=P(q);c.lineTo(x,y)}c.stroke()};cv.onpointerup=cv.onpointercancel=e=>{if(e.pointerId===on)on=null};
 st.undo=()=>{const i=st.un.pop();if(i)c.putImageData(i,0,0);if(!st.un.length&&!src)st.dirty=false};st.clear=()=>{c.clearRect(0,0,720,480);st.dirty=false;st.un=[]};st.url=()=>{if(!st.dirty)return'';const a=c.getImageData(0,0,720,480).data;let x0=720,y0=480,x1=-1,y1=-1;for(let y=0;y<480;y++)for(let x=0;x<720;x++)if(a[(y*720+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}if(x1<0)return'';x0=Math.max(0,x0-8);y0=Math.max(0,y0-8);const w=Math.min(720,x1+9)-x0,h=Math.min(480,y1+9)-y0,o=document.createElement('canvas');/* 그린 부분만 잘라 크게 넣는다 */o.width=w;o.height=h;o.getContext('2d').drawImage(cv,x0,y0,w,h,0,0,w,h);return o.toDataURL('image/png')};return st;
}
const PENS=['#3d2b2b','#e4564a','#ff9d3c','#ffcf3f','#57b06a','#4a92dd','#8a62cc','#ff8fb8'];
const padUI=()=>`<canvas class="pad" aria-label="그림 그리는 종이"></canvas><div class="cols2">${PENS.map((c,i)=>`<button class="sw" data-c="${c}" style="background:${c}" aria-label="${['검정','빨강','주황','노랑','초록','파랑','보라','분홍'][i]}" aria-pressed="${!i}"></button>`).join('')}<button class="btn" data-un>한 번 되돌리기</button><button class="btn" data-cl>다 지우기</button></div>`;
function bindPad(root,src){const p=pad($('.pad',root),src);$$('[data-c]',root).forEach(b=>b.onclick=()=>{p.col=b.dataset.c;$$('[data-c]',root).forEach(x=>x.setAttribute('aria-pressed',x===b))});$('[data-un]',root).onclick=p.undo;$('[data-cl]',root).onclick=p.clear;return p}
function drawDlg(m){open_(`<h2>내 그림 그리기</h2>${padUI()}<div class="acts"><button class="btn pri" id="ok">계획표에 붙이기</button><button class="btn" data-x>닫기</button></div><p class="hint">그린 그림은 이번 주 계획표와 스티커에 들어가요. 다 지우고 붙이면 원래 그림으로 돌아가요.</p>`);const p=bindPad(dlg,W(m,'draw'));$('#ok').onclick=async()=>{const u=p.url();setW(m,'draw',u);setW(m,'foot',u?'draw':'');if(u){await need([u]);S.sticker='mine'}else if(S.sticker==='mine')S.sticker='star';keep();dlg.close();render()}}

/* 아이와 함께 만들기 */
const READS={
 kid:[['한글책 읽기','📗'],['영어책 읽기','🅰️'],['영어책 + 한글책 읽기','📚'],['그림책 읽기','🎨'],['읽고 싶은 책 읽기','💛'],['푹 자고 충전하기','😴',1]],
 low:[['책 읽기 20분','📗'],['독서록 쓰기','📝'],['그림일기 쓰기','🖍️'],['영어책 읽기','🅰️'],['읽고 싶은 책 읽기','💛'],['독서 쉬기','😴',1]],
 high:[['책 읽기 20분','📗'],['책 읽기 30분','📚'],['독서록 쓰기','📝'],['역사책 읽기','🏯'],['과학책 읽기','🔬'],['영어책 읽기','🅰️'],['독서 쉬기','😴',1]]};
const GIFT_K=[['놀이터에서 실컷 놀기','🛝'],['맛있는 간식 먹기','🍓'],['같이 요리하기','🍳'],['보드게임 하기','🎲'],['영화 보기','🎬'],['도서관 나들이','📖'],['자전거 타기','🚲'],['물놀이 하기','🫧']];
const GIFT_H=[['친구와 놀기','🤝'],['게임 30분 더 하기','🎮'],['영화 보기','🎬'],['먹고 싶은 것 고르기','🍕'],['보드게임 하기','🎲'],['서점 가기','📚'],['운동하러 가기','⚽'],['30분 늦게 자기','🌙']];
const STEPS=[
 ['어떤 수업에 가나요?','요일마다 가는 수업과 시간을 적어요. 없으면 비워 두세요.'],['무슨 공부를 할까요?','수업이나 학습지 이름과 하루 분량을 적어요.'],
 ['누구와 함께 공부할까요?','마음에 드는 친구를 눌러 보세요.'],['나는 어떤 사람이 될까요?','멋진 다짐을 하나 골라 보세요.'],
 ['공부 카드를 요일에 놓아요','요일을 누르고, 카드를 누르면 쏙 들어가요. 넣은 카드를 누르면 다시 나와요.'],['밤에는 어떤 책을 읽을까요?','요일을 누르고, 읽을 책을 골라 보세요.'],
 ['약속 세 가지를 골라요','지킬 수 있는 약속을 세 개 눌러 보세요.'],['스티커를 다 모으면 무엇을 할까요?','제일 하고 싶은 것을 하나 골라 보세요.'],['계획표에 붙일 그림을 골라요','마음에 드는 그림을 눌러요. 직접 그려도 좋아요.'],['우리가 만든 계획표예요!','정말 멋져요. 이제 종이로 뽑아 볼까요?']];
/* 단계 문구: 초등 모드에서 달라지는 것만 */
const STEP_AGE={low:{4:['공부 카드를 요일에 나눠요','요일을 누르고 카드를 누르면 들어가요. 넣은 카드를 누르면 빠져요.'],5:['어떤 책을 읽을까요?','요일을 누르고, 읽을 책을 골라요.'],8:['계획표에 넣을 그림을 골라요','그림을 고르거나 직접 그려요.'],9:['내 계획표를 완성했어요!','이제 종이로 뽑아 볼까요?']},
 high:{1:['무슨 공부를 할까요?','문제집, 학습지, 숙제의 이름과 하루 분량을 적어요.'],2:['표지 그림을 골라요','계획표 맨 위에 들어갈 그림이에요.'],3:['이번 주 다짐을 골라요','제목에 들어갈 다짐이에요.'],4:['할 일을 요일에 나눠요','요일을 누르고 할 일을 누르면 들어가요. 수업이 많은 날은 가볍게 잡아요.'],5:['독서 계획을 세워요','요일을 누르고, 할 일을 골라요.'],6:['이번 주 목표 세 가지를 골라요','직접 써도 좋아요.'],7:['목표를 이루면 무엇을 할까요?','하나를 고르거나 직접 적어요.'],8:['계획표에 넣을 그림을 골라요','그림을 고르거나 직접 그려요.'],9:['이번 주 계획표를 완성했어요!','뽑아서 책상 앞에 붙여 두세요.']}};
function kid(start,back){
 const A=AG(),RD=READS[S.age]||READS.kid,GIFTS=A.check?GIFT_H:GIFT_K;
 const m=mon(),ds=week(m),K={step:start,theme:W(m,'theme'),like:W(m,'like'),sub:W(m,'sub'),motto:W(m,'motto'),promises:[...proms(m)],reward:W(m,'reward'),orig:'',draw:W(m,'draw')||'',pic:W(m,'pic'),foot:W(m,'foot')||footOf(W(m,'theme')),child:S.child,day:0,always:true,
  quota:{},plan:ds.map(d=>tasks(d).map(e=>e.b.id)),read:ds.map(d=>[...reading(d)]),off:ds.map(d=>!!(S.days[d]||{}).off),touched:false,rt:false};
 K.orig=JSON.stringify(K.plan);let p=null;
 /* 카드 수는 "일주일에 몇 번"을 따른다. 다 끝난 교재와 아직 시작 전인 교재는 뺀다. */
 const deal=()=>{K.quota={};for(const b of S.books){if(!b.name||b.start>ds[6])continue;const on=K.plan.flat().filter(x=>x===b.id).length;if(!on&&finished(b,m))continue;K.quota[b.id]=Math.max(b.times,on)}K.plan=K.plan.map(x=>x.filter(id=>K.quota[id]))};
 const spread=()=>{for(const id in K.quota)while(left(id)>0){const c=[0,1,2,3,4,5,6].filter(i=>!K.off[i]&&!K.plan[i].includes(id)&&K.plan[i].length<A.max&&ds[i]>=BK(id).start);if(!c.length)break;
  const mine=[0,1,2,3,4,5,6].filter(i=>K.plan[i].includes(id)),gap=i=>Math.min(7,...mine.map(j=>Math.abs(i-j)));c.sort((a,b)=>K.plan[a].length-K.plan[b].length||gap(b)-gap(a)||a-b);K.plan[c[0]].push(id)}};
 const BK=id=>S.books.find(b=>b.id===id),left=id=>K.quota[id]-K.plan.flat().filter(x=>x===id).length;
 const stopPen=async()=>{if(p&&p.url()&&!await ask('그리던 그림을 저장하지 않고 돌아갈까요?','돌아가기','계속 그리기'))return;K.pen=null;show()};
 openWiz();const quit=async()=>{if(K.pen)return stopPen();if(back)return back(false);if(K.step===9||await ask('만들던 계획표를 그만둘까요? 적어 둔 수업과 학습지는 남고, 아이가 고른 것은 저장되지 않아요.','그만두기','계속 만들기'))closeWiz()};
 wiz.onkeydown=e=>{if(e.key==='Escape')quit()};
 const cols=body=>`<div class="cols">${ds.map((d,i)=>`<div class="col ${K.day===i?'on':''}" data-day="${i}" style="background:${DAYB[i]}"><h3 style="color:${DAYC[i]}"><button aria-pressed="${K.day===i}" aria-label="${DAYS[i]}요일">${DAYS[i]}</button></h3><p>${esc(fixed(d)[0])}</p>${K.off[i]?'<p>쉬는 날</p>':body(i)}</div>`).join('')}</div>`;
 const pick=(on,x,inner,n)=>`<button class="pick" data-p="${esc(x)}" aria-pressed="${on}">${n?`<u>${n}</u>`:''}${inner}</button>`;
 const mine=(on,big)=>S.pics.map(g=>pick(on===g.id,g.id,`<img class="${big?'':'low'}" alt="" src="${g.url}">${esc(g.name)}`)).join('')+`<label class="pick add"><em>➕</em>우리 그림 넣기<input type="file" accept="image/*" multiple></label>`;
 function commit(){
  K.touched=JSON.stringify(K.plan)!==K.orig;setW(m,'made',1);
  if(!K.motto)K.motto=MOTTOS[0];for(const k of['theme','pic','like','sub','motto','promises','reward']){setW(m,k,K[k]);S[k]=K[k]}
  setW(m,'draw',K.draw);setW(m,'foot',K.foot);if(K.foot==='draw'&&K.draw)S.sticker='mine';else if(S.sticker==='mine')S.sticker='star';S.child=K.child;
  ds.forEach((d,i)=>{if(K.off[i])return;if(K.touched&&!K.always)setD(d,'t',K.plan[i]);if(K.rt){if(K.always){S.read[i]=K.read[i];setD(d,'r')}else setD(d,'r',K.read[i])}});
  if(K.touched&&K.always){for(const id in K.quota){newPat(BK(id),ds.map((_,i)=>i).filter(i=>K.plan[i].includes(id)||(K.off[i]&&patDays(BK(id),ds[i]).includes(i))),m)}ds.forEach(d=>setD(d,'t'))}
  /* 요일이 정해졌으니 끝낼 날짜에 맞춘 분량을 실제 횟수로 다시 맞춘다 */
  cache=null;const L=late().map(o=>o.b);for(const b of S.books)if(b.byDue&&(K.touched||L.includes(b)))fitDue(b);
  keep();
 }
 function show(first){
  const[h,sub]=K.pen?['내 친구를 그려요','다 그리면 이름도 지어 줄 수 있어요.']:(STEP_AGE[S.age]||{})[K.step]||STEPS[K.step],s=K.step;let b='';if(s===4)deal();
  if(s===0)b=`<div class="card">${fixedForm()}</div>`;
  if(s===1)b=`<div class="card">${bookForms(false)}</div>`;
  if(s===2)b=K.pen?padUI():`${[['위인',Object.keys(THEMES).filter(k=>THEMES[k].g||k==='yi'||k==='sejong')],['동물 친구',Object.keys(THEMES).filter(k=>!THEMES[k].g&&k!=='yi'&&k!=='sejong')]].map(([t,ks])=>`<h3 class="gh">${t}</h3><div class="grid who">${ks.map(k=>pick(!picOf(K.pic)&&K.theme===k,k,`<img alt="" src="${art('hero-'+k)}">${THEMES[k].pick||THEMES[k].hero}`)).join('')}</div>`).join('')}<h3 class="gh">내가 만든 친구</h3><div class="grid who">${pick(false,'draw','<em>🖍️</em>직접 그리기')}${mine(K.pic,1)}</div>${picOf(K.pic)?`<label class="f" style="max-width:420px;margin-top:18px">이 친구의 이름<input id="pn" maxlength="10" value="${esc(picOf(K.pic).name)}"></label>${picOf(K.pic).drawn?'<button class="btn" id="pe">이 그림 고치기</button> ':''}<button class="btn red" id="pd">이 그림 지우기</button>`:''}`;
  if(s===3)b=`<div class="motto"><span>나는</span><input id="lk" maxlength="12" aria-label="누구처럼" value="${esc(K.like)}" placeholder="${esc(picOf(K.pic)?.name||THEMES[K.theme].hero)}"><span>처럼</span><input id="mt" class="w" maxlength="16" aria-label="어떤 사람" value="${esc(K.motto.replace(/\s*사람$/,''))}" placeholder="끝까지 해내는"><span>사람!</span></div><p class="hint">빈칸에 직접 쓰거나, 아래에서 골라요. 첫 칸을 비우면 고른 친구 이름이 들어가요.</p><label class="f" style="margin:0 0 16px">${A.check?'작은 문장 (월간표 제목 아래에 나와요)':'제목 아래 작은 문장'}<input id="sb" maxlength="40" value="${esc(K.sub)}" placeholder="${esc(THEMES[K.theme].sub)}"></label><div class="grid">${MOTTOS.map((t,i)=>pick(K.motto===t,t,`<em>${['🚩','🙌','🌱','🤝','🔥','🎵'][i]}</em>${t}`)).join('')}</div><label class="f" style="max-width:420px;margin-top:18px">${A.each?'이름':'이름 (어른이 적어 주세요)'}<input id="nm" maxlength="10" value="${esc(K.child)}"></label>`;
  if(s===4){const ids=Object.keys(K.quota);b=cols(i=>K.plan[i].map((id,j)=>`<button class="chip" data-out="${i},${j}" style="background:${subjColor(BK(id).subj)}" aria-label="${esc(BK(id).name)} 빼기">${esc(BK(id).name)}</button>`).join(''))+
   (ids.length?`<div class="deck">${ids.map(id=>`<button class="chip" data-in="${esc(id)}" ${left(id)<1||K.off[K.day]||K.plan[K.day].includes(id)||K.plan[K.day].length>=A.max?'disabled':''} style="background:${subjColor(BK(id).subj)}">${esc(BK(id).name)}<b>${left(id)}</b></button>`).join('')}</div>`:'<p>이번 주에 넣을 교재가 없어요. "이전"을 눌러 학습지를 먼저 적어 주세요.</p>')+
   `<div class="acts"><button class="btn" data-auto>남은 카드 자동으로 놓기</button><button class="btn" data-empty>모두 빼고 다시 놓기</button></div>`}
  if(s===5)b=cols(i=>`<div class="chip" style="background:${DAYC[i]}">${esc(K.read[i][0])}</div>`)+`<div class="grid" style="margin-top:14px">${RD.map(([t,e])=>pick(K.read[K.day][0]===t,t,`<em>${e}</em>${t}`)).join('')}</div><div class="qty" style="max-width:460px;margin-top:14px"><input id="rd" maxlength="26" aria-label="책읽기 직접 쓰기" placeholder="${DAYS[K.day]}요일 책 직접 쓰기"><button class="btn" id="rdb">넣기</button></div>`;
  if(s===6)b=`<div class="grid">${A.ps.map(i=>{const[t,,e]=PROMISES[i],n=K.promises.indexOf(i)+1;return pick(!!n,i,`<em>${e}</em>${t}`,n)}).join('')}${K.promises.map((q,i)=>q.t?pick(true,'c'+i,`<em>✍️</em>${esc(q.t)}`,i+1):'').join('')}</div><div class="qty" style="max-width:460px;margin-top:14px"><input id="pq" maxlength="30" aria-label="${A.check?'목표':'약속'} 직접 쓰기" placeholder="${A.check?'목표':'약속'} 직접 쓰기"><button class="btn" id="pqb">넣기</button></div>`;
  if(s===7)b=`<div class="grid">${GIFTS.map(([t,e])=>pick(K.reward===t,t,`<em>${e}</em>${t}`)).join('')}</div><label class="f" style="max-width:420px;margin-top:18px">다른 선물 적기<input id="gf" maxlength="16" value="${esc(GIFTS.some(g=>g[0]===K.reward)?'':K.reward)}"></label>`;
  if(s===8)b=(K.foot==='draw'?padUI()+'<div style="text-align:center"><button class="btn" id="nodraw">그림 고르기로 돌아가기</button></div>':`<div class="grid">${pick(false,'draw','<em>🖍️</em>직접 그리기')}${Object.keys(THEMES).filter(k=>!THEMES[k].foot).map((k,i)=>pick(K.foot===k,k,`<img class="low" alt="" src="${art('foot-'+k)}">${['거북선','궁궐과 책','공룡알','로켓'][i]}`)).join('')}${mine(K.foot)}</div>`)+(back?'':`<label class="ck" style="justify-content:center"><input type="checkbox" id="alw" ${K.always?'checked':''}>고른 공부 요일과 책읽기를 앞으로 매주 똑같이 쓰기</label>`);
  if(back&&(s===4||s===5))b+=`<label class="ck" style="justify-content:center"><input type="checkbox" id="alw" ${K.always?'checked':''}>앞으로 매주 똑같이 쓰기</label>`;
  if(s===9)b=`<div class="sheet" style="max-width:min(900px,calc((100dvh - 250px)*1.414));margin:0 auto"></div>`;
  wiz.innerHTML=`<div class="wh"><img alt="" src="${picOf(K.pic)?.url||art('hero-'+K.theme)}"><div class="say" aria-live="polite"><h2>${h}</h2><p>${sub}</p></div><button class="btn" data-say>듣기</button><button class="btn sq" data-q aria-label="닫기">×</button></div><div class="wb">${b}</div>
  <div class="wf"><button class="btn" data-go="-1" ${!back&&(s===0||s===9)?'style="visibility:hidden"':''}>${K.pen?'그리기 취소':back?'그만두기':'이전'}</button>${back?'<div class="dots"></div>':`<div class="dots" aria-label="${s+1}번째, 모두 ${STEPS.length}개">${STEPS.map((_,i)=>`<i class="${i<=s?'on':''}"></i>`).join('')}</div>`}${s===9?`<button class="btn" data-fin="stick">${A.check?'체크하러 가기':'스티커 붙이러 가기'}</button><button class="btn pri" data-fin="dl">A4 내려받기</button>`:`<button class="btn sun" data-go="1">${K.pen?'다 그렸어요':back?'바꾸기':s===8?'완성!':'다음'}</button>`}</div>`;
  const all=(q,f)=>$$(q,wiz).forEach(e=>e.onclick=ev=>f(e,ev));const re=()=>{const t=$('.wb',wiz).scrollTop;show();$('.wb',wiz).scrollTop=t};
  if(first&&!A.check)speak(h+' '+sub);$('[data-say]',wiz).onclick=()=>speak(h+' '+sub,true);$('[data-q]',wiz).onclick=quit;
  all('[data-p]',e=>{const v=e.dataset.p;chime([700]);
   if(s===2&&v==='draw'){K.pen={id:''};return show()}
   if(s===2){if(THEMES[v]){if(K.foot===footOf(K.theme)||K.foot===K.theme)K.foot=footOf(v);K.theme=v;K.pic='';speak(THEMES[v].yell)}else{K.pic=v;speak(picOf(v).name)}}if(s===8)K.foot=v;if(s===3){K.motto=v;speak(v)}if(s===7){K.reward=v;speak(v)}
   if(s===5){if(K.off[K.day])return;K.read[K.day]=[v,RD.find(r=>r[0]===v)[2]||0];K.rt=true;speak(v);if(K.day<6)K.day++}
   if(s===6){const i=v[0]==='c'?+v.slice(1):K.promises.indexOf(+v);if(i>=0)K.promises.splice(i,1);else if(K.promises.length>=3)return toast('세 개까지 고를 수 있어요. 하나를 눌러서 빼 주세요.');else{K.promises.push(+v);speak(PROMISES[v][0])}}re()});
  all('.col',(e,ev)=>{if(ev.target.closest('[data-out]'))return;K.day=+e.dataset.day;speak(DAYS[K.day]+'요일');re()});
  all('[data-out]',e=>{const[i,j]=e.dataset.out.split(',');K.plan[i].splice(j,1);K.day=+i;K.touched=true;chime([440]);re()});
  all('[data-in]',e=>{const id=e.dataset.in;K.plan[K.day].push(id);K.touched=true;chime([700,900]);speak(BK(id).name);re()});
  all('[data-empty]',()=>{K.plan=K.plan.map(()=>[]);K.day=0;K.touched=true;re()});all('[data-auto]',()=>{spread();chime([700,900]);re()});
  const rd=$('#rdb',wiz);if(rd)rd.onclick=()=>{const v=$('#rd',wiz).value.trim();if(!v||K.off[K.day])return;K.read[K.day]=[v,0];K.rt=true;chime([700]);if(K.day<6)K.day++;re()};
  const pq=$('#pqb',wiz);if(pq)pq.onclick=()=>{const t=$('#pq',wiz).value.trim();if(!t)return;if(K.promises.length>=3)return toast('세 개까지 고를 수 있어요. 하나를 눌러서 빼 주세요.');K.promises.push({t,b:''});chime([700]);re()};
  if(s===1)bindBooks(wiz,re);
  const lk=$('#lk',wiz),mt=$('#mt',wiz);if(lk){lk.oninput=()=>K.like=lk.value.trim().replace(/\s*처럼$/,'');
   mt.oninput=()=>{const t=mt.value.trim().replace(/[!.\s]+$/,'').replace(/(^|\s+)사람$/,'');K.motto=t?t+' 사람':'';$$('.pick',wiz).forEach(x=>x.setAttribute('aria-pressed',x.dataset.p===K.motto))}}
  const sb=$('#sb',wiz);if(sb)sb.oninput=()=>K.sub=sb.value.trim();
  const nm=$('#nm',wiz);if(nm)nm.oninput=()=>K.child=nm.value.trim();const gf=$('#gf',wiz);if(gf)gf.oninput=()=>{K.reward=gf.value.trim();$$('.pick',wiz).forEach(x=>x.setAttribute('aria-pressed',false))};
  const up=$('.add input',wiz);if(up)up.onchange=async()=>{let g=null,bad='';for(const f of up.files){try{g=await addPic(f)}catch(e){bad=e.message==='full'?'저장 공간이 가득 찼어요. 안 쓰는 그림을 지워 주세요.':'열 수 없는 그림이에요. JPG나 PNG로 넣어 주세요.'}}if(g){if(s===2)K.pic=g.id;else K.foot=g.id}if(wiz.hidden)return;re();if(bad)toast(bad)};
  const pn=$('#pn',wiz);if(pn){pn.oninput=()=>{const g=picOf(K.pic);g.name=pn.value.trim()||'내 친구';keep()};$('#pd',wiz).onclick=async()=>{if(!await ask('이 그림을 지울까요? 이 그림을 쓴 계획표는 원래 그림으로 바뀌어요.','지우기'))return;S.pics=S.pics.filter(g=>g.id!==K.pic);if(K.foot===K.pic)K.foot=footOf(K.theme);K.pic='';keep();re()}}
  const nd=$('#nodraw',wiz);if(nd)nd.onclick=()=>{K.draw=p.url();K.foot=footOf(K.theme);re()};
  p=null;if(K.pen)p=bindPad(wiz,picOf(K.pen.id)?.url);else if(s===8&&K.foot==='draw')p=bindPad(wiz,K.draw);const pe=$('#pe',wiz);if(pe)pe.onclick=()=>{K.pen={id:K.pic};show()};const al=$('#alw',wiz);if(al)al.onchange=()=>K.always=al.checked;
  all('[data-go]',async e=>{const n=+e.dataset.go;
   if(K.pen){if(n<0)return stopPen();const u=p.url();if(!u)return toast('그림을 먼저 그려 주세요.');const g=await saveDrawn(u,K.pen.id);if(!g)return toast('저장 공간이 가득 찼어요. 안 쓰는 그림을 지워 주세요.');
    const isNew=!K.pen.id;K.pic=g.id;K.pen=null;chime([523,659,784]);show();if(isNew){const i=$('#pn',wiz);i.value='';i.placeholder='예: 번개맨';i.scrollIntoView({block:'center'});toast('친구 이름을 지어 주세요')}return}
   if(back&&n<0)return back(false);if(p){K.draw=p.url();if(K.draw)await need([K.draw]);else if(n>0)K.foot=footOf(K.theme)}
   if(n>0&&s===1){const e=S.books.findIndex(b=>!b.name);if(e>=0){if(S.books[e].subj||S.books.length===1){toast('이름을 적어 주세요. 필요 없으면 지우기를 눌러요.');$$('[data-k=name]',wiz)[e].focus();return}S.books=S.books.filter(b=>b.name);keep()}}
   if(n>0&&s===4){const l=Object.keys(K.quota).reduce((a,i)=>a+left(i),0);if(l&&!await ask(`아직 안 놓은 카드가 ${l}장 있어요. 이번 주에는 빼고 다음으로 갈까요?`,'빼고 갈래요','더 놓을래요'))return}
   if(back){/* 한 가지만 고치고 돌아간다. 새로 적은 공부가 있으면 요일까지 정한다 */
    if(s===1){deal();if(Object.keys(K.quota).some(i=>left(i)>0)){K.step=4;K.day=0;show(true);return toast('새 카드를 요일에 놓아 주세요.')}}
    commit();chime([523,784]);return back(true)}
   K.step+=n;K.day=0;if(K.step===9){commit();chime([523,659,784])}show(true);$('.wb',wiz).scrollTop=0});
  all('[data-fin]',e=>{const f=e.dataset.fin;tab=f==='stick'?'stick':'week';if(f==='stick')sday=ds.includes(today())?today():ds[0];closeWiz();if(f==='dl')download(false)});
  $('.wb',wiz).onchange=e=>{const k=e.target.dataset;if(k.k)bookChange(e.target,re);else if(k.f){const[i,j]=k.f.split(',');S.fixed[i][j]=e.target.value.trim();keep()}};
  if(s===9)page('week',m,2,true).then(r=>$('.sheet',wiz)?.append(r.canvas));
 }
 show(true);
}

load();kidBar();if(['week','month','stick','set'].includes(location.hash.slice(1)))tab=location.hash.slice(1);else if(!isNew())tab='stick';
const fonts=()=>Promise.all(['24px Jua','14px Pretendard','700 14px Pretendard'].map(f=>document.fonts.load(f,'가A1')));
Promise.race([fonts(),new Promise(r=>setTimeout(r,8000))]).catch(()=>{}).then(()=>{render();fonts().then(render).catch(()=>{});need(Object.values(S.weeks).map(w=>w.draw).filter(Boolean)).then(()=>tab==='stick'&&stick())});
