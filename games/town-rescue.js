/* Town Rescue: an emergency comes in, the child finds the helper in town who can fix it.
   Content lives in /data/town-rescue.json. Look lives in /css/clay.css and /css/town-rescue.css. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const DATA_URL='/data/town-rescue.json?v=1';
const TOWN='/assets/clay/town/',SCENE='/assets/clay/rescue/',VOICE='/assets/town-rescue/voice/',CRAB='/assets/crab-mascot/audio/',SFX='/assets/town-rescue/sfx/';
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Street order, left to right. h: building height, x: where the helper stands, vh: vehicle height (all shares of the town). */
const LOTS=[
  {k:'busdriver',b:'bus-stop',v:'bus',h:.5,x:62,vh:.23},
  {k:'firefighter',b:'fire-station',v:'firetruck',h:.72,x:80,vh:.23},
  {k:'police',b:'police-station',v:'policecar',h:.68,x:78,vh:.17},
  {k:'doctor',b:'hospital',v:'ambulance',h:.78,x:78,vh:.2},
  {k:'mailcarrier',b:'post-office',v:'mailvan',h:.66,x:74,vh:.19},
  {k:'librarian',b:'library',v:'libraryvan',h:.72,x:78,vh:.2},
  {k:'farmer',b:'farmers-market',v:'tractor',h:.58,x:50,vh:.21},
  {k:'chef',b:'pizza-shop',v:'foodtruck',h:.68,x:76,vh:.22},
  {k:'teacher',b:'school',v:'teachercar',h:.74,x:76,vh:.16},
  {k:'vet',b:'vet-clinic',v:'animalvan',h:.7,x:78,vh:.2},
  {k:'mechanic',b:'auto-shop',v:'towtruck',h:.62,x:72,vh:.2},
  {k:'construction',b:'construction-site',v:'dumptruck',h:.78,x:40,vh:.22}
];
const DECO=['tree','lamp','bush','tree-2','hydrant','tree','bench','lamp','tree-2','mailbox','bush'];
const DECO_H={tree:.46,'tree-2':.5,lamp:.44,bush:.17,hydrant:.15,bench:.17,mailbox:.19};
const LEVELS=[
  {g:'sk',label:'Warm up',sub:'SK'},
  {g:'grade_1',label:'Grade 1',sub:'One helper'},
  {g:'grade_2',label:'Grade 2',sub:'Teamwork'}
];
const SVG={
  heart:'<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="m12 2 3 6.600 7 .8-5.200 4.800L18.300 21 12 17.500 5.700 21l1.500-6.800L2 9.400l7-.8z"/></svg>',
  tick:'<svg viewBox="0 0 24 24"><path d="m5 13 4.500 4.500L19 7.500"/></svg>'
};
const PRAISE=['Great job!','You got it!','Awesome!','That\u2019s right!','Way to go!','Super!'];

