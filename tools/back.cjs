// Walks back through the menus and a match with a phone's Back button. Needs the built game: npx vite preview --port 5198
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']}),c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.WL=[];Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{WL.push('on');return{addEventListener(){},release:async()=>{WL.push('off');}}}}});});
await p.goto('about:blank');await p.goto('http://127.0.0.1:5198/');await p.waitForFunction(()=>window.__ready);await p.evaluate(()=>{app.hold=true;app.p.vol=0;app.mix();app.R.render=()=>{};});
const tick=()=>p.evaluate(async()=>{for(let i=0;i<40;i++){app.frame(1/60);if(i%10===0)await new Promise(r=>setTimeout(r,10));}});
const st=()=>p.evaluate(()=>[location.pathname,app.s.s.mode,'paused '+app.paused,(document.querySelector('.pick h2')||app.screen?.querySelector('h2,h1')||{}).textContent,'len '+history.length,JSON.stringify(history.state),WL.join()].join(' | '));
const back=async n=>{await tick();await p.evaluate(()=>history.back());await p.waitForTimeout(250);if(p.url()==='about:blank'){console.log(n,'LEFT');return 1;}await tick();console.log(n,await st());};
await p.click('[data-a=cpu]');await p.click('[data-a=pick-home]');console.log('start',await st());await back('back from picker');await back('back from match setup');
await p.click('[data-a=now]');await p.evaluate(async()=>{for(let i=0;i<300&&!(app.s.world.ready&&app.s.match);i++){app.frame(1/60);await new Promise(r=>setTimeout(r,20));}});await tick();console.log('match',await st());await back('back in match');await p.click('[data-a=set]');await back('back from settings');await back('back from pause');await back('again');await p.click('[data-a=quit]');await p.waitForTimeout(100);console.log('quit',await st());for(let i=0;i<4;i++)if(await back('leave '+i))break;
await b.close();})()
