(function(root) {
  "use strict";
  const DAY = 1440;
  const START = 8 * 60;
  const MONTH = 7;
  const YEAR = 12 * MONTH;
  const SLOT = 240;
  const OFFLINE_LIMIT = 12 * 60 * 60 * 1000;
  const WEEK = ["Segunda","Terça","Quarta","Quinta","Sexta","Sábado","Domingo"];
  const SEASONS = ["Inverno","Primavera","Verão","Outono"];
  const LABELS = ["Ensolarado","Parcialmente nublado","Nublado","Chuva leve","Chuva intensa",
    "Tempestade","Período seco","Vendaval","Tempestade de poeira"];
  const between = (a,b,t) => a+(b-a)*t;
  const smooth = t => t*t*(3-2*t);
  const numeric = (value,fallback) => Number.isFinite(value)&&value>=0?value:fallback;

  function restore(raw,now,seed) {
    const data = raw?.version===1 ? raw : {};
    const rate = Math.max(1000,Math.min(60000,numeric(data.rate,5000)));
    const elapsed = numeric(data.elapsed,0);
    const stamp = numeric(data.stamp,now);
    // Retain the wall-clock high-water mark after a backward adjustment.
    return {version:1,rate,seed:Number.isInteger(data.seed)?data.seed:seed,
      elapsed:elapsed+Math.min(OFFLINE_LIMIT,Math.max(0,now-stamp))/rate,stamp:Math.max(stamp,now)};
  }

  function beginAdvance(elapsed,days,now){
    if(![1,3,7,84].includes(days)||!Number.isFinite(elapsed)||elapsed<0||!Number.isFinite(now))return null;
    return {version:1,initial:elapsed,target:elapsed+days*DAY,step:days===84?60:days===7?30:15,interval:days===84?130:150,due:now};
  }
  function validAdvance(raw,elapsed){
    return !!raw&&raw.version===1&&[1,3,7,84].some(d=>Number.isFinite(raw.target)&&Math.abs(raw.target-raw.initial-d*DAY)<1e-6&&raw.step===(d===84?60:d===7?30:15)&&raw.interval===(d===84?130:150))&&Number.isFinite(raw.initial)&&raw.initial>=0&&Number.isFinite(raw.due)&&raw.due>=0&&Number.isFinite(elapsed)&&elapsed>=raw.initial&&elapsed<=raw.target;
  }
  function advanceBudget(raw,elapsed,now,cap=8){
    if(!validAdvance(raw,elapsed)||!Number.isFinite(now)||elapsed>=raw.target||now<raw.due)return 0;
    return Math.min(Math.max(1,Math.floor(cap)),Math.ceil((raw.target-elapsed)/raw.step),1+Math.floor((now-raw.due)/raw.interval));
  }
  function calendar(elapsed) {
    const minute = Math.floor(elapsed+START);
    const index = Math.floor(minute/DAY);
    const month = Math.floor(index/MONTH)%12+1;
    const seasonIndex = Math.floor((month%12)/3);
    return {index,day:index%MONTH+1,month,year:1880+Math.floor(index/YEAR),
      weekday:WEEK[index%7],season:SEASONS[seasonIndex],seasonIndex,
      hour:Math.floor(minute%DAY/60),minute:minute%60};
  }

  function random(seed,slot,channel) {
    let value = (seed ^ Math.imul(slot,0x9e3779b9) ^ Math.imul(channel,0x85ebca6b))>>>0;
    value = Math.imul(value^(value>>>16),0x7feb352d);
    value = Math.imul(value^(value>>>15),0x846ca68b);
    return ((value^(value>>>16))>>>0)/4294967296;
  }

  function weatherSlot(seed,slot) {
    const {seasonIndex} = calendar(Math.max(0,slot*SLOT-START));
    const wet = [.23,.34,.18,.26][seasonIndex];
    const chance = random(seed,slot,1);
    const kind = chance<wet*.14?5:chance<wet*.36?4:chance<wet?3:
      chance<wet+.11?2:chance<wet+.24?1:chance>.965?8:chance>.91?7:chance>.79?6:0;
    const temperature = [2,22,33,23][seasonIndex]+(random(seed,slot,2)-.5)*9;
    const angle = random(seed,slot,3)*2*Math.PI;
    const speed = [1.4,2.2,3.1,4.1,6.2,10,2.9,12,15][kind];
    const snow=seasonIndex===0&&temperature<0&&[3,4,5].includes(kind)?[0,0,0,.3,.65,1][kind]:0;
    return {kind,label:snow?(snow>.6?"Neve intensa":"Neve leve"):LABELS[kind],snow,cloud:[.08,.35,.72,.78,.89,1,.12,.45,.55][kind],
      humidity:[.27,.34,.53,.72,.87,.94,.14,.26,.12][kind],
      rain:snow?0:[0,0,0,.25,.66,1,0,0,0][kind],temperature,
      dust:[.06,0,0,0,0,0,.24,.38,1][kind],x:Math.sin(angle)*speed,z:Math.cos(angle)*speed};
  }

  function weather(seed,elapsed) {
    const time = (elapsed+START)/SLOT;
    const slot = Math.floor(time);
    const current = weatherSlot(seed,slot), previous = weatherSlot(seed,slot-1);
    const blend = smooth(Math.min(1,(time-slot)*5));
    for (const key of ["cloud","humidity","rain","snow","temperature","dust","x","z"]) {
      current[key] = between(previous[key],current[key],blend);
    }
    current.speed = Math.hypot(current.x,current.z);
    current.from = (Math.atan2(-current.x,-current.z)*180/Math.PI+360)%360;
    return {...current,slot};
  }

  function light(elapsed) {
    const hour = ((elapsed+START)%DAY)/60;
    const elevation = Math.sin((hour-6)*Math.PI/12);
    return {elevation,daylight:smooth(Math.min(1,Math.max(0,(elevation+.13)/.70))),
      warmth:Math.exp(-Math.abs(elevation)*7),
      phase:hour<5?"Madrugada":hour<7?"Amanhecer":hour<11?"Manhã":
        hour<13?"Meio-dia":hour<17?"Tarde":hour<19?"Entardecer":"Noite"};
  }

  function career(raw,elapsed,cash,migrated) {
    if (raw?.version===1 && Array.isArray(raw.days) && Array.isArray(raw.months) && Array.isArray(raw.events)) return raw;
    return {version:1,since:elapsed,migrated,days:[],months:[],events:[],invested:0,upgrades:0,
      recordCash:cash,income:0,expenses:0,produced:0};
  }

  function entry(log,elapsed,label) {
    log.events.push({elapsed,label});
    if(log.events.length>60)log.events.shift();
  }

  function sample(log,elapsed,stats,cash,delta=0,produced=0) {
    const date = calendar(elapsed);
    const income = Math.max(delta,0), expense = Math.max(-delta,0);
    log.income+=income;
    log.expenses+=expense;
    log.produced+=produced;
    for (const [list,key,limit] of [[log.days,date.index,90],[log.months,Math.floor(date.index/MONTH),36]]) {
      if(list.at(-1)?.key!==key)list.push({key,elapsed,income:0,expense:0});
      if(list.length>limit)list.shift();
      const row=list.at(-1);
      row.income+=income;
      row.expense+=expense;
      Object.assign(row,{cash,pop:stats.pop,happy:stats.satisfaction,level:stats.level});
    }
  }

  const api = {DAY,MONTH,YEAR,SLOT,restore,beginAdvance,validAdvance,advanceBudget,calendar,weather,weatherSlot,light,career,entry,sample};
  if(typeof module!=="undefined")module.exports=api;
  else root.FrontierWorld=api;
})(globalThis);
