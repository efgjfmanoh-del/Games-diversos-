const {chromium}=require('playwright'),fs=require('node:fs'),A=require('node:assert/strict');(async()=>{const server=require('./serve.cjs')();await new Promise(r=>server.listen(0,'127.0.0.1',r));let b;try{b=await chromium.launch({executablePath:process.env.CAWBOY_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1280,height:576}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port);await p.locator('#name').focus();A.equal(await p.locator('#name').evaluate(e=>getComputedStyle(e).userSelect),'text');await p.locator('#name').evaluate(e=>e.setSelectionRange(0,4));A.equal(await p.locator('#name').evaluate(e=>e.selectionEnd-e.selectionStart),4);const shortcut=id=>p.locator('#hubItems [data-shortcut="'+id+'"]');
const service=id=>p.locator('#catTabs [data-category="'+id+'"]');
const category=async id=>{
  const index=Number(await p.locator('#catTabs [data-category="'+id+'"]').getAttribute('data-index'));
  for(let n=0;n<14;n++){
    const current=Number(await p.locator('#catTabs .active').getAttribute('data-index'));
    if(current===index)return;
    await p.locator((index-current+14)%14<=7?'#catNext':'#catPrev').click();
  }
  A.fail('Unreachable category '+id);
};
await p.locator('#start').click();await p.locator('#intro').waitFor({state:'hidden',timeout:60000});await p.waitForFunction(()=>!!window.__cityTest);const terrain=await p.evaluate(()=>window.__cityTest.terrainSampling());A.equal(terrain.u,terrain.repeat);A.equal(terrain.v,terrain.repeat);A.equal(terrain.outerU,terrain.repeat);A.equal(terrain.outerV,terrain.repeat);A.equal(terrain.outerScale,20);A.equal(terrain.outerSize,320);A.ok(terrain.sharedMaterial&&terrain.graphics&&terrain.advancedMaterial);await p.waitForFunction(()=>window.__cityTest.terrainSampling().outerVisible&&window.__cityTest.terrainSampling().textureReady);A.ok(await p.evaluate(()=>[[-20,-20],[50,50],[-50,15],[15,80]].every(([x,z])=>window.__cityTest.outerRay(x,z))));await p.evaluate(()=>{let t=window.__cityTest;t.selectMode('road');t.roadPreview({x:15,z:15},{x:19,z:15});t.confirm();for(const [type,x,z] of [['house',15,14],['tower',16,14],['mill',19,16],['saloon',15,16],['wind',17,14],['house',18,14],['sheriff',19,14],['park',18,16]]){t.selectMode(type);t.choose(x,z);t.confirm();}});A.equal(await p.evaluate(()=>window.__cityTest.stats().water.coverage),100);A.equal(await p.evaluate(()=>window.__cityTest.stats().power.coverage),100);A.ok(await p.evaluate(()=>window.__cityTest.stats().pollution['18,14']>0));A.equal(await p.evaluate(()=>window.__cityTest.cameraRadius()),11);await p.evaluate(()=>window.__cityTest.selectMode(null));const before=await p.evaluate(()=>window.__cityTest.cameraState());await p.mouse.move(640,280);await p.mouse.down();await p.mouse.move(810,350,{steps:10});await p.mouse.up();const after=await p.evaluate(()=>window.__cityTest.cameraState());A.ok(Math.hypot(after.x-before.x,after.z-before.z)>.3,'pan using pointer events');await p.mouse.move(650,270);await p.mouse.wheel(0,-200);await p.waitForTimeout(100);A.ok((await p.evaluate(()=>window.__cityTest.cameraState())).radius<after.radius,'wheel zoom');const cdp=await p.context().newCDPSession(p);const compassBefore=await p.locator('#compass').evaluate(e=>e.style.transform);const a=await p.evaluate(()=>window.__cityTest.cameraState());await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:540,y:240,id:1},{x:740,y:240,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:500,y:210,id:1},{x:780,y:290,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const bstate=await p.evaluate(()=>window.__cityTest.cameraState());A.ok(bstate.radius<a.radius,'two-finger pinch');A.ok(Math.abs(bstate.alpha-a.alpha)>.05,'two-finger twist');await p.waitForFunction(before=>document.getElementById('compass').style.transform!==before,compassBefore);await p.reload();await p.locator('#start').click();await p.locator('#intro').waitFor({state:'hidden',timeout:60000});await shortcut('services').click();await service('water').click();A.ok(await p.evaluate(()=>window.__cityTest.waterSegments())>0);await p.waitForTimeout(1100);await p.screenshot({path:'water.png'});await p.locator('#catClose').click();await p.screenshot({path:'city.png'});
const roof = await p.evaluate(()=>{
  const B=BABYLON, scene=B.EngineStore.LastCreatedScene, engine=scene.getEngine();
  const viewport=scene.activeCamera.viewport.toGlobal(engine.getRenderWidth(),engine.getRenderHeight());
  const node=scene.getTransformNodeByName("16,14");const meshes=node.getChildMeshes().filter(m=>m.isEnabled()&&m.isVisible&&m.getTotalVertices());const highest=meshes.sort((a,b)=>b.getBoundingInfo().boundingBox.maximumWorld.y-a.getBoundingInfo().boundingBox.maximumWorld.y)[0];const point=B.Vector3.Project(highest.getBoundingInfo().boundingBox.centerWorld,B.Matrix.Identity(),scene.getTransformMatrix(),viewport);
  return {x:point.x*innerWidth/engine.getRenderWidth(),y:point.y*innerHeight/engine.getRenderHeight()};
});
await p.mouse.click(roof.x,roof.y);
A.equal(await p.evaluate(()=>window.__cityTest.selectionKey()),'16,14','roof click must select the tower rather than the road behind it');
for(const [x,z] of [[15,14],[19,16],[15,16],[16,14]]){
  await p.evaluate(([x,z])=>window.__cityTest.choose(x,z),[x,z]);
  await p.evaluate(()=>{const t=window.__cityTest;t.rebuildScene();t.inspectWorld(t.worldState().elapsed+20);});
  await p.waitForTimeout(1100);
  A.equal(await p.evaluate(()=>window.__cityTest.selectionKey()),x+','+z);
  A.ok(await p.locator('#action').isVisible());
}
await p.locator('#staffToggle').click();
A.ok(await p.locator('#staffPanel').getByText('Vagas disponíveis').isVisible());
await p.screenshot({path:'inspection-staff.png'});
await p.locator('#cancel').click();
A.equal(await p.evaluate(()=>window.__cityTest.selectionKey()),null);
await p.locator('#occurrences').click();
A.ok(await p.locator('#occurrencePanel').isVisible());
await p.screenshot({path:'occurrence-center.png'});
await p.locator('#occurrenceClose').click();
await p.setViewportSize({width:640,height:360});
await shortcut('homes').click();
await p.locator('#catClose').click();
A.ok(await p.locator('#catalog').isHidden(),'transparent HUB area must not block the catalogue close button');
await p.setViewportSize({width:1280,height:576});

await p.evaluate(()=>{
  const t=window.__cityTest;
  t.state().town.events.push({id:932,type:'fire',key:'15,14',severity:1,status:'waiting',
    started:t.worldState().elapsed,team:null,site:null,due:0,reward:0});
});
await p.waitForFunction(()=>{
  const scene=BABYLON.EngineStore.LastCreatedScene;
  const flame=scene.getTransformNodeByName('incendio 932');
  const house=scene.getTransformNodeByName('15,14');
  return flame && house && flame.position.y > house.getHierarchyBoundingVectors(true).max.y-.06;
});
await p.screenshot({path:'incident-on-map.png'});
await p.evaluate(()=>{const t=window.__cityTest;t.state().town.events.find(e=>e.id===932).status='done';});

await shortcut('services').click();A.ok(await p.locator('#catTabs').isVisible());
A.equal(await p.locator('#catTabs button:visible').count(),11);
A.ok(await shortcut('services').isVisible());
A.ok(await p.locator('#catTabs [data-category=sewage]').getByText('Nível 4').isVisible());
A.equal(await p.locator('#serviceCenter').count(),0);
await p.screenshot({path:'services.png'});
await p.locator('#catNext').click();
A.ok(await p.locator('[data-type=tower]').isVisible());
await p.locator('#catPrev').click();
A.ok(await p.locator('[data-type=wind]').isVisible());
const strip = await p.locator('#catTabs').boundingBox();
await p.mouse.move(strip.x+strip.width-16,strip.y+strip.height/2);
await p.mouse.down();
await p.mouse.move(strip.x+20,strip.y+strip.height/2,{steps:6});
await p.mouse.up();
A.ok(await p.locator('#catTabs').evaluate(e=>e.scrollLeft)>0);
await service('power').click();A.equal(await p.locator('#catItems [data-type]').count(),3);A.ok(await p.locator('#catItems [data-type=wind]').isEnabled());A.ok(await p.locator('#catItems [data-type=coal]').isEnabled());A.ok(await p.locator('#catItems [data-type=steam]').isDisabled());await category('power');A.ok(await p.evaluate(()=>window.__cityTest.waterSegments())>0);await p.screenshot({path:'power.png'});await p.locator('#catClose').click();await shortcut('industry').click();A.deepEqual(await p.locator('#catItems [data-type]').evaluateAll(nodes=>nodes.map(e=>e.dataset.type)),['mill','forge','brickworks','quarry','workshop','textile']);for(const type of ['mill','forge','brickworks','quarry','workshop','textile'])A.ok(await p.locator('#catItems [data-type='+type+'] .building-thumb').evaluate(e=>e.complete&&e.naturalWidth===320));await p.screenshot({path:'pollution.png'});await p.reload();await p.locator('#start').click();await p.locator('#intro').waitFor({state:'hidden',timeout:60000});A.equal(await p.evaluate(()=>window.__cityTest.stats().pop),10);await shortcut('roads').click();const atlas=await p.evaluate(()=>JSON.parse(document.getElementById('renderedCatalogue').textContent));A.ok(atlas['house-tier2']&&atlas['house-tier3']);A.equal(new Set([atlas.house,atlas['house-tier2'],atlas['house-tier3']]).size,3);await p.waitForFunction(()=>window.__cityTest.artState().guide);const art=await p.evaluate(()=>window.__cityTest.artState());A.equal(art.categoryIcons,16);A.ok(art.icons>=25);A.equal(art.icons,art.rasterIcons);A.equal(await p.locator('svg.wicon, #serviceMenu').count(),0);A.ok(await p.locator('#guidePortrait').isVisible());
await p.locator('#guideToggle').click();
A.ok(await p.locator('#guidePortrait').isHidden());
await p.locator('#guideToggle').click();await category('sewage');A.ok(await p.locator('[data-type=drain]').isDisabled());await p.screenshot({path:'catalog-sewage.png'});await category('water');A.ok(await p.locator('[data-type=well]').isEnabled());await p.waitForFunction(()=>[...document.querySelectorAll('#catItems .building-thumb')].length===3&&[...document.querySelectorAll('#catItems .building-thumb')].every(i=>i.naturalWidth===320&&i.naturalHeight===240));await p.screenshot({path:'catalog-water.png'});await category('government');await p.screenshot({path:'catalog-government.png'});await category('water');const top=await p.locator('.cathead').boundingBox(),bottom=await p.locator('#catItems').boundingBox();A.ok(top.y<bottom.y&&bottom.y>300);await p.locator('[data-type=well]').click();const citySnapshot=()=>p.evaluate(()=>{
  const {world,career,town,ticks,cash,...simulation}=window.__cityTest.state();
  return simulation;
});
const savedBefore=await citySnapshot();await p.evaluate(()=>window.__cityTest.choose(15,16));A.ok(await p.locator('#confirm').isDisabled());A.ok(await p.evaluate(()=>window.__cityTest.previewState().meshes>0));await p.evaluate(()=>window.__cityTest.choose(17,16));A.ok(await p.locator('#confirm').isEnabled());A.ok(await p.evaluate(()=>window.__cityTest.previewState().grey>0));await p.screenshot({path:'placement.png'});await p.locator('#cancel').click();A.deepEqual(await citySnapshot(),savedBefore);A.equal(await p.evaluate(()=>window.__cityTest.previewState().exists),false);await p.locator('#catClose').click();A.equal(await p.evaluate(()=>window.__cityTest.previewState().grey),0);await p.setViewportSize({width:834,height:375});await shortcut('services').click();await service('water').click();A.equal(await p.locator('#catItems [data-type]').count(),3);await p.locator('#catClose').click();await shortcut('roads').click();for(const id of ['roads','homes','commerce','industry','water','power','sewage','waste','fire','security','health','government','amenity','education']){
    await category(id);
    A.ok(await p.locator('#catItems [data-type]').count()>0);
    await p.screenshot({path:'mode-'+id+'.png'});
  }
  await p.locator('#catClose').click();
  for(const id of ['roads','homes','commerce','industry','government','amenity']){
    await shortcut(id).click();
    A.ok(await p.locator('#catItems [data-type]').count()>0);
    await p.locator('#catClose').click();
  }
  await p.locator('#hubToggle').click();
  A.ok(await p.locator('#hubItems').isHidden());
  await p.locator('#hubToggle').click();
  await shortcut('services').click();
  await service('power').click();
  await category('power');await p.waitForFunction(()=>[...document.querySelectorAll('img.wicon')].every(i=>i.complete&&i.naturalWidth===128));await p.screenshot({path:'mobile-energy-catalogue.png'});for(const [width,height] of [[834,375],[640,360],[1280,576],[932,430],[1536,691]]){await p.setViewportSize({width,height});await p.waitForTimeout(120);const layout=await p.evaluate(()=>{const rect=id=>{const r=document.querySelector(id).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}};return {hud:rect('.hud'),header:rect('.cathead'),hub:rect('#hub'),tabs:rect('#catTabs'),shelf:rect('#catItems'),stats:rect('#waterPanel'),prev:rect('#catPrev'),next:rect('#catNext'),close:rect('#catClose'),guide:rect('#guidePortrait'),font:getComputedStyle(document.querySelector('#cityName')).userSelect};});A.ok(layout.hud.bottom<=layout.header.top,'HUD overlap '+width);A.ok(layout.header.bottom<=layout.tabs.top+1&&layout.tabs.height>0,'visible horizontal categories');A.ok(layout.hub.bottom<=layout.shelf.top&&layout.tabs.top>=0&&layout.shelf.bottom<=height+1&&layout.header.left>=0&&layout.header.right<=width+1);A.ok(layout.shelf.top-layout.tabs.bottom>=height*.39,'free map center '+width+' '+JSON.stringify(layout));A.ok(layout.header.width<=width*.83+1&&layout.guide.height<=height*.30);A.ok(layout.stats.right<=layout.next.left+1,'service stats overlap');A.equal(layout.font,'none');A.ok(await p.locator('#cityName').evaluate(e=>!e.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true})))) ;A.ok(await p.locator('#cityName').evaluate(e=>!e.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))));await p.evaluate(()=>{const r=document.createRange();r.selectNodeContents(document.getElementById('cityName'));const s=getSelection();s.removeAllRanges();s.addRange(r);});await p.waitForFunction(()=>getSelection().isCollapsed);await p.screenshot({path:'compact-energy-'+width+'.png'});}await p.setViewportSize({width:834,height:375});await p.locator('[data-type=wind]').click();await p.evaluate(()=>window.__cityTest.choose(17,16));A.ok(await p.locator('#catTabs').isHidden());A.ok(await p.locator('#catItems').isHidden());A.ok(await p.locator('#waterPanel').isHidden());A.ok(await p.locator('#placementInfo').isVisible());A.ok(await p.locator('#confirm').isEnabled());const placement=await p.evaluate(()=>{const h=document.querySelector('.cathead').getBoundingClientRect(),f=document.getElementById('placementInfo').getBoundingClientRect(),a=document.getElementById('action').getBoundingClientRect();return {free:f.top-h.bottom,actionTop:a.top,actionBottom:a.bottom,headBottom:h.bottom,footerTop:f.top};});A.ok(placement.free>=375*.65,'placement clear map');A.ok(placement.actionTop>=placement.headBottom&&placement.actionBottom<=placement.footerTop,'placement buttons outside panels '+JSON.stringify(placement));for(const [width,height] of [[640,360],[834,375],[932,430],[1280,576],[1536,691]]){await p.setViewportSize({width,height});for(const [x,z] of [[0,0],[31,31],[17,16]]){const result=await p.evaluate(([x,z])=>{window.__cityTest.choose(x,z);const a=document.getElementById('action').getBoundingClientRect(),h=document.querySelector('.cathead').getBoundingClientRect(),f=document.getElementById('placementInfo').getBoundingClientRect();return {top:a.top,bottom:a.bottom,left:a.left,right:a.right,head:h.bottom,foot:f.top,w:innerWidth};},[x,z]);A.ok(result.top>=result.head&&result.bottom<=result.foot&&result.left>=0&&result.right<=width,'immediate placement bounds '+width+' '+JSON.stringify(result));}}await p.setViewportSize({width:834,height:375});await p.evaluate(()=>window.__cityTest.choose(17,16));await p.screenshot({path:'compact-placement-834.png'});await p.locator('#cancel').click();A.ok(await p.locator('#catItems').isVisible());await p.locator('#catClose').click();await p.setViewportSize({width:1280,height:576});await p.getByRole('button',{name:'Remover',exact:true}).click();
