const assert=require('node:assert/strict');
require('../sim.js');
globalThis.LivingTown=require('../town.js');
const C=City,T=LivingTown,city=C.newCity('Catarina');
city.cash=9000;
for(let x=4;x<=11;x++)assert.ok(C.build(city,'road',x,8));
for(const [type,x,z] of [['house',4,7],['house',5,7],['house',6,7],['fire',4,9],['tower',5,9],['mill',6,9],['saloon',7,9]])assert.ok(C.build(city,type,x,z));
const original=C.level(city);
T.initialize(city,C,true,0);
assert.equal(C.level(city),original);
assert.equal(T.progression(47).level,1);
assert.equal(T.progression(48).level,2);
assert.equal(T.progression(144).level,3);
const people=T.residents(city,C);
assert.equal(people.length,36);
assert.equal(people.length,C.stats(city).pop);
assert.deepEqual(T.residents(city,C),people);
assert.ok(people.some(p=>p.age==='criança')&&people.some(p=>p.age==='idoso'));
city.town.auto=false;
const staff=T.workforce(city,C,people);
assert.equal(staff.sites.get('4,9').staff.length,0);
const fire=staff.hire('4,9');
const lumber=staff.hire('6,9');
assert.notEqual(fire.id,lumber.id);
assert.equal(fire.age,'adulto');
assert.deepEqual(T.route(city,C,'4,9','6,7').map(t=>t.type),['road','road','road']);
assert.equal(T.routine(lumber,staff.sites.get('6,9'),{hour:10,minute:0}),'Trabalhando');
assert.equal(T.routine(lumber,staff.sites.get('6,9'),{hour:22,minute:0}),'Em casa');
assert.equal(T.routine(lumber,staff.sites.get('6,9'),{hour:19,minute:25}),'Em lazer');
assert.equal(T.routine(people.find(p=>p.age==='idoso'),null,{hour:19,minute:25}),'Em lazer');
assert.equal(T.routine(people.find(p=>p.age==='criança'),null,{hour:22,minute:0}),'Dormindo');
for(let sequence=0;sequence<8;sequence++){
 const walk=T.leisurePath(city,C,'4,8',2,sequence,[]);
 assert.ok(walk.length>=2);
 assert.ok(walk.every(tile=>tile.type==='road'));
 assert.ok(walk.slice(1).every((tile,i)=>Math.abs(tile.x-walk[i].x)+Math.abs(tile.z-walk[i].z)===1));
}
assert.deepEqual(T.leisurePath(city,C,'4,7',2,0,[]),[]);

const daylight={hour:2,minute:0,index:1}, weather={humidity:.2,speed:7,rain:0};
const operation=T.activity(city,daylight,staff,C.stats(city),weather);
assert.equal(operation.effective['4,9'].present,1);
assert.equal(operation.effective['6,9'].rate,0);
assert.ok(C.produce(city,6,9));
C.tick(city,operation);
assert.equal(city.queue[0].left,8);
city.town.nextCheck=1000;
const event={id:3,type:'fire',key:'6,7',severity:2,status:'waiting',started:10};
city.town.events.push(event);
const transitions=[];
const step=elapsed=>T.eventTick(city,C,people,staff,operation.effective,weather,elapsed,e=>transitions.push(e.status));
step(12);
assert.equal(event.team,fire.id);
step(event.due);
step(event.due);
assert.deepEqual(transitions,['travel','work','done']);
assert.ok(event.reward>0);
const migrated=C.restore(JSON.stringify(city));
T.initialize(migrated,C,true,240);
assert.equal(migrated.name,'Catarina');
assert.equal(migrated.town.hires[fire.id],'4,9');
assert.ok(C.remove(migrated,4,9));
T.workforce(migrated,C,T.residents(migrated,C),false);
assert.equal(migrated.town.hires[fire.id],undefined);
console.log('Stable household IDs, manual employment, access, shifts, production gating, dispatch, XP and migration OK');

