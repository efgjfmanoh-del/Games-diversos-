const {chromium}=require('playwright');
const fs=require('node:fs');
const A=require('node:assert/strict');

(async()=>{
  const server=require('./serve.cjs')();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CAWBOY_CHROMIUM||undefined,
      args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:1280,height:576}});
    page.setDefaultTimeout(60000);
    const unexpectedRequests=[], errors=[];
    page.on('pageerror',error=>{errors.push(error.message);console.error('Page error',error.message);});
    await page.route('**/*',route=>{
      if(route.request().url().startsWith(url+'/'))return route.continue();
      unexpectedRequests.push(route.request().url());
      return route.abort();
    });
    await page.goto(url);
    await page.evaluate(()=>{
      // A realistic existing city in slot 1, not a second map or a special game mode.
      const data=City.newCity('Catarina');data.cash=6000;data.wood=15;data.step=4;
      const place=(type,x,z,level=1)=>data.tiles[City.key(x,z)]={type,x,z,level};
      for(let x=1;x<=14;x++)place("road",x,15);
      for(let z=12;z<=17;z++)place("road",8,z);
      for(const [type,x,z,level] of [["house",3,14,2],["house",4,14],["saloon",6,14],["sheriff",7,14],["store",9,14],["tower",2,16],["wind",3,16],["park",6,16],["mill",9,16],["depot",10,16],["house",11,16],["house",12,16],["house",13,16],["house",14,16],["house",10,14],["house",9,13]])place(type,x,z,level);
      data.queue.push({x:9,z:16,left:3});
      localStorage.setItem('efg.cawboy.save.1',JSON.stringify(data));
      localStorage.setItem('efg.cawboy.save.3','invalid-preserve');
    });
    await page.reload();
    A.equal(await page.locator('#district').count(),0);
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('efg.cawboy.save.1')));
    await page.locator('#start').click();await page.locator('#intro').waitFor({state:'hidden'});
    const graphics=await page.evaluate(()=>window.__cityTest.graphicsState());
    A.ok(graphics.active);A.equal(graphics.slot,1);A.equal(graphics.loadedModels.length,15);
    for(const id of ['saloon','cabin','ranch','store','sheriff','tower'])A.ok(graphics.models.includes(id),id);
    A.ok(graphics.trees>0&&graphics.hay>0);
    A.equal(await page.evaluate(()=>window.__cityTest.state().name),'Catarina');
    A.deepEqual(await page.evaluate(()=>window.__cityTest.state().tiles),saved.tiles);
    await page.waitForFunction(()=>window.__cityTest.state().town.shipment&&window.__cityTest.graphicsState().freight);
    await page.screenshot({path:'graphics-live-freight.png'});
    const stats=await page.evaluate(()=>window.__cityTest.stats());
    A.ok(stats.pop>12 && stats.water.capacity>0);
    const originalInspection=await page.evaluate(()=>{
      const t=window.__cityTest;
      t.choose(6,14);
      t.rebuildScene();
      return t.selectionKey();
    });
    A.equal(originalInspection,'6,14');
    await page.locator('#action').waitFor({state:'visible'});
    await page.locator('#buildingRight').click();
    A.equal(await page.evaluate(()=>window.__cityTest.selectionKey()),"6,14");
    const angle=await page.evaluate(()=>window.__cityTest.state().tiles["6,14"].rotation);
    A.ok(Number.isInteger(angle));
    await page.locator('#buildingLeft').click();
    saved.tiles["6,14"].rotation=(angle+3)%4;
    await page.locator('#cancel').click();
    await page.evaluate(()=>{const t=window.__cityTest;t.state().wood=40;t.choose(2,16);});
    A.equal(await page.evaluate(()=>window.__cityTest.waterState().layer),'water');
    A.ok(await page.evaluate(()=>window.__cityTest.waterState().pulses.length>0));
    const phase=await page.evaluate(()=>window.__cityTest.waterState().pulses[0].phase);
    await page.waitForFunction(phase=>Math.abs(window.__cityTest.waterState().pulses[0].phase-phase)>.07,phase);
    const priorHeight=await page.evaluate(()=>BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName("2,16").getHierarchyBoundingVectors(true).max.y);
    await page.locator('#confirm').click();
    await page.waitForFunction(()=>window.__cityTest.state().tiles["2,16"].level===2&&window.__cityTest.waterState().upgrades===0);
    A.equal(await page.evaluate(()=>window.__cityTest.selectionKey()),"2,16");
    A.equal(await page.evaluate(()=>window.__cityTest.stats().water.capacity),60);
    A.ok(await page.evaluate(h=>BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName("2,16").getHierarchyBoundingVectors(true).max.y>h+.05,priorHeight));
    await page.locator('#confirm').click();
    await page.waitForFunction(()=>window.__cityTest.state().tiles["2,16"].level===3&&window.__cityTest.waterState().upgrades===0);
    A.equal(await page.evaluate(()=>window.__cityTest.stats().water.capacity),90);
    saved.tiles["2,16"].level=3;
    await page.screenshot({path:'water-upgrade-flow.png'});
    await page.locator('#cancel').click();
    A.equal(await page.evaluate(()=>window.__cityTest.waterState().overlay),false);
    await page.evaluate(()=>{const t=window.__cityTest;t.choose(3,16);});
    A.equal(await page.evaluate(()=>window.__cityTest.waterState().layer),'power');
    A.ok(await page.evaluate(()=>window.__cityTest.waterState().pulses.length>0));
    await page.screenshot({path:'power-directed-network.png'});
    await page.locator('#cancel').click();
    await page.waitForFunction(()=>window.__cityTest.waterState().audio.notes>0);
    await page.evaluate(()=>{const t=window.__cityTest;t.selectMode('school');t.choose(5,14);});
    await page.locator('#buildingRight').click();await page.locator('#confirm').click();
    saved.tiles["5,14"]=(await page.evaluate(()=>window.__cityTest.state().tiles["5,14"]));
    A.ok(Number.isInteger(saved.tiles["5,14"].rotation));
    await page.evaluate(()=>{const t=window.__cityTest;t.selectMode(null);t.choose(5,14);});
    await page.screenshot({path:'school-rotation.png'});await page.locator('#cancel').click();
    const scenario=async(label,minute,radius=14)=>{
      await page.evaluate(({minute,radius})=>{
        const t=window.__cityTest, camera=BABYLON.EngineStore.LastCreatedScene.activeCamera;
        camera.target.set(5,0,15);
        camera.radius=radius;
        t.inspectWorld(minute);
      },{minute,radius});
      await page.waitForTimeout(900);
      await page.screenshot({path:'graphics-'+label+'.png'});
    };
    for(const [label,minute,radius] of [
      ['dawn',-120,14],['noon',240,12],['dusk',635,15],['night',825,14],
      ['close',240,6.8],['overview',240,24],['river',240,19]
    ]) {
      if(label==='river'){
        await page.evaluate(()=>{
          const t=window.__cityTest,cam=BABYLON.EngineStore.LastCreatedScene.activeCamera;
          t.inspectWorld(240);cam.target.set(-1,0,15);cam.radius=17;
        });
        await page.screenshot({path:'graphics-river.png'});
      }else await scenario(label,minute<0?1320:minute,radius);
    }
    const conditions=await page.evaluate(()=>{
      const seed=window.__cityTest.state().world.seed;
      const find=type=>{
        for(let slot=3;slot<500;slot++){
          const minute=slot*FrontierWorld.SLOT-350;
          const hour=FrontierWorld.calendar(minute).hour;
          const weather=FrontierWorld.weatherSlot(seed,slot);if(hour>=8&&hour<17&&weather.kind===type&&(type!==4||weather.rain>0))return minute;
        }
        throw Error('Weather fixture missing');
      };
      return {rain:find(4),dry:find(6)};
    });
    await scenario('rain',conditions.rain);
    await scenario('dry',conditions.dry);
    await scenario('after',240,14);
    const after=await page.evaluate(()=>window.__cityTest.renderMetrics());
    await page.locator('#settings').click();
    await page.locator('#exitCity').click();
    await page.locator('#intro').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.getElementById('start').textContent==='Continuar cidade');
    const slot1=await page.evaluate(()=>localStorage.getItem('efg.cawboy.save.1'));
    A.equal(JSON.parse(slot1).name,'Catarina');
    A.deepEqual(JSON.parse(slot1).tiles,saved.tiles);
    await page.locator('[data-slot="3"]').click();A.ok(await page.locator('#start').isDisabled());
    A.equal(await page.evaluate(()=>localStorage.getItem('efg.cawboy.save.3')),'invalid-preserve');
    await page.locator('[data-slot="2"]').click();await page.locator('#name').fill('Vale Novo');
    await page.screenshot({path:'city-save-slots.png'});
    await page.locator('#start').click();await page.locator('#intro').waitFor({state:'hidden'});
    A.equal(await page.evaluate(()=>window.__cityTest.state().name),'Vale Novo');
    A.equal(await page.evaluate(()=>window.__cityTest.graphicsState().slot),2);
    A.ok(await page.evaluate(()=>window.__cityTest.graphicsState().active));
    A.equal(await page.evaluate(()=>localStorage.getItem('efg.cawboy.save.1')),slot1);
    await page.locator('#settings').click();await page.locator('#exitCity').click();
    await page.locator('#intro').waitFor({state:'visible'});
    await page.waitForFunction(()=>window.__cityTest&&document.querySelector('[data-slot="1"]')?.textContent.includes('Catarina'));
    await page.locator('[data-slot="1"]').click();
    A.equal(await page.locator('#name').inputValue(),'Catarina');
    await page.locator('#start').click();await page.locator('#intro').waitFor({state:'hidden'});
    A.equal(await page.evaluate(()=>window.__cityTest.state().name),'Catarina');
    A.deepEqual(await page.evaluate(()=>window.__cityTest.state().tiles),saved.tiles);
    const elapsedBefore=await page.evaluate(()=>window.__cityTest.worldState().elapsed);
    const advancing=page.evaluate(()=>window.__cityTest.advanceCalendar(1));
    await page.locator("#advancePanel").waitFor({state:"visible"});
    const hud=await page.locator("#advancePanel").boundingBox();A.ok(hud.height<90&&hud.width<640,"calendar must not cover map");
    await page.waitForFunction(at=>window.__cityTest.worldState().elapsed>at+30,elapsedBefore);
    await page.screenshot({path:"live-calendar-map.png"});await advancing;
    A.ok(await page.evaluate(at=>window.__cityTest.worldState().elapsed>=at+1440,elapsedBefore));
    A.ok(await page.evaluate(()=>window.__cityTest.lifeState().lastDay>=1));
    await page.screenshot({path:'generation-calendar.png'});
    fs.writeFileSync('graphics-metrics.json',JSON.stringify({environment:'Playwright Chromium SwiftShader',width:1280,height:576,after,graphics,slotIsolation:true},null,2));
    A.deepEqual(unexpectedRequests,[],'Offline sources only');
    A.deepEqual(errors,[]);
    console.log('Unified world, GLB picking, live freight, weather, offline sources, 3-slot isolation and return to menu OK');
  }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
