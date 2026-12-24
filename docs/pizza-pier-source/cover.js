/* node cover.js cover.png : makes the home page picture from the game's own art, so the slices are exact. Needs the site on port 8124. */
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:800,height:600},reducedMotion:'reduce'});
await p.goto('http://localhost:8124/games/pizza-pier.html');await p.waitForTimeout(500);
await p.evaluate(()=>{
 const A='/assets/clay/',cuts=[0,45,90,135,180,225,270,315],tops={};
 ['pepperoni','pepperoni','mushroom','mushroom','pepper','pepper','tomato','tomato'].forEach((t,i)=>tops[i]=[t]);
 const z=Pizza({cuts,tops,tap(){} });
 document.body.innerHTML='<div id=c style="position:fixed;inset:0;overflow:hidden;background:url('+A+'pizza/bg-stand.webp) 50% 30%/auto 118%"><img src="'+A+'pizza/who-moose.webp" style="position:absolute;height:470px;right:-6px;top:128px"><img src="'+A+'crab/pizza-still.webp" style="position:absolute;height:350px;left:-28px;top:240px;z-index:3"><div id=z class="pp-board" style="position:absolute;width:440px;left:196px;top:140px;z-index:2;filter:drop-shadow(0 16px 18px #40200066)"></div></div>';
 document.querySelector('#z').append(z.svg);document.querySelectorAll('.pz-slice.is-live')[1].classList.add('on','is-on','is-out');
});await p.waitForTimeout(700);await p.screenshot({path:process.argv[2] || 'cover.png'});await b.close();process.exit(0)})();