// Exact legacy census, five-person new households, caregiver eligibility, connected school seats and crime model.
const familyCity=C.newCity("Escola");familyCity.cash=10000;T.initialize(familyCity,C,false,0);for(let x=3;x<=10;x++)assert.ok(C.build(familyCity,"road",x,8));for(const [type,x,z] of [["house",3,7],["house",4,7],["house",5,7],["tower",6,7],["school",7,7]])assert.ok(C.build(familyCity,type,x,z));const families=T.residents(familyCity,C);assert.equal(families.length,15);assert.equal(C.stats(familyCity).pop,15);assert.equal(new Set(families.map(p=>p.familyId)).size,3);assert.ok(families.some(p=>p.caregiver&&!p.eligible));const teachers=T.workforce(familyCity,C,families);const demo=T.demographics(families,teachers,familyCity.town.hires);assert.equal(demo.population,demo.children+demo.adults+demo.elders);assert.equal(demo.active,demo.employed+demo.unemployed);assert.ok(families.filter(p=>p.age!=="adulto"||p.caregiver).every(p=>!familyCity.town.hires[p.id]));const edu=T.education(familyCity,C,families,teachers,C.stats(familyCity));assert.ok(edu.enrolled>0&&edu.enrolled<=edu.capacity&&edu.enrolled<=edu.students);assert.ok([...edu.assignments].every(([id,key])=>families.find(p=>p.id===id).years>=6&&key==="7,7"));assert.equal(T.schoolRoutine(families.find(p=>edu.assignments.has(p.id)),"7,7",{hour:10,minute:0}),"Estudando");assert.ok(T.theftRisk(1)<T.theftRisk(0)&&T.theftRisk(1)>0);assert.ok(C.remove(familyCity,6,8));const disconnected=T.workforce(familyCity,C,families);assert.equal(T.education(familyCity,C,families,disconnected,C.stats(familyCity)).enrolled,0);assert.equal(C.stats(C.restore(JSON.stringify(familyCity))).pop,15);console.log("Census, households, caregivers, school access, enrolment and theft risk OK");
// All 24 hours, shortage reporting, automatic dispatch and medical transport with a single reward.
const emergency=C.newCity("Plantões");emergency.cash=50000;emergency.wood=100;for(let x=2;x<=12;x++)assert.ok(C.build(emergency,"road",x,8));for(let x=2;x<=8;x++)assert.ok(C.build(emergency,"house",x,7));T.initialize(emergency,C,true,0);emergency.town.xp=10000;for(const [type,x] of [["tower",2],["wind",3],["fire",4],["clinic",5],["sheriff",6],["hall",7]])assert.ok(C.build(emergency,type,x,9));const ep=T.residents(emergency,C),es=T.workforce(emergency,C,ep);for(const key of ["4,9","5,9","6,9"]){const site=es.sites.get(key);assert.ok(T.shiftCoverage(site).every(shift=>shift.staff>0));for(let hour=0;hour<24;hour++)assert.ok(site.staff.some(person=>T.routine(person,site,{hour,minute:0})==="Trabalhando"));}
const oldCap=es.sites.get("7,9").capacity;assert.ok(C.upgrade(emergency,7,9));assert.equal(T.workforce(emergency,C,ep).sites.get("7,9").capacity,oldCap+2);
const op=T.activity(emergency,{hour:3,minute:0,index:1},es,C.stats(emergency),weather);const medical={id:90,type:"illness",key:"3,7",patient:ep.find(p=>p.home==="3,7").id,severity:2,status:"waiting",started:100};const burning={id:91,type:"fire",key:"4,7",severity:2,status:"waiting",started:100};emergency.town.events=[medical,burning];emergency.town.nextCheck=99999;const run=at=>T.eventTick(emergency,C,ep,es,op.effective,weather,at,()=>{});run(100);assert.equal(medical.status,"travel");assert.equal(burning.status,"travel");assert.notEqual(medical.team,burning.team);assert.ok(medical.route.length>0);run(120);assert.equal(medical.status,"work");run(160);assert.equal(medical.status,"travel");assert.equal(medical.leg,"return");run(180);assert.equal(medical.status,"work");run(220);assert.equal(medical.status,"done");assert.equal(burning.status,"done");const cash=emergency.cash,xp=emergency.town.xp;run(250);assert.equal(emergency.cash,cash);assert.equal(emergency.town.xp,xp);console.log("24h staffing, 03h simultaneous automatic dispatch, medical round trip and municipal upgrade OK");
// Reproduce reported 10:54 in a small 36-resident legacy town without a school.
const morning={hour:10,minute:54};
const free=people.filter(p=>!city.town.hires[p.id]&&(p.age==="idoso"||p.age==="criança"&&p.years>=6));
assert.ok(free.length>0);assert.ok(free.every(p=>T.routine(p,null,morning)==="Em lazer"));
assert.equal(T.routine(lumber,staff.sites.get('6,9'),morning),"Trabalhando");
assert.equal(T.routine(people.find(p=>p.age==="idoso"),null,{hour:3,minute:0}),"Dormindo");
assert.equal(T.schoolRoutine(families.find(p=>edu.assignments.has(p.id)),"7,7",morning),"Estudando");
console.log("10:54 daytime civilian outings, work, school and night rest OK");

