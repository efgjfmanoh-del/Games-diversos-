const {chromium}=require('playwright'),A=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
const server=require('./serve.cjs')();await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
browser=await chromium.launch({executablePath:process.env.CAWBOY_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:576}});page.setDefaultTimeout(60000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:'+server.address().port);
await page.evaluate(()=>{
 const C=City,T=LivingTown,data=C.newCity("Nova Fronteira");data.cash=10000;
 for(let z=6;z<=17;z++)C.build(data,'road',15,z);
 for(const [type,x,z] of [['house',14,7],['house',16,10],['house',14,13],['tower',16,7],['wind',16,13],['mill',14,16],['store',16,16]])C.build(data,type,x,z);
 T.initialize(data,C,true,174);data.town.nextCheck=100000;
 data.world={version:1,rate:5000,elapsed:174,stamp:Date.now(),seed:1880};
 localStorage.setItem('efg.cawboy.save.1',JSON.stringify(data));
});
await page.reload();await page.locator('#start').click();await page.locator('#intro').waitFor({state:'hidden',timeout:60000});
await page.waitForFunction(()=>window.__cityTest?.npcState().length>=12);
const pop=await page.evaluate(()=>window.__cityTest.stats().pop);A.equal(pop,36);
const snap=()=>page.evaluate(()=>window.__cityTest.npcState());
const first=await snap();
A.ok(first.filter(a=>a.state==='Em lazer'&&a.path>=2).length>=2,'morning outings require multiple residents and paths');
const moved=async(before,minimum)=>{await page.waitForFunction(({before,minimum})=>window.__cityTest.npcState().filter(a=>{const p=before.find(x=>x.id===a.id);return p&&a.visible&&a.distanceTravelled-p.distanceTravelled>=minimum;}).length>=2,{before,minimum},{timeout:45000});return snap();};
const second=await moved(first,.65);
const third=await moved(second,.65);
A.ok(third.some(a=>{const p=first.find(x=>x.id===a.id);return p&&a.distanceTravelled-p.distanceTravelled>1.3;}),'continuous displacement');
await page.screenshot({path:'npc-1054-morning.png'});
await page.evaluate(()=>{const t=window.__cityTest;t.inspectWorld(685);t.refreshNpcRoutes();});
const evening=await snap();await moved(evening,.5);
await page.screenshot({path:'npc-evening-continuity.png'});
await page.evaluate(()=>{const t=window.__cityTest;t.inspectWorld(1200);t.refreshNpcRoutes();});
A.ok((await snap()).some(a=>a.state==='Dormindo'));
fs.writeFileSync('npc-movement-metrics.json',JSON.stringify({environment:'Chromium SwiftShader; not Android',population:pop,first,second,third},null,2));
A.deepEqual(errors,[]);console.log('36 residents, morning 10:54, sustained movement in two intervals, evening and night OK');
}finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});