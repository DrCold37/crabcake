// Traces every letter and number with a wobbly finger, in both rounds.
// From the repository root: python3 -m http.server 8123 &  node docs/trace-sand-source/play.js phone:big side2:number wide:small
const {chromium}=require('playwright');
const V={wide:[1280,800],phone:[390,844],small:[375,620],side:[750,340],side2:[667,331],pad:[820,1180]};
(async()=>{const b=await chromium.launch();
await Promise.all(process.argv.slice(2).map(async a=>{const [v,set]=a.split(':'),[width,height]=V[v];
const c=await b.newContext({viewport:{width,height},serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>console.log(a,'ERR',e.message));p.on('response',r=>r.status()>=400&&console.log(a,r.status(),r.url()));
await p.addInitScript(()=>localStorage.setItem('ck_trace_progress',JSON.stringify({sound:false})));
await p.goto('http://localhost:8123/games/trace-sand.html');await p.waitForTimeout(500);
let ok=0;const keys=await p.evaluate(s=>Object.keys(Strokes[s]),set);
for(const ch of keys){const bad=await p.evaluate(async([set,ch])=>{const T=TraceSand,t=T.tray,w=ms=>new Promise(r=>setTimeout(r,ms)),box=document.getElementById('tray');T.G.wrote=[];T.write(set,ch);await w(360);
 const E=(k,x,y)=>box.dispatchEvent(new PointerEvent(k,{pointerId:5,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true,buttons:k=='pointerup'?0:1}));
 const m0=t.svg.getScreenCTM();E('pointerdown',2,2);E('pointerup',2,2);await w(30);
 if(!t.writing)return 'finger did not cut in';
 for(let round=0;round<2;round++){for(let g=0;t.writing&&t.at<t.strokes.length&&g<9;g++){const n=t.at,s=t.strokes[n],m=t.svg.getScreenCTM(),q=s.pts.map(z=>{const r=new DOMPoint(...z).matrixTransform(m);return[r.x,r.y]});
   E('pointerdown',...q[0]);for(let i=0;i<q.length;i+=4){E('pointermove',q[i][0]+6*Math.sin(i/7),q[i][1]+6*Math.cos(i/9));if(i%24==0)await w(8)}E('pointermove',...q.at(-1));const e=q.at(-1);E('pointerup',...e);if(t.at==n)return`round ${round} stroke ${n} stuck at ${s.i}/${s.pts.length}`}
  if(!round){for(let k=0;k<40&&!t.writing;k++)await w(50);if(T.G.round!=1)return 'no round 2'}}
 await w(500);return document.getElementById('next').hidden?'no next':''},[set,ch]);
 if(bad)console.log(a,ch,bad);else ok++;}
const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('ck_trace_progress')));
console.log(a,ok+'/'+keys.length,'saved',Object.keys(st.done[set]).length)}));await b.close()})()
