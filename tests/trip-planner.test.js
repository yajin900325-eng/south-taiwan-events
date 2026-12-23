/* 一日遊規劃核心自動化測試：node tests/trip-planner.test.js */
"use strict";
const assert=require("assert");
const TP=require("../trip-planner.js");
let passed=0,failed=0;
function test(name,fn){try{fn();passed++;console.log("PASS",name)}
 catch(e){failed++;console.log("FAIL",name,"-",e.message)}}
const helpers={
 coordInfo(it){if(it.coord)return{coord:it.coord,level:"verified",label:"已驗證位置"};
  if(it.city)return{coord:[23.48,120.45],level:"approx",label:"概略位置"};
  return{coord:null,level:"unknown",label:"位置待確認"}},
 idOf(it){return it.title?"e:"+it.title:"p:"+it.city+"|"+it.name},
 isFav(it){return !!it.fav}};
const place=(name,over)=>Object.assign({name,city:"嘉義",area:"西區",type:"景點",
 category:"博物館",hours:"每日 09:00-21:00",price:"免費",tags:["室內"],desc:"",
 coord:[23.48,120.45],rating:4.6,reviews:1000},over||{});
const baseSettings={cities:["嘉義"],date:"2026-12-26",startTime:"08:00",endTime:"20:00",
 transport:"car",people:2,pace:"moderate",
 startPoint:{coord:[23.48,120.45],level:"approx"},
 endPoint:{coord:[23.48,120.45],level:"approx"}};
const manyPlaces=[
 place("早餐店A",{type:"美食",category:"早餐",hours:"05:30-11:00",price:"約80元"}),
 place("景點A"),place("景點B",{coord:[23.49,120.46]}),
 place("午餐店A",{type:"美食",category:"小吃",hours:"11:00-14:00，17:00-21:00",price:"約150元"}),
 place("甜點店A",{type:"美食",category:"咖啡甜點",hours:"10:00-20:00",price:"約180元"}),
 place("晚餐店A",{type:"美食",category:"餐廳",hours:"17:00-22:00",price:"約350元"})];

test("公休日解析與排除",()=>{
 assert.strictEqual(TP.parseHours("週二至週日 10:00-18:00，週一休館","2026-12-28").closed,true);
 assert.strictEqual(TP.parseHours("週二至週日 10:00-18:00，週一休館","2026-12-26").closed,false);
 const r=TP.planTrip({places:[place("週六公休館",{hours:"週一至週五 09:00-17:00，週六公休"})],
  events:[],settings:baseSettings,helpers});
 assert.ok(!r.stops.some(s=>s.item.name==="週六公休館"))});
test("多段營業時間",()=>{
 const p=TP.parseHours("11:00-14:00，17:00-21:00","2026-12-26");
 assert.deepStrictEqual(p.segments,[[660,840],[1020,1260]]);
 assert.strictEqual(TP.fitInHours(p,15*60,60,90).ok,false); /* 15:00 空檔不可 */
 assert.strictEqual(TP.fitInHours(p,17*60,60,90).ok,true)});
test("星期別營業時間",()=>{
 const p=TP.parseHours("週二至週五 09:00-17:00，週六至週日 09:00-18:00，週一休館","2026-12-26");
 assert.deepStrictEqual(p.segments,[[540,1080]])});
test("營業時間未知標示",()=>{
 const r=TP.planTrip({places:[place("未知時間景點",{hours:"時間未公布"})],
  events:[],settings:Object.assign({},baseSettings,{meals:{breakfast:false,lunch:false,dinner:false}}),helpers});
 assert.ok(r.issues.some(i=>i.type==="hours-unknown"&&/出發前請確認/.test(i.msg)))});
test("固定場次活動優先錨定",()=>{
 const ev={title:"晚間演唱會",city:"嘉義",category:"音樂",startDate:"2026-12-26",
  endDate:"2026-12-26",timeText:"19:00-21:00",venue:"文化中心",feeText:"免費",tags:[],
  coord:[23.48,120.45]};
 const r=TP.planTrip({places:manyPlaces,events:[ev],
  settings:Object.assign({},baseSettings,{endTime:"22:00"}),helpers});
 const s=r.stops.find(x=>x.item.title==="晚間演唱會");
 assert.ok(s,"應排入固定場次");assert.strictEqual(s.start,19*60)});
