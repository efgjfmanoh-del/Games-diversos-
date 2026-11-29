const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const fs = require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://guilda.test/**',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('guilda-dos-herois/index.html','utf8')}));
  await page.goto('https://guilda.test/');
  assert.equal(await page.locator('#gold').innerText(),'100');
  assert.equal(await page.locator('.slot').count(),4);
  await page.locator('#craft').click();
  assert.equal(await page.locator('#gold').innerText(),'75');
  assert.equal(await page.locator('#atk').innerText(),'22');
  await page.reload();
  assert.equal(await page.locator('#gold').innerText(),'75');
  assert.equal(await page.locator('#atk').innerText(),'22');
  await page.locator('#fight').click();
  await page.waitForFunction(()=>document.querySelector('#stage').textContent.includes('ONDA 2'),{},{timeout:20000});
  assert.equal(await page.locator('#gold').innerText(),'101');
  await page.locator('#fight').click();await page.locator('#fight').click();
  assert.match(await page.locator('#log').innerText(),/recuou/);
  await page.reload();
  assert.match(await page.locator('#stage').innerText(),/ONDA 2/);
  assert.equal(await page.locator('#gold').innerText(),'101');
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'guilda-smoke.png',fullPage:true});
  console.log('PASS: craft, combat, rewards, retreat, persistence, JS runtime');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