/* ── Saved progress and badges: same keys and ids as every Crabcake game ── */
const PROGRESS_KEY='ck_rescue_progress',BADGE_KEY='crabcake_badges_v1',PLAYS_KEY='crabcake_plays_v1',BAND='band_2';
const WINDOW=10,NEEDED=9,BAND_WINDOW=20,BAND_NEEDED=19;
const BADGES={
  tr_g_sk:{em:'\u{1F33F}',name:'SK Rescuer'},tr_g_gr1:{em:'\u{1F4D7}',name:'Grade 1 Rescuer'},tr_g_gr2:{em:'\u{1F4D8}',name:'Grade 2 Rescuer'},
  tr_band_2:{em:'\u{1F948}',name:'Rescue Hero'},tr_first:{em:'\u{1F6A8}',name:'First Responder'},tr_perfect:{em:'\u{1F4AF}',name:'Perfect Rescue'}
};
const GRADE_BADGE={sk:'tr_g_sk',grade_1:'tr_g_gr1',grade_2:'tr_g_gr2'};
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(e){return{}}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function progress(){
  const p=read(PROGRESS_KEY)[BAND]||{};
  return {current_grade:p.current_grade||'sk',mastered_grades:p.mastered_grades||[],band_mastered:!!p.band_mastered,answer_history:p.answer_history||[],band_answer_history:p.band_answer_history||[]};
}
function saveProgress(p){const all=read(PROGRESS_KEY);all[BAND]=p;write(PROGRESS_KEY,all)}
function award(id){
  const d=read(BADGE_KEY);if(d[id])return;
  d[id]={earned:true,date:new Date().toLocaleDateString()};write(BADGE_KEY,d);
  S.badges.push(id);toast(id);
}
function countPlay(){const p=read(PLAYS_KEY);p.rescue=(p.rescue||0)+1;p._total=(p._total||0)+1;write(PLAYS_KEY,p)}
/* A right first try counts. Nine of the last ten masters a grade; nineteen of twenty in Grade 2 masters the band. */
function record(ok){
  const p=progress();
  p.answer_history=[...p.answer_history,ok].slice(-WINDOW);
  if(S.grade==='grade_2'&&!p.band_mastered)p.band_answer_history=[...p.band_answer_history,ok].slice(-BAND_WINDOW);
  if(p.answer_history.length===WINDOW&&p.answer_history.filter(Boolean).length>=NEEDED){
    if(!p.mastered_grades.includes(S.grade))p.mastered_grades.push(S.grade);
    p.answer_history=[];S.mastered=true;award(GRADE_BADGE[S.grade]);
  }
  if(p.band_answer_history.length===BAND_WINDOW&&p.band_answer_history.filter(Boolean).length>=BAND_NEEDED){
    p.band_mastered=true;p.band_answer_history=[];award('tr_band_2');
  }
  saveProgress(p);
}

/* ── State ── */
let DATA=null;
const S={grade:'sk',list:[],i:0,step:0,tries:0,clean:true,open:false,hearts:3,first:0,steps:0,album:[],badges:[],mastered:false,run:0};
const lots={};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];

/* ── Sound ── */
let muted=false,voice=null,voiceDone=null,lastSaid=null,sayId=0;
const sfxCache={};
function sfx(name,vol=.6){
  if(muted)return;
  const a=(sfxCache[name]=sfxCache[name]||new Audio(SFX+name+'.mp3')).cloneNode();a.volume=vol;a.play().catch(()=>{});
}
const music=new Audio(SFX+'music.mp3');music.loop=true;music.volume=.16;
function hush(){
  sayId++;if(voice){voice.pause();voice=null}
  try{speechSynthesis.cancel()}catch(e){}
  crabTalk(false);if(voiceDone){const d=voiceDone;voiceDone=null;d()}
}
/* Plays each part in turn: a recorded crab line, or the device's own voice when there is no recording. Resolves when finished. */
async function speak(parts){
  hush();lastSaid=parts;if(muted)return;
  const id=sayId;crabTalk(true);
  for(const p of parts){if(id!==sayId)return;await playLine(p)}
  if(id===sayId)crabTalk(false);
}
function playLine({file,text}){
  return new Promise(done=>{
    voiceDone=done;
    const end=()=>{if(voiceDone===done)voiceDone=null;done()};
    const a=voice=new Audio(file);let fell=false;
    const fall=()=>{if(fell||voice!==a)return;fell=true;device(text,end)};
    a.onended=end;a.onerror=fall;a.play().catch(e=>{if(e.name!=='AbortError')fall()});
  });
}
function device(text,end){
  try{
    const u=new SpeechSynthesisUtterance(text);u.rate=.98;u.pitch=1.3;
    const v=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('en'));
    u.voice=v.find(x=>/samantha|karen|female|natural/i.test(x.name))||v[0]||null;
    u.onend=u.onerror=end;speechSynthesis.speak(u);
    setTimeout(end,1500+text.length*110); /* some browsers never report the end */
  }catch(e){end()}
}
function crabTalk(on){$('crab').classList.toggle('is-talk',on)}
function crabFeel(c){const el=$('crab');el.classList.remove('is-happy','is-sad');void el.offsetWidth;el.classList.add(c)}
const isSK=()=>S.grade==='sk';
const skNo=()=>S.list[S.i].id.slice(-2);
const line={
  ask(){const c=S.list[S.i];
    if(isSK())return[{file:CRAB+'crab-q-sk-'+skNo()+'.mp3',text:c.text}];
    const out=[],st=c.steps[S.step];
    if(S.step===0)out.push({file:VOICE+c.id+'.mp3',text:c.text});
    if(st.prompt)out.push({file:VOICE+c.id+'-'+(S.step+1)+'.mp3',text:st.prompt});
    return out},
  hint(){const c=S.list[S.i],t=c.steps[S.step].target;
    return c.hint?[{file:CRAB+'crab-hint-sk-'+skNo()+'.mp3',text:c.hint}]:[{file:VOICE+'hint-'+t+'.mp3',text:DATA.helpers[t].hint}]},
  reveal(t){return[{file:CRAB+'crab-reveal-'+t+'.mp3',text:'Let me help you with this one! It\u2019s the '+DATA.helpers[t].place+'!'}]},
  praise(){const n=Math.floor(Math.random()*PRAISE.length);return{file:CRAB+'crab-praise-'+(n+1)+'.mp3',text:PRAISE[n]}},
  done(){const c=S.list[S.i];return{file:VOICE+c.id+'-done.mp3',text:c.done}}
};