test("活動日期不符不選",()=>{
 const ev={title:"別日演唱會",city:"嘉義",category:"音樂",startDate:"2026-12-27",
  endDate:"2026-12-27",timeText:"19:00-21:00",venue:"文化中心",feeText:"免費",tags:[]};
 const r=TP.planTrip({places:manyPlaces,events:[ev],settings:baseSettings,helpers});
 assert.ok(!r.stops.some(s=>s.item.title))});
test("交通時間不足：遠距站點不硬塞",()=>{
 const far=place("超遠景點",{coord:[24.5,121.5],rating:5,reviews:9999});
 const r=TP.planTrip({places:[far],events:[],
  settings:Object.assign({},baseSettings,{startTime:"09:00",endTime:"12:00",
   meals:{breakfast:false,lunch:false,dinner:false}}),helpers});
 assert.ok(!r.stops.some(s=>s.item.name==="超遠景點")||r.finish<=12*60)});
test("跨日行程",()=>{
 const st=TP.normalizeSettings({date:"2026-12-31",startTime:"18:00",endTime:"01:00"});
 assert.strictEqual(st.endMin,25*60);
 const ev={title:"跨年晚會",city:"嘉義",category:"音樂",startDate:"2026-12-31",
  endDate:"2027-01-01",timeText:"18:00至翌日00:30",venue:"市府廣場",feeText:"免費",tags:[],
  coord:[23.48,120.45]};
 const r=TP.planTrip({places:manyPlaces,events:[ev],
  settings:Object.assign({},baseSettings,{date:"2026-12-31",startTime:"16:00",endTime:"01:00"}),helpers});
 assert.ok(r.stops.some(s=>s.item.title==="跨年晚會"));
 assert.ok(r.finish<=25*60)});
test("預算不足提醒且未知費用不計零",()=>{
 assert.strictEqual(TP.parseCost("未公布").known,false);
 assert.strictEqual(TP.parseCost("$").known,false);
 const stops=[{item:place("貴餐廳",{type:"美食",category:"餐廳",price:"全票 900 元"}),dur:60},
  {item:place("未知價景點",{price:"未公布"}),dur:60}];
 const r=TP.scheduleStops(stops,Object.assign({},baseSettings,{budgetPerPerson:500}),helpers);
 assert.strictEqual(r.totals.knownPerPerson,900);
 assert.strictEqual(r.totals.unknownCostCount,1);
 assert.ok(r.issues.some(i=>i.type==="budget"))});
test("超時自動減站",()=>{
 const stops=[1,2,3,4].map(i=>({item:place("景點"+i),dur:180,priority:50,label:"景點"}));
 const r=TP.planTrip({places:manyPlaces,events:[],
  settings:Object.assign({},baseSettings,{startTime:"09:00",endTime:"13:00"}),helpers});
 assert.ok(r.finish<=13*60,"finish="+r.finish);
 assert.ok(r.stops.length<6)});
test("三餐在合理時段",()=>{
 const r=TP.planTrip({places:manyPlaces,events:[],settings:baseSettings,helpers});
 for(const s of r.stops){if(!s.meal)continue;
  const[w0,w1]=TP.MEAL_WINDOWS[s.meal];
  assert.ok(s.start>=w0&&s.start<=w1,s.meal+" start="+s.start)}});
test("不重複同一地點",()=>{
 const r=TP.planTrip({places:manyPlaces,events:[],settings:baseSettings,helpers});
 const ids=r.stops.map(s=>helpers.idOf(s.item));
 assert.strictEqual(new Set(ids).size,ids.length)});
test("多縣市候選",()=>{
 const r=TP.planTrip({places:[place("台南景點",{city:"台南",coord:[22.99,120.2]})],
  events:[],settings:Object.assign({},baseSettings,{cities:["嘉義","台南"],
   meals:{breakfast:false,lunch:false,dinner:false}}),helpers});
 assert.ok(r.stops.some(s=>s.item.city==="台南"))});
test("收藏優先",()=>{
 const r=TP.planTrip({places:[place("普通景點",{rating:4.9,reviews:5000}),
   place("收藏景點",{rating:4.0,reviews:10,fav:true})],events:[],
  settings:Object.assign({},baseSettings,{meals:{breakfast:false,lunch:false,dinner:false},
   endTime:"12:00"}),helpers});
 assert.strictEqual(r.stops[0].item.name,"收藏景點")});