A.equal(await p.locator('body').getAttribute('data-workspace'),'removal');
await p.screenshot({path:'removal.png'});
await p.getByRole('button',{name:'Sair da remoção'}).click();
await p.locator('#notifications').click();
A.ok(await p.locator('#bulletin').isVisible());
await p.locator('#notifications').click();
await p.evaluate(()=>{window.EFGUpdate={status:()=>JSON.stringify({available:true,progress:0,message:'Candidato disponível'})};});
await p.locator('#updateAvailable').click();
A.ok(await p.locator('#menu').isVisible());
await p.locator('#settings').click();
const elapsedBefore=await p.evaluate(()=>window.__cityTest.worldState().elapsed);
await p.locator('#settings').click();
await p.locator('#save').click();
await p.reload();
await p.locator('#start').click();await p.locator('#intro').waitFor({state:'hidden',timeout:60000});
A.ok(await p.evaluate(()=>window.__cityTest.worldState().elapsed)>=elapsedBefore);
await p.locator('#cityName').click();
A.ok(await p.locator('#cityAdmin').isVisible());
A.ok(await p.locator('#adminContent').getByText('10',{exact:true}).isVisible());
for(const tab of await p.locator('#adminTabs button').all()){
  await tab.click();
  A.ok(await p.locator('#adminContent dl dt').count()>0);
}
await p.screenshot({path:'city-career.png'});
await p.locator('#adminClose').click();
A.equal(await p.evaluate(()=>window.__cityTest.demographics().population),10);
await shortcut('services').click();await service('education').click();A.ok(await p.locator('[data-type=school]').isVisible());await p.screenshot({path:'education-catalogue.png'});await p.locator('#catClose').click();
await p.locator('#worldHud').click();
A.ok(await p.locator('#weatherPanel').isVisible());
await p.screenshot({path:'weather-station.png'});
await p.locator('#weatherClose').click();
for(const [name,minutes] of [['morning',0],['afternoon',400],['night',900]]){
  await p.evaluate(at=>window.__cityTest.inspectWorld(at),minutes);
  await p.screenshot({path:'environment-'+name+'.png'});
}
A.ok(await p.evaluate(()=>window.__cityTest.worldState().sun)<.3);
for(const [name,kind] of [['rain',4],['dust',8],['snow',4]]){
  await p.evaluate(({kind,name})=>{
    const t=window.__cityTest,seed=t.state().world.seed;
    for(let slot=2;slot<500;slot++){
      const weather=FrontierWorld.weatherSlot(seed,slot);
      if(weather.kind!==kind||(name==='rain'&&weather.rain<=0)||(name==='snow'&&weather.snow<=0))continue;
      t.inspectWorld(slot*FrontierWorld.SLOT-350);
      return;
    }
    throw Error('Weather fixture missing');
  },{kind,name});
  if(name==='rain')await p.waitForFunction(()=>window.__cityTest.worldState().rain>0);
  if(name==='snow')await p.waitForFunction(()=>window.__cityTest.worldState().snow>0&&window.__cityTest.worldState().weather.snow>0);
  await p.screenshot({path:'environment-'+name+'.png'});
}
const metrics = {small:await p.evaluate(()=>window.__cityTest.renderMetrics())};
await p.evaluate(()=>window.__cityTest.wideView());await p.waitForTimeout(800);await p.screenshot({path:'wide-map.png'});
await p.evaluate(()=>{
  const data=window.__cityTest.state();
  for(let x=3;x<=28;x++){
    data.tiles[City.key(x,20)]={type:'road',x,z:20,level:1};
    for(const z of [19,21])data.tiles[City.key(x,z)]={type:'house',x,z,level:1+x%3};
  }
  localStorage.setItem('efg.cawboy.save.1',JSON.stringify(data));
});
await p.reload();
await p.locator('#start').click();await p.locator('#intro').waitFor({state:'hidden',timeout:60000});
await p.evaluate(()=>window.__cityTest.inspectWorld(330));
await p.waitForTimeout(1400);
metrics.developed=await p.evaluate(()=>window.__cityTest.renderMetrics());
fs.writeFileSync('chromium-metrics.json',JSON.stringify(metrics,null,2));
await p.screenshot({path:'developed-city.png'});
await p.evaluate(()=>{const t=window.__cityTest;t.inspectWorld(685);t.refreshNpcRoutes();});
const evening=await p.evaluate(()=>window.__cityTest.npcState());
A.ok(evening.some(a=>a.state==='Em lazer'&&a.path>=2),'evening residents must have real leisure routes');
await p.waitForFunction(before=>window.__cityTest.npcState().some(a=>{const prior=before.find(b=>b.id===a.id);return prior&&a.visible&&Math.hypot(a.x-prior.x,a.z-prior.z)>.15;}),evening,{timeout:20000});
await p.screenshot({path:'evening-npc-movement.png'});
await p.evaluate(()=>{const t=window.__cityTest;t.inspectWorld(1200);t.refreshNpcRoutes();});
A.ok(await p.evaluate(()=>window.__cityTest.npcState().some(a=>a.state==='Dormindo')),'night rest remains');
A.deepEqual(errors,[]);console.log('Browser smoke OK');}finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exit(1)});