/* ── The child's own avatar: beside the card on wide screens, on the end screen everywhere ── */
let kid=null,endKid=null;
const roomForKid=matchMedia('(min-width: 1080px) and (min-height: 560px)');
function mountKid(id,opt){try{return CrabcakeAvatar.mount($(id),opt)}catch(e){return null}}
function kidDo(move,secs){if(kid)kid.play(move,secs)}
function showKid(){if(!kid&&roomForKid.matches)kid=mountKid('kid',{pet:false})}

/* ── Building the town ── */
function img(cls,src){const i=new Image();i.className=cls;i.src=src;i.alt='';i.decoding='async';i.draggable=false;i.onerror=()=>{i.style.visibility='hidden'};return i}
function buildTown(){
  const street=$('street');street.textContent='';
  const ground=document.createElement('div');ground.className='tr-ground';street.append(ground);
  LOTS.forEach((L,n)=>{
    const h=DATA.helpers[L.k],el=document.createElement('button');
    el.className='tr-lot';el.style.setProperty('--h',L.h);el.style.setProperty('--x',L.x+'%');
    el.setAttribute('aria-label',h.place+', '+h.name);
    const who=document.createElement('span');who.className='tr-who';
    who.style.animationDelay=-n*.37+'s';who.append(img('',TOWN+'helpers/'+L.k+'.webp'),document.createElement('i'));
    const name=document.createElement('span');name.className='tr-name';name.textContent=h.place;
    el.append(img('bld',TOWN+'buildings/'+L.b+'.webp'),who,name);
    el.addEventListener('click',()=>{if(!dragged)tap(L.k)});
    street.append(el);lots[L.k]={...L,el,who};
    if(DECO[n]&&n<LOTS.length-1){const d=img('tr-deco',TOWN+'props/'+DECO[n]+'.webp');d.style.setProperty('--h',DECO_H[DECO[n]]);street.append(d)}
  });
}
/* Swap a helper's still picture for a moving one (a sheet of frames), then back again. */
const film={};
async function act(k,move){
  const l=lots[k],m=DATA.helpers[k][move];if(!l||!m||calm)return;
  const src=TOWN+'helpers/'+k+'-'+move+'.webp',id=l.act=(l.act||0)+1;
  if(!film[src]){const i=new Image();i.src=src;film[src]=i.decode()}
  try{await film[src]}catch(e){delete film[src];return}
  if(id!==l.act)return;
  const [cols,frames,ar,high=101,low=0,mid=-50]=m,rows=Math.ceil(frames/cols),reel=l.who.querySelector('i');
  reel.style.cssText='background-image:url('+src+');background-size:'+cols*100+'% '+rows*100+'%;aspect-ratio:'+ar+';height:'+high+'%;bottom:'+low+'%;translate:'+mid+'% 0';
  l.who.classList.add('is-film');
  for(let f=0;f<frames;f++){
    reel.style.backgroundPosition=(f%cols)*100/(cols-1)+'% '+Math.floor(f/cols)*100/(rows-1)+'%';
    await wait(88);if(id!==l.act)return;
  }
  l.who.classList.remove('is-film');
}

