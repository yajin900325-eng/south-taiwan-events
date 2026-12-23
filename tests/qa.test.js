/* QA 整合測試（jsdom）：NODE_PATH=/tmp/qa/node_modules node tests/qa.test.js
   無 jsdom 時跳過並以非零碼提示，不假裝通過。 */
"use strict";
let JSDOM; try{({JSDOM}=require("jsdom"))}catch(e){console.error("SKIP: jsdom 未安裝");process.exit(2)}
const fs=require("fs"),path=require("path"),assert=require("assert");
const root=path.join(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const events=JSON.parse(fs.readFileSync(path.join(root,"data/events.json"),"utf8"));
const places=JSON.parse(fs.readFileSync(path.join(root,"data/places.json"),"utf8"));
let passed=0,failed=0;const test=(n,f)=>{try{f();passed++;console.log("PASS",n)}catch(e){failed++;console.log("FAIL",n,"-",e.message)}};
async function boot(opts={}){
 const dom=new JSDOM(html,{url:"https://yajin900325-eng.github.io/south-taiwan-events/"+(opts.hash||""),runScripts:"outside-only",pretendToBeVisual:true});
 const w=dom.window;
 w.fetch=async(url)=>{const u=String(url);
  if(opts.failEvents&&u.includes("events.json"))throw new Error("net");
  if(opts.failPlaces&&u.includes("places.json"))return{ok:false,status:500,json:async()=>({})};
  const data=u.includes("events.json")?events:places;
  return{ok:true,status:200,json:async()=>JSON.parse(JSON.stringify(data))}};
 w.scrollTo=()=>{};w.confirm=()=>true;
 if(opts.storage)for(const[k,v]of Object.entries(opts.storage))w.localStorage.setItem(k,v);
 for(const f of["trip-planner.js","library.js","icons.js","app.js"])
  w.eval(fs.readFileSync(path.join(root,f),"utf8"));
 await new Promise(r=>setTimeout(r,80));
 return w;
}
(async()=>{
 let w=await boot();const d=w.document;
 test("首頁載入活動卡與數量",()=>{assert(d.querySelectorAll(".card").length>10);assert(/共 \d+ 場/.test(d.querySelector("#resultCount").textContent))});
 test("八縣市 chips 存在",()=>{const t=[...d.querySelectorAll("[data-city]")].map(b=>b.dataset.city);
  for(const c of["台中","彰化","南投","雲林","嘉義","台南","高雄","屏東"])assert(t.includes(c),c)});
 // multi-city: click 台南 + 高雄
 const num=t=>parseInt(t.replace(/[^0-9]/g,""),10);
 const clickCity=c=>d.querySelector(`[data-city="${c}"]`).click();
 clickCity("台南");await new Promise(r=>setTimeout(r,20));
 const n1=d.querySelector("#resultCount").textContent;
 clickCity("高雄");await new Promise(r=>setTimeout(r,20));
 test("多縣市選擇結果增加",()=>{assert(num(d.querySelector("#resultCount").textContent)>num(n1),n1+" -> "+d.querySelector("#resultCount").textContent)});
 test("面板重設/關閉/顯示結果",()=>{assert(d.querySelector("#clearFilters"));assert(d.querySelector("#closePanel2"));assert(/顯示 \d+ 筆結果/.test(d.querySelector("#showResults").textContent))});
 d.querySelector("#clearFilters").click();await new Promise(r=>setTimeout(r,20));
 // search 臺 variant + debounce
 const q=d.querySelector("#q");q.value="臺南";q.dispatchEvent(new w.Event("input",{bubbles:true}));
 await new Promise(r=>setTimeout(r,350));
 test("臺/台搜尋有結果",()=>assert(num(d.querySelector("#resultCount").textContent)>0));
 q.value="!!!不存在xyz";q.dispatchEvent(new w.Event("input",{bubbles:true}));
 await new Promise(r=>setTimeout(r,350));
 test("無結果提示與清除按鈕",()=>{assert(d.querySelector("[data-empty-action='clear-all']"))});
 d.querySelector("[data-empty-action='clear-all']").click();await new Promise(r=>setTimeout(r,20));
 // spots sort reviews
 d.querySelector('[data-tab="spots"]').click();await new Promise(r=>setTimeout(r,30));
 const sr=d.querySelector('[data-toggle="sortReviews"]');assert(sr,"sortReviews chip");
 sr.click();await new Promise(r=>setTimeout(r,30));
 test("評論最多排序",()=>assert(/評論數排序/.test(d.querySelector("#main").textContent)));
 // fav toggle does not open drawer, persists
 const fav=d.querySelector("[data-fav]");fav.click();await new Promise(r=>setTimeout(r,20));
 test("收藏不誤觸詳細且寫入 localStorage",()=>{assert(!d.querySelector("#drawerWrap").classList.contains("open"));
  assert(JSON.parse(w.localStorage.getItem("south-favs")).length>=1)});
 const saved=w.localStorage.getItem("south-favs");
 // map view side list (Leaflet CDN absent -> failure message but list present)
 d.querySelector("#viewBtn").click();await new Promise(r=>setTimeout(r,60));
 test("地圖模式左清單存在",()=>assert(d.querySelectorAll("[data-locate]").length>0));
 test("地圖失敗仍有清單",()=>assert(d.querySelector(".maplist")));
 // reload persistence
 let w2=await boot({storage:{"south-favs":saved}});
 w2.document.querySelector('[data-tab="favs"]').click();await new Promise(r=>setTimeout(r,30));
 test("重新整理收藏保留",()=>assert(w2.document.querySelectorAll(".card").length>=1));
 // corrupted storage
 let w3=await boot({storage:{"south-favs":"{壞掉","south-favs-v2":"[]"}});
 test("收藏損毀恢復不白屏",()=>assert(w3.document.querySelectorAll(".card").length>0));
 // partial data failure
 let w4=await boot({failPlaces:true});await new Promise(r=>setTimeout(r,2500));
 test("places 失敗活動照常",()=>{assert(w4.document.querySelectorAll(".card").length>0);
  assert(/載入失敗/.test(w4.document.querySelector("#errBar").textContent))});
 let w5=await boot({failEvents:true});
 test("events 斷網景點可切換",()=>{w5.document.querySelector('[data-tab="spots"]').click();
  assert(w5.document.querySelectorAll(".card").length>0)});
 // CSS checks: 14 sizes breakpoints + safe area + 44px + dvh + 16px input
 const css=fs.readFileSync(path.join(root,"styles.css"),"utf8");
 test("CSS 響應式規則",()=>{for(const s of["safe-area-inset-bottom","100dvh","font-size:16px","min-height:44px",
  "@media(min-width:1024px)","@media(min-width:1440px)","repeat(4","repeat(3","repeat(2","maplayout","filter-open"])
  assert(css.includes(s),s)});
 test("SEO meta",()=>{for(const s of['lang="zh-Hant"',"og:title","canonical","application/ld+json"])assert(html.includes(s),s)});
 console.log(`\n${passed} passed, ${failed} failed`);
 process.exit(failed?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