test("機車/大眾不用開車時間冒充",()=>{
 const a={coord:[23.48,120.45],level:"verified"},b={coord:[23.58,120.55],level:"verified"};
 const car=TP.travelEstimate(a,b,"car"),scooter=TP.travelEstimate(a,b,"scooter"),
  transit=TP.travelEstimate(a,b,"transit");
 assert.ok(scooter.min>car.min&&/機車/.test(scooter.label));
 assert.ok(transit.min>car.min&&/大眾運輸/.test(transit.label))});
test("停業地點不選",()=>{
 const r=TP.planTrip({places:[place("已歇業景點",{desc:"已歇業"})],events:[],
  settings:Object.assign({},baseSettings,{meals:{breakfast:false,lunch:false,dinner:false}}),helpers});
 assert.strictEqual(r.stops.length,0)});
test("總計含距離/交通/停留/等待/已知花費",()=>{
 const r=TP.planTrip({places:manyPlaces,events:[],settings:baseSettings,helpers});
 assert.ok(r.totals.travelMin>0&&r.totals.stayMin>0&&r.totals.km!=null);
 assert.ok(r.totals.knownPerPerson>0&&r.totals.knownTotal===r.totals.knownPerPerson*2);
 assert.ok(r.stops.every(s=>s.reason))});

test("第五階段：固定時間彼此衝突顯示具體原因且不改固定時間",()=>{
 const stops=[{item:place("固定A"),dur:120,fixedStart:9*60,userFixed:true,locked:true},
  {item:place("固定B"),dur:60,fixedStart:10*60,userFixed:true,locked:true}];
 const r=TP.scheduleStops(stops,baseSettings,helpers);
 const issue=r.issues.find(i=>/固定時間 10:00 與前一站衝突/.test(i.msg));
 assert.ok(issue,"應有具體衝突原因");assert.ok(/重疊 \d+ 分鐘/.test(issue.msg));
 assert.ok(/未更動/.test(issue.msg));
 assert.strictEqual(stops[1].fixedStart,10*60)});
test("第五階段：固定時間與前站不重疊時等待不衝突",()=>{
 const stops=[{item:place("早站"),dur:60},{item:place("固定站"),dur:60,fixedStart:12*60,userFixed:true}];
 const r=TP.scheduleStops(stops,baseSettings,helpers);
 assert.ok(!r.issues.some(i=>/衝突/.test(i.msg)));
 assert.strictEqual(r.stops[1].start,12*60)});
test("第五階段：只換此站優先附近同類型且時間符合",()=>{
 const cur=place("原博物館",{category:"博物館"});
 const near=place("附近博物館",{category:"博物館",coord:[23.481,120.451],rating:4.0,reviews:10});
 const far=place("遠方博物館",{category:"博物館",coord:[23.9,120.9],rating:5,reviews:9999});
 const closedAtTarget=place("附近公園",{category:"公園",coord:[23.4805,120.4505],
  hours:"每日 18:00-20:00",rating:5,reviews:9999});
 const r=TP.pickReplacement({places:[far,closedAtTarget,near],settings:baseSettings,helpers,
  used:new Set(),prevCoord:[23.48,120.45],nextCoord:[23.482,120.452],
  targetStart:10*60,current:cur,slot:{kind:"spot",dur:90}});
 assert.strictEqual(r.item.name,"附近博物館");
 assert.ok(/同分類|同類型/.test(r.reason))});
test("第五階段：鎖定與手動站重新生成保留備註固定停留",()=>{
 const lockedStop={item:place("鎖定景點"),label:"景點",icon:"camera",dur:75,index:1,
  locked:true,manual:false,note:"先買票",fixed:true,startMin:11*60,fixedStart:11*60,
  reason:"我指定"};
 const manualStop={item:place("手動景點",{coord:[23.49,120.46]}),label:"景點",icon:"camera",
  dur:45,index:2,locked:false,manual:true,note:"朋友推薦",fixed:false,startMin:null};
 const r=TP.planTrip({places:manyPlaces,events:[],settings:baseSettings,helpers,
  lockedStops:[lockedStop,manualStop]});
 const a=r.stops.find(x=>x.item.name==="鎖定景點");
 const b=r.stops.find(x=>x.item.name==="手動景點");
 assert.ok(a&&a.locked&&a.note==="先買票"&&a.dur===75&&a.fixedStart===11*60);
 assert.ok(b&&b.manual&&b.note==="朋友推薦"&&b.dur===45)});
console.log("\n"+passed+" passed, "+failed+" failed");
process.exit(failed?1:0);
