// node shot.js out.png '<json list of [state, action, time, view]>' [height]
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1600,height:900}});
p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));p.on('response',r=>{if(r.status()>399)console.log(r.status(),r.url())});
await p.goto('http://localhost:8123/docs/clay-kit.html');await p.evaluate(()=>{document.body.innerHTML='<div id=o style="display:flex;flex-wrap:wrap;gap:4px;background:#8fd0f2;width:1600px"></div>'});
await p.addScriptTag({url:'/crabcake-avatar.js?'+Date.now()});
await p.evaluate(async([L,h])=>{for(const [s,a,t,v] of L){const c=await CrabcakeAvatar.still({state:s,action:a,time:t,view:v||'body',height:h});o.append(c)}},[JSON.parse(process.argv[3]),+(process.argv[4]||440)]);
await (await p.$('#o')).screenshot({path:process.argv[2]});await b.close()})()
