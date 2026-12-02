const A = require('node:assert/strict');
const W = require('../world.js');
const start = 100000;
const fresh = W.restore(null,start,7);
A.equal(fresh.rate,5000);
A.equal(W.restore(fresh,start+5000,9).elapsed,1);
A.equal(W.restore(fresh,start-20000,9).stamp,start);
A.equal(W.restore(fresh,start+999999999,9).elapsed,8640);
A.equal(W.calendar(960).day,2);
A.equal(W.calendar(W.MONTH*W.DAY-480).month,2);
A.equal(W.calendar(W.YEAR*W.DAY-480).year,1881);
A.equal(W.light(240).phase,'Meio-dia');
A.equal(W.light(880).phase,'Noite');
A.ok(W.light(240).daylight > W.light(880).daylight);
{
  const types = new Set();
  for(let i=2;i<800;i++){
    const at=i*W.SLOT-480;
    const before=W.weather(7,at-.001), after=W.weather(7,at);
    A.ok(Math.abs(before.rain-after.rain)<.0001);
    A.ok(Math.hypot(before.x-after.x,before.z-after.z)<.0001);
    types.add(after.kind);
  }
  A.equal(types.size,9);
}
const w=W.weather(7,440);
A.deepEqual(w,W.weather(7,440));
A.ok(Math.abs(Math.hypot(w.x,w.z)-w.speed)<1e-8);
const log=W.career(null,0,3500,true);
for(let d=0;d<300;d++){
  W.sample(log,d*W.DAY,{pop:d,happiness:90,satisfaction:90,level:1},3500,8,2);
  W.sample(log,d*W.DAY,{pop:d,happiness:90,satisfaction:90,level:1},3490,-10);
}
A.equal(log.days.length,90);
A.equal(log.months.length,36);
A.equal(log.income,2400);
A.equal(log.expenses,3000);
A.equal(log.produced,600);
A.equal(log.events.length,0);
console.log('Calendar rollover, save migration, weather continuity and career aggregation OK');

let snowy=false;for(let i=0;i<600;i++)if(W.weatherSlot(7,i).snow>0)snowy=true;A.ok(snowy);console.log("Winter snow weather OK");
{const j=W.beginAdvance(200,84,1000);A.ok(W.validAdvance(j,200));A.equal(W.advanceBudget(j,200,999),0);A.equal(W.advanceBudget(j,200,1000),1);A.equal(W.advanceBudget(j,200,2300),8);A.equal(W.advanceBudget(j,j.target-5,100000),1);A.equal(W.advanceBudget(j,j.target,100000),0);A.equal(W.validAdvance({...j,target:Infinity},200),false);const persisted=JSON.parse(JSON.stringify(j));persisted.due+=persisted.interval;A.equal(W.advanceBudget(persisted,260,1130),1);console.log("Background calendar checkpoint, bounded catch-up and target ceiling OK");}

{const j=W.beginAdvance(123.456789,84,1000);A.ok(W.validAdvance(j,j.initial));A.ok(W.validAdvance(j,j.target));console.log("Fractional calendar start accepted");}