/* ── Moving around ── */
const town=$('town');
let dragged=false,drag=null;
town.addEventListener('pointerdown',e=>{dragged=false;if(e.pointerType==='mouse'&&e.button===0)drag={x:e.clientX,s:town.scrollLeft}});
addEventListener('pointermove',e=>{
  if(!drag)return;const dx=e.clientX-drag.x;
  if(Math.abs(dx)>8){dragged=true;town.classList.add('is-drag')}
  if(dragged)town.scrollLeft=drag.s-dx;
});
addEventListener('pointerup',()=>{drag=null;town.classList.remove('is-drag')});
town.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();town.scrollLeft+=e.deltaY}},{passive:false});
town.addEventListener('scroll',()=>{
  $('hills').style.backgroundPositionX=-town.scrollLeft*.35+'px';navState();
},{passive:true});
function navState(){
  $('navL').disabled=town.scrollLeft<8;
  $('navR').disabled=town.scrollLeft>town.scrollWidth-town.clientWidth-8;
}
addEventListener('resize',navState);
const look=x=>town.scrollTo({left:x,behavior:calm?'auto':'smooth'});
$('navL').onclick=()=>{sfx('tap',.4);look(town.scrollLeft-town.clientWidth*.75)};
$('navR').onclick=()=>{sfx('tap',.4);look(town.scrollLeft+town.clientWidth*.75)};
const lookAt=k=>look(lots[k].el.offsetLeft+lots[k].el.offsetWidth/2-town.clientWidth/2);
function side(k){
  const c=lots[k].el.offsetLeft+lots[k].el.offsetWidth/2,l=town.scrollLeft;
  return c<l?'navL':c>l+town.clientWidth?'navR':null;
}
function clearMarks(){
  document.querySelectorAll('.tr-bubble').forEach(b=>b.remove());
  Object.values(lots).forEach(l=>l.el.classList.remove('is-no','is-yes','is-show'));
  $('navL').classList.remove('is-point');$('navR').classList.remove('is-point');
}
/* Send a vehicle from a building off to the right-hand edge of the screen. */
function drive(k){
  if(calm)return Promise.resolve();
  const l=lots[k],car=img('tr-car',TOWN+'vehicles/'+l.v+'.webp');
  car.style.setProperty('--h',l.vh);$('street').append(car);
  const from=l.el.offsetLeft+l.el.offsetWidth*.2,to=Math.max(from+500,town.scrollLeft+town.clientWidth*1.6);
  sfx(l.k==='firefighter'||l.k==='police'||l.k==='doctor'?'siren':'drive',.45);
  const bob=[0,-3,0,-2,0];
  const a=car.animate(Array.from({length:13},(_,i)=>{const t=i/12;return{offset:t,transform:'translate('+(from+(to-from)*t*t)+'px,'+bob[i%5]+'px)'}}),{duration:2300});
  return a.finished.then(()=>car.remove(),()=>car.remove());
}
/* A few cars pass by between rescues. */
function traffic(){
  if(!$('game').hidden&&!document.hidden&&!calm&&DATA){
    const l=pick(LOTS),w=$('street').scrollWidth,back=Math.random()<.5,car=img('tr-car',TOWN+'vehicles/'+l.v+'.webp');
    car.style.setProperty('--h',l.vh*(back?.82:1));car.style.setProperty('--lane',back?.115:.015);
    if(back)$('street').querySelector('.tr-ground').after(car);else $('street').append(car);
    const a=back?w+50:-400,b=back?-400:w+50,f=back?' scaleX(-1)':'';
    car.animate([{transform:'translateX('+a+'px)'+f},{transform:'translateX('+b+'px)'+f}],{duration:w*7}).finished.then(()=>car.remove(),()=>car.remove());
  }
  setTimeout(traffic,9000+Math.random()*6000);
}

