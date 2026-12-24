/* Plays all 30 Build-It Bay levels the way a child would, about four times faster.
   Serve the site first: python3 -m http.server 8124
   node docs/build-it-bay-source/play.js mouse    (or touch, or keys: a phone, or a sideways phone with a keyboard)
   Five tabs play at once and share one saved file, so now and then the final list misses one level. */
const {chromium}=require('playwright');const mode=process.argv[2];
const L=require('../../games/build-it-bay-levels.js'),E=require('../../games/build-it-bay-engine.js');
const V={mouse:{width:1280,height:800},touch:{width:390,height:844},keys:{width:844,height:390}}[mode];
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:V,hasTouch:mode==='touch',isMobile:mode==='touch',serviceWorkers:'block',reducedMotion:mode==='keys'?'reduce':'no-preference'});
await c.addInitScript(()=>{const st=window.setTimeout;window.setTimeout=(f,m,...a)=>st(f,(m||0)/4,...a);const now=performance.now.bind(performance);performance.now=()=>now()*4;const r=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>r(t=>f(t*4));if(!localStorage.crabcake_bb_sound_v1)localStorage.crabcake_bb_sound_v1='false'});
await c.route(/games\/build-it-bay\.js/,async r=>{const q=await r.fetch(),t=await q.text(),e=t.lastIndexOf('})();');await r.fulfill({response:q,body:t.slice(0,e)+'window.__in=s=>eval(s);'+t.slice(e)})});
const bad=[];let won=0;
await Promise.all(L.AREAS.map(async(area,ai)=>{const p=await c.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>bad.push(area.id+' ERR '+e.message));
const click=async s=>{const l=p.locator(s).first();mode==='touch'?await l.tap():mode==='keys'?await l.press('Enter'):await l.click()};
try{await p.goto('http://localhost:8124/games/build-it-bay.html');
await click(`.bb-area:nth-child(${ai+1})`);
for(let i=0;i<area.levels.length;i++){
 if(!i){await click('.bb-level:nth-child(1)')} 
 const top=area.levels[i],steps=top.steps||[top];
 for(let k=0;k<steps.length;k++){const l=steps[k];
  if(top.steps)await click('.bb-pick.is-'+l.type);
  await p.locator('.bb-go').waitFor();
  // check that nothing is cut off
  const cut=await p.evaluate(()=>{const o=[];document.querySelectorAll('.bb-panel button,.bb-panel h2,.bb-bars').forEach(n=>{const r=n.getBoundingClientRect();if(r.right>innerWidth+1||r.left<-1||r.bottom>innerHeight+1||r.top<0)o.push((n.textContent||n.ariaLabel).slice(0,20)+' '+Math.round(r.bottom)+'/'+innerHeight)});if(document.documentElement.scrollWidth>innerWidth)o.push('sideways');const s=document.querySelector('.bb-scene').getBoundingClientRect();if(s.height<120)o.push('scene '+s.height);return o});
  if(cut.length)bad.push(`${area.id} ${i+1}.${k}: ${cut.join(' | ')}`);
  if(l.type==='bridge'){const sol=L.solution(l);
   if(mode==='keys'){await p.locator('canvas').focus();
     await p.keyboard.press('ArrowRight');
     const goto=async t=>{for(let n=0;n<40;n++){const cur=await p.evaluate(()=>__in('G.cursor'));if(cur[0]===t[0]&&cur[1]===t[1])return;const dx=t[0]-cur[0],dy=t[1]-cur[1];const key=dx&&(n%2===0||!dy)?(dx>0?'ArrowRight':'ArrowLeft'):(dy>0?'ArrowDown':dy<0?'ArrowUp':'ArrowRight');await p.keyboard.press(key)}bad.push(area.id+(i+1)+' cannot reach '+t)};
     for(const q of sol){await goto(q.a);await p.keyboard.press('Enter');await goto(q.b);await p.keyboard.press('Enter')}
   }else for(const [n,q] of sol.entries()){const [A,B]=await p.evaluate(q=>[__in('G.scene.px')(...q.a),__in('G.scene.px')(...q.b)],q);
     if(mode==='touch'){await p.touchscreen.tap(A.x,A.y);await p.touchscreen.tap(B.x,B.y)}
     else if(n%2){await p.mouse.click(A.x,A.y);await p.mouse.click(B.x,B.y)}
     else{await p.mouse.move(A.x,A.y);await p.mouse.down();await p.mouse.move((A.x+B.x)/2,(A.y+B.y)/2);await p.mouse.move(B.x,B.y);await p.mouse.up()}}
   const got=await p.evaluate(()=>__in('G.pieces.length'));if(got!==sol.length)bad.push(`${area.id} ${i+1}: built ${got} of ${sol.length}`);
  }else{const cs=E.choices(l),run=x=>E.RUN[l.type](l,x),best=E.best(l),good=cs.find(x=>run(x).ok&&run(x).cost===best);
   for(const [key,want] of Object.entries(good)){for(let n=0;n<9;n++){const cur=await p.evaluate(()=>__in('G.set'));if(cur[key]===want||want===''||want===undefined)break;
     if(key==='len')await click(`button[aria-label="Ramp of ${want}"]`);else if(key==='ground')await click(`.bb-chip:text-is("${E.GROUND[want].name}")`);else if(key==='sack')await click(`button[aria-label="Sandbag of ${want}"]`);
     else{const up=want>cur[key];const nm={at:up?'Move the sandbag right':'Move the sandbag left',pivot:'Move the wedge '+(up?'right':'left'),bags:(up?'More':'Fewer')+' sandbags',wheels:(up?'More':'Fewer')+' wheels',pals:(up?'More':'Fewer')+' friends'}[key];await click(`button[aria-label="${nm}"]`)}}}
  }
  await click('.bb-go');
  if(k<steps.length-1)await click('.bb-btns .cc-btn');
 }
 await p.locator('.bb-done').waitFor();
 const st=await p.locator('.bb-big-stars .on').count();if(st!==3)bad.push(`${area.id} ${i+1}: ${st} stars`);won++;
 await p.waitForTimeout(100);
 const cut=await p.evaluate(()=>[...document.querySelectorAll('.bb-done button,.bb-done h2,.bb-fact')].filter(n=>{const r=n.getBoundingClientRect();return r.bottom>innerHeight+1||r.top<0||r.right>innerWidth+1}).map(n=>n.textContent.slice(0,20)));if(cut.length)bad.push(`${area.id} ${i+1} end: ${cut}`);
 await click('.bb-done .cc-btn');
}}catch(e){bad.push(area.id+' STOP '+e.message.split('\n').slice(0,3).join(' '));}
}));
const p=await c.newPage();await p.goto('http://localhost:8124/games/build-it-bay.html');
console.log(mode,'won',won,'of 30',JSON.stringify(await p.evaluate(()=>({b:Object.keys(JSON.parse(localStorage.crabcake_badges_v1||'{}')),pl:localStorage.crabcake_plays_v1,pr:localStorage.crabcake_bb_progress_v1,keys:Object.keys(localStorage),missing:window.Crab&&Crab.missing&&Crab.missing.length}))));
bad.forEach(x=>console.log('  ',x));await b.close()})()