const living=C.newCity("Gerações");living.cash=50000;living.wood=200;for(let x=2;x<=14;x++)assert.ok(C.build(living,"road",x,8));for(let x=2;x<=9;x++)assert.ok(C.build(living,"house",x,7));T.initialize(living,C,true,0);for(const [type,x] of [["tower",2],["farm",3],["ranchfood",4],["bakery",5],["butcher",6],["market",7],["tailor",8],["funeral",9],["cemetery",10]])living.tiles[C.key(x,9)]={type,x,z:9,level:1};T.enableLife(living,C,0);const count=C.stats(living).pop;const people0=T.residents(living,C);assert.equal(count,people0.length);const child=people0.find(p=>p.age==="criança"),elder=people0.find(p=>p.age==="idoso");child.ageDays=18*T.LIFE_YEAR-1;elder.ageDays=100*T.LIFE_YEAR-1;const staff0=T.workforce(living,C,people0);const records=[];assert.ok(T.lifeDay(living,C,staff0,C.stats(living),{temperature:-5,snow:1},1,e=>records.push(e)));const after=T.residents(living,C);assert.equal(after.find(p=>p.id===child.id).age,"adulto");assert.ok(!after.find(p=>p.id===elder.id));assert.equal(living.town.life.deaths,1);assert.ok(records.some(e=>e.kind==="death"));assert.equal(C.stats(living).pop,after.length);assert.ok(living.town.life.snowpack>0);assert.ok(!T.lifeDay(living,C,staff0,C.stats(living),{temperature:10},1));assert.deepEqual(C.restore(JSON.stringify(living)),living);console.log("Persistent aging, death, daily needs, snow, population and save OK");
{const buildCity=C.newCity("Obras");buildCity.cash=10000;buildCity.wood=40;for(let x=3;x<12;x++)assert.ok(C.build(buildCity,"road",x,10));for(let x=3;x<7;x++)assert.ok(C.build(buildCity,"house",x,9));assert.ok(C.build(buildCity,"builders",3,11));T.initialize(buildCity,C,true,0);T.enableConstruction(buildCity,0).auto=false;const builders=T.workforce(buildCity,C,T.residents(buildCity,C));const office=builders.sites.get("3,11");assert.ok(office.staff.length);const money=buildCity.cash,wood=buildCity.wood;assert.ok(T.orderConstruction(buildCity,C,"cottage",7,9,"3,11",2,false));assert.equal(buildCity.cash,money-C.catalog.cottage.cost);assert.equal(buildCity.wood,wood-2);assert.equal(C.at(buildCity,7,9),undefined);assert.equal(C.canBuild(buildCity,"house",7,9),false);assert.equal(C.roadQuote(buildCity,{x:7,z:9},{x:7,z:10}).ok,false);assert.ok(T.route(buildCity,C,"3,11","7,9").length);const stages=[],buildOperation={effective:{"3,11":{onDuty:office.staff.map(p=>p.id)}}};T.constructionTick(buildCity,C,builders,{effective:{}},C.stats(buildCity),60);assert.equal(buildCity.town.construction.plots["7,9"].work,0);for(let i=120;i<=660;i+=60)T.constructionTick(buildCity,C,builders,buildOperation,C.stats(buildCity),i,(e,p)=>stages.push(e+":"+p.stage));assert.equal(C.at(buildCity,7,9).type,"cottage");assert.equal(C.at(buildCity,7,9).rotation,2);assert.equal(buildCity.cash,money-C.catalog.cottage.cost);assert.equal(buildCity.wood,wood-2);assert.ok(stages.includes("stage:1")&&stages.includes("stage:2")&&stages.includes("stage:3")&&stages.includes("complete:3"));assert.deepEqual(C.restore(JSON.stringify(buildCity)),buildCity);buildCity.town.construction.auto=true;assert.ok(T.constructionTick(buildCity,C,builders,buildOperation,C.stats(buildCity),720));assert.ok(Object.values(buildCity.town.construction.plots).some(p=>p.auto));const k=Object.keys(buildCity.town.construction.plots)[0];assert.ok(T.cancelConstruction(buildCity,C,k));assert.ok(!buildCity.town.construction.plots[k]);console.log("Construction escrow, real staff, staged works, auto planning, cancellation and save OK");}
{assert.equal(T.districtFor(C,"house"),"residential");assert.equal(T.districtFor(C,"dump"),"waste");assert.equal(T.districtFor(C,"steam"),"energy");assert.equal(new Set(Array.from({length:C.N*C.N},(_,i)=>T.districtAt(C,i%C.N,Math.floor(i/C.N)))).size,9);const q=C.newCity("Lote");q.cash=10000;q.wood=50;for(let x=1;x<7;x++)assert.ok(C.build(q,"road",x,1));assert.ok(C.build(q,"house",2,2));assert.ok(C.build(q,"house",3,2));assert.ok(C.build(q,"tower",4,2));assert.ok(C.build(q,"wind",5,2));const result=C.upgradeBatch(q,"homes",1);assert.equal(result.upgraded.length,2);assert.equal(q.wood,40);assert.equal(C.at(q,2,2).level,2);assert.equal(C.upgradeBatch(q,"homes",1).upgraded.length,0);console.log("District classification and individual batch costs OK");}