/* ── Drawing the card and bar ── */
function say(html){$('say').innerHTML=html}
function drawHud(){
  $('hearts').innerHTML=[1,2,3].map(n=>SVG.heart.replace('<svg','<svg class="'+(n>S.hearts?'is-lost':'')+'"')).join('');
  $('hearts').setAttribute('aria-label',S.hearts+(S.hearts===1?' heart':' hearts'));
  $('track').innerHTML=S.list.map((c,i)=>i<S.album.length?slot(S.album[i].star):'<span class="tr-slot'+(i===S.i?' is-now':'')+'"></span>').join('');
  $('track').setAttribute('aria-label',S.album.length+' of '+S.list.length+' rescues done');
}
const slot=star=>'<span class="tr-slot '+(star?'is-star':'is-ok')+'">'+(star?SVG.star:SVG.tick)+'</span>';
const pics=(c,when)=>SCENE+c.id+'-'+when+'.webp';
function preload(c){if(c){new Image().src=pics(c,'before');new Image().src=pics(c,'after')}}

/* ── Playing ── */
function startLevel(g){
  S.run++;Object.assign(S,{grade:g,i:0,step:0,hearts:3,first:0,steps:0,album:[],badges:[],mastered:false});
  const p=progress();if(p.current_grade!==g){p.current_grade=g;p.answer_history=[];saveProgress(p)}
  const L=DATA.levels[g];S.list=shuffle(L.crises.slice()).slice(0,L.crises_per_session);
  $('start').hidden=$('end').hidden=true;$('game').hidden=false;
  if(!muted)music.play().catch(()=>{});
  clearMarks();town.scrollLeft=0;navState();
  if(typeof CrabcakeAvatar!=='undefined')CrabcakeAvatar.refreshHUD();
  showKid();if(endKid){endKid.destroy();endKid=null}
  crisis();
}
function crisis(){
  const c=S.list[S.i];S.step=0;S.clean=true;
  $('desk').classList.remove('is-done');clearMarks();
  $('picA').src=pics(c,'before');$('picB').src=pics(c,'after');
  $('picA').classList.remove('is-off');$('picB').classList.add('is-off');
  preload(S.list[S.i+1]);sfx('alert',.5);drawHud();ask();
}
function ask(){
  const c=S.list[S.i],st=c.steps[S.step],many=c.steps.length>1;
  S.tries=0;S.open=true;
  $('step').hidden=!many;$('step').textContent='Helper '+(S.step+1)+' of '+c.steps.length;
  const p=[];
  if(S.step===0||!st.prompt)p.push('<p'+(st.prompt?' class="tr-small"':'')+'>'+c.text+'</p>');
  if(st.prompt)p.push('<p>'+st.prompt+'</p>');
  say(p.join(''));
  $('hintBtn').hidden=$('hearBtn').hidden=false;$('nextBtn').hidden=true;
  kidDo('think');speak(line.ask());
}
function hint(){
  if(!S.open)return;
  const c=S.list[S.i],t=c.steps[S.step].target;
  say('<p>'+(c.hint||DATA.helpers[t].hint)+'</p>');
  $('hintBtn').hidden=true;
  const s=side(t);if(s)$(s).classList.add('is-point');
  speak(line.hint());
}
async function tap(k){
  if(!S.open)return;
  const run=S.run,c=S.list[S.i],st=c.steps[S.step],l=lots[k];
  const right=k===st.target||(st.also||[]).includes(k);
  if(!right){
    if(S.tries>=2){l.el.classList.remove('is-no');void l.el.offsetWidth;l.el.classList.add('is-no');lookAt(st.target);return}
    S.tries++;if(S.tries===1){record(false);S.steps++;S.clean=false}
    clearMarks();void l.el.offsetWidth;l.el.classList.add('is-no');sfx('wrong',.5);crabFeel('is-sad');kidDo('oops',1.6);
    const b=document.createElement('span');b.className='tr-bubble';b.textContent=DATA.helpers[k].job;l.el.append(b);lookAt(k);act(k,'talk');
    if(S.tries===1)return hint();
    /* Second miss: one heart, then the crab shows the way. The rescue still happens. */
    S.hearts--;drawHud();$('hintBtn').hidden=true;
    say('<p>This is a job for <b>'+DATA.helpers[st.target].name+'</b>! Tap the '+DATA.helpers[st.target].place+'.</p>');
    speak(line.reveal(st.target));
    await wait(1500);if(run!==S.run||!S.open)return;
    clearMarks();lots[st.target].el.classList.add('is-show');lookAt(st.target);
    return;
  }
  S.open=false;
  if(S.tries===0){record(true);S.first++;S.steps++}
  clearMarks();l.el.classList.add('is-yes');lookAt(k);act(k,'cheer');sfx('right',.6);crabFeel('is-happy');kidDo('cheer',2.5);
  $('hintBtn').hidden=$('hearBtn').hidden=true;
  say('<p><b>'+DATA.helpers[k].name+'</b> is on the way!</p>');
  const cheer=speak([line.praise()]);
  await wait(calm?200:550);if(run!==S.run)return;
  await Promise.all([drive(k),cheer]);if(run!==S.run)return;
  S.step++;
  if(S.step<c.steps.length)return ask();
  /* Rescued */
  $('picA').classList.add('is-off');$('picB').classList.remove('is-off');$('desk').classList.add('is-done');
  S.album.push({id:c.id,star:S.clean,text:c.done});drawHud();
  sfx('rescued',.6);confetti();kidDo('cheer',2.5);$('step').hidden=true;say('<p>'+c.done+'</p>');
  $('nextBtn').hidden=$('hearBtn').hidden=false;
  $('nextBtn').textContent=S.i+1<S.list.length&&S.hearts>0?'Next':'Finish';$('nextBtn').focus({preventScroll:true});
  speak([line.done()]);
}
function next(){
  if(S.open||$('nextBtn').hidden)return;
  $('nextBtn').hidden=true;hush();S.i++;
  if(S.i>=S.list.length||S.hearts<=0)finish();else crisis();
}
function finish(){
  S.run++;hush();music.pause();clearMarks();countPlay();
  const all=S.album.length===S.list.length,stars=S.album.filter(a=>a.star).length;
  award('tr_first');if(all&&S.first===S.steps)award('tr_perfect');
  $('endTitle').textContent=!all?'Good try, rescuer!':stars===S.list.length?'Perfect rescue!':'The town is safe!';
  $('endText').textContent='You solved '+S.album.length+' of '+S.list.length+' emergencies'+(stars?' and earned '+stars+(stars===1?' star.':' stars.'):'.')+
    (S.mastered&&S.grade!=='grade_2'?' You are ready for '+LEVELS[LEVELS.findIndex(l=>l.g===S.grade)+1].label+'!':'');
  $('againBtn').textContent=S.mastered&&S.grade!=='grade_2'?'Play '+LEVELS[LEVELS.findIndex(l=>l.g===S.grade)+1].label:'Play again';
  $('album').innerHTML=S.album.map(a=>'<figure><img src="'+SCENE+a.id+'-after.webp" alt="'+a.text.replace(/"/g,'&quot;')+'">'+slot(a.star)+'</figure>').join('');
  $('endBadges').hidden=!S.badges.length;
  $('endBadges').innerHTML=S.badges.map(id=>'<div class="badge-coin new-badge"><div class="badge-coin-em" aria-hidden="true">'+BADGES[id].em+'</div><div class="badge-coin-name">'+BADGES[id].name+'</div></div>').join('');
  $('game').hidden=true;$('end').hidden=false;$('end').scrollTop=0;$('againBtn').focus({preventScroll:true});
  if(all)confetti();
  if(kid){kid.destroy();kid=null}
  if(!endKid)endKid=mountKid('endKid',{});if(endKid)endKid.play(all?'dance':'wave',5);
  const f=!all?'crab-end-ok.mp3':stars>=S.list.length*.8?'crab-end-great.mp3':'crab-end-good.mp3';
  speak([{file:CRAB+f,text:!all?'Nice try! Let\u2019s play again to learn more!':'Amazing work!'}]);
}
function confetti(){
  if(calm)return;
  const cs=['--clay-coral','--clay-yellow','--clay-green','--clay-lilac','--clay-blue','--clay-rose'];
  for(let i=0;i<34;i++){
    const d=document.createElement('i');d.className='tr-bit';const s=10+Math.random()*12;
    d.style.cssText='width:'+s+'px;height:'+s+'px;background:var('+pick(cs)+');border-radius:'+(Math.random()<.6?'50%':'5px')+';left:'+Math.random()*100+'vw;top:-24px';
    document.body.append(d);
    d.animate([{transform:'none'},{transform:'translate('+(Math.random()*120-60)+'px,'+(innerHeight+60)+'px) rotate('+Math.random()*700+'deg)'}],{duration:1500+Math.random()*1300,delay:Math.random()*350,easing:'cubic-bezier(.3,.1,.7,1)'}).finished.then(()=>d.remove(),()=>d.remove());
  }
}
const toasts=[];let toasting=false;
function toast(id){toasts.push(id);if(!toasting)nextToast()}
function nextToast(){
  const id=toasts.shift();if(!id){toasting=false;return}
  toasting=true;const t=$('toast'),b=BADGES[id];
  t.innerHTML='<div class="badge-toast-em" aria-hidden="true">'+b.em+'</div><div class="badge-toast-text"><div class="badge-toast-label">New badge!</div><div class="badge-toast-name">'+b.name+'</div></div>';t.classList.add('show');
  setTimeout(()=>{t.classList.remove('show');setTimeout(nextToast,500)},3000);
}

/* ── Start screen ── */
function drawLevels(){
  const p=progress(),nextG=LEVELS.find(l=>!p.mastered_grades.includes(l.g));
  $('levels').innerHTML='';
  LEVELS.forEach(l=>{
    const b=document.createElement('button'),got=p.mastered_grades.includes(l.g);
    b.className='cc-btn cc-pop tr-level';b.dataset.grade=l.g;
    b.innerHTML=l.label+'<small>'+(got?'\u2B50 Mastered':nextG===l&&p.mastered_grades.length?'Try this next':l.sub)+'</small>';
    b.onclick=()=>start(l.g);$('levels').append(b);
  });
}
let loading=null;
function load(){
  return loading=loading||fetch(DATA_URL).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{DATA=d;buildTown();traffic()});
}
async function start(g){
  sfx('tap',.5);
  try{$('loadMsg').textContent=DATA?'':'Getting the town ready…';await load();$('loadMsg').textContent='';startLevel(g)}
  catch(e){loading=null;$('loadMsg').textContent='The town didn\u2019t load. Check the internet, then tap a level again.'}
}
$('hearBtn').onclick=()=>{if(lastSaid)speak(lastSaid)};
$('hintBtn').onclick=hint;$('nextBtn').onclick=next;
$('againBtn').onclick=()=>startLevel(S.mastered&&S.grade!=='grade_2'?LEVELS[LEVELS.findIndex(l=>l.g===S.grade)+1].g:S.grade);
$('levelsBtn').onclick=()=>{hush();if(endKid){endKid.destroy();endKid=null}$('end').hidden=true;$('start').hidden=false;drawLevels()};
$('homeBtn').onclick=()=>{hush();$('leave').showModal()};
$('stayBtn').onclick=()=>$('leave').close();
$('soundBtn').onclick=()=>{
  muted=!muted;$('soundBtn').setAttribute('aria-pressed',muted);$('soundBtn').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off');
  if(muted){hush();music.pause()}else music.play().catch(()=>{});
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();music.pause()}else if(!muted&&!$('game').hidden)music.play().catch(()=>{})});
drawLevels();load().catch(()=>{loading=null});
})();
