/* 收藏/行程儲存/分享核心測試：node tests/library.test.js */
"use strict";
const assert=require("assert");
const L=require("../library.js");
let passed=0,failed=0;
function test(name,fn){try{fn();passed++;console.log("PASS",name)}
 catch(e){failed++;console.log("FAIL",name,"-",e.message)}}
const trip={name:"台南小旅行",date:"2026-12-26",cities:["台南"],city:"台南",
 startPlace:"台南火車站",endPlace:"",startTime:"08:00",endTime:"20:00",
 transport:"scooter",budget:1200,people:2,pace:"leisure",
 stops:[
  {item:{name:"無名早餐店",city:"台南",area:"中西區・金華路四段46號",type:"美食",
    category:"早餐",hours:"06:00-11:00",price:"約80元",tags:["早餐"],
    coord:[22.9972143,120.1944307]},locked:true,manual:true,note:"想吃蛋餅",
    dur:60,fixed:true,startMin:480,label:"早餐",icon:"croissant",reason:"收藏"},
  {item:{title:"耶誕演唱會",city:"台南",venue:"永華市政中心西側廣場",
    category:"音樂",startDate:"2026-12-24",endDate:"2026-12-24",
    timeText:"18:00-22:30",feeText:"免費",tags:[]},
   locked:false,manual:false,note:"",dur:120,fixed:false,startMin:null,
   label:"活動",icon:"calendar-days",reason:"固定場次"}]};

test("分享 fragment 編碼/解碼往返（含中文、鎖定、固定、備註）",()=>{
 const enc=L.encodeShareTrip(trip);assert.ok(enc.ok,enc.error);
 assert.ok(!/[+/=]/.test(enc.fragment.split(".")[0]),"base64url");
 const dec=L.decodeShareTrip(enc.fragment);assert.ok(dec.ok,dec.error);
 assert.strictEqual(dec.trip.name,"台南小旅行");
 assert.strictEqual(dec.trip.stops.length,2);
 assert.strictEqual(dec.trip.stops[0].locked,true);
 assert.strictEqual(dec.trip.stops[0].fixed,true);
 assert.strictEqual(dec.trip.stops[0].startMin,480);
 assert.strictEqual(dec.trip.stops[0].note,"想吃蛋餅");
 assert.deepStrictEqual(dec.trip.stops[0].item.coord,[22.9972143,120.1944307]);
 assert.strictEqual(dec.trip.transport,"scooter")});
test("分享連結竄改/截斷校驗失敗",()=>{
 const enc=L.encodeShareTrip(trip);
 const bad=enc.fragment.slice(0,-2)+"xx";
 assert.strictEqual(L.decodeShareTrip(bad).ok,false);
 assert.strictEqual(L.decodeShareTrip("not-a-link").ok,false);
 assert.strictEqual(L.decodeShareTrip("").ok,false)});
test("過長行程分享拒絕並提示替代",()=>{
 const big=JSON.parse(JSON.stringify(trip));
 big.stops=Array.from({length:40},(_,i)=>({item:{name:"地點"+i+"x".repeat(150),
  city:"台南",area:"中西區"+"路".repeat(150),type:"景點",desc:"述".repeat(400)},
  dur:60,note:"註".repeat(250)}));
 const enc=L.encodeShareTrip(big);
 assert.strictEqual(enc.ok,false);assert.strictEqual(enc.tooLong,true);
 assert.ok(/文字或 JSON/.test(enc.error))});
test("備份匯出/匯入往返",()=>{
 const favs=[{id:"pabc",kind:"food",addedAt:"2026-12-23T00:00:00Z",
  item:{name:"無名早餐店",city:"台南",type:"美食",category:"早餐"}}];
 const backup=L.makeBackup(favs,[trip],"2026-12-23T00:00:00Z");
 const r=L.parseBackup(JSON.stringify(backup));
 assert.ok(r.ok,r.error);assert.strictEqual(r.favs.length,1);
 assert.strictEqual(r.trips.length,1);assert.strictEqual(r.trips[0].stops.length,2)});
test("損毀/錯誤格式匯入拒絕",()=>{
 assert.strictEqual(L.parseBackup("{bad json").ok,false);
 assert.strictEqual(L.parseBackup(JSON.stringify({app:"other",version:1})).ok,false);
 assert.strictEqual(L.parseBackup("x".repeat(2*1024*1024+1)).ok,false);
 assert.strictEqual(L.parseBackup("").ok,false)});
test("惡意匯入白名單過濾（XSS 字串保留為文字、javascript: URL 移除、污染鍵不進物件）",()=>{
 const evil={app:"south-taiwan-events",version:1,
  favs:[{id:"px",kind:"spot",item:{name:"<script>alert(1)</script>",city:"嘉義",
   type:"景點",sourceUrl:"javascript:alert(1)",__proto__:{polluted:true},
   coord:[999,999],rating:99}}],
  trips:[{name:"<img src=x onerror=alert(1)>",cities:["不存在市"],transport:"rocket",
   stops:[{item:{name:"站",city:"嘉義",type:"景點",sourceUrl:"data:text/html,x"},
    dur:99999,note:"n".repeat(999)}]}]};
 const r=L.parseBackup(JSON.stringify(evil));
 assert.ok(r.ok);assert.strictEqual({}.polluted,undefined);
 assert.strictEqual(r.favs[0].item.sourceUrl,"");
 assert.strictEqual(r.favs[0].item.coord,null);
 assert.strictEqual(r.favs[0].item.rating,null);
 assert.deepStrictEqual(r.trips[0].cities,["嘉義"]);
 assert.strictEqual(r.trips[0].transport,"car");
 assert.strictEqual(r.trips[0].stops[0].item.sourceUrl,"");
 assert.ok(r.trips[0].stops[0].dur<=600);
 assert.ok(r.trips[0].stops[0].note.length<=300)});
test("損毀收藏/行程逐筆過濾並報告 dropped",()=>{
 const r=L.parseBackup(JSON.stringify({app:"south-taiwan-events",version:1,
  favs:[null,{id:123},{id:"pok",kind:"spot",item:{name:"好店",city:"高雄",type:"景點"}}],
  trips:[null,"x",trip]}));
 assert.ok(r.ok);assert.strictEqual(r.favs.length,1);
 assert.strictEqual(r.trips.length,1);assert.ok(r.dropped>=3)});
test("過期活動收藏快照保留欄位",()=>{
 const f=L.sanitizeFav({id:"eold",kind:"event",addedAt:"2026-01-01T00:00:00Z",
  item:{title:"舊活動",city:"嘉義",venue:"文化中心",category:"音樂",
   startDate:"2026-01-01",endDate:"2026-01-02",feeText:"免費"}});
 assert.strictEqual(f.item.endDate,"2026-01-02");assert.strictEqual(f.kind,"event")});
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed?1:0);
