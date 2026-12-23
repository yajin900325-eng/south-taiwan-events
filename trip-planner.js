/* TripPlanner — 一日遊可行性規劃核心（獨立模組，可於瀏覽器與 Node 測試）
   原則：不捏造座標/營業時間/費用；未知就標未知；交通一律標估算；
   機車/大眾運輸用各自估算方式，不以開車時間冒充。 */
(function(root,factory){const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 root.TripPlanner=api})(typeof self!=="undefined"?self:this,function(){
"use strict";
const PACES={
 leisure:{label:"悠閒",buffer:20,spotDur:105,mealDur:75,dessertDur:60,maxStops:5},
 moderate:{label:"適中",buffer:10,spotDur:90,mealDur:65,dessertDur:50,maxStops:6},
 compact:{label:"緊湊",buffer:5,spotDur:75,mealDur:55,dessertDur:45,maxStops:8}};
const MEAL_WINDOWS={breakfast:[390,630],lunch:[660,840],dinner:[1020,1230]};
const MEAL_LABEL={breakfast:"早餐",lunch:"午餐",dinner:"晚餐"};
/* 各交通方式自己的估算速度（km/h）與固定等待；皆為估算，非即時路況/班表 */
const TRANSPORT_EST={
 car:{speed:32,wait:0,label:"開車估算值"},
 scooter:{speed:26,wait:0,label:"機車估算值（非開車路線）"},
 transit:{speed:18,wait:10,label:"大眾運輸估算值（含候車，未查班表）"},
 walk:{speed:4.5,wait:0,label:"步行估算值"}};
function haversine(a,b){if(!a||!b)return null;const R=6371,
 dLa=(b[0]-a[0])*Math.PI/180,dLo=(b[1]-a[1])*Math.PI/180,
 h=Math.sin(dLa/2)**2+Math.cos(a[0]*Math.PI/180)*Math.cos(b[0]*Math.PI/180)*Math.sin(dLo/2)**2;
 return 2*R*Math.asin(Math.sqrt(h))}
function parseClock(s){const m=String(s||"").match(/^(\d{1,2}):(\d{2})$/);
 return m?(+m[1])*60+(+m[2]):null}
function fmtClock(min){min=((Math.round(min)%1440)+1440)%1440;
 return String(Math.floor(min/60)).padStart(2,"0")+":"+String(min%60).padStart(2,"0")}
function weekdayOf(dateStr){const[y,m,d]=String(dateStr).split("-").map(Number);
 return new Date(y,m-1,d).getDay()}
/* ---------- 營業時間解析 ---------- */
const WD="日一二三四五六";
function clauseWeekdays(clause){
 /* 回傳 Set(0-6) 或 null（未指定星期） */
 const range=clause.match(/週([日一二三四五六])\s*(?:至|到|-|~)\s*週?([日一二三四五六])/);
 if(range){const s=new Set();let a=WD.indexOf(range[1]),b=WD.indexOf(range[2]);
  /* 週二至週日：2..6,0 */let cur=a;for(let i=0;i<7;i++){s.add(cur);if(cur===b)break;cur=(cur+1)%7}
  return s}
 if(/每日|每天|天天|全年/.test(clause))return new Set([0,1,2,3,4,5,6]);
 if(/平日/.test(clause))return new Set([1,2,3,4,5]);
 if(/假日|週末/.test(clause))return new Set([0,6]);
 const list=[...clause.matchAll(/週([日一二三四五六])/g)].map(m=>WD.indexOf(m[1]));
 return list.length?new Set(list):null}
function timeRanges(text){const out=[];
 const re=/(\d{1,2}):(\d{2})\s*(?:-|–|—|~|至)\s*(?:翌日|次日)?\s*(\d{1,2}):(\d{2})/g;
 let m;while((m=re.exec(text))){let s=(+m[1])*60+(+m[2]),e=(+m[3])*60+(+m[4]);
  if(e<=s)e+=1440;out.push([s,e])}
 return out}
function isPermanentlyClosed(item){const t=[item&&item.name,item&&item.title,
 item&&item.hours,item&&item.desc,(item&&item.tags||[]).join(" ")].filter(Boolean).join(" ");
 return /永久停業|已歇業|歇業|永久關閉|已停業|停業中/.test(t)}
/* parseHours(hoursText, dateStr, holidays)
   -> {known, closed, segments:[[start,end]...], approx, reason}
   segments 可多段；end 可 >1440（跨午夜）。無法可靠判斷 known=false。 */
function parseHours(hoursText,dateStr,holidays){
 const h=String(hoursText||"").trim();
 if(!h||/未公布|未公告/.test(h)&&!/全天|24/.test(h))
  return{known:false,closed:false,segments:[],reason:"營業時間未公布"};
 const wd=weekdayOf(dateStr),wdCh=WD[wd];
 const isHoliday=holidays&&holidays.has?holidays.has(dateStr):false;
 const clauses=h.split(/[；;。\n]/).flatMap(c=>c.split(/，(?![^（]*）)/)).map(c=>c.trim()).filter(Boolean);
 /* 公休判斷：含當日星期（或國定假日）且含休館/公休等詞的子句 */
 for(const c of clauses){
  if(/(公休|休館|休息|店休|不開放|不營業|休園)/.test(c)){
   const days=clauseWeekdays(c);
   if(days&&days.has(wd))return{known:true,closed:true,segments:[],reason:"週"+wdCh+"公休"};
   if(isHoliday&&/國定假日/.test(c))return{known:true,closed:true,segments:[],reason:"國定假日休館"};
   if(!days&&/^(公休|休館|暫停營業)/.test(c))
    return{known:true,closed:true,segments:[],reason:"目前公休"}}}
 if(/24\s*小時|全天開放|全日開放|全天候/.test(h)&&!/依|不一/.test(h))
  return{known:true,closed:false,segments:[[0,1440]],reason:"全天開放"};
 /* 依子句星期適用性蒐集時段 */
 let applicable=[],unspecified=[],anyWeekdayClause=false;
 for(const c of clauses){
  const ranges=timeRanges(c);if(!ranges.length)continue;
  const days=clauseWeekdays(c);
  if(days){anyWeekdayClause=true;if(days.has(wd))applicable.push(...ranges)}
  else unspecified.push(...ranges)}
 let segments=applicable.length?applicable:unspecified;
 if(!segments.length){
  if(anyWeekdayClause)return{known:true,closed:true,segments:[],reason:"週"+wdCh+"未營業"};
  return{known:false,closed:false,segments:[],reason:"營業時間無法可靠判讀"}}
 segments=segments.sort((a,b)=>a[0]-b[0])
  .filter((s,i,arr)=>i===0||s[0]!==arr[i-1][0]||s[1]!==arr[i-1][1]);
 return{known:true,closed:false,segments,approx:/約|左右/.test(h),
  reason:"營業 "+segments.map(s=>fmtClock(s[0])+"–"+fmtClock(s[1])).join("、")}}
/* 在 arrival 抵達、停留 dur，檢查是否落在某段營業時間內；可等待開門（上限 maxWait） */
function fitInHours(parsed,arrival,dur,maxWait){
 if(parsed.closed)return{ok:false,closed:true,wait:0,start:arrival};
 if(!parsed.known)return{ok:true,unknown:true,wait:0,start:arrival};
 let best=null;
 for(const[s,e]of parsed.segments){
  /* 跨午夜段：凌晨抵達也可能落在前一日的段內 */
  for(const off of[0,1440]){const ss=s-off,ee=e-off;
   const start=Math.max(arrival,ss),wait=start-arrival;
   if(wait<=(maxWait==null?90:maxWait)&&start+dur<=ee)
    if(!best||wait<best.wait)best={ok:true,wait,start,segment:[s,e]}}}
 return best||{ok:false,wait:0,start:arrival}}
/* ---------- 費用解析：未知不計零 ---------- */
function parseCost(text){
 const t=String(text||"").trim();
 if(!t||/未公布|未公告/.test(t))return{known:false,amount:null,label:"費用未知"};
 if(/免費|免門票|免費入場|免費入園|免費參觀/.test(t)&&!/另計|另購/.test(t))
  return{known:true,amount:0,label:"免費"};
 const nums=[...t.matchAll(/(\d[\d,]*)\s*元/g)].map(m=>+m[1].replace(/,/g,""));
 const dollar=t.match(/(?:NT\$|\$)\s*(\d[\d,]*)\s*(?:-|~|至)\s*(\d[\d,]*)/);
 if(dollar)return{known:true,amount:Math.round(((+dollar[1].replace(/,/g,""))+(+dollar[2].replace(/,/g,"")))/2),
  min:+dollar[1].replace(/,/g,""),max:+dollar[2].replace(/,/g,""),label:"約 "+dollar[1]+"–"+dollar[2]+" 元（估算）"};
 if(nums.length===1)return{known:true,amount:nums[0],
  label:(/起|約|內/.test(t)?"約 ":"")+nums[0]+" 元"};
 if(nums.length>1){const mn=Math.min(...nums),mx=Math.max(...nums);
  return{known:true,amount:Math.round((mn+mx)/2),min:mn,max:mx,label:"約 "+mn+"–"+mx+" 元（估算）"}}
 if(/免費|免門票/.test(t))return{known:true,amount:0,label:"免費（部分另計，未知部分不計入）",partial:true};
 return{known:false,amount:null,label:"費用未知"}}
function itemCost(item){return parseCost(item.title?item.feeText:item.price)}
/* ---------- 活動場次 ---------- */
function eventTime(e,dateStr){
 /* 回傳 {fixed,start,end}；展覽類單一「開始」視為開館時間、非固定場次 */
 const sched=(e.schedule||[]).filter(s=>typeof s==="string");
 const md=dateStr?((+dateStr.slice(5,7))+"/"+(+dateStr.slice(8,10))):null;
 for(const s of sched){if(md&&s.includes(md)){
   const r=timeRanges(s);const single=s.match(/(\d{1,2}):(\d{2})/);
   if(r.length)return{fixed:true,start:r[0][0],end:r[0][1]};
   if(single)return{fixed:true,start:(+single[1])*60+(+single[2]),end:null}}}
 const t=String(e.timeText||"");
 const r=timeRanges(t);
 /* 多日展覽/市集/燈飾的時間範圍是開放時間、非固定場次，不強制錨定開場 */
 const singleDay=e.startDate===e.endDate;
 if(r.length&&(singleDay||e.category==="音樂"||/演唱會|跨年|晚會/.test(e.title||"")))
  return{fixed:true,start:r[0][0],end:r[0][1]};
 if(r.length)return{fixed:false,start:r[0][0],end:r[0][1]};
 const single=t.match(/(\d{1,2}):(\d{2})/);
 if(single&&(singleDay||e.category==="音樂"||/演唱會|跨年|晚會/.test(e.title||"")))
  return{fixed:true,start:(+single[1])*60+(+single[2]),end:null};
 if(single)return{fixed:false,start:(+single[1])*60+(+single[2]),end:null};
 return{fixed:false,start:null,end:null}}
/* ---------- 交通估算 ---------- */
function travelEstimate(from,to,transport,helpers){
 /* from/to: {coord,level}；無座標回傳未知估算並標示資料不足 */
 const est=TRANSPORT_EST[transport]||TRANSPORT_EST.car;
 if(!from||!to||!from.coord||!to.coord)
  return{min:20,km:null,known:false,label:"交通資料不足，時間為粗估值"};
 const straight=haversine(from.coord,to.coord);
 const km=straight*1.35; /* 道路距離粗估係數 */
 const min=Math.max(3,Math.round(km/est.speed*60))+est.wait;
 const approx=from.level!=="verified"||to.level!=="verified";
 return{min,km,known:true,approx,
  label:est.label+(approx?"（概略位置）":"（直線距離推估）")}}
/* ---------- 分類輔助 ---------- */
const isEvent=it=>!!(it&&it.title);
const isBreakfast=p=>/早餐|早點/.test(p.category||"")||(p.tags||[]).includes("早餐");
const isDessert=p=>/咖啡|甜點|冰|豆花|茶飲|飲料/.test(p.category||"");
function itemName(it){return it.title||it.name||""}
function prefMatch(item,prefs){if(!prefs||!prefs.length)return 0;
 const hay=[item.category,item.type,(item.tags||[]).join(" "),item.desc,item.name].filter(Boolean).join(" ");
 return prefs.filter(p=>hay.includes(p)).length}
function normalizeSettings(s){
 s=s||{};const pace=PACES[s.pace]?s.pace:"moderate";
 let startMin=s.startMin!=null?s.startMin:parseClock(s.startTime||"08:00");
 let endMin=s.endMin!=null?s.endMin:parseClock(s.endTime||"20:00");
 if(startMin==null)startMin=480;if(endMin==null)endMin=1200;
 if(endMin<=startMin)endMin+=1440; /* 跨日行程 */
 return{cities:(s.cities&&s.cities.length?s.cities:[s.city||"嘉義"]).slice(),
  date:s.date,startMin,endMin,transport:TRANSPORT_EST[s.transport]?s.transport:"car",
  budgetPerPerson:(s.budgetPerPerson==null||s.budgetPerPerson===""||isNaN(+s.budgetPerPerson))
   ?null:+s.budgetPerPerson,
  people:Math.max(1,+s.people||1),
  spotPrefs:s.spotPrefs||[],foodPrefs:s.foodPrefs||[],
  meals:Object.assign({breakfast:true,lunch:true,dinner:true},s.meals||{}),
  favFirst:s.favFirst!==false,pace,seed:+s.seed||0,
  startPoint:s.startPoint||null,endPoint:s.endPoint||null,
  holidays:s.holidays||null}}
/* ---------- 排程：給定站點序列，計算抵達/等待/開始/結束與問題 ---------- */
function scheduleStops(stops,settings,helpers){
 const st=normalizeSettings(settings),pace=PACES[st.pace];
 const issues=[];let clock=st.startMin,prev=st.startPoint,prevName="出發地點",prevEnd=st.startMin;
 let totalTravel=0,totalWait=0,totalStay=0,totalKm=0,kmKnown=true;
 const legs=[],scheduled=[];
 stops.forEach((stop,i)=>{
  const ci=helpers.coordInfo(stop.item);
  const leg=travelEstimate(prev,ci,st.transport,helpers);
  legs.push(Object.assign({to:i,fromName:prevName},leg));
  totalTravel+=leg.min;if(leg.km==null)kmKnown=false;else totalKm+=leg.km;
  if(!leg.known)issues.push({type:"transport",stop:i,
   msg:itemName(stop.item)+"：交通資料不足，通勤時間為粗估值"});
  let arrival=clock+leg.min,start=arrival,wait=0;
  if(stop.desiredStart!=null&&start<stop.desiredStart){wait+=stop.desiredStart-start;start=stop.desiredStart}
  const dur=stop.dur||60;
  if(stop.fixedStart!=null){ /* 固定時間錨定：不擅改使用者固定/鎖定時間 */
   const tol=stop.userFixed?0:5;
   if(arrival>stop.fixedStart+tol)issues.push({type:"time",stop:i,
    msg:itemName(stop.item)+"：固定時間 "+fmtClock(stop.fixedStart)+
     " 與前一站衝突——「"+prevName+"」"+fmtClock(prevEnd)+" 結束，交通約 "+
     leg.min+" 分鐘，最早 "+fmtClock(arrival)+" 抵達，重疊 "+
     (arrival-stop.fixedStart)+" 分鐘。未更動你設定的固定時間，請提早前站、縮短停留或調整固定時間"});
   start=Math.max(arrival,stop.fixedStart);wait=start-arrival}
  else if(stop.meal&&MEAL_WINDOWS[stop.meal]){
   const[w0,w1]=MEAL_WINDOWS[stop.meal];
   /* 跨日：晚餐窗口可能落在 +1440 */
   let ws=w0,we=w1;if(start>we&&start-we>720){ws+=1440;we+=1440}
   if(start<ws){wait=ws-start;start=ws}
   if(start>we)issues.push({type:"time",stop:i,
    msg:MEAL_LABEL[stop.meal]+"安排在 "+fmtClock(start)+"，不在合理用餐時段（"+
     fmtClock(w0)+"–"+fmtClock(w1)+"）"})}
  if(!isEvent(stop.item)){
   const parsed=parseHours(stop.item.hours,st.date,st.holidays);
   if(parsed.closed)issues.push({type:"time",stop:i,
    msg:itemName(stop.item)+"："+parsed.reason+"，當日不營業"});
   else if(!parsed.known)issues.push({type:"hours-unknown",stop:i,
    msg:itemName(stop.item)+"：營業時間未知，出發前請確認"});
   else{const fit=fitInHours(parsed,start,dur,120);
    if(fit.ok&&fit.wait>0){wait+=fit.wait;start=fit.start}
    else if(!fit.ok)issues.push({type:"time",stop:i,
     msg:itemName(stop.item)+"："+fmtClock(start)+"–"+fmtClock(start+dur)+
      " 不在營業時間內（"+parsed.reason+"）"})}}
  else{
   if(!(stop.item.startDate<=st.date&&st.date<=stop.item.endDate))
    issues.push({type:"time",stop:i,msg:itemName(stop.item)+"：活動日期不含旅遊日期"})}
  const end=start+dur;
  scheduled.push(Object.assign({},stop,{arrival,start,end,wait,leg}));
  totalWait+=wait;totalStay+=dur;
  clock=end+pace.buffer;prevEnd=end;prev=ci;prevName=itemName(stop.item)});
 const endLeg=travelEstimate(prev,st.endPoint||st.startPoint,st.transport,helpers);
 legs.push(Object.assign({to:stops.length,fromName:prevName},endLeg));
 totalTravel+=endLeg.min;if(endLeg.km==null)kmKnown=false;else totalKm+=endLeg.km;
 const finish=stops.length?clock-pace.buffer+endLeg.min:st.startMin;
 if(finish>st.endMin)issues.push({type:"time",stop:-1,
  msg:"預計 "+fmtClock(finish)+" 抵達結束地點，超出預計結束時間 "+fmtClock(st.endMin)});
 /* 費用 */
 let knownPerPerson=0,unknownCount=0;
 stops.forEach(s=>{const c=itemCost(s.item);
  if(c.known)knownPerPerson+=c.amount;else unknownCount++});
 if(st.budgetPerPerson!=null&&knownPerPerson>st.budgetPerPerson)
  issues.push({type:"budget",stop:-1,msg:"已知費用每人約 "+knownPerPerson+
   " 元，已超出每人預算 "+st.budgetPerPerson+" 元"+(unknownCount?"（另有 "+unknownCount+" 站費用未知）":"")});
 else if(st.budgetPerPerson!=null&&unknownCount)
  issues.push({type:"budget",stop:-1,msg:"已知費用每人約 "+knownPerPerson+" 元，另有 "+
   unknownCount+" 站費用未知（未計為零），總花費可能超出預算 "+st.budgetPerPerson+" 元，請預留緩衝"});
 return{stops:scheduled,legs,issues,finish,
  totals:{travelMin:totalTravel,waitMin:totalWait,stayMin:totalStay,
   km:kmKnown?Math.round(totalKm*10)/10:null,kmKnown,
   knownPerPerson,knownTotal:knownPerPerson*st.people,unknownCostCount:unknownCount}}}
/* ---------- 候選評分（透明準則，非隨機、非準確率宣稱） ---------- */
function candidateScore(item,ctx){
 const ci=ctx.helpers.coordInfo(item);let s=0;const reasons=[];
 if(ci.level==="verified"){s+=30;reasons.push("真實座標")}
 else if(ci.level==="approx")s+=8;
 if(ctx.settings.favFirst&&ctx.helpers.isFav(item)){s+=45;reasons.push("你的收藏")}
 const pref=prefMatch(item,ctx.prefs);
 if(pref){s+=pref*18;reasons.push("符合偏好")}
 if(item.rating){s+=item.rating*6;if(item.rating>=4.5)reasons.push("評價 "+item.rating)}
 if(item.reviews)s+=Math.min(item.reviews,3000)/200;
 if((item.tags||[]).some(t=>t==="室內"||t==="遮蔭"))s+=4;
 if(ctx.distKm!=null){s-=ctx.distKm*2.2;
  if(ctx.distKm<=3)reasons.push("離上一站近（約 "+ctx.distKm.toFixed(1)+" km 估算）")}
 const cost=itemCost(item);
 if(cost.known&&cost.amount===0){s+=6;reasons.push("免費")}
 if(ctx.hoursKnown)s+=8;else reasons.push("營業時間待確認");
 /* seed 只做同分附近的輪替，讓重新生成有變化，不宣稱較佳 */
 if(ctx.settings.seed)s+=((hashStr(ctx.helpers.idOf(item)+":"+ctx.settings.seed)%100)/100)*6;
 return{score:s,reasons}}
function hashStr(s){let h=5381;for(const c of String(s))h=((h<<5)+h+c.charCodeAt(0))>>>0;return h}
/* ---------- 生成 ---------- */
function buildSlots(st){
 const pace=PACES[st.pace];let slots=[];
 const push=(kind,label,icon,dur,target,meal)=>slots.push({kind,label,icon,dur,target,meal:meal||null});
 if(st.meals.breakfast&&st.startMin<MEAL_WINDOWS.breakfast[1]&&st.endMin>MEAL_WINDOWS.breakfast[0]+30)
  push("breakfast","早餐","croissant",Math.min(pace.mealDur,60),
   Math.max(st.startMin,450),"breakfast");
 if(st.startMin<720)push("spot","上午景點","camera",pace.spotDur,Math.max(st.startMin+60,570));
 if(st.meals.lunch&&st.startMin<MEAL_WINDOWS.lunch[1]&&st.endMin>MEAL_WINDOWS.lunch[0]+45)
  push("lunch","午餐","utensils",pace.mealDur,720,"lunch");
 if(st.startMin<1020)push("spot","下午景點","landmark",pace.spotDur,840);
 if(st.startMin<1080)push("dessert","咖啡甜點","coffee",pace.dessertDur,960);
 if(st.pace==="compact"&&st.endMin-st.startMin>=600)
  push("spot","傍晚景點","sunset",pace.spotDur,1050);
 if(st.meals.dinner&&st.endMin>MEAL_WINDOWS.dinner[0]+45)
  push("dinner","晚餐","moon-star",pace.mealDur,1110,"dinner");
 if(st.endMin>=1290&&st.pace!=="leisure")
  push("spot","夜間景點","sparkles",60,1230);
 slots=slots.filter(s=>s.target<st.endMin-20);
 while(slots.length>pace.maxStops){let idx=slots.findIndex(s=>s.kind==="dessert");
  if(idx<0)idx=slots.map((s,i)=>s.kind==="spot"?i:-1).filter(i=>i>=0).pop();
  if(idx==null||idx<0)break;slots.splice(idx,1)}
 return slots}
function poolForSlot(slot,places,st){
 const inCities=places.filter(p=>st.cities.includes(p.city)&&!isPermanentlyClosed(p));
 if(slot.kind==="breakfast")return inCities.filter(p=>p.type==="美食"&&isBreakfast(p));
 if(slot.kind==="lunch"||slot.kind==="dinner")
  return inCities.filter(p=>p.type==="美食"&&!isBreakfast(p)&&!isDessert(p));
 if(slot.kind==="dessert")return inCities.filter(p=>p.type==="美食"&&isDessert(p));
 return inCities.filter(p=>p.type==="景點")}
function pickFixedEvent(events,st,helpers,used){
 const cands=events.filter(e=>st.cities.includes(e.city)
   &&e.startDate<=st.date&&st.date<=e.endDate&&!isPermanentlyClosed(e)
   &&(Date.parse(e.endDate)-Date.parse(e.startDate))<=30*864e5) /* 長期常設演出不錨定 */
  .map(e=>({e,t:eventTime(e,st.date)}))
  .filter(x=>x.t.fixed&&x.t.start!=null)
  .map(x=>{let start=x.t.start;
    if(start<st.startMin&&start+1440<st.endMin)start+=1440; /* 跨午夜場次 */
    return{e:x.e,start,end:x.t.end!=null?(x.t.end<x.t.start?x.t.end+1440:x.t.end):start+90}})
  .filter(x=>x.start>=st.startMin+20&&x.start+45<=st.endMin&&!used.has(helpers.idOf(x.e)));
 if(!cands.length)return null;
 cands.sort((a,b)=>{
  const favA=st.favFirst&&helpers.isFav(a.e)?1:0,favB=st.favFirst&&helpers.isFav(b.e)?1:0;
  if(favA!==favB)return favB-favA;
  const verA=helpers.coordInfo(a.e).level==="verified"?1:0,
        verB=helpers.coordInfo(b.e).level==="verified"?1:0;
  if(verA!==verB)return verB-verA;
  return a.start-b.start});
 return cands[0]}
function planTrip(input){
 const st=normalizeSettings(input.settings),helpers=input.helpers;
 const places=input.places||[],events=input.events||[];
 const pace=PACES[st.pace],issues=[];
 const used=new Set(),stops=[];
 /* 鎖定站先保留 */
 const locked=(input.lockedStops||[]).filter(s=>s&&s.item);
 locked.forEach(s=>used.add(helpers.idOf(s.item)));
 /* 固定場次活動優先錨定 */
 const fixed=pickFixedEvent(events,st,helpers,used);
 let slots=buildSlots(st);
 if(fixed){
  const dur=Math.min(Math.max(45,Math.min(fixed.end-fixed.start,240)),
   st.endMin-fixed.start-15); /* 不超出預計結束時間，可提早離場 */
  slots.push({kind:"event",label:"固定場次活動",icon:"calendar-days",dur,
   target:fixed.start,fixedStart:fixed.start,item:fixed.e});
  slots.sort((a,b)=>a.target-b.target);
  /* 與固定場次重疊的餐點時段保留、由排程檢查衝突；站數上限仍守 */
  if(slots.length>pace.maxStops){const keep=slots.filter(s=>s.kind==="event"||s.meal);
   slots=keep.concat(slots.filter(s=>s.kind!=="event"&&!s.meal)
    .slice(0,Math.max(0,pace.maxStops-keep.length)))
    .sort((a,b)=>a.target-b.target)}}
 let clock=st.startMin,prev=st.startPoint,knownCost=0;
 for(const slot of slots){
  if(stops.length>=pace.maxStops)break;
  if(slot.kind==="event"){
   const leg=travelEstimate(prev,helpers.coordInfo(slot.item),st.transport,helpers);
   const arrival=clock+leg.min;
   if(arrival>slot.fixedStart+5){issues.push({type:"time",
     msg:itemName(slot.item)+" 固定場次 "+fmtClock(slot.fixedStart)+
      "，依目前行程預計 "+fmtClock(arrival)+" 才抵達，已略過此活動以免錯過場次"});continue}
   stops.push({item:slot.item,label:slot.label,icon:slot.icon,dur:slot.dur,
    fixedStart:slot.fixedStart,reason:"固定場次 "+fmtClock(slot.fixedStart)+"，優先安排避免錯過",
    priority:100});
   used.add(helpers.idOf(slot.item));
   const c=itemCost(slot.item);if(c.known)knownCost+=c.amount;
   clock=Math.max(arrival,slot.fixedStart)+slot.dur+pace.buffer;
   prev=helpers.coordInfo(slot.item);continue}
  let pool=poolForSlot(slot,places,st).filter(p=>!used.has(helpers.idOf(p)));
  if(slot.kind==="spot")pool=pool.concat(events.filter(e=>st.cities.includes(e.city)
   &&e.startDate<=st.date&&st.date<=e.endDate&&!isPermanentlyClosed(e)
   &&!used.has(helpers.idOf(e))&&!eventTime(e,st.date).fixed));
  const prefs=slot.kind==="spot"?st.spotPrefs:st.foodPrefs;
  const evaluated=[];
  for(const p of pool){
   let parsed;
   if(isEvent(p)){const et=eventTime(p,st.date);
    parsed=et.start!=null&&et.end!=null
     ?{known:true,closed:false,segments:[[et.start,et.end]],reason:"活動時間 "+fmtClock(et.start)+"–"+fmtClock(et.end)}
     :{known:false,closed:false,segments:[],reason:"活動時段未公布"}}
   else parsed=parseHours(p.hours,st.date,st.holidays);
   if(parsed.closed)continue; /* 公休不選 */
   const ci=helpers.coordInfo(p);
   const leg=travelEstimate(prev,ci,st.transport,helpers);
   let target=slot.target;
   const nextFixed=slots.slice(slots.indexOf(slot)+1).find(x=>x.kind==="event");
   if(nextFixed)target=Math.min(target,nextFixed.fixedStart-slot.dur-pace.buffer-15);
   const arrival=Math.max(clock+leg.min,target);
   let start=arrival,wait=0;
   if(slot.meal){const[w0,w1]=MEAL_WINDOWS[slot.meal];
     let ws=w0,we=w1;if(start>we&&start-we>720){ws+=1440;we+=1440}
     if(start<ws){wait+=ws-start;start=ws}
     if(start>we)continue} /* 錯過用餐時段不硬塞 */
   const fit=fitInHours(parsed,start,slot.dur,90);
   if(!fit.ok)continue; /* 不符合營業時間不選 */
   wait+=fit.wait;start=fit.start;
   const end=start+slot.dur;
   const nf=slots.slice(slots.indexOf(slot)+1).find(x=>x.kind==="event");
   if(nf&&end+pace.buffer+15>nf.fixedStart)continue; /* 不犧牲固定場次 */
   /* 預留回結束地點時間，避免超時 */
   const backLeg=travelEstimate(ci,st.endPoint||st.startPoint,st.transport,helpers);
   if(end+backLeg.min>st.endMin)continue;
   const cost=itemCost(p);
   if(st.budgetPerPerson!=null&&cost.known&&knownCost+cost.amount>st.budgetPerPerson)
    continue; /* 已知費用超預算者不選，改找替代 */
   const distKm=prev&&prev.coord&&ci.coord?haversine(prev.coord,ci.coord)*1.35:null;
   const{score,reasons}=candidateScore(p,{settings:st,helpers,prefs,distKm,
     hoursKnown:parsed.known});
   evaluated.push({p,score,reasons,start,end,wait,leg,cost,parsed})}
  evaluated.sort((a,b)=>b.score-a.score||itemName(a.p).localeCompare(itemName(b.p)));
  const pick=evaluated[0];
  if(!pick){issues.push({type:"time",msg:slot.label+
    "：在營業時間／預算／結束時間條件下找不到可行地點，已減少此站（不強行填滿）"});continue}
  const reasonBits=pick.reasons.slice();
  if(slot.meal)reasonBits.unshift(MEAL_LABEL[slot.meal]+"時段內");
  if(pick.parsed.known)reasonBits.push(pick.parsed.reason);
  stops.push({item:pick.p,label:slot.label,icon:slot.icon,dur:slot.dur,meal:slot.meal,
   reason:reasonBits.join("・")||"符合當日條件",
   priority:slot.meal?80:50});
  used.add(helpers.idOf(pick.p));
  if(pick.cost.known)knownCost+=pick.cost.amount;
  clock=pick.end+pace.buffer;prev=helpers.coordInfo(pick.p)}
 /* 鎖定/手動站併回原位置附近，完整保留固定時間、停留、備註與自訂資料 */
 locked.slice().sort((a,b)=>(a.index||0)-(b.index||0)).forEach(s=>{
  if(stops.some(x=>helpers.idOf(x.item)===helpers.idOf(s.item)))return;
  const at=Math.max(0,Math.min(s.index!=null?s.index:stops.length,stops.length));
  stops.splice(at,0,Object.assign({},s,{locked:!!s.locked,manual:!!s.manual,
   priority:90,reason:s.reason||(s.locked?"你鎖定的地點":"你手動加入的地點")}))});
 let result=scheduleStops(stops,st,helpers);
 /* 超出結束時間：自動移除低優先站尋找可行方案 */
 let guard=0;
 while(result.finish>st.endMin&&result.stops.length>1&&guard++<10){
  const removable=result.stops.map((s,i)=>({s,i}))
   .filter(x=>!x.s.locked&&!x.s.manual&&x.s.fixedStart==null)
   .sort((a,b)=>(a.s.priority||50)-(b.s.priority||50)||b.s.dur-a.s.dur);
  if(!removable.length)break;
  const drop=removable[0];
  issues.push({type:"time",msg:"行程超出預計結束時間，已自動移除「"+
   itemName(drop.s.item)+"」尋找可行方案"});
  stops.splice(drop.i,1);
  result=scheduleStops(stops,st,helpers)}
 result.issues=issues.concat(result.issues);
 result.settings=st;
 return result}
/* 換一個：同類別、符合當日條件的替代候選 */
function pickReplacement(input){
 const st=normalizeSettings(input.settings),helpers=input.helpers;
 const slot=input.slot,used=input.used||new Set();
 const pool=poolForSlot(slot,input.places||[],st)
  .filter(p=>!used.has(helpers.idOf(p)));
 const prefs=slot.kind==="spot"?st.spotPrefs:st.foodPrefs;
 const evaluated=[];
 for(const p of pool){
  const parsed=parseHours(p.hours,st.date,st.holidays);
  if(parsed.closed)continue;
  /* 時間符合：已知營業時間須容納目標抵達+停留（容許等開門60分） */
  if(input.targetStart!=null&&parsed.known){
   const fit=fitInHours(parsed,input.targetStart,slot.dur||60,60);
   if(!fit.ok)continue}
  const ci=helpers.coordInfo(p);
  const distPrev=input.prevCoord&&ci.coord?haversine(input.prevCoord,ci.coord)*1.35:null;
  const distNext=input.nextCoord&&ci.coord?haversine(ci.coord,input.nextCoord)*1.35:null;
  const distKm=distPrev!=null||distNext!=null?(distPrev||0)+(distNext||0):null;
  const{score:base,reasons}=candidateScore(p,{settings:st,helpers,prefs,distKm,
   hoursKnown:parsed.known});
  let score=base;
  /* 同類型優先、附近優先（前後站距離合計） */
  const cur=input.current;
  if(cur){if(p.type&&cur.type&&p.type===cur.type){score+=25;reasons.unshift("同類型")}
   if(p.category&&cur.category&&p.category===cur.category){score+=20;reasons.unshift("同分類 "+p.category)}}
  if(distKm!=null&&distKm<=5)reasons.unshift("離前後站近（合計約 "+distKm.toFixed(1)+" km 估算）");
  if(parsed.known)reasons.push("營業時間符合");
  evaluated.push({p,score,reasons,parsed,distKm})}
 evaluated.sort((a,b)=>b.score-a.score||itemName(a.p).localeCompare(itemName(b.p)));
 if(!evaluated.length)return null;
 const pick=evaluated[Math.min(input.offset||0,evaluated.length-1)];
 return{item:pick.p,reason:pick.reasons.join("・")||"符合當日條件"}}
return{PACES,MEAL_WINDOWS,MEAL_LABEL,TRANSPORT_EST,haversine,parseClock,fmtClock,
 parseHours,fitInHours,parseCost,itemCost,eventTime,isPermanentlyClosed,
 travelEstimate,normalizeSettings,scheduleStops,planTrip,pickReplacement,
 isBreakfast,isDessert,buildSlots};
});
