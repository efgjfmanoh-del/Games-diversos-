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
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      if(route.request().url().startsWith(url+'/'))return route.continue();
      unexpectedRequests.push(route.request().url());
      return route.abort();
    });
    await page.goto(url);
    await page.evaluate(()=>{
      // A recognizable legacy save checks that entry, play and exit cannot overwrite it.
      const data=City.newCity('Catarina');
      data.cash=1240;
      localStorage.setItem('efg.cawboy.save.1',JSON.stringify(data));
    });
    await page.reload();
    const saved=await page.evaluate(()=>localStorage.getItem('efg.cawboy.save.1'));
    await page.locator('#district').click();
    await page.locator('#labBanner').waitFor({state:'visible'});
    const graphics=await page.evaluate(()=>window.__cityTest.graphicsState());
    A.ok(graphics.active);
    const orientation=await page.evaluate(()=>{
      const scene=BABYLON.EngineStore.LastCreatedScene;
      const lot=scene.getTransformNodeByName('6,14');
      const tiers=lot.getChildTransformNodes(true).filter(node=>node.name.includes('geometry'));
      return tiers.length===2&&tiers.every(node=>Math.abs(node.rotation.y-Math.PI)<.001);
    });
    A.ok(orientation,'GLB lot fronts require Blender-to-Babylon axis correction');
    A.equal(graphics.loadedModels.length,15);
    for(const id of ['saloon','cabin','ranch','store','sheriff','tower'])A.ok(graphics.models.includes(id),id);
    await page.waitForFunction(()=>window.__cityTest.state().town.shipment);
    await page.screenshot({path:'graphics-live-freight.png'});
    A.equal(await page.evaluate(()=>localStorage.getItem('efg.cawboy.save.1')),saved);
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
    await page.locator('#cancel').click();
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
          if(hour>=8&&hour<17&&FrontierWorld.weatherSlot(seed,slot).kind===type)return minute;
        }
        throw Error('Weather fixture missing');
      };
      return {rain:find(4),dry:find(6)};
    });
    await scenario('rain',conditions.rain);
    await scenario('dry',conditions.dry);
    await scenario('after',240,14);
    const after=await page.evaluate(()=>window.__cityTest.renderMetrics());
    await page.locator('#districtExit').click();
    await page.waitForFunction(()=>window.__cityTest && document.getElementById('start').textContent==='Continuar cidade');
    A.equal(await page.locator('#name').inputValue(),'Catarina');
    A.equal(await page.evaluate(()=>localStorage.getItem('efg.cawboy.save.1')),saved);
    await page.evaluate(()=>localStorage.setItem('efg.cawboy.save.1',JSON.stringify(window.__cityTest.districtSeed())));
    await page.reload();
    await page.locator('#start').click();
    await scenario('before',240,14);
    const before=await page.evaluate(()=>window.__cityTest.renderMetrics());
    fs.writeFileSync('graphics-metrics.json',JSON.stringify({
      environment:'Playwright Chromium SwiftShader',width:1280,height:576,before,after,graphics
    },null,2));
    A.deepEqual(unexpectedRequests,[],'Offline sources only');
    A.deepEqual(errors,[]);
    console.log('Graphics district, GLB picking, live freight, weather, local sources and save isolation OK');
  }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
