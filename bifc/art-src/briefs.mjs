import fs from 'fs';
const isle=(k=1,dy=0)=>{const raw=[[150,90],[300,48],[440,68],[560,70],[665,90],[722,170],[732,300],[712,400],[745,500],[738,620],[716,740],[682,860],[610,925],[480,935],[340,930],[190,935],[90,890],[60,790],[74,650],[76,520],[56,400],[50,270],[80,150]];
 // smooth
 const out=[];const n=raw.length;for(let i=0;i<n;i++){const[a,b,c,d]=[-1,0,1,2].map(j=>raw[(i+j+n)%n]);for(let t=0;t<1;t+=.25){const f=m=>.5*((2*b[m])+(-a[m]+c[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(-a[m]+3*b[m]-3*c[m]+d[m])*t*t*t);out.push([((f(0)-400)*k+400)/800,((f(1)-500)*k+500+dy)/1000])}}return out};
const light={key:{azimuth:125,elevation:52,behind:false,color:'#fff2d2',intensity:1.15},fill:{near:.66,far:.66},haze:{color:'#bfe9f2',from:.02,to:.2},lamps:[],mirrors:[]};
const H=(o)=>o.map(([x,y])=>[x/1200,y/560]);const box=(x,y,w,h)=>[x/1200,y/560,w/1200,h/560];
const B={
hero:{size:[300,140],planes:['play','town','hills','range'],backdrop:true,shapes:[
 {id:'sea',plane:'play',box:box(0,400,1200,160),tone:'#1fa8c2',form:{kind:'plane',pitch:70},pattern:'none',cast:'none'},
 {id:'sand',plane:'play',outline:H([[165,470],[230,410],[330,372],[480,350],[700,345],[860,372],[960,410],[1030,470],[990,508],[860,530],[600,536],[330,530],[210,510]]),tone:'#f2cf86',form:{kind:'plane',pitch:60},pattern:'marks',cast:'none',edge:{kind:'wobble',amp:.012,cell:.08}},
 {id:'grass',plane:'play',outline:H([[250,404],[330,362],[480,338],[700,334],[850,360],[940,404],[800,432],[600,426],[400,436]]),tone:'#86c65c',form:{kind:'plane',pitch:60},pattern:'marks',cast:'none',edge:{kind:'scallop',amp:.014,cell:.05}},
 {id:'block1',plane:'town',box:box(484,250,90,124),tone:'#a9c9d6',form:'flat',pattern:{kind:'panels',cell:.045},cast:'none'},
 {id:'tower',plane:'town',outline:H([[562,374],[562,118],[612,88],[612,374]]),tone:'#4f9fc8',form:{kind:'plane',yaw:-28},pattern:{kind:'panels',cell:.036},gloss:.5,cast:'none',hero:true},
 {id:'towerR',plane:'town',outline:H([[612,374],[612,88],[650,122],[650,374]]),tone:'#4f9fc8',form:{kind:'plane',yaw:48},pattern:{kind:'panels',cell:.036},gloss:.5,cast:'none'},
 {id:'block2',plane:'town',box:box(646,276,78,98),tone:'#d8dfe0',form:'flat',pattern:{kind:'panels',cell:.06},cast:'none'},
 {id:'hillL',plane:'hills',outline:H([[0,300],[90,262],[190,250],[300,278],[420,312],[560,330],[560,402],[0,402]]),tone:'#5aa68a',form:'relief',pattern:'marks',cast:'none',edge:{kind:'scallop',amp:.014,cell:.05}},
 {id:'hillR',plane:'hills',outline:H([[640,330],[780,296],[900,246],[1010,236],[1110,262],[1200,250],[1200,402],[640,402]]),tone:'#5aa68a',form:'relief',pattern:'marks',cast:'none',edge:{kind:'scallop',amp:.014,cell:.05}},
 {id:'far',plane:'range',outline:H([[0,250],[140,200],[240,226],[380,178],[520,232],[700,214],[820,180],[960,210],[1080,176],[1200,214],[1200,400],[0,400]]),tone:'#86c3cf',form:'relief',pattern:'none',cast:'none'},
 {id:'sky',plane:'sky',box:[0,0,1,.4],tone:'#62bfe6',form:'flat',pattern:'none'},{id:'skylow',plane:'sky',box:[0,.4,1,.35],tone:'#c4ecf2',form:'flat',pattern:'none'}],light},
sea:{size:[200,250],planes:['play'],backdrop:false,shapes:[
 {id:'w',plane:'play',box:[0,0,1,1],tone:'#1fa8c2',form:'flat',pattern:'none',cast:'none'},
 {id:'shoal',plane:'play',outline:isle(1.07,8),tone:'#5fd0d4',form:'flat',pattern:'none',cast:'none',edge:{kind:'wobble',amp:.012,cell:.08}},
 {id:'s',plane:'play',outline:isle(1),tone:'#f2cf86',form:'flat',pattern:'marks',cast:'none',edge:{kind:'wobble',amp:.01,cell:.06}},
 {id:'g',plane:'play',outline:isle(.84),tone:'#8fcd66',form:'flat',pattern:'marks',cast:'none',edge:{kind:'scallop',amp:.014,cell:.05}}],light},
};

const M=(o)=>o.map(([x,y])=>[x/800,y/1000]),mb=(x,y,w,h)=>[x/800,y/1000,w/800,h/1000];
Object.assign(B,{
town:{size:[200,250],planes:['play','city'],backdrop:true,shapes:[
 {id:'lawn',plane:'play',outline:M([[0,800],[140,772],[300,790],[460,806],[620,790],[800,768],[800,1000],[0,1000]]),tone:'#8fcd66',form:'flat',pattern:'marks',cast:'none',edge:{kind:'scallop',amp:.014,cell:.05}},
 {id:'ground',plane:'play',outline:M([[0,232],[160,204],[300,214],[460,236],[640,222],[800,206],[800,830],[0,830]]),tone:'#f0d49a',form:'flat',pattern:'marks',cast:'none'},
 ...Array.from({length:9},(_,i)=>({id:'b'+i,plane:'city',box:mb(i*92-16,60+(i*53)%96,78,210),tone:['#8fb9cc','#d9c7b0','#a9c9d6','#c9a79a'][i%4],form:'flat',pattern:{kind:'panels',cell:.045},cast:'none'})),
 {id:'sky',plane:'sky',box:[0,0,1,.3],tone:'#7cccec',form:'flat',pattern:'none'}],light},
space:{size:[200,250],planes:['play','deep'],backdrop:true,shapes:[
 {id:'moon',plane:'play',kind:'ellipse',box:mb(540,-40,300,300),tone:'#8d97c9',form:{kind:'round',of:'sphere'},pattern:{kind:'grain',cell:.05},cast:'none'},
 {id:'pink',plane:'play',kind:'ellipse',box:mb(10,670,180,180),tone:'#e884a8',form:{kind:'round',of:'sphere'},pattern:{kind:'streaks',cell:.03},cast:'none'},
 {id:'teal',plane:'play',kind:'ellipse',box:mb(400,870,260,260),tone:'#3fb3b8',form:{kind:'round',of:'sphere'},pattern:{kind:'grain',cell:.05},cast:'none'},
 {id:'sky',plane:'sky',box:[0,0,1,1],tone:'#2c3a8a',form:'flat',pattern:'none'}],light:{...light,haze:{color:'#3b3f96',from:0,to:.05}}},
candy:{size:[200,250],planes:['play'],backdrop:false,shapes:[
 {id:'pink',plane:'play',box:[0,0,1,1],tone:'#ffc0da',form:'flat',pattern:'none',cast:'none'},
 {id:'mint',plane:'play',outline:M([[0,870],[70,850],[140,866],[210,886],[280,866],[350,850],[420,868],[490,886],[560,866],[630,850],[700,868],[800,880],[800,1000],[0,1000]]),tone:'#a4ead0',form:'relief',pattern:'marks',cast:'none'},
 {id:'icing',plane:'play',outline:M([[0,0],[800,0],[800,130],...Array.from({length:49},(_,i)=>[800-i*800/48,96+50*Math.abs(Math.sin(i/48*Math.PI*6))+ (i%8<4?6:0)])]),tone:'#ffffff',form:'relief',pattern:'none',cast:'none'}],light:{...light,key:{...light.key,color:'#ffffff',intensity:1.5},fill:{near:.72,far:.72}}}});
for(const k in B)fs.writeFileSync(k+'.brief.json',JSON.stringify({scene:[1,1],motion:[],regions:[],...B[k]},null,1));
