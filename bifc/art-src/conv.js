// SVG 그림을 48칸 도트로 바꾼다: node conv.js <art-src.js> <out.json>
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const src=fs.readFileSync(process.argv[2],'utf8');const b=await chromium.launch();const p=await b.newPage();
await p.setContent('<body></body>');
const out=await p.evaluate(async src=>{
 const o=new Function(src+';return {CHARS,DECOS,PLACES,MI,chest}')();const list={};
 for(const k in o.CHARS)list['c_'+k]=o.CHARS[k].d;for(const k in o.DECOS)list['d_'+k]=o.DECOS[k].d;for(const k in o.PLACES)list['p_'+k]=o.PLACES[k].d;for(const k in o.MI)list['m_'+k]=o.MI[k];list.x_shut=o.chest();list.x_open=o.chest(1);
 const N=48,Q=16,res={};
 for(const k in list){const d=list[k].replace(/<text /g,'<text font-family="sans-serif" font-weight="bold" ');
  const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${N*Q}" height="${N*Q}">${d}</svg>`);await im.decode();
  const c=document.createElement('canvas');c.width=c.height=N*Q;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const a=x.getImageData(0,0,N*Q,N*Q).data;
  const pal=[...new Set((d.match(/#[0-9a-f]{6}\b|#fff\b/gi)||[]).map(h=>h.length==4?'#ffffff':h.toLowerCase()))].map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
  const ink=pal.findIndex(v=>v.join()=='22,50,79');const e=document.createElement('canvas');e.width=e.height=N;const y=e.getContext('2d'),m=y.createImageData(N,N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const n=new Array(pal.length).fill(0);let solid=0;
   for(let v=0;v<Q;v++)for(let u=0;u<Q;u++){const q=((j*Q+v)*N*Q+i*Q+u)*4;if(a[q+3]<128)continue;solid++;let best=0,bd=1e9;pal.forEach((w,t)=>{const z=(w[0]-a[q])**2+(w[1]-a[q+1])**2+(w[2]-a[q+2])**2;if(z<bd){bd=z;best=t}});n[best]++}
   if(solid<Q*Q*.45)continue;let t;if(ink>=0&&n[ink]>solid*.45)t=ink;else{const h=n.map((v,i)=>i==ink?-1:v);t=h.indexOf(Math.max(...h));if(h[t]<=0)t=ink}
   const q=(j*N+i)*4;m.data.set([...pal[t],255],q)}
  y.putImageData(m,0,0);res[k]=e.toDataURL('image/png')}
 return res},src);
fs.writeFileSync(process.argv[3],JSON.stringify(out,null,0));
await p.setViewportSize({width:1200,height:880});await p.setContent('<body style="background:#9ddf70">'+Object.entries(out).map(([k,u])=>`<img src="${u}" width=144 style="image-rendering:pixelated">`).join(''));await p.screenshot({path:'sp.png'});await b.close()})()