{const q=C.newCity("Plano diretor");assert.equal(C.territorySize(q),32);assert.equal(T.landUse(C,8,5),"avenue");assert.equal(T.landUse(C,4,5),"street");assert.equal(T.landUse(C,2,2),"reserve");assert.equal(T.landUse(C,1,2),"plaza");assert.equal(T.landUse(C,1,1),"lot");assert.equal(C.valid(32,20,q),false);assert.equal(T.expandTerritory(q,C),false);q.cash=100000;for(let x=1;x<=20;x++){assert.ok(C.build(q,"road",x,1));assert.ok(C.build(q,"house",x,2));}T.initialize(q,C,true,0);q.town.xp=24*15*14;assert.ok(T.expandTerritory(q,C));assert.equal(q.territory,40);assert.ok(C.build(q,"road",39,20));assert.equal(C.valid(40,20,q),false);assert.deepEqual(C.restore(JSON.stringify(q)),q);assert.ok(T.expandTerritory(q,C));assert.equal(q.territory,48);assert.equal(T.expandTerritory(q,C),false);assert.ok(C.build(q,"road",47,47));assert.equal(C.valid(48,47,q),false);assert.deepEqual(C.restore(JSON.stringify(q)),q);console.log("Plano diretor, compra territorial e migração de save OK");}
