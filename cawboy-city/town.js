(function(root) {
  "use strict";
  const jobs = Object.fromEntries(Object.entries({
    mill:["Serrador",4,3],forge:["Ferreiro",3,4],store:["Caixeiro",4,3],general:["Comerciante",4,3],
    saloon:["Atendente",5,3,15,24],hotel:["Hoteleiro",6,3,12,24],sheriff:["Agente do xerife",4,4,0,24],
    marshal:["Agente do xerife",8,4,0,24],fire:["Bombeiro",4,4,0,24],firecentral:["Bombeiro",8,4,0,24],
    clinic:["Profissional de saúde",4,5,0,24],hospital:["Profissional de saúde",10,5,0,24],
    tower:["Operador de água",3,3,0,24],well:["Operador de água",2,3,0,24],reservoir:["Operador de água",5,4,0,24],
    wind:["Operador de energia",3,4,0,24],coal:["Operador de energia",5,4,0,24],steam:["Operador de energia",6,4,0,24],
    drain:["Sanitarista",3,3],treatment:["Sanitarista",5,4],dump:["Coletor",3,3],sorting:["Triagem",5,3],
    council:["Funcionário municipal",4,3],hall:["Funcionário municipal",6,4],depot:["Almoxarife",4,3],school:["Professor",2,4,8,15],farm:["Agricultor",4,3],ranchfood:["Pecuarista",4,4],bakery:["Padeiro",3,3,6,16],butcher:["Açougueiro",3,4],market:["Feirante",4,3],tailor:["Alfaiate",3,3],funeral:["Agente funerário",3,4],cemetery:["Zelador",2,3],builders:["Construtor / carpinteiro",4,4,7,18]
  }).map(([type,[role,capacity,wage,start=8,end=18]])=>[type,{role,capacity,wage,start,end}]));
  const female=["Ada","Clara","Eva","Inês","Luzia","Rosa","Marta","Amélia"];
  const male=["Elias","Bento","José","Davi","Tomás","Rui","Mateus","Vicente"];
  const surnames=["Silva","Reed","Castro","Vale","Lima","Costa","Brooks","Rocha"];
  const causes={
    fire:{label:"Incêndio",service:"fire"},
    theft:{label:"Furto",service:"security"},
    illness:{label:"Mal-estar",service:"health"}
  };
  const statuses={waiting:"Aguardando equipe",travel:"Equipe a caminho",work:"Em atendimento",done:"Resolvida",closed:"Encerrada"};
  const threshold=level=>24*level*(level-1);
  const progression=xp=>{
    const level=Math.max(1,Math.min(50,Math.floor((1+Math.sqrt(1+Math.max(0,xp)/6))/2)));
    return {level,progress:level===50?100:Math.floor(100*(xp-threshold(level))/(threshold(level+1)-threshold(level))),
      remaining:level===50?0:threshold(level+1)-xp};
  };

  function initialize(city,C,migrated,elapsed) {
    if(city.town?.version!==1){
      city.town={version:1,auto:true,hires:{},events:[],nextId:1,nextCheck:elapsed+85,paidDay:-1,
        xp:migrated?threshold(C.level(city)):0,claims:{
          firstRoad:migrated&&Object.values(city.tiles).some(t=>t.type==="road"),
          firstIndustry:migrated&&Object.values(city.tiles).some(t=>C.catalog[t.type].product)
        }};
    }
    if(!Number.isFinite(city.town.xp)||city.town.xp<0)city.town.xp=0;
  }

  function seededResidents(city,C) {
    const results=[];
    for(const home of Object.values(city.tiles)){
      if(!C.isHome(home.type))continue;
      const homeKey=C.key(home.x,home.z);
      const family=(home.x*29+home.z*43)%surnames.length;
      const offset=home.x*149+home.z*83;
      // Existing lots retain the exact HUD population and stable IDs. New lots start with a five-person household.
      const size=home.familySize===5?5:4;
      for(let slot=0;slot<C.homePopulation(home);slot++){
        const member=slot%size,group=Math.floor(slot/size),pattern=(offset+group)%3;
        const gender=member===0?"M":member===1?"F":(slot+offset)%2?"F":"M",names=gender==="F"?female:male;
        const years=size===5?[35,32,12,8,pattern===2?66:pattern===1?7:4][member]:[35,32,8,66][member];
        const age=years<18?"criança":years>=65?"idoso":"adulto";
        const id=homeKey+"/"+slot;
        const caregiver=size===5&&pattern===0&&member===((offset+group)%2);
        const eligible=age==="adulto"&&(!caregiver||!!city.town?.hires[id]);
        results.push({id,home:homeKey,familyId:homeKey+"#"+group,gender,age,years,eligible,caregiver:caregiver&&!eligible,
          relation:member<2?"responsável":age==="idoso"?"avô/avó":"filho/filha",
          name:names[(offset+slot*3)%names.length]+" "+surnames[(family+group)%surnames.length],
          variant:(offset+slot*3)%19});
      }
    }
    return results;
  }

  const LIFE_YEAR=84;
  const bound=(n,min=0,max=100)=>Math.max(min,Math.min(max,n));
  const chance=value=>{let h=2166136261;for(const ch of String(value))h=Math.imul(h^ch.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
  function enableLife(city,C,day){
    if(city.town.life?.version!==1)city.town.life={version:1,lastDay:day,homes:{},stocks:{},graves:{},pending:[],history:[],births:0,deaths:0,buried:0,departed:0,nextBirth:1,snowpack:0,metrics:{fed:0,hungry:0,cold:0,food:0,meat:0,bread:0}};
    syncLife(city,C);return city.town.life;
  }
  function syncLife(city,C){
    const life=city.town?.life;if(!life)return;
    const byHome=new Map();for(const p of seededResidents(city,C)){if(!byHome.has(p.home))byHome.set(p.home,[]);byHome.get(p.home).push(p);}
    for(const k of Object.keys(life.homes))if(!byHome.has(k)){life.departed+=life.homes[k].members.length;delete life.homes[k];}
    for(const [k,people] of byHome){const h=life.homes[k]??={capacity:0,members:[],pantry:people.length*3,shop:null};
      if(people.length>h.capacity)for(const p of people.slice(h.capacity))h.members.push({...p,ageDays:p.years*LIFE_YEAR+Math.floor(chance(p.id)*LIFE_YEAR),hunger:0,warmth:100,health:100,caregiverOrigin:p.caregiver});
      h.capacity=people.length;}
  }
  function residents(city,C){
    if(!city.town?.life)return seededResidents(city,C);
    syncLife(city,C);const out=[];
    for(const h of Object.values(city.town.life.homes)){
      const young=h.members.some(p=>p.ageDays<6*LIFE_YEAR);
      for(const p of h.members){p.years=Math.floor(p.ageDays/LIFE_YEAR);p.age=p.years<18?"criança":p.years>=65?"idoso":"adulto";
        p.caregiver=!!(young&&p.relation==="responsável"&&p.caregiverOrigin&&!city.town.hires[p.id]);p.eligible=p.age==="adulto"&&!p.caregiver;out.push(p);}
    }return out;
  }
  function lifeDay(city,C,staff,stats,weather,day,report=()=>{}){
    const L=city.town.life;if(!L||day<=L.lastDay)return false;if(day!==L.lastDay+1)throw Error("Life day out of order");syncLife(city,C);
    const links=roadLinks(city,C),groups=new Map(Object.entries(city.tiles).map(([k,v])=>[k,links(v)])),connected=(a,b)=>groups.get(a)?.some(n=>groups.get(b)?.includes(n));
    const sites=[...staff.sites].filter(([k,site])=>site.staff.length&&groups.get(k)?.length&&(!C.catalog[site.tile.type].water||stats.water.served[k])&&(!C.catalog[site.tile.type].power||stats.power.served[k]));
    const stock=k=>L.stocks[k]??={grain:0,meat:0,bread:0,food:0,preparedMeat:0};
    const units=(site,rate)=>Math.max(1,Math.floor(rate*site.tile.level*Math.min(1,site.staff.length/site.capacity)));
    for(const k of Object.keys(L.stocks))if(!city.tiles[k])delete L.stocks[k];
    for(const [k,site] of sites){const c=C.catalog[site.tile.type],b=stock(k);if(c.grain)b.grain=Math.min(200,b.grain+units(site,c.grain));if(c.meat)b.meat=Math.min(150,b.meat+units(site,c.meat));if(c.foodImport)b.food=Math.min(150,b.food+units(site,c.foodImport));}
    for(const [k,site] of sites){const raw=C.catalog[site.tile.type].foodProcess;if(!raw)continue;let left=units(site,18);const b=stock(k),out=raw==="grain"?"bread":"preparedMeat";left=Math.min(left,150-b[out]);for(const [source] of sites){if(!left||!connected(source,k))continue;const from=stock(source),amount=Math.min(left,from[raw]||0);from[raw]-=amount;left-=amount;b[out]+=amount;}}
    const shops=sites.filter(([,site])=>C.catalog[site.tile.type].foodImport||C.catalog[site.tile.type].foodProcess),clothiers=sites.filter(([,site])=>site.tile.type==="tailor");
    const M={fed:0,hungry:0,cold:0,food:0,meat:0,bread:0,grain:0,rawMeat:0};
    const remember=e=>{L.history.push(e);if(L.history.length>120)L.history.shift();report(e);};
    const temp=weather.temperature??12;L.snowpack=bound((L.snowpack||0)+(weather.snow||0)*.48-(temp>3?.18:0),0,1);
    for(const [k,h] of Object.entries(L.homes)){
      const options=shops.filter(([shop])=>connected(k,shop));h.shop=options[0]?.[0]??null;
      const clothing=clothiers.some(([shop])=>connected(k,shop));let heated=temp>=8;if(!heated&&city.wood>0&&temp<4){city.wood--;heated=true;}
      for(const p of h.members){p.ageDays++;let meal=false;
        for(const [shop] of options){const b=stock(shop);for(const product of ["bread","preparedMeat","food"])if(b[product]>0){b[product]--;meal=true;h.shop=shop;break;}if(meal)break;}
        if(!meal&&h.pantry>0){h.pantry--;meal=true;}p.hunger=bound((p.hunger||0)+(meal?-26:17));
        p.warmth=temp>=8?100:bound(64+temp*4+(heated?25:0)+(clothing?18:0)+(city.tiles[k].type==="manor"?8:0));p.health=bound((p.health??100)+(p.hunger>65?-5:1)+(p.warmth<40?-4:0)+(stats.local.health[k]?2:0));
        if(meal)M.fed++;if(p.hunger>50)M.hungry++;if(p.warmth<55)M.cold++;
      }
      const dead=h.members.filter(p=>p.ageDays>=100*LIFE_YEAR||(p.ageDays>=70*LIFE_YEAR&&chance(p.id+"|"+day)<((p.ageDays/LIFE_YEAR-69)/LIFE_YEAR)*.045*(p.health<50?1.8:1)));
      for(const p of dead){delete city.town.hires[p.id];L.deaths++;const e={kind:"death",day,id:p.id,name:p.name,home:k,age:Math.floor(p.ageDays/LIFE_YEAR)};L.pending.push(e);remember(e);}
      if(dead.length){const ids=new Set(dead.map(p=>p.id));h.members=h.members.filter(p=>!ids.has(p.id));}
      const adults=h.members.filter(p=>p.ageDays>=18*LIFE_YEAR&&p.ageDays<48*LIFE_YEAR);
      if(h.members.length<h.capacity&&adults.length>=2&&adults.some(p=>p.gender==="F")&&adults.some(p=>p.gender==="M")&&adults.every(p=>p.health>65)&&chance(k+"|birth|"+day)<.025){const i=L.nextBirth++,parent=adults[0],gender=i%2?"F":"M",names=gender==="F"?female:male,id=k+"/b"+i,name=names[i%names.length]+" "+parent.name.split(" ").at(-1);h.members.push({id,home:k,familyId:parent.familyId,gender,age:"criança",years:0,ageDays:0,eligible:false,caregiver:false,relation:"filho/filha",name,variant:i%19,hunger:0,warmth:100,health:100});L.births++;remember({kind:"birth",day,id,name,home:k});}
    }
    const undertakers=sites.filter(([,site])=>site.tile.type==="funeral").map(([key,site])=>({key,left:site.staff.length})),cemeteries=sites.filter(([,site])=>site.tile.type==="cemetery");
    for(const e of L.pending.slice()){const u=undertakers.find(p=>p.left>0&&connected(e.home,p.key));if(!u)continue;const c=cemeteries.find(([k,site])=>connected(u.key,k)&&(L.graves[k]||0)<C.catalog.cemetery.burial*site.tile.level);if(!c)continue;u.left--;L.graves[c[0]]=(L.graves[c[0]]||0)+1;L.buried++;L.pending.splice(L.pending.indexOf(e),1);remember({kind:"burial",day,id:e.id,name:e.name,home:e.home,cemetery:c[0]});}
    for(const b of Object.values(L.stocks)){M.food+=b.food+b.bread+b.preparedMeat;M.meat+=b.preparedMeat;M.bread+=b.bread;M.grain+=b.grain;M.rawMeat+=b.meat;}L.metrics=M;L.lastDay=day;return true;
  }
  function roadLinks(city,C) {
    const groups=new Map();
    let next=0;
    for(const tile of Object.values(city.tiles)){
      const key=C.key(tile.x,tile.z);
      if(tile.type!=="road"||groups.has(key))continue;
      const todo=[tile];
      groups.set(key,next);
      for(const cell of todo)for(const [x,z] of C.neighbors(cell.x,cell.z)){
        const adjacent=C.at(city,x,z), id=C.key(x,z);
        if(adjacent?.type!=="road"||groups.has(id))continue;
        groups.set(id,next);
        todo.push(adjacent);
      }
      next++;
    }
    return tile=>C.neighbors(tile.x,tile.z).map(([x,z])=>groups.get(C.key(x,z))).filter(n=>n!==undefined);
  }

  function route(city,C,from,to,{startOnRoad=false}={}) {
    const a=city.tiles[from],b=city.tiles[to]||city.town?.construction?.plots?.[to];
    if(!a||!b)return [];
    const endpoints=new Set(C.neighbors(b.x,b.z).map(([x,z])=>C.key(x,z)));
    const todo=[], parents=new Map();
    for(const [x,z] of startOnRoad&&a.type==="road"?[[a.x,a.z]]:C.neighbors(a.x,a.z))if(C.at(city,x,z)?.type==="road"){
      const id=C.key(x,z);
      todo.push([x,z,id]);
      parents.set(id,null);
    }
    for(const [x,z,id] of todo){
      if(endpoints.has(id)){
        const way=[];
        for(let key=id;key!==null;key=parents.get(key))way.unshift(city.tiles[key]);
        return way;
      }
      for(const [nx,nz] of C.neighbors(x,z)){
        const k=C.key(nx,nz);
        if(parents.has(k)||C.at(city,nx,nz)?.type!=="road")continue;
        parents.set(k,id);
        todo.push([nx,nz,k]);
      }
    }
    return [];
  }

  // Find a real connected leisure destination; a stroll never traverses a building or jumps components.
  function leisurePath(city,C,origin,variant,sequence,parks=[]) {
    const start=city.tiles[origin];
    if(start?.type!=="road")return [];
    for(const key of parks){
      const path=route(city,C,origin,key,{startOnRoad:true});
      if(path.length>1&&path.length<=12)return path;
    }
    const todo=[{key:origin,path:[start]}],seen=new Set([origin]),choices=[];
    for(const entry of todo){
      if(entry.path.length>1)choices.push(entry.path);
      if(entry.path.length>=7)continue;
      const last=entry.path[entry.path.length-1];
      for(const [x,z] of C.neighbors(last.x,last.z)){
        const key=C.key(x,z),tile=C.at(city,x,z);
        if(seen.has(key)||tile?.type!=="road")continue;
        seen.add(key);todo.push({key,path:[...entry.path,tile]});
      }
    }
    const longer=choices.filter(path=>path.length>=3),pool=longer.length?longer:choices;
    return pool.length?pool[((variant+sequence)%pool.length+pool.length)%pool.length]:[];
  }

  function workforce(city,C,people,autofill=city.town.auto) {
    const links=roadLinks(city,C), membership=new Map(), byId=new Map(people.map(person=>[person.id,person]));
    const sites=new Map(), open=[];
    for(const tile of Object.values(city.tiles)){
      const k=C.key(tile.x,tile.z), job=jobs[tile.type];
      membership.set(k,links(tile));
      if(!job)continue;
      sites.set(k,{job,capacity:job.capacity+(tile.level-1)*2,staff:[],tile});
    }
    const accessible=(person,key)=>membership.get(person.home)?.some(group=>membership.get(key)?.includes(group));
    for(const [id,site] of Object.entries(city.town.hires)){
      const person=byId.get(id), target=sites.get(site);
      if(person?.eligible&&target&&target.staff.length<target.capacity&&accessible(person,site))target.staff.push(person);
      else delete city.town.hires[id];
    }
    for(const person of people)if(person.eligible&&!city.town.hires[person.id])open.push(person);
    function hire(key) {
      const site=sites.get(key);
      if(!site||site.staff.length>=site.capacity)return null;
      const index=open.findIndex(person=>accessible(person,key));
      if(index<0)return null;
      const [person]=open.splice(index,1);
      site.staff.push(person);
      city.town.hires[person.id]=key;
      return person;
    }
    if(autofill){
      // Fill the first shift across the town before filling additional positions.
      const order=[...sites].sort(([,a],[,b])=>a.job.start-b.job.start);
      // Cover one worker per emergency shift before adding surplus staff.
      for(let slot=0;slot<3&&open.length;slot++)for(const [key,site] of order)if(essential(site)&&site.staff.length<=slot)hire(key);
      for(const [key,site] of order)if(site.tile.type==="builders"&&!site.staff.length)hire(key);
      for(const [key,site] of order)if(["farm","ranchfood","bakery","butcher","market","store","general"].includes(site.tile.type)&&!site.staff.length)hire(key);
      const max=Math.max(0,...order.map(([,site])=>site.capacity));
      for(let slot=0;slot<max&&open.length;slot++)for(const [key,site] of order)if(site.staff.length<=slot)hire(key);
    }
    return {sites,hire};
  }

  function education(city,C,people,staff,stats) {
    const students=people.filter(p=>p.years>=6&&p.years<18);
    const schools=[...staff.sites].filter(([,site])=>site.tile.type==="school").map(([key,site])=>({key,capacity:stats.water.served[key]?Math.min(C.catalog.school.seats*site.tile.level,site.staff.length*12):0,enrolled:0}));
    const assignments=new Map(),cache=new Map();
    for(const student of students){
      const options=[];
      for(const school of schools){
        if(school.enrolled>=school.capacity)continue;
        const k=student.home+"|"+school.key;
        if(!cache.has(k))cache.set(k,route(city,C,student.home,school.key).length);
        const distance=cache.get(k);
        if(distance)options.push({school,distance});
      }
      options.sort((a,b)=>a.distance-b.distance||a.school.key.localeCompare(b.school.key));
      if(options.length){const school=options[0].school;assignments.set(student.id,school.key);school.enrolled++;}
    }
    return {students:students.length,assignments,schools,capacity:schools.reduce((n,a)=>n+a.capacity,0),enrolled:assignments.size,coverage:students.length?assignments.size/students.length:0};
  }
  function demographics(people,staff,hires) {
    const active=people.filter(p=>p.eligible),employed=active.filter(p=>hires[p.id]).length;
    return {population:people.length,families:new Set(people.map(p=>p.familyId)).size,children:people.filter(p=>p.age==="criança").length,adults:people.filter(p=>p.age==="adulto").length,elders:people.filter(p=>p.age==="idoso").length,caregivers:people.filter(p=>p.caregiver).length,active:active.length,employed,unemployed:active.length-employed,vacancies:[...staff.sites.values()].reduce((n,s)=>n+s.capacity-s.staff.length,0)};
  }
  function theftRisk(coverage) {return Math.round(31*(1-.30*Math.max(0,Math.min(1,coverage||0))));}
  function schoolRoutine(person,assignment,date) {
    const h=date.hour+date.minute/60;
    if(assignment&&h>=7&&h<8)return "A caminho da escola";
    if(assignment&&h>=8&&h<15)return "Estudando";
    if(assignment&&h>=15&&h<15.5)return "Retornando";
    return null;
  }
  const essential=site=>["fire","firecentral","sheriff","marshal","clinic","hospital"].includes(site.tile.type);
  const shifts=[{start:22,end:6,label:"22h–06h"},{start:6,end:14,label:"06h–14h"},{start:14,end:22,label:"14h–22h"}];
  const onShift=(hour,shift)=>shift.start>shift.end?hour>=shift.start||hour<shift.end:hour>=shift.start&&hour<shift.end;
  function shiftOf(person,site){return shifts[Math.max(0,site.staff.findIndex(p=>p.id===person.id))%3];}
  function shiftCoverage(site){return shifts.map((shift,i)=>({label:shift.label,staff:site.staff.filter((p,j)=>j%3===i).length}));}
  // Free time is distinct from employment. School and emergency commitments override these outings.
  function daytimeOuting(person,hour) {
    const stagger=(person.variant%5)*.16;
    if(person.age==="criança"&&person.years<6)return false;
    const morning=hour>=8+stagger&&hour<11.8+stagger;
    const afternoon=hour>=13+stagger&&hour<16+stagger;
    return morning||afternoon;
  }
  function routine(person,site,date) {
    const hour=date.hour+date.minute/60, stagger=(person.variant%5)*.11;
    const leisure=person.age==="criança"?hour>=15&&hour<19:hour>=16+stagger&&hour<21;
    if(!site)return hour<6||hour>=21?"Dormindo":leisure||daytimeOuting(person,hour)?"Em lazer":"Em casa";
    const job=site.job;
    if(job.start===0&&job.end===24){
      const shift=shiftOf(person,site);
      if(onShift(hour,shift))return "Trabalhando";
      if((shift.start-hour+24)%24<=1)return "A caminho";
      if((hour-shift.end+24)%24<.5)return "Retornando";
      return hour<6||hour>=23?"Dormindo":leisure||daytimeOuting(person,hour)?"Em lazer":"Em casa";
    }
    const start=job.start+stagger;
    if(hour>=start-.8&&hour<start)return "A caminho";
    if(job.start===8&&hour>=12+stagger&&hour<13+stagger)return "Em pausa";
    if(hour>=start&&hour<job.end+stagger)return "Trabalhando";
    if(hour>=job.end+stagger&&hour<job.end+1+stagger)return "Retornando";
    return hour<6||hour>=23?"Dormindo":leisure||daytimeOuting(person,hour)?"Em lazer":"Em casa";
  }

  function activity(city,date,staff,stats,weather) {
    const effective={}, paused=new Set(city.town.events.filter(event=>!["done","closed"].includes(event.status)&&event.type==="illness").map(event=>event.patient));
    const payroll=Array.from(staff.sites.values()).reduce((sum,site)=>sum+site.staff.length*site.job.wage,0);
    let commerce=0;
    for(const [key,site] of staff.sites){
      const onDuty=site.staff.filter(person=>routine(person,site,date)==="Trabalhando"&&!paused.has(person.id)).map(person=>person.id);
      const present=onDuty.length;
      const c=root.City?.catalog[site.tile.type];
      const utilities=(!c?.water||stats.water.served[key])&&(!c?.power||stats.power.served[key]);
      const rate=utilities?Math.min(1,present/Math.max(1,(site.job.start===0?Math.ceil(site.capacity/3):site.capacity)*.65))*(1-.28*weather.rain):0;
      effective[key]={present,rate,onDuty,utilities};
      if(c?.income)commerce+=Math.round(c.income*site.tile.level*rate);
    }
    const charge=city.town.paidDay<date.index?Math.min(payroll,Math.floor(city.cash*.04)):0;
    if(city.town.paidDay<date.index)city.town.paidDay=date.index;
    return {effective,commerce,charge};
  }

  function eventTick(city,C,people,staff,operating,weather,elapsed,report) {
    const town=city.town, resolved=new Set(["done","closed"]);
    const fireRisk=weather.humidity<.5&&weather.speed>1.5;
    if(elapsed>=town.nextCheck){
      const window=Math.floor(elapsed/85);
      town.nextCheck=elapsed+85;
      if(people.length>=4&&town.events.filter(e=>!resolved.has(e.status)).length<2){
        const roll=((Math.imul(window+1,2654435761)^(city.world?.seed||1))>>>0)%100;
        const fireChance=fireRisk?28:12;
        const educationCoverage=city.town.educationCoverage??0;
        const theftEnd=fireChance+theftRisk(educationCoverage);
        const type=roll<fireChance?"fire":roll<theftEnd?"theft":roll<Math.min(100,theftEnd+21)?"illness":null;
        const eligible=Object.values(city.tiles).filter(tile=>type==="theft"?C.catalog[tile.type].income:C.isHome(tile.type)||type==="fire"&&C.catalog[tile.type].product);
        if(type&&eligible.length){
          const point=eligible[roll%eligible.length], key=C.key(point.x,point.z);
          const patient=type==="illness"?people.find(p=>p.home===key&&p.age==="adulto")?.id:null;
          const event={id:town.nextId++,type,key,patient,severity:roll%3+1,status:"waiting",started:elapsed,team:null,site:null,due:0,reward:0};
          town.events.push(event);
          report(event);
        }
      }
    }
    const busy=new Set(town.events.filter(e=>["travel","work"].includes(e.status)).map(e=>e.team));
    for(const event of town.events){
      if(resolved.has(event.status))continue;
      const alive=city.tiles[event.key];
      if(!alive||event.status==="waiting"&&elapsed-event.started>145+event.severity*20){
        event.status="closed";
        event.cost=alive?Math.min(city.cash,4*event.severity):0;
        city.cash-=event.cost;
        report(event);
        continue;
      }
      if(event.status==="waiting"){
        let candidate=null;
        for(const [key,site] of staff.sites){
          if(C.catalog[site.tile.type].service!==causes[event.type].service||!operating[key]?.present||operating[key].utilities===false)continue;
          if(Math.hypot(site.tile.x-alive.x,site.tile.z-alive.z)>C.catalog[site.tile.type].range)continue;
          const team=site.staff.find(person=>!busy.has(person.id)&&operating[key].onDuty.includes(person.id));
          const path=team?route(city,C,key,event.key):[];
          if(path.length&&(!candidate||path.length<candidate.path.length))candidate={key,team,path};
        }
        if(!candidate)continue;
        event.team=candidate.team.id;
        event.site=candidate.key;
        event.dispatched=elapsed;
        event.leg="outbound";event.departed=elapsed;event.route=candidate.path.map(p=>C.key(p.x,p.z));
        event.due=elapsed+4+candidate.path.length*2;
        event.status="travel";
        busy.add(event.team);
        report(event);
      }else if(!staff.sites.get(event.site)?.staff.some(p=>p.id===event.team)||!route(city,C,event.site,event.key).length){
        event.status="waiting";event.team=null;event.site=null;event.route=[];event.leg=null;report(event);
      }else{
        // A dispatched employee remains reserved through shift change until completion.
        if(event.status==="travel"&&(!event.route?.length||event.route.some(k=>city.tiles[k]?.type!=="road"))){
          const path=route(city,C,event.leg==="return"?event.key:event.site,event.leg==="return"?event.site:event.key);
          event.route=path.map(p=>C.key(p.x,p.z));event.departed=elapsed;event.due=elapsed+4+path.length*2;
          report(event);
        }
        if(elapsed<event.due)continue;
        if(event.status==="travel"){event.status="work";event.due=elapsed+(event.leg==="return"?18:12)+event.severity*4;}
        else if(event.type==="illness"&&event.leg!=="return"){
          const path=route(city,C,event.key,event.site);
          event.leg="return";event.status="travel";event.route=path.map(p=>C.key(p.x,p.z));event.departed=elapsed;event.due=elapsed+4+path.length*2;
        }else {event.status="done";event.reward=12+event.severity*4;city.cash+=event.reward;town.xp+=event.reward;}
        report(event);
      }
    }
    if(town.events.length>30)town.events=town.events.filter(e=>!resolved.has(e.status)).concat(town.events.filter(e=>resolved.has(e.status)).slice(-25));
  }

  const constructionStages=["Preparação do terreno","Fundação","Estrutura","Acabamento"],workLimits=[35,85,165,240];
  function enableConstruction(city,elapsed){
    if(city.town.construction?.version!==1)city.town.construction={version:1,auto:true,manual:false,plots:{},nextPlan:elapsed,last:elapsed,completed:0};
    return city.town.construction;
  }
  function orderConstruction(city,C,type,x,z,office,rotation=null,auto=false){
    const c=city.town.construction,key=C.key(x,z),lot=city.tiles[office],spec=C.catalog[type];
    if(!c||!spec||type==="builders"||!lot||lot.type!=="builders"||Object.keys(c.plots).length>=2||!C.canBuild(city,type,x,z)||!C.adjacentRoad(city,x,z))return false;
    if(spec.unique&&Object.values(c.plots).some(p=>p.type===type))return false;
    const wood=type==="road"?0:Math.max(2,Math.ceil(spec.cost/100)),cash=spec.cost;
    if(city.wood<wood||city.cash-cash<(auto?Math.max(250,Math.floor(city.cash*.20)):0))return false;
    const p={type,x,z,office,rotation,auto,stage:0,work:0,cash,wood,workers:[],status:"Aguardando equipe"};
    c.plots[key]=p;
    if(!route(city,C,office,key).length){delete c.plots[key];return false;}
    city.cash-=cash;city.wood-=wood;return true;
  }
  function cancelConstruction(city,C,key){
    const c=city.town.construction,p=c?.plots[key];if(!p)return false;
    const fraction=Math.max(0,1-p.work/workLimits[3]);
    city.cash+=Math.floor(p.cash*fraction);city.wood=Math.min(C.stats(city).storage,city.wood+Math.floor(p.wood*fraction));delete c.plots[key];return true;
  }
  function constructionTick(city,C,staff,operation,stats,elapsed,report=()=>{}){
    const c=enableConstruction(city,elapsed),delta=Math.max(0,Math.min(60,elapsed-c.last));c.last=elapsed;
    let changed=false;const assigned=new Set();
    for(const [key,p] of Object.entries(c.plots)){
      const office=staff.sites.get(p.office),path=route(city,C,p.office,key),onDuty=operation.effective[p.office]?.onDuty||[];
      p.workers=office?.staff.filter(person=>onDuty.includes(person.id)&&!assigned.has(person.id)).slice(0,2).map(person=>person.id)||[];
      if(!path.length||city.tiles[key])p.workers=[];
      for(const id of p.workers)assigned.add(id);
      p.status=!path.length?"Sem acesso viário":!p.workers.length?"Aguardando equipe":constructionStages[p.stage];
      if(!p.workers.length)continue;
      p.work=Math.min(workLimits[p.stage],p.work+delta*(.65+p.workers.length*.35));
      if(p.work<workLimits[p.stage])continue;
      if(p.stage<3){p.stage++;changed=true;report("stage",p);continue;}
      delete c.plots[key];city.cash+=p.cash;
      if(!C.build(city,p.type,p.x,p.z,p.rotation??undefined)){city.cash-=p.cash;c.plots[key]=p;p.status="Terreno indisponível";continue;}
      c.completed++;changed=true;report("complete",p);
    }
    if(!c.auto||elapsed<c.nextPlan||Object.keys(c.plots).length>=2)return changed;
    c.nextPlan=elapsed+60;
    const offices=[...staff.sites].filter(([,site])=>site.tile.type==="builders"&&site.staff.length);
    if(!offices.length||stats.pop===0)return changed;
    const tiles=Object.values(city.tiles),planned=Object.values(c.plots),count=type=>C.countType(city,type)+planned.filter(p=>p.type===type).length;
    const homes=tiles.filter(p=>C.isHome(p.type)),capacity=homes.reduce((n,p)=>n+C.homePopulation(p),0),candidates=[];
    if(stats.water.capacity<stats.water.demand+6&&!planned.some(p=>C.catalog[p.type].supply))candidates.push("tower");
    if(stats.power.capacity<stats.power.demand+4&&!planned.some(p=>C.catalog[p.type].energy))candidates.push("wind");
    if(!count("store")&&!count("market"))candidates.push("store");
    if(!count("mill"))candidates.push("mill");
    if(city.town.life?.metrics.hungry>0||stats.pop>count("market")*18+count("store")*12+count("general")*10)candidates.push("market","store");
    if(stats.pop>=18&&!count("school"))candidates.push("school");
    if(stats.pop>=30&&!count("clinic"))candidates.push("clinic");
    if(stats.pop>=40&&!count("fire"))candidates.push("fire");
    if(stats.pop>=40&&!count("sheriff"))candidates.push("sheriff");
    if(capacity-stats.pop<Math.max(3,Math.floor(stats.pop*.08))&&stats.water.capacity>=stats.water.demand+2&&stats.power.capacity>=stats.power.demand+1)candidates.push("cottage");
    if(stats.pop>=35&&count("farm")<Math.ceil(stats.pop/70))candidates.push("farm");
    if(count("farm")&&!count("bakery"))candidates.push("bakery");
    if(stats.pop>=60&&!count("ranchfood"))candidates.push("ranchfood");
    if(count("ranchfood")&&!count("butcher"))candidates.push("butcher");
    if(stats.pop>=40&&!count("tailor"))candidates.push("tailor");
    if(city.town.life?.pending.length&&!count("funeral"))candidates.push("funeral");
    if(city.town.life?.pending.length&&!count("cemetery"))candidates.push("cemetery");
    const type=candidates.find(k=>C.unlocked(city,k)&&city.cash-C.catalog[k].cost>=Math.max(250,Math.floor(city.cash*.20)));
    if(!type)return changed;
    if(city.wood<Math.max(2,Math.ceil(C.catalog[type].cost/100))){
      const mill=tiles.find(p=>p.type==="mill"&&staff.sites.get(C.key(p.x,p.z))?.staff.length&&!city.queue.some(q=>q.x===p.x&&q.z===p.z));
      if(mill&&city.cash>300)C.produce(city,mill.x,mill.z);return changed;
    }
    const plots=new Map();
    for(const road of tiles.filter(p=>p.type==="road"))for(const [x,z] of C.neighbors(road.x,road.z))if(C.valid(x,z)&&!C.at(city,x,z)&&!c.plots[C.key(x,z)])plots.set(C.key(x,z),{x,z});
    const [office,site]=offices[0],ordered=[...plots.values()].sort((a,b)=>Math.hypot(a.x-site.tile.x,a.z-site.tile.z)-Math.hypot(b.x-site.tile.x,b.z-site.tile.z));
    const emptyNeighbors=p=>C.neighbors(p.x,p.z).filter(([x,z])=>C.valid(x,z)&&!C.at(city,x,z)&&!c.plots[C.key(x,z)]).length;
    const extension=ordered.find(p=>emptyNeighbors(p)>=2),buildType=ordered.length<=3&&extension?"road":type;
    const pool=buildType==="road"?[extension]:ordered.filter(p=>!C.catalog[type].pollution||homes.every(h=>Math.hypot(h.x-p.x,h.z-p.z)>=2));
    for(const p of pool)if(orderConstruction(city,C,buildType,p.x,p.z,office,null,true)){changed=true;report("order",c.plots[C.key(p.x,p.z)]);break;}
    return changed;
  }
  const api={enableConstruction,orderConstruction,cancelConstruction,constructionTick,constructionStages,initialize,enableLife,syncLife,lifeDay,LIFE_YEAR,progression,jobs,causes,statuses,residents,route,leisurePath,workforce,routine,daytimeOuting,shiftCoverage,education,demographics,schoolRoutine,theftRisk,activity,eventTick};
  if(typeof module!=="undefined")module.exports=api;
  else root.LivingTown=api;
})(globalThis);
