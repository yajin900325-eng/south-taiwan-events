/* 台中到屏東活動 - 主程式（第九階段由 index.html 拆分；相對路徑相容 GitHub Pages 子目錄）
   模組：trip-planner.js（行程規劃）、library.js（收藏/儲存/分享）、icons.js（圖示子集） */
"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* 外部網址僅允許 http/https，擋 javascript:/data: 等協定（資料/匯入/分享內容皆經此） */
function safeUrl(u){try{const x=new URL(String(u||""));return(x.protocol==="https:"||x.protocol==="http:")?x.href:""}catch(e){return""}}
const REDUCED=matchMedia("(prefers-reduced-motion: reduce)").matches;
const CITIES=["台中","彰化","南投","雲林","嘉義","台南","高雄","屏東"];
const CITY_COLOR={"台中":"#7d6f92","彰化":"#64737e","南投":"#557468","雲林":"#7d8455","嘉義":"#647a60","台南":"#a8894a","高雄":"#5d7488","屏東":"#8f6d84"};
const CITY_CENTER={"台中":[24.14,120.68],"彰化":[24.07,120.54],"南投":[23.91,120.69],"雲林":[23.71,120.43],"嘉義":[23.48,120.45],"台南":[22.99,120.21],"高雄":[22.62,120.31],"屏東":[22.55,120.55]};
/* 行政區中心座標（區域估算，非店家精確座標） */
const DISTRICT={
"台中":{"中區":[24.14,120.68],"東區":[24.14,120.70],"西區":[24.15,120.66],"南區":[24.12,120.67],"北區":[24.16,120.68],"西屯區":[24.18,120.64],"南屯區":[24.14,120.64],"北屯區":[24.18,120.69],"豐原區":[24.25,120.72],"東勢區":[24.26,120.83],"大甲區":[24.35,120.62],"清水區":[24.27,120.57],"沙鹿區":[24.24,120.57],"梧棲區":[24.26,120.53],"后里區":[24.31,120.72],"神岡區":[24.26,120.66],"潭子區":[24.21,120.71],"大雅區":[24.23,120.65],"新社區":[24.24,120.81],"石岡區":[24.28,120.78],"外埔區":[24.33,120.65],"大安區":[24.35,120.59],"烏日區":[24.11,120.62],"大肚區":[24.15,120.55],"龍井區":[24.19,120.54],"霧峰區":[24.06,120.70],"太平區":[24.13,120.72],"大里區":[24.10,120.68],"和平區":[24.35,121.10]},
"彰化":{"彰化市":[24.08,120.54],"鹿港鎮":[24.06,120.43],"和美鎮":[24.11,120.50],"線西鄉":[24.13,120.47],"伸港鄉":[24.15,120.47],"福興鄉":[24.04,120.46],"秀水鄉":[24.03,120.53],"花壇鄉":[24.03,120.54],"芬園鄉":[24.00,120.61],"員林市":[23.96,120.57],"溪湖鎮":[23.96,120.48],"田中鎮":[23.86,120.59],"大村鄉":[23.99,120.57],"埔鹽鄉":[24.00,120.49],"埔心鄉":[23.95,120.54],"永靖鄉":[23.92,120.55],"社頭鄉":[23.90,120.58],"二水鄉":[23.81,120.62],"北斗鎮":[23.87,120.52],"二林鎮":[23.90,120.37],"田尾鄉":[23.90,120.52],"埤頭鄉":[23.88,120.48],"芳苑鄉":[23.93,120.32],"大城鄉":[23.85,120.28],"竹塘鄉":[23.85,120.42],"溪州鄉":[23.85,120.50]},
"南投":{"南投市":[23.91,120.69],"中興新村":[23.95,120.70],"埔里鎮":[23.97,120.97],"草屯鎮":[23.98,120.69],"竹山鎮":[23.76,120.69],"集集鎮":[23.83,120.79],"名間鄉":[23.84,120.70],"鹿谷鄉":[23.75,120.76],"溪頭":[23.67,120.80],"中寮鄉":[23.87,120.77],"魚池鄉":[23.90,120.94],"伊達邵":[23.85,120.93],"國姓鄉":[24.05,120.85],"水里鄉":[23.81,120.85],"信義鄉":[23.70,120.85],"仁愛鄉":[24.02,121.13],"清境":[24.06,121.16]},
"雲林":{"斗六市":[23.71,120.54],"斗南鎮":[23.68,120.48],"虎尾鎮":[23.71,120.43],"西螺鎮":[23.80,120.46],"土庫鎮":[23.68,120.39],"北港鎮":[23.57,120.30],"古坑鄉":[23.64,120.57],"大埤鄉":[23.65,120.44],"莿桐鄉":[23.76,120.50],"林內鄉":[23.77,120.61],"二崙鄉":[23.77,120.41],"崙背鄉":[23.76,120.35],"麥寮鄉":[23.75,120.25],"東勢鄉":[23.67,120.25],"褒忠鄉":[23.70,120.31],"台西鄉":[23.70,120.20],"元長鄉":[23.62,120.31],"四湖鄉":[23.63,120.25],"口湖鄉":[23.58,120.18],"水林鄉":[23.57,120.24]},
"嘉義":{"嘉義市東區":[23.48,120.46],"嘉義市西區":[23.48,120.44],"東區":[23.48,120.46],"西區":[23.48,120.44],"太保市":[23.46,120.33],"朴子市":[23.47,120.24],"布袋鎮":[23.38,120.16],"大林鎮":[23.60,120.47],"民雄鄉":[23.55,120.43],"溪口鄉":[23.60,120.40],"新港鄉":[23.55,120.35],"六腳鄉":[23.50,120.30],"東石鄉":[23.46,120.15],"義竹鄉":[23.35,120.25],"鹿草鄉":[23.41,120.31],"水上鄉":[23.43,120.40],"中埔鄉":[23.42,120.52],"竹崎鄉":[23.52,120.55],"奮起湖":[23.50,120.70],"梅山鄉":[23.58,120.56],"太平村":[23.56,120.60],"番路鄉":[23.45,120.58],"大埔鄉":[23.30,120.63],"阿里山鄉":[23.51,120.81]},
"台南":{"中西區":[22.99,120.20],"東區":[22.99,120.23],"南區":[22.96,120.20],"北區":[23.01,120.21],"安平區":[23.00,120.16],"安南區":[23.05,120.19],"永康區":[23.03,120.26],"歸仁區":[22.97,120.29],"新化區":[23.04,120.31],"左鎮區":[23.06,120.41],"玉井區":[23.12,120.46],"楠西區":[23.18,120.48],"南化區":[23.09,120.54],"仁德區":[22.97,120.26],"關廟區":[22.96,120.33],"龍崎區":[22.96,120.38],"官田區":[23.19,120.31],"麻豆區":[23.18,120.25],"佳里區":[23.16,120.18],"西港區":[23.12,120.21],"七股區":[23.13,120.10],"將軍區":[23.21,120.16],"學甲區":[23.23,120.18],"北門區":[23.27,120.12],"新營區":[23.31,120.31],"後壁區":[23.37,120.36],"白河區":[23.35,120.42],"東山區":[23.32,120.40],"六甲區":[23.23,120.35],"下營區":[23.23,120.27],"柳營區":[23.28,120.31],"鹽水區":[23.32,120.27],"善化區":[23.13,120.29],"大內區":[23.12,120.35],"山上區":[23.10,120.35],"新市區":[23.08,120.29],"安定區":[23.11,120.24]},
"高雄":{"新興區":[22.63,120.30],"前金區":[22.63,120.29],"苓雅區":[22.62,120.32],"鹽埕區":[22.63,120.28],"鼓山區":[22.66,120.28],"旗津區":[22.61,120.27],"前鎮區":[22.60,120.32],"三民區":[22.65,120.32],"楠梓區":[22.73,120.33],"小港區":[22.57,120.36],"左營區":[22.69,120.29],"仁武區":[22.70,120.35],"大社區":[22.73,120.35],"岡山區":[22.80,120.30],"路竹區":[22.86,120.26],"阿蓮區":[22.88,120.33],"田寮區":[22.88,120.36],"燕巢區":[22.80,120.36],"橋頭區":[22.76,120.30],"梓官區":[22.76,120.27],"彌陀區":[22.78,120.25],"永安區":[22.82,120.23],"湖內區":[22.90,120.22],"鳳山區":[22.63,120.36],"大寮區":[22.60,120.40],"林園區":[22.51,120.40],"鳥松區":[22.65,120.36],"大樹區":[22.70,120.43],"旗山區":[22.89,120.48],"美濃區":[22.90,120.54],"六龜區":[22.99,120.63],"內門區":[22.97,120.47],"杉林區":[22.97,120.54],"甲仙區":[23.08,120.59],"桃源區":[23.27,120.78],"那瑪夏區":[23.27,120.70],"茂林區":[22.89,120.67]},
"屏東":{"屏東市":[22.67,120.49],"三地門鄉":[22.71,120.65],"霧台鄉":[22.74,120.73],"瑪家鄉":[22.71,120.64],"九如鄉":[22.74,120.49],"里港鄉":[22.78,120.49],"高樹鄉":[22.83,120.59],"鹽埔鄉":[22.76,120.56],"長治鄉":[22.70,120.53],"麟洛鄉":[22.65,120.53],"竹田鄉":[22.59,120.54],"內埔鄉":[22.62,120.57],"萬丹鄉":[22.58,120.49],"潮州鎮":[22.55,120.54],"泰武鄉":[22.58,120.65],"來義鄉":[22.53,120.63],"萬巒鄉":[22.59,120.61],"崁頂鄉":[22.51,120.51],"新埤鄉":[22.48,120.56],"南州鄉":[22.47,120.51],"林邊鄉":[22.43,120.52],"東港鎮":[22.46,120.45],"琉球鄉":[22.34,120.37],"佳冬鄉":[22.42,120.55],"新園鄉":[22.54,120.44],"枋寮鄉":[22.37,120.59],"枋山鄉":[22.26,120.65],"春日鄉":[22.40,120.68],"獅子鄉":[22.20,120.69],"車城鄉":[22.07,120.71],"牡丹鄉":[22.13,120.79],"恆春鎮":[22.00,120.74],"滿州鄉":[22.03,120.84]}}
const HOLIDAYS=new Set(["2026-12-25","2027-01-01","2027-02-15","2027-02-16","2027-02-17","2027-02-18","2027-02-19","2027-02-28","2027-04-04","2027-04-05","2027-05-01","2027-06-09","2027-09-15","2027-09-28","2027-10-10","2027-10-25","2027-12-25"]);
const CAT_ICON={"音樂":"music","演唱會":"mic","音樂祭":"guitar","展覽":"palette","市集":"store","美食":"utensils","燈飾":"sparkles","節慶":"party-popper","親子":"baby","地方特色":"landmark","其他":"ticket"};
const GRAD=[["#5d7488","#7d6f92"],["#647a60","#93a98f"],["#a8894a","#d9c08a"],["#7d6f92","#a79bb5"],["#557468","#84a89b"],["#8f6d84","#c2a3b8"]];
let EVENTS=[],PLACES=[],UPDATED="";
let state={tab:"events",view:"list",city:"全部",cities:[],cat:"全部",date:null,dateMode:null,q:"",weekend:false,free:false,indoor:false,outdoor:false,favOnly:false,sortRating:false,sortReviews:false,limit:60,mapType:"events",showTrip:false};
const FILTER_TABS=["events","spots","food"];
function defaultFilter(){return{q:"",city:"全部",cities:[],cat:"全部",date:null,dateMode:null,weekend:false,free:false,indoor:false,outdoor:false,favOnly:false,sortRating:false,sortReviews:false,limit:60,scrollY:0}}
const tabStates={events:defaultFilter(),spots:defaultFilter(),food:defaultFilter()};
function saveTabState(){if(!FILTER_TABS.includes(state.tab))return;const t=tabStates[state.tab];
Object.keys(t).forEach(k=>{t[k]=k==="scrollY"?(window.scrollY||0):k==="cities"?[...(state.cities||[])]:state[k]})}
function loadTabState(tab){Object.assign(state,tabStates[tab]||defaultFilter());state.cities=[...(state.cities||[])];state.city=state.cities[0]||"全部";
const q=$("#q");if(q)q.value=state.q||""}
function switchTab(tab){if(tab===state.tab){refresh();return}
saveTabState();state.tab=tab;
if(FILTER_TABS.includes(tab)){loadTabState(tab);state.mapType=tab}
refresh();
const y=(tabStates[tab]&&tabStates[tab].scrollY)||0;
requestAnimationFrame(()=>{try{window.scrollTo(0,y)}catch(e){}})}
function clearAllFilters(){Object.assign(state,defaultFilter());state.cities=[];
const q=$("#q");if(q)q.value="";
if(FILTER_TABS.includes(state.tab))tabStates[state.tab]=defaultFilter();
refresh();try{window.scrollTo(0,0)}catch(e){}}
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},
 set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
function hash(s){let h=5381;for(const c of String(s))h=((h<<5)+h+c.charCodeAt(0))>>>0;return h}
/* 穩定 ID：活動=名稱+縣市+開始日+場地，景點美食=縣市+名稱；資料更新後仍可對應。
   舊版活動 ID（名稱+開始日）保留對照，載入資料後自動遷移收藏。 */
function evId(e){return "e"+hash([e.title,e.city,e.startDate,e.venue||e.address||""].join("|")).toString(36)}
function legacyEvId(e){return hash(e.title+"|"+e.startDate).toString(36)}
function plId(p){return "p"+hash(p.city+"|"+p.name).toString(36)}
function itemId(it){return it.title?evId(it):plId(it)}
function loadFavs(){try{const v=JSON.parse(store.get("south-favs")||"[]");
 if(!Array.isArray(v))throw new Error("bad favs");
 return new Set(v.filter(x=>typeof x==="string"))}
 catch(e){store.del("south-favs");return new Set()}}
let favs=loadFavs();
function loadFavMeta(){try{const v=JSON.parse(store.get("south-favs-v2")||"{}");
 if(!v||typeof v!=="object"||Array.isArray(v))throw new Error("bad");
 const out={};Object.values(v).forEach(f=>{const c=window.SouthLibrary?SouthLibrary.sanitizeFav(f):null;
  if(c)out[c.id]=c});return out}
 catch(e){store.del("south-favs-v2");return{}}}
let favMeta=loadFavMeta();
function saveFavs(){store.set("south-favs",JSON.stringify([...favs]));
 store.set("south-favs-v2",JSON.stringify(favMeta))}
function favKindOf(it){return it.title?"event":it.type==="美食"?"food":"spot"}
function snapshotFav(id,item){if(!item||!window.SouthLibrary)return;
 const c=SouthLibrary.sanitizeFav({id,kind:favKindOf(item),
  addedAt:(favMeta[id]&&favMeta[id].addedAt)||new Date().toISOString(),item});
 if(c)favMeta[id]=c}
function findItemById(id){return EVENTS.find(x=>evId(x)===id)||PLACES.find(x=>plId(x)===id)||
 (favMeta[id]&&favMeta[id].item)||null}
/* 舊收藏遷移 + 補快照：過期活動不在清單時靠快照保留紀錄 */
function migrateFavs(){let changed=false;
 EVENTS.forEach(e=>{const old=legacyEvId(e),nid=evId(e);
  if(favs.has(old)&&old!==nid){favs.delete(old);favs.add(nid);
   if(favMeta[old]){favMeta[nid]=favMeta[old];favMeta[nid].id=nid;delete favMeta[old]}
   changed=true}});
 [...favs].forEach(id=>{if(!favMeta[id]){const it=findItemById(id);
  if(it){snapshotFav(id,it);changed=true}}});
 if(changed)saveFavs()}
function removeFav(id,offerUndo){const meta=favMeta[id];
 favs.delete(id);delete favMeta[id];saveFavs();
 if(offerUndo)toastAction("已取消收藏","復原",()=>{favs.add(id);
  if(meta)favMeta[id]=meta;saveFavs();refresh()})}
function toggleFav(id){if(favs.has(id)){removeFav(id,true);return false}
 favs.add(id);snapshotFav(id,findItemById(id));saveFavs();return true}
function gradOf(s){const g=GRAD[hash(s)%GRAD.length];return `linear-gradient(125deg,${g[0]},${g[1]})`}
function todayStr(){return new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Taipei"})}
function parseD(s){const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)}
function fmtD(s){const d=parseD(s);return `${d.getMonth()+1}/${d.getDate()}（${"日一二三四五六"[d.getDay()]}）`}
function fmtISO(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function addDays(s,n){const d=parseD(s);d.setDate(d.getDate()+n);return fmtISO(d)}
function icons(root){try{if(window.SouthIcons)SouthIcons.createIcons(root)}catch(e){}}
function animateIn(){if(REDUCED||!document.body.animate)return;$$(".card,.stop").slice(0,24).forEach((el,i)=>{try{el.animate([{opacity:0,transform:"translateY(14px)"},{opacity:1,transform:"none"}],{duration:450,delay:i*35,easing:"ease-out",fill:"backwards"})}catch(e){}})}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||REDUCED||!b.animate)return;try{b.animate([{transform:"scale(.96)"},{transform:"scale(1)"}],{duration:280,easing:"ease-out"})}catch(err){}});
function toast(msg){const t=document.createElement("div");t.className="toast";t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),2600)}
function toastAction(msg,label,fn){const t=document.createElement("div");t.className="toast";
 t.setAttribute("role","status");const sp=document.createElement("span");sp.textContent=msg;t.appendChild(sp);
 const b=document.createElement("button");b.textContent=label;
 b.onclick=()=>{t.remove();fn()};t.appendChild(b);document.body.appendChild(t);
 setTimeout(()=>t.remove(),8000)}
async function copyText(t){try{await navigator.clipboard.writeText(t);toast("已複製")}catch{prompt("複製以下內容",t)}}
async function shareText(title,text){if(navigator.share){try{await navigator.share({title,text});return}catch(e){if(e.name==="AbortError")return}}copyText(text)}
function coordOf(city,text){const table=DISTRICT[city]||{};let best=null;
 for(const k of Object.keys(table).sort((a,b)=>b.length-a.length)){if(text&&text.includes(k)){best=table[k];break}}
 return best||CITY_CENTER[city]||null}
/* 座標可信度：verified=資料/地標搜尋的真實經緯度；approx=行政區或城市中心（僅概略展示，
   不得用於精確導航或路線計算）；unknown=無可靠位置，不放標記。禁止 hash/隨機偏移假座標。 */
function validCoord(c){return Array.isArray(c)&&c.length===2&&isFinite(c[0])&&isFinite(c[1])&&c[0]>21&&c[0]<26.5&&c[1]>118&&c[1]<123}
function coordInfo(item){if(!item)return{coord:null,level:"unknown",label:"位置待確認"};
 if(validCoord(item.coord))return{coord:item.coord,level:"verified",label:"已驗證位置"};
 if(item.lat!=null&&item.lng!=null&&validCoord([+item.lat,+item.lng]))
  return{coord:[+item.lat,+item.lng],level:"verified",label:"已驗證位置"};
 const text=item.area||item.venue||item.address||"";
 if(/線上|直播|未公布/.test(text)&&!item.area)return{coord:null,level:"unknown",label:"位置待確認"};
 const dist=typeof districtOf==="function"?districtOf(item.city,text):"";
 if(dist&&DISTRICT[item.city]&&DISTRICT[item.city][dist])
  return{coord:DISTRICT[item.city][dist],level:"approx",label:"概略位置（"+dist+"中心，位置待確認）"};
 if(item.city&&CITY_CENTER[item.city]&&(text||item.name||item.title))
  return{coord:CITY_CENTER[item.city],level:"approx",label:"概略位置（"+item.city+"中心，位置待確認）"};
 return{coord:null,level:"unknown",label:"位置待確認"}}
function coordBadge(item){const ci=coordInfo(item);
 return `<span class="tag ${ci.level==="verified"?"b":""}">${ci.label}</span>`}
function haversine(a,b){if(!a||!b)return null;const R=6371,dLa=(b[0]-a[0])*Math.PI/180,dLo=(b[1]-a[1])*Math.PI/180;
 const h=Math.sin(dLa/2)**2+Math.cos(a[0]*Math.PI/180)*Math.cos(b[0]*Math.PI/180)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
/* ---------- filters ---------- */
function isFree(e){return /免費/.test(e.feeText||"")||/(^|[^0-9,])0\s*元/.test(e.feeText||"")||(e.tags||[]).includes("免費")}
function isFreePlace(p){return /免費/.test(p.price||"")||(p.tags||[]).includes("免費")}
function isIndoorItem(x){return (x.tags||[]).some(t=>t==="室內"||t==="遮蔭")}
function isIndoor(e){return isIndoorItem(e)}
function isOutdoorItem(x){return (x.tags||[]).some(t=>t==="戶外")||/戶外/.test([x.venue,x.timeText].filter(Boolean).join(""))}
function coversWeekend(e){const t=todayStr();
for(let i=0;i<14;i++){const d=addDays(t,i),wd=parseD(d).getDay();
if((wd===0||wd===6||HOLIDAYS.has(d))&&e.startDate<=d&&d<=e.endDate)return true}
return false}
function normText(v){return String(v??"").normalize("NFKC").toLowerCase().replace(/臺/g,"台")
.replace(/[\s　・·.,，。:：;；/\\|()（）\[\]{}'"“”‘’_-]+/g,"")}
const SYN_GROUPS=[["市集","市集活動","創意市集","手作市集"],["咖啡","咖啡廳","咖啡館","咖啡店"],
["早餐","早午餐","早點"],["燈飾","燈會","燈節","燈光秀","點燈"],["展覽","特展","藝展"],
["演唱會","音樂會","現場演出"],["甜點","下午茶","蛋糕"],["冰品","冰淇淋","冰店","剉冰","刨冰"],
["親子","兒童","小孩"],["免費","免門票","免費入場"],["海景","海邊","海岸"],["步道","健行"],
["景點","景區","觀光景點"],["卡司","演出者","表演者"],["夜市","夜間市集"]];
function queryTokens(q){return String(q||"").trim().split(/\s+/).filter(Boolean).map(tok=>{
const base=normText(tok),alts=new Set([base]);
CITIES.forEach(c=>{if(base===normText(c+"市")||base===normText(c+"縣"))alts.add(normText(c))});
SYN_GROUPS.forEach(g=>{const ng=g.map(normText);
if(ng.includes(base))ng.forEach(x=>alts.add(x));
else ng.forEach(x=>{if(x&&base.length>x.length&&base.includes(x))alts.add(base.replace(x,ng[0]))})});
if(base.endsWith("活動")&&base.length>2)alts.add(base.slice(0,-2));
return[...alts].filter(Boolean)})}
function matchQuery(q,fields){const toks=queryTokens(q);if(!toks.length)return true;
const hay=normText(fields.filter(Boolean).join(" "));
return toks.every(alts=>alts.some(a=>hay.includes(a)))}
function districtOf(city,text){const table=DISTRICT[city]||{};
for(const k of Object.keys(table).sort((a,b)=>b.length-a.length))
if(text&&text.includes(k))return k;
return ""}
const DATE_LABELS={today:"今天",tomorrow:"明天",weekend:"本週末",nextWeekend:"下週末",week:"本週",month:"本月",custom:"自訂日期"};
function dateRange(mode,custom,today){const t=today||todayStr(),d=parseD(t),dow=d.getDay();
if(mode==="today")return[t,t];
if(mode==="tomorrow"){const n=addDays(t,1);return[n,n]}
if(mode==="weekend"||mode==="nextWeekend"){
const sat=addDays(t,(dow===0?-1:6-dow)+(mode==="nextWeekend"?7:0));
return[sat,addDays(sat,1)]}
if(mode==="week"){const mon=addDays(t,dow===0?-6:1-dow);return[mon,addDays(mon,6)]}
if(mode==="month")return[fmtISO(new Date(d.getFullYear(),d.getMonth(),1)),
fmtISO(new Date(d.getFullYear(),d.getMonth()+1,0))];
if(mode==="custom"&&custom)return[custom,custom];
return null}
function eventInRange(e,range){return!range||(e.startDate<=range[1]&&range[0]<=e.endDate)}
function score(e){let s=0;const t=e.title;
if(/跨年|演唱會|音樂節|管樂節/.test(t))s+=50;if(/燈會|燈節|生活節|嘉年華/.test(t))s+=42;
if(/好Young|森之市|晚會|煙火|國際|黃金週/.test(t))s+=30;if(/聖誕|耶誕|無人機/.test(t))s+=18;
s+={"音樂":22,"演唱會":26,"音樂祭":26,"市集":16,"燈飾":16,"美食":10,"節慶":18,"親子":10,"地方特色":10,"展覽":4,"其他":6}[e.category]||6;
if(e.lineup&&e.lineup.length)s+=15;if(isFree(e))s+=6;if(e.isPier2)s-=25;
const dur=(parseD(e.endDate)-parseD(e.startDate))/864e5;if(dur>120)s-=30;else if(dur>30)s-=12;
return s}
function windowEvents(){const t=todayStr(),end=addDays(t,13);
return EVENTS.filter(e=>e.endDate>=t&&e.startDate<=end)}
function baseEvents(){const t=todayStr(),range=state.dateMode?dateRange(state.dateMode,state.date):null;
if(range&&(range[1]>addDays(t,13)||state.dateMode==="month"||state.dateMode==="custom"))
return EVENTS.filter(e=>e.endDate>=t&&eventInRange(e,range));
return windowEvents()}
function passEvent(e){if(e.endDate<todayStr())return false;if(e.status==="已取消")return false;
if(state.cities&&state.cities.length&&!state.cities.includes(e.city))return false;
if(state.cat!=="全部"&&e.category!==state.cat)return false;
if(state.dateMode&&!eventInRange(e,dateRange(state.dateMode,state.date)))return false;
if(state.weekend&&!coversWeekend(e))return false;
if(state.free&&!isFree(e))return false;
if(state.indoor&&!isIndoorItem(e))return false;
if(state.outdoor&&!isOutdoorItem(e))return false;
if(state.favOnly&&!favs.has(evId(e)))return false;
return matchQuery(state.q,[e.title,e.city,districtOf(e.city,e.venue||""),e.venue,e.address,e.location,
e.category,e.county,e.district,e.organizer,(e.lineup||[]).join(" "),(e.schedule||[]).join(" "),(e.tags||[]).join(" "),
e.description,e.sourceName,e.feeText])}
function passPlace(p){
if(state.cities&&state.cities.length&&!state.cities.includes(p.city))return false;
if(state.favOnly&&!favs.has(plId(p)))return false;
if(state.free&&!isFreePlace(p))return false;
if(state.indoor&&!isIndoorItem(p))return false;
if(state.outdoor&&!isOutdoorItem(p))return false;
return matchQuery(state.q,[p.name,p.city,districtOf(p.city,p.area||""),p.area,p.address,
p.category,p.type,p.desc,(p.tags||[]).join(" "),p.price,p.hours])}
function filteredList(){if(state.tab==="events")return baseEvents().filter(passEvent);
const type=state.tab==="spots"?"景點":"美食";
return PLACES.filter(p=>p.type===type&&passPlace(p))}
function updateResultCount(){const el=$("#resultCount");if(!el)return;
if(!FILTER_TABS.includes(state.tab)){el.textContent="";return}
const n=filteredList().length;
el.textContent="共 "+n+(state.tab==="events"?" 場":state.tab==="spots"?" 個":" 家")}
function updateClearBtn(){const b=$("#clearAll");if(b)b.hidden=!(state.q||activeCount())}
function emptyHtml(kind){const btns=[`<button class="chip" data-empty-action="clear-all" aria-pressed="true">清除搜尋與全部篩選</button>`];
if(state.q)btns.push(`<button class="chip" data-empty-action="clear-q">清除關鍵字</button>`);
if(state.dateMode)btns.push(`<button class="chip" data-empty-action="clear-date">放寬日期（看未來 14 天）</button>`);
if(state.cities&&state.cities.length)btns.push(`<button class="chip" data-empty-action="clear-city">看全部城市</button>`);
if(state.tab==="events")btns.push(`<button class="chip" data-empty-action="hot-cat">看${state.cat==="音樂"?"市集":"音樂"}活動</button>`);
else btns.push(`<button class="chip" data-empty-action="sort-rating">依評價看熱門</button>`);
return `<div class="empty">沒有符合的${kind}，試試放寬條件<div class="chips">${btns.join("")}</div></div>`}
function bindEmpty(root){if(!root)return;
root.querySelectorAll("[data-empty-action]").forEach(b=>b.onclick=()=>{
const a=b.dataset.emptyAction;
if(a==="clear-all"){clearAllFilters();return}
if(a==="clear-q"){state.q="";const q=$("#q");if(q)q.value=""}
else if(a==="clear-date"){state.dateMode=null;state.date=null}
else if(a==="clear-city"){state.cities=[];state.city="全部"}
else if(a==="hot-cat"){Object.assign(state,{q:"",cat:state.cat==="音樂"?"市集":"音樂",dateMode:null,date:null,weekend:false,free:false,indoor:false,outdoor:false});const q=$("#q");if(q)q.value=""}
else if(a==="sort-rating"){state.q="";state.sortRating=true;state.free=false;state.indoor=false;state.outdoor=false;const q=$("#q");if(q)q.value=""}
state.limit=60;refresh()})}
function activeCount(){let n=0;if(state.cities&&state.cities.length)n++;if(state.cat!=="全部"&&state.tab==="events")n++;
if(state.dateMode&&state.tab==="events")n++;if(state.weekend&&state.tab==="events")n++;
if(state.free)n++;if(state.indoor)n++;if(state.outdoor)n++;if(state.favOnly)n++;
if((state.sortRating||state.sortReviews)&&state.tab!=="events")n++;return n}
function renderBadge(){const n=activeCount(),b=$("#filterBadge");b.hidden=n===0;b.textContent=n;updateClearBtn()}
function chip(label,pressed,attrs,cls=""){return `<button class="chip ${cls}" aria-pressed="${pressed}" ${attrs}>${esc(label)}</button>`}
function renderPanel(){const p=$("#filterPanel");let h=`<div class="panel-head"><h2>篩選</h2><button class="btn" id="closePanel" aria-label="關閉篩選">完成</button></div>`;
 h+=`<div class="fgroup"><h3>城市（可多選）</h3><div class="chips scrollx">${chip("全部",!state.cities.length,'data-city="全部"')}${CITIES.map(c=>chip(c,state.cities.includes(c),`data-city="${c}"`)).join("")}</div></div>`;
 if(state.tab==="events"){
  h+=`<div class="fgroup"><h3>分類</h3><div class="chips">${["全部","市集","展覽","音樂","演唱會","音樂祭","美食","燈飾","節慶","親子","地方特色","其他"].map(c=>chip(c,state.cat===c,`data-cat="${c}"`)).join("")}</div></div>`;
  const t=todayStr(),evs=windowEvents();
  let cal=`<button data-date="" aria-pressed="${!state.dateMode}"><span class="wk">全部</span><span class="d">14天</span><span class="dots"></span></button>`;
  for(let i=0;i<14;i++){const d=addDays(t,i),dt=parseD(d);
   const cities=[...new Set(evs.filter(e=>e.startDate<=d&&d<=e.endDate).map(e=>e.city))];
   cal+=`<button data-date="${d}" aria-pressed="${state.dateMode==="custom"&&state.date===d}" class="${d===t?"today":""}"><span class="wk">${dt.getMonth()+1}月・週${"日一二三四五六"[dt.getDay()]}</span><span class="d">${dt.getDate()}</span><span class="dots">${cities.slice(0,6).map(c=>`<i style="background:${CITY_COLOR[c]}"></i>`).join("")}</span></button>`}
  const range=state.dateMode?dateRange(state.dateMode,state.date):null;
h+=`<div class="fgroup"><h3>日期（台北時間）</h3><div class="chips scrollx" style="margin-bottom:9px">
${[["today","今天"],["tomorrow","明天"],["weekend","本週末"],["nextWeekend","下週末"],["week","本週"],["month","本月"],["custom","自訂日期"]]
.map(([m,l])=>chip(l,state.dateMode===m,`data-datemode="${m}"`,"blue")).join("")}
<label class="datepick">自訂<input type="date" id="customDate" value="${state.dateMode==="custom"&&state.date?state.date:""}" aria-label="自訂日期"></label></div>
<div class="cal">${cal}</div>
${range?`<p class="daterange">${DATE_LABELS[state.dateMode]}：${range[0]}${range[1]!==range[0]?" – "+range[1]:""}（多日活動只要期間重疊就會顯示）</p>`:""}</div>`;
  h+=`<div class="fgroup"><h3>快速篩選</h3><div class="chips">
   ${chip("週末模式（含假日）",state.weekend,'data-toggle="weekend"',"green")}
   ${chip("只看免費",state.free,'data-toggle="free"',"green")}
    ${chip("室內／遮蔭",state.indoor,'data-toggle="indoor"',"blue")}
${chip("戶外",state.outdoor,'data-toggle="outdoor"',"blue")}
${chip("我的收藏",state.favOnly,'data-toggle="favOnly"')}</div></div>`;
}else if(state.tab==="spots"||state.tab==="food"){
   h+=`<div class="fgroup"><h3>快速篩選</h3><div class="chips">
${chip("只看免費",state.free,'data-toggle="free"',"green")}
${chip("室內／遮蔭",state.indoor,'data-toggle="indoor"',"blue")}
${chip("戶外",state.outdoor,'data-toggle="outdoor"',"blue")}
   ${chip("我的收藏",state.favOnly,'data-toggle="favOnly"')}
   ${chip("★ 評價最高",state.sortRating,'data-toggle="sortRating"',"green")}${chip("評論最多",state.sortReviews,'data-toggle="sortReviews"',"green")}</div></div>`;
 }
 const _n=(typeof filteredList==="function"&&FILTER_TABS.includes(state.tab))?filteredList().length:0;
 h+=`<div class="panel-foot"><button class="btn" id="clearFilters"><i data-lucide="rotate-ccw"></i>重設</button><button class="btn" id="closePanel2">關閉</button><button class="btn primary" id="showResults">顯示 ${_n} 筆結果</button></div>`;
 p.innerHTML=h;icons();renderBadge();
 p.querySelectorAll("[data-city]").forEach(b=>b.onclick=()=>{const c=b.dataset.city;if(c==="全部")state.cities=[];else if(state.cities.includes(c))state.cities=state.cities.filter(x=>x!==c);else state.cities=[...state.cities,c];state.city=state.cities[0]||"全部";state.limit=60;refresh()});
 p.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{state.cat=b.dataset.cat;refresh()});
  p.querySelectorAll("[data-date]").forEach(b=>b.onclick=()=>{
if(b.dataset.date){state.date=b.dataset.date;state.dateMode="custom"}
else{state.date=null;state.dateMode=null}
refresh()});
p.querySelectorAll("[data-datemode]").forEach(b=>b.onclick=()=>{
const m=b.dataset.datemode;
if(state.dateMode===m){state.dateMode=null;state.date=null}
else{state.dateMode=m;if(m==="custom"&&!state.date)state.date=todayStr()}
refresh();
if(state.dateMode==="custom")setTimeout(()=>{const i=$("#customDate");if(i)i.focus()},0)});
const cd=p.querySelector("#customDate");
if(cd)cd.onchange=()=>{if(cd.value){state.date=cd.value;state.dateMode="custom";refresh()}};
p.querySelectorAll("[data-toggle]").forEach(b=>b.onclick=()=>{const k=b.dataset.toggle;
state[k]=!state[k];
if(k==="indoor"&&state.indoor)state.outdoor=false;
if(k==="outdoor"&&state.outdoor)state.indoor=false;
if(k==="sortRating"&&state.sortRating)state.sortReviews=false;
if(k==="sortReviews"&&state.sortReviews)state.sortRating=false;
state.limit=60;refresh()});
const cf=$("#clearFilters");if(cf)cf.onclick=clearAllFilters;
const cp=$("#closePanel");if(cp)cp.onclick=()=>setFilterOpen(false);
const cp2=$("#closePanel2");if(cp2)cp2.onclick=()=>setFilterOpen(false);
const sr=$("#showResults");if(sr)sr.onclick=()=>{setFilterOpen(false);const m=$("#main");if(m)m.scrollIntoView({behavior:REDUCED?"auto":"smooth",block:"start"})};
}
/* ---------- cards ---------- */
function favBtn(id){return `<button class="fav" data-fav="${id}" aria-pressed="${favs.has(id)}" aria-label="${favs.has(id)?"取消收藏":"加入收藏"}"><i data-lucide="star"></i></button>`}
function ratingHtml(p){const r=Number(p.rating);return isFinite(r)&&r>0?`<span class="rating">★ ${r}／${Number(p.reviews||0).toLocaleString()}則</span>`:""}
function eventCard(e){const id=evId(e);
 return `<article class="card" data-event="${id}" tabindex="0" role="button" aria-label="${esc(e.title)}">
 <div class="thumb" style="background:${gradOf(e.title+e.city)}"><span class="citytag">${esc(e.city)}・${esc(e.category)}</span><i data-lucide="${CAT_ICON[e.category]||"ticket"}"></i>${favBtn(id)}</div>
 <div class="cbody"><h3>${esc(e.title)}</h3>
 <div class="meta"><i data-lucide="calendar"></i><span>${fmtD(e.startDate)}${e.endDate!==e.startDate?" – "+fmtD(e.endDate):""} ${esc(e.timeText||"")}</span></div>
 ${e.venue?`<div class="meta"><i data-lucide="map-pin"></i><span>${esc(e.venue)}</span></div>`:""}
 <div class="meta">${coordBadge(e)}${e.venue&&!/線上|未公布|直播/.test(e.venue)?`<a class="navlink" target="_blank" rel="noopener noreferrer" href="${itemNavUrl(e)}">Google Maps 搜尋</a>`:""}</div>
 <div class="meta"><i data-lucide="wallet"></i><span>${esc(e.feeText||"費用未公布")}</span><span class="status ${e.status&&e.status!=="正常"?"warnstatus":""}">${esc(e.status||"狀態未公布")}</span></div>
 ${e.description?`<p class="desc">${esc(e.description)}</p>`:`<p class="desc unknown">活動介紹未公布</p>`}
 <div class="tags">${(e.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join("")}${e.lineup&&e.lineup.length?`<span class="tag p">卡司 ${e.lineup.length} 組</span>`:""}</div>
 <div class="src">${e.sourceKind==="official"?"官方來源":"第三方整理"}・${esc(e.sourceName||"來源未公布")}${e.lastConfirmedAt?"・最後確認 "+esc(String(e.lastConfirmedAt).slice(0,16).replace("T"," ")):""}</div><div class="card-actions"><button class="btn addtrip" data-addtrip="${id}">＋加入一日遊</button>${e.venue&&!/線上|未公布|直播/.test(e.venue)?`<a class="btn" target="_blank" rel="noopener noreferrer" href="${itemNavUrl(e)}" aria-label="開啟 Google Maps 搜尋 ${esc(e.title)}"><i data-lucide="navigation"></i>導航</a>`:""}</div></div></article>`}
const PLACE_ICON={"博物館":"landmark","咖啡甜點":"coffee","早餐":"croissant","小吃":"soup","餐廳":"utensils","夜市":"store","公園":"trees","老街":"store","步道":"footprints","海景":"waves","書店":"book-open","市集":"shopping-bag","甜點":"cake-slice","冰品":"ice-cream-cone","飲料":"cup-soda","麵食":"soup","飯食":"rice-bowl"};
function placeIcon(p){for(const k in PLACE_ICON)if((p.category||"").includes(k))return PLACE_ICON[k];
 return p.type==="景點"?"camera":"utensils"}
function placeCard(p){const id=plId(p);
 return `<article class="card" data-place="${id}" tabindex="0" role="button" aria-label="${esc(p.name)}">
 <div class="thumb" style="background:${gradOf(p.name+p.city)}"><span class="citytag">${esc(p.city)}・${esc(p.category||p.type)}</span><i data-lucide="${placeIcon(p)}"></i>${favBtn(id)}</div>
 <div class="cbody"><h3>${esc(p.name)}</h3>${ratingHtml(p)||`<span class="unknown">評價未公布</span>`}
 <p class="desc">${esc(p.desc||"特色介紹未公布")}</p>
 <div class="meta"><i data-lucide="map-pin"></i><span>${esc(p.area||"位置待確認")}</span></div>
 <div class="meta">${coordBadge(p)}<a class="navlink" target="_blank" rel="noopener noreferrer" href="${itemNavUrl(p)}">Google Maps 搜尋</a></div>
 <div class="meta"><i data-lucide="clock"></i><span>${esc(p.hours||"時間未公布")}</span></div>
 <div class="meta"><i data-lucide="wallet"></i><span>${esc(p.price||"價格未公布")}</span></div>
 <div class="tags">${(p.tags||[]).slice(0,4).map(t=>`<span class="tag b">${esc(t)}</span>`).join("")}</div><div class="card-actions"><button class="btn addtrip" data-addtrip="${id}">＋加入一日遊</button><a class="btn" target="_blank" rel="noopener noreferrer" href="${itemNavUrl(p)}" aria-label="開啟 Google Maps 搜尋 ${esc(p.name)}"><i data-lucide="navigation"></i>導航</a></div></div></article>`}
function bindCards(root){root.querySelectorAll("[data-addtrip]").forEach(b=>b.onclick=ev=>{ev.stopPropagation();const id=b.dataset.addtrip;const item=EVENTS.find(x=>evId(x)===id)||PLACES.find(x=>plId(x)===id);if(item)addToTripFromCard(item)});
 root.querySelectorAll(".navlink,.card-actions a").forEach(a=>a.onclick=ev=>ev.stopPropagation());
 root.querySelectorAll("[data-fav]").forEach(b=>b.onclick=ev=>{ev.stopPropagation();
  const id=b.dataset.fav;const on=toggleFav(id);b.setAttribute("aria-pressed",on);
  b.setAttribute("aria-label",on?"取消收藏":"加入收藏")});
 root.querySelectorAll("[data-event]").forEach(c=>{const open=()=>openEvent(c.dataset.event);c.onclick=open;
  c.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open()}}});
 root.querySelectorAll("[data-place]").forEach(c=>{const open=()=>openPlace(c.dataset.place);c.onclick=open;
  c.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open()}}})}
let moreState=null;
function renderEvents(){const all=baseEvents().filter(passEvent);
 const focus=[...all].sort((a,b)=>score(b)-score(a)||a.startDate.localeCompare(b.startDate)).slice(0,5);
 const focusIds=new Set(focus.map(evId));const rest=all.filter(e=>!focusIds.has(evId(e)))
  .sort((a,b)=>a.startDate.localeCompare(b.startDate)||score(b)-score(a));
  const range=state.dateMode?dateRange(state.dateMode,state.date):null;
let h=`<p class="count">共 ${all.length} 場活動（${range?DATE_LABELS[state.dateMode]+" "+range[0]+(range[1]!==range[0]?" – "+range[1]:""):"未來 14 天"}）${state.weekend?"・週末模式（含假日）":""}</p>`;
if(!all.length)return h+emptyHtml("活動");
 if(focus.length)h+=`<h2 class="sec"><i data-lucide="flame"></i>本週焦點</h2><div class="grid">${focus.map(eventCard).join("")}</div>`;
 const shownRest=rest.slice(0,state.limit);
 if(rest.length)h+=`<h2 class="sec"><i data-lucide="calendar-days"></i>全部活動</h2><div class="grid" id="cardGrid">${shownRest.map(eventCard).join("")}</div>`;
 if(rest.length>state.limit)h+=`<button class="btn primary more" id="moreBtn">載入更多（還有 ${rest.length-state.limit}）</button>`;
 moreState=rest.length>state.limit?{items:rest,shown:state.limit,render:eventCard}:null;
 return h}
function renderPlaces(){const type=state.tab==="spots"?"景點":"美食";
 let list=PLACES.filter(p=>p.type===type&&passPlace(p));
 if(state.sortReviews)list.sort((a,b)=>(b.reviews||0)-(a.reviews||0)||(b.rating||0)-(a.rating||0));
 else if(state.sortRating)list.sort((a,b)=>(b.rating||0)-(a.rating||0)||(b.reviews||0)-(a.reviews||0));
 else list.sort((a,b)=>CITIES.indexOf(a.city)-CITIES.indexOf(b.city)||(b.rating||0)-(a.rating||0));
 const shown=list.slice(0,state.limit);
 let h=`<p class="count">共 ${list.length} ${type==="景點"?"個景點":"家美食"}${state.sortRating?"・依 Google 評價排序":state.sortReviews?"・依評論數排序":""}</p>`;
 if(!list.length)return h+emptyHtml(type);
 h+=`<div class="grid" id="cardGrid">${shown.map(placeCard).join("")}</div>`;
 if(list.length>state.limit)h+=`<button class="btn primary more" id="moreBtn">載入更多（還有 ${list.length-state.limit}）</button>`;
 moreState=list.length>state.limit?{items:list,shown:state.limit,render:placeCard}:null;
 return h}
/* ---------- detail ---------- */
let drawerScrollY=null,lastFocus=null;
function openDrawer(html){const w=$("#drawerWrap");
if(!w.classList.contains("open")){drawerScrollY=window.scrollY||0;lastFocus=document.activeElement}
$("#drawer").innerHTML=html;w.classList.add("open");icons();
 if(!REDUCED&&innerWidth<=768){const d=$("#drawer");if(d.animate)try{d.animate([{transform:"translateY(60px)",opacity:0},{transform:"none",opacity:1}],{duration:400,easing:"ease-out"})}catch(e){}}
 $("#drawer .x").onclick=closeDrawer;
 const h2=$("#drawer h2");if(h2){h2.id="drawerTitle";w.setAttribute("aria-labelledby","drawerTitle")}
 setTimeout(()=>{const x=$("#drawer .x");if(x)x.focus()},0)}
function closeDrawer(){const w=$("#drawerWrap");if(!w.classList.contains("open"))return;
w.classList.remove("open");
if(lastFocus&&lastFocus.focus){try{lastFocus.focus()}catch(e){} lastFocus=null}
if(drawerScrollY!=null){const y=drawerScrollY;drawerScrollY=null;
requestAnimationFrame(()=>{try{window.scrollTo(0,y)}catch(e){}})}}
$("#scrim").onclick=closeDrawer;
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"){if($("#drawerWrap").classList.contains("open"))closeDrawer();else if(!$("#filterPanel").hidden)setFilterOpen(false);return}
 if(e.key==="Tab"&&$("#drawerWrap").classList.contains("open")){
  const f=[...$("#drawer").querySelectorAll('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent!==null);
  if(!f.length)return;const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
function navUrl(city,place){const q=place.includes(city)?place:city+" "+place;
 return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(q)}
/* 導航一律用名稱+縣市+地址搜尋（降低同名誤判）；概略座標絕不用於導航。
   僅已驗證座標且無地址時才以座標查詢。 */
function itemNavUrl(item){const name=item.title||item.name||"";
 const addr=item.address||item.area||item.venue||"";
 const ci=coordInfo(item);
 if(ci.level==="verified"&&!addr&&item.landmark)
  return "https://www.google.com/maps/search/?api=1&query="+ci.coord[0]+","+ci.coord[1];
 const parts=[name,item.city,addr].filter(Boolean);
 return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent([...new Set(parts)].join(" "))}
function openEvent(id){const e=EVENTS.find(x=>evId(x)===id);if(!e)return;
 const highlights=[];if(e.description)highlights.push(e.description.slice(0,120));
 if(isFree(e))highlights.push("免費參加");(e.tags||[]).forEach(t=>highlights.push(t));
 openDrawer(`<button class="x" aria-label="關閉"><i data-lucide="x"></i></button>
 <span class="tag p">${esc(e.city)}・${esc(e.category)}</span><h2>${esc(e.title)}</h2>
 <div class="drow"><i data-lucide="calendar"></i><span>${fmtD(e.startDate)}${e.endDate!==e.startDate?" – "+fmtD(e.endDate):""} ${esc(e.timeText||"")}</span></div>
 ${e.venue?`<div class="drow"><i data-lucide="map-pin"></i><span>${esc(e.venue)}${e.address&&e.address!==e.venue?"・"+esc(e.address):""}</span></div>`:""}
 ${e.status&&e.status!=="正常"?`<div class="drow"><i data-lucide="alert-triangle"></i><span>${esc(e.status)}，請以官方公告為準</span></div>`:""}
 ${e.openDaysNote?`<div class="drow"><i data-lucide="calendar-clock"></i><span>${esc(e.openDaysNote)}</span></div>`:""}
 ${e.organizer?`<div class="drow"><i data-lucide="building-2"></i><span>主辦：${esc(e.organizer)}</span></div>`:""}
 <div class="drow"><i data-lucide="wallet"></i><span>${esc(e.feeText||"費用未公布")}</span></div>
 <div class="drow"><i data-lucide="locate-fixed"></i><span>${coordInfo(e).label}</span></div>
 ${e.lineup&&e.lineup.length?`<h3>卡司</h3><div class="lineup">${e.lineup.map(n=>`<span>${esc(n)}</span>`).join("")}</div>`:
   e.category==="音樂"?`<div class="drow"><i data-lucide="music"></i><span>卡司以官方公告為準</span></div>`:""}
 ${e.schedule&&e.schedule.length?`<h3>節目表</h3><ul class="sched">${e.schedule.map(s=>`<li>${esc(s)}</li>`).join("")}</ul>`:""}
 <h3>活動重點</h3><ul class="sched">${[...new Set(highlights)].slice(0,5).map(s=>`<li>${esc(s)}</li>`).join("")}</ul>
 <div class="src">${e.sourceKind==="official"?"官方來源":"第三方整理"}・${esc(e.sourceName||"")}</div>
 <div class="dactions">
 ${e.venue&&!/線上|未公布|直播/.test(e.venue)?`<a class="btn primary" target="_blank" rel="noopener noreferrer" href="${itemNavUrl(e)}"><i data-lucide="navigation"></i>Google Maps 搜尋會場</a>`:""}
 <button class="btn" id="addEvTrip">＋加入一日遊</button>
 <button class="btn purple" id="shareEv"><i data-lucide="share-2"></i>分享這場</button>
 ${safeUrl(e.sourceUrl)?`<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(e.sourceUrl))}"><i data-lucide="external-link"></i>查看來源</a>`:""}
 </div>`);
 $("#addEvTrip").onclick=()=>addToTripFromCard(e);
 $("#shareEv").onclick=()=>{const url=location.origin+location.pathname+"?event="+id;
  shareText(e.title,[e.title,`${fmtD(e.startDate)}${e.endDate!==e.startDate?" – "+fmtD(e.endDate):""} ${e.timeText||""}`,
  `${e.city}・${e.venue||""}`,`費用：${e.feeText||"未公布"}`,
  e.lineup&&e.lineup.length?"卡司："+e.lineup.join("、"):"",
  e.schedule&&e.schedule.length?"節目表：\n"+e.schedule.join("\n"):"",url].filter(Boolean).join("\n"))}}
function openPlace(id){const p=PLACES.find(x=>plId(x)===id);if(!p)return;
 openDrawer(`<button class="x" aria-label="關閉"><i data-lucide="x"></i></button>
 <span class="tag b">${esc(p.city)}・${esc(p.category||p.type)}</span><h2>${esc(p.name)}</h2>
 ${ratingHtml(p)?`<div class="drow"><i data-lucide="star"></i><span>Google 評價 ${ratingHtml(p)}</span></div>`:""}
 <p>${esc(p.desc||"")}</p>
 <div class="drow"><i data-lucide="map-pin"></i><span>${esc(p.area||"位置待確認")}</span></div>
 <div class="drow"><i data-lucide="locate-fixed"></i><span>${coordInfo(p).label}</span></div>
 <div class="drow"><i data-lucide="clock"></i><span>${esc(p.hours||"時間未公布")}</span></div>
 <div class="drow"><i data-lucide="wallet"></i><span>${esc(p.price||"價格未公布")}</span></div>
 <div class="tags">${(p.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div>
 <div class="dactions">
 <a class="btn primary" target="_blank" rel="noopener noreferrer" href="${itemNavUrl(p)}"><i data-lucide="navigation"></i>Google Maps 搜尋</a>
 <button class="btn" id="addPlTrip">＋加入一日遊</button>
 <button class="btn purple" id="sharePl"><i data-lucide="share-2"></i>分享</button>
 ${safeUrl(p.sourceUrl)?`<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(p.sourceUrl))}"><i data-lucide="external-link"></i>查看來源</a>`:""}
 </div>`);
 $("#addPlTrip").onclick=()=>addToTripFromCard(p);
 $("#sharePl").onclick=()=>shareText(p.name,[p.name,`${p.city}・${p.area||""}`,p.desc||"",
  `時間：${p.hours||"未公布"}`,`價格：${p.price||"未公布"}`,
  p.rating?`Google ★${p.rating}／${p.reviews}則`:"",location.origin+location.pathname+"?tab="+(p.type==="景點"?"spots":"food")].filter(Boolean).join("\n"))}

/* ---------- 延遲載入第三方套件（第九階段） ----------
   Leaflet/markercluster 只在開啟地圖時載入、Sortable 只在一日遊需要拖曳時載入；
   固定版本 + SRI 完整性驗證；失敗時維持既有降級提示，不影響列表瀏覽。 */
const CDN={
 leafletCss:["https://unpkg.com/leaflet@1.9.4/dist/leaflet.css","sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H"],
 clusterCss:["https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css","sha384-pmjIAcz2bAn0xukfxADbZIb3t8oRT9Sv0rvO+BR5Csr6Dhqq+nZs59P0pPKQJkEV"],
 clusterCss2:["https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css","sha384-wgw+aLYNQ7dlhK47ZPK7FRACiq7ROZwgFNg0m04avm4CaXS+Z9Y7nMu8yNjBKYC+"],
 leaflet:["https://unpkg.com/leaflet@1.9.4/dist/leaflet.js","sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH"],
 cluster:["https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js","sha384-eXVCORTRlv4FUUgS/xmOyr66XBVraen8ATNLMESp92FKXLAMiKkerixTiBvXriZr"],
 sortable:["https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.2/Sortable.min.js","sha384-BSxuMLxX+FCbTdYec3TbXlnMGEEM2QXTFdtDaveen71o+jswm2J36+xFqp8k4VHM"]};
const cdnPromises={};
function loadCss(key){if(cdnPromises[key])return cdnPromises[key];
 cdnPromises[key]=new Promise(res=>{const l=document.createElement("link");
  l.rel="stylesheet";l.href=CDN[key][0];if(CDN[key][1]){l.integrity=CDN[key][1];l.crossOrigin="anonymous"}l.onload=()=>res(true);l.onerror=()=>res(false);
  document.head.appendChild(l)});return cdnPromises[key]}
function loadScript(key){if(cdnPromises[key])return cdnPromises[key];
 cdnPromises[key]=new Promise((res,rej)=>{const sc=document.createElement("script");
  sc.src=CDN[key][0];if(CDN[key][1]){sc.integrity=CDN[key][1];sc.crossOrigin="anonymous"}
  sc.onload=()=>res(true);sc.onerror=()=>{delete cdnPromises[key];rej(new Error(key+" load failed"))};
  document.head.appendChild(sc)});return cdnPromises[key]}
let leafletPromise=null;
function ensureLeaflet(){if(window.L)return Promise.resolve(true);
 if(leafletPromise)return leafletPromise;
 leafletPromise=Promise.all([loadCss("leafletCss"),loadCss("clusterCss"),loadCss("clusterCss2")])
  .then(()=>loadScript("leaflet")).then(()=>loadScript("cluster").catch(()=>null))
  .then(()=>!!window.L).catch(()=>false);
 return leafletPromise}
function ensureSortable(){if(window.Sortable)return Promise.resolve(true);
 return loadScript("sortable").then(()=>!!window.Sortable).catch(()=>false)}
/* ---------- map ---------- */
let map=null,mapLayer=null,routeLine=null,mapReq=0,markersById={};
function tripStartTimes(){return computeTimes()}
function renderMap(){const type=state.mapType;
const list=filteredList();
const hasTrip=trip.stops.some(s=>s.item&&!s.removed);
 let h=`<div class="mapbar">${[["events","活動","calendar-days"],["spots","景點","map-pin"],["food","美食","utensils"]]
  .map(([k,l,ic])=>`<button class="chip" data-maptype="${k}" aria-pressed="${type===k}"><i data-lucide="${ic}"></i> ${l}</button>`).join("")}
  ${hasTrip?`<button class="chip blue" id="tripLayerBtn" aria-pressed="${state.showTrip}"><i data-lucide="route"></i> 一日遊路線</button>`:""}
  <span class="count" style="margin:8px 4px">共 ${list.length} ${type==="events"?"場活動":type==="spots"?"個景點":"家美食"}・標記僅已驗證座標或行政區／城市中心概略位置（同區標記會聚合），位置待確認者不放標記；點標記看資訊與導航</span></div>
${list.length?"":emptyHtml(type==="events"?"活動":type==="spots"?"景點":"美食")}<div class="maplayout"><aside class="maplist" aria-label="地圖結果清單">${list.slice(0,60).map(it=>{const id=type==="events"?evId(it):plId(it);const nm=it.title||it.name;return `<button class="mapitem" data-locate="${id}"><b>${esc(nm)}</b><span>${esc(it.city)}・${esc(it.category||it.type||"")}・${esc(it.venue||it.area||"位置待確認")}</span><span>${coordInfo(it).label}</span></button>`}).join("")}${list.length>60?`<p class="count">清單先顯示前 60 筆，標記含全部 ${list.length} 筆；可用搜尋縮小範圍</p>`:""}</aside><div id="map"></div></div>`;
  $("#main").innerHTML=h;icons();bindEmpty($("#main"));updateResultCount();
$$("[data-maptype]").forEach(b=>b.onclick=()=>switchTab(b.dataset.maptype));
 const tlb=$("#tripLayerBtn");if(tlb)tlb.onclick=()=>{state.showTrip=!state.showTrip;renderMap()};
 if(!window.L){const el=$("#map");if(el)el.innerHTML='<div class="empty">地圖載入中…</div>';
  const req=++mapReq;ensureLeaflet().then(ok=>{
   if(req!==mapReq||state.view!=="map")return;
   if(ok)renderMap();
   else{const m=$("#map");if(m)m.innerHTML='<div class="empty">地圖載入失敗（地圖套件未載入），活動列表仍可使用；請檢查網路後重新整理</div>'}});
  return}
 /* 單例管理：容器每次重建，先安全移除舊地圖避免重複初始化/空白 */
 if(map){try{map.remove()}catch(e){} map=null;mapLayer=null;routeLine=null;markersById={}}
 try{
 map=L.map("map",{scrollWheelZoom:true}).setView([23.6,120.6],8);
 L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap 貢獻者",maxZoom:18}).addTo(map);
 mapLayer=(L.markerClusterGroup?L.markerClusterGroup({maxClusterRadius:55,spiderfyOnMaxZoom:true,showCoverageOnHover:false,chunkedLoading:true}):L.layerGroup()).addTo(map);
 }catch(e){$("#map").innerHTML='<div class="empty">地圖初始化失敗，活動列表仍可使用</div>';map=null;return}
 const dotIcon=(color,approx)=>L.divIcon({className:"",html:`<div class="dotpin" style="background:${color};${approx?"opacity:.55;border-style:dashed":""}"></div>`,iconSize:[16,16],iconAnchor:[8,8]});
 const bounds=[];let unknownCount=0;
 const addMarker=(item,popup)=>{const ci=coordInfo(item);
  if(!ci.coord){unknownCount++;return}
  bounds.push(ci.coord);
  const mk=L.marker(ci.coord,{icon:dotIcon(CITY_COLOR[item.city]||"#64737e",ci.level!=="verified")})
   .addTo(mapLayer).bindPopup(popup(ci));
  markersById[type==="events"?evId(item):plId(item)]={marker:mk,coord:ci.coord}};
 if(type==="events"){list.forEach(e=>addMarker(e,ci=>
   `<b>${esc(e.title)}</b><br>${esc(e.city)}・${esc(e.category)}<br>${fmtD(e.startDate)} ${esc(e.timeText||"")}<br>${esc(e.venue||"位置待確認")}<br>${ci.label}<br><button class="btn" style="margin-top:8px" onclick="openEvent('${evId(e)}')">查看詳細資料</button> <a class="btn" style="margin-top:8px" target="_blank" rel="noopener noreferrer" href="${itemNavUrl(e)}">導航</a>`))}
  else{list.forEach(p=>addMarker(p,ci=>
   `<b>${esc(p.name)}</b><br>${esc(p.city)}・${esc(p.category||p.type)}<br>${esc(p.area||"位置待確認")}${Number(p.rating)>0?`<br>★ ${Number(p.rating)}／${Number(p.reviews||0)}則`:""}<br>${ci.label}<br><button class="btn" style="margin-top:8px" onclick="openPlace('${plId(p)}')">查看詳細資料</button> <a class="btn" style="margin-top:8px" target="_blank" rel="noopener noreferrer" href="${itemNavUrl(p)}">導航</a>`))}
 if(unknownCount){const bar=document.createElement("p");bar.className="count";
  bar.textContent="其中 "+unknownCount+" 筆位置待確認，未放標記，可由列表查看詳細資料與 Google Maps 搜尋。";
  $("#map").before(bar)}
 if(state.showTrip&&hasTrip){const times=tripStartTimes();
  const active=trip.stops.map((s,i)=>({s,i})).filter(x=>x.s.item&&!x.s.removed);
  const pts=active.map(x=>coordInfo(x.s.item).coord);
  const linePts=pts.filter(Boolean);linePts.forEach(pt=>bounds.push(pt));
  if(linePts.length>1)routeLine=L.polyline(linePts,{color:"#5d7488",weight:4,dashArray:"8 6"}).addTo(map);
  active.forEach((x,k)=>{if(!pts[k])return;const it=x.s.item,name=it.title||it.name,ci=coordInfo(it);
   L.marker(pts[k],{icon:L.divIcon({className:"",html:`<div class="tripnum">${k+1}</div>`,iconSize:[28,28],iconAnchor:[14,14]}),zIndexOffset:1000})
   .addTo(map).bindPopup(`<b>第 ${k+1} 站・${esc(name)}</b><br>${fmtTime(times[x.i])} ${esc(stopMeta(x.s,x.i)[0])}<br>${esc(it.city)}・${esc(it.area||it.venue||"位置待確認")}<br>${ci.label}<br><a class="btn" style="margin-top:8px" target="_blank" rel="noopener noreferrer" href="${itemNavUrl(it)}">導航</a>`)})}
 if(bounds.length)map.fitBounds(bounds,{padding:[46,46],maxZoom:11});
 /* 切換分頁/尺寸變化後修正空白與尺寸錯誤 */
 requestAnimationFrame(()=>{if(map){try{map.invalidateSize();
   if(bounds.length)map.fitBounds(bounds,{padding:[46,46],maxZoom:11})}catch(e){}}});
 setTimeout(()=>{if(map){try{map.invalidateSize()}catch(e){}}},250);
 $$("[data-locate]").forEach(b=>b.onclick=()=>{const hit=markersById[b.dataset.locate];
  $$("[data-locate]").forEach(x=>x.classList.toggle("active",x===b));
  if(!hit||!map){toast("此筆位置待確認，未放標記；可開詳細資料用 Google Maps 搜尋");return}
  const open=()=>{try{map.setView(hit.coord,Math.max(map.getZoom(),13));hit.marker.openPopup()}catch(e){}};
  if(mapLayer&&mapLayer.zoomToShowLayer)mapLayer.zoomToShowLayer(hit.marker,open);else open();
  if(innerWidth<=768)$("#map").scrollIntoView({behavior:REDUCED?"auto":"smooth"})})}
/* ---------- day trip ---------- */
const TRANSPORTS=[["car","開車","car"],["scooter","機車","bike"],["transit","大眾運輸","bus"],["walk","步行","footprints"]];
let trip={city:"嘉義",cities:["嘉義"],date:null,transport:"car",stops:[],legs:[],autoShift:true,addOpen:false,replaceIdx:null,
 startPlace:"",endPlace:"",startTime:"08:00",endTime:"20:00",budget:1500,people:2,
 spotPrefs:[],foodPrefs:[],meals:{breakfast:true,lunch:true,dinner:true},favFirst:true,pace:"moderate",seed:0,plan:null,cleared:false,recalculating:false};
let tripUndo=[],tripRedo=[],legReqId=0,legAbort=null,sortableInst=null;
function tripSnapshot(){try{return JSON.parse(JSON.stringify({stops:trip.stops,legs:trip.legs,plan:trip.plan,transport:trip.transport,cleared:trip.cleared}))}catch(e){return null}}
function pushHistory(){const snap=tripSnapshot();if(!snap)return;tripUndo.push(snap);if(tripUndo.length>50)tripUndo.shift();tripRedo=[];syncHistoryBtns()}
function restoreTrip(snap){if(!snap)return;trip.stops=snap.stops;trip.legs=snap.legs;trip.plan=snap.plan;trip.transport=snap.transport;trip.cleared=!!snap.cleared;trip.replaceIdx=null;trip.addOpen=false;computeLegs()}
function undoTrip(){if(!tripUndo.length)return;const cur=tripSnapshot();const prev=tripUndo.pop();if(cur)tripRedo.push(cur);restoreTrip(prev);syncHistoryBtns()}
function redoTrip(){if(!tripRedo.length)return;const cur=tripSnapshot();const nxt=tripRedo.pop();if(cur)tripUndo.push(cur);restoreTrip(nxt);syncHistoryBtns()}
function syncHistoryBtns(){const u=$("#undoBtn"),r=$("#redoBtn");if(u)u.disabled=!tripUndo.length;if(r)r.disabled=!tripRedo.length}
function addToTripFromCard(item){if(!trip.date)trip.date=nearestSaturday();
 const id=item.title?evId(item):plId(item);
 if(trip.stops.some(x=>x.item&&!x.removed&&(x.item.title?evId(x.item):plId(x.item))===id)){toast("已在一日遊行程中");return}
 pushHistory();trip.cleared=false;const isEv=!!item.title;
 trip.stops.push({item,locked:false,removed:false,manual:true,note:"",dur:isEv?90:item.type==="景點"?90:60,fixed:false,startMin:null,
  label:isEv?"活動":item.type==="景點"?"景點":isBreakfast(item)?"早餐":"美食",icon:isEv?"calendar-days":item.type==="景點"?"camera":"utensils",reason:"你從"+(favs.has(id)?"收藏":"列表")+"加入"});
 computeLegs();toast("已加入一日遊："+(item.title||item.name))}
const SPOT_PREFS=["室內","遮蔭","好拍照","博物館","自然","老街","親子","夜景"];
const FOOD_PREFS=["小吃","咖啡甜點","早餐","海鮮","甜點","夜市"];
function tripPoint(text){const t=(text||"").trim();
 const city=CITIES.find(c=>t.includes(c))||trip.cities[0]||trip.city;
 const pseudo={name:t||city+"市中心",city,area:t};
 const ci=coordInfo(pseudo);
 return{coord:ci.coord,level:ci.level,label:ci.label,name:t||city+"市中心（概略）"}}
function tripSettings(){return{cities:trip.cities.slice(),city:trip.city,date:trip.date,
 startTime:trip.startTime,endTime:trip.endTime,transport:trip.transport,
 budgetPerPerson:trip.budget===""?null:trip.budget,people:trip.people,
 spotPrefs:trip.spotPrefs,foodPrefs:trip.foodPrefs,meals:trip.meals,
 favFirst:trip.favFirst,pace:trip.pace,seed:trip.seed,holidays:HOLIDAYS,
 startPoint:tripPoint(trip.startPlace),endPoint:tripPoint(trip.endPlace||trip.startPlace)}}
const tripHelpers={coordInfo,idOf:it=>it.title?evId(it):plId(it),
 isFav:it=>favs.has(it.title?evId(it):plId(it))};
const STOP_DEFS=[["早餐","croissant",60],["上午景點","camera",90],["午餐","utensils",75],["下午景點","landmark",105],["咖啡甜點","coffee",60],["晚餐／晚間活動","moon-star",105]];
function stopMeta(s,i){if(s&&s.label)return[s.label,s.icon||"map-pin",s.dur||60];
 const d=STOP_DEFS[Math.min(i,5)];return[d[0],d[1],(s&&s.dur)||d[2]]}
function stopDur(s,i){return (s&&s.dur)||STOP_DEFS[Math.min(i,5)][2]}
const GEO_TYPE_ZH={attraction:"景點",museum:"博物館",gallery:"藝廊",restaurant:"餐廳",cafe:"咖啡廳",fast_food:"速食店",bar:"酒吧",pub:"酒吧",bakery:"烘焙店",marketplace:"市集",park:"公園",garden:"花園",zoo:"動物園",aquarium:"水族館",theme_park:"遊樂園",viewpoint:"觀景點",castle:"古蹟",ruins:"遺跡",monument:"紀念碑",memorial:"紀念地",artwork:"公共藝術",hotel:"旅館",hostel:"青年旅館",guest_house:"民宿",camp_site:"露營區",beach:"海灘",peak:"山峰",waterfall:"瀑布",lake:"湖泊",river:"河川",island:"島嶼",station:"車站",bus_station:"客運站",ferry_terminal:"渡輪碼頭",aerodrome:"機場",school:"學校",university:"大學",college:"學院",library:"圖書館",theatre:"劇場",cinema:"電影院",stadium:"體育場",sports_centre:"運動中心",place_of_worship:"宗教場所",townhall:"公所",hospital:"醫院",pharmacy:"藥局",shop:"商店",supermarket:"超市",convenience:"超商",mall:"購物中心",department_store:"百貨公司",bicycle_rental:"自行車租賃站",bicycle_parking:"自行車停車處",parking:"停車場",atm:"提款機",vending_machine:"販賣機",charging_station:"充電站",bus_stop:"公車站牌",bench:"長椅",toilets:"洗手間",post_office:"郵局",bank:"銀行",police:"警察局",fire_station:"消防局",administrative:"行政區",city:"城市",town:"鄉鎮",village:"村里",suburb:"市郊",neighbourhood:"街區",hamlet:"聚落",yes:"地標",building:"建築物",house:"建築物",commercial:"商業區",retail:"商業區",industrial:"工業區",residential:"住宅區"};
const GEO_DEMOTE=new Set(["bicycle_rental","bicycle_parking","parking","atm","vending_machine","charging_station","bus_stop","bench","toilets","waste_basket","post_box","telephone","drinking_water"]);
function geoTypeZh(t){if(!t)return"地標";if(/[\u4e00-\u9fff]/.test(t))return t;return GEO_TYPE_ZH[t]||"地標"}
function computeTimes(){const times=[];
 let clock=TripPlanner?TripPlanner.parseClock(trip.startTime)||480:480;
 trip.stops.forEach((s,i)=>{if(!s.item||s.removed){times.push(clock);return}
  const leg=trip.legs.find(l=>l.to===i);
  const arrival=clock+(leg?leg.min:0);
  let start=arrival;
  const fixedAt=s.fixed&&s.startMin!=null?s.startMin:s.fixedStart;
  if(fixedAt!=null)start=Math.max(start,fixedAt);
  else if(s.desiredStart!=null)start=Math.max(start,s.desiredStart)
  times.push(start);clock=start+stopDur(s,i)});
 return times}
function freezeAfter(idx){const times=computeTimes();
 trip.stops.forEach((s,j)=>{if(j>idx&&s.item&&!s.removed){s.fixed=true;s.startMin=times[j]}})}
function nearestSaturday(){const t=todayStr();let d=t;for(let i=0;i<14;i++){if(parseD(d).getDay()===6)return d;d=addDays(d,1)}return t}
function isBreakfast(p){return /早餐|早點/.test(p.category||"")||(p.tags||[]).includes("早餐")}
function isDessert(p){return /咖啡|甜點|冰|飲料|豆花|茶/.test(p.category||"")}
function itemCoord(item){return coordInfo(item).coord}
function slotKindOf(s,i){if(s&&s.meal)return s.meal;
 const label=(s&&s.label)||STOP_DEFS[Math.min(i,5)][0];
 if(/早餐/.test(label))return"breakfast";if(/午餐/.test(label))return"lunch";
 if(/晚餐/.test(label))return"dinner";if(/咖啡|甜點/.test(label))return"dessert";
 return"spot"}
function pickStop(idx,prevCoord,used,lockedItem){if(lockedItem)return lockedItem;
 if(!window.TripPlanner)return null;
 const cur=trip.stops[idx];
 const nextStop=trip.stops.slice(idx+1).find(x=>x.item&&!x.removed);
 const r=TripPlanner.pickReplacement({places:PLACES,settings:tripSettings(),
  helpers:tripHelpers,used,prevCoord,
  nextCoord:nextStop?itemCoord(nextStop.item):null,
  targetStart:computeTimes()[idx],
  current:cur?cur.item:null,
  slot:{kind:slotKindOf(cur,idx),dur:stopDur(cur,idx)}});
 if(r&&cur){cur.reason=r.reason;cur.desiredStart=null;cur.fixedStart=null;cur.meal=
  ["breakfast","lunch","dinner"].includes(slotKindOf(cur,idx))?slotKindOf(cur,idx):cur.meal}
 return r?r.item:null}
function generateTrip(keepLocked=true){
 if(!window.TripPlanner){trip.stops=[];trip.plan=null;return}
 const locked=keepLocked?trip.stops.map((s,idx)=>({s,idx})).filter(x=>(x.s.locked||x.s.manual)&&x.s.item&&!x.s.removed)
  .map(x=>({item:x.s.item,label:x.s.label,icon:x.s.icon,dur:x.s.dur,meal:x.s.meal,index:x.idx,
   locked:!!x.s.locked,manual:!!x.s.manual,note:x.s.note||"",fixed:!!x.s.fixed,startMin:x.s.startMin,
   fixedStart:x.s.fixed&&x.s.startMin!=null?x.s.startMin:x.s.fixedStart,
   desiredStart:x.s.desiredStart,reason:x.s.reason,priority:x.s.priority})):[];
 const result=TripPlanner.planTrip({places:PLACES,events:EVENTS,
  settings:tripSettings(),helpers:tripHelpers,lockedStops:locked});
 trip.plan=result;
 trip.cleared=false;
 trip.stops=result.stops.map(s=>({item:s.item,locked:!!s.locked,manual:!!s.manual,note:s.note||"",removed:false,
  dur:s.dur,fixed:!!s.fixed,startMin:s.startMin!=null?s.startMin:null,label:s.label,icon:s.icon,meal:s.meal||null,
  fixedStart:s.fixedStart!=null?s.fixedStart:null,
  desiredStart:s.desiredStart!=null?s.desiredStart:null,
  reason:s.reason||"",priority:s.priority||50}));
 trip.legs=result.legs;
 computeLegs()}
function pointOf(x){if(!x)return{coord:null,level:"unknown"};
 if(x.coord&&x.level)return x;return coordInfo(x)}
async function legEstimate(a,b,signal){const pa=pointOf(a),pb=pointOf(b);
 const sync=TripPlanner.travelEstimate(pa,pb,trip.transport,tripHelpers);
 const bothVerified=pa.level==="verified"&&pb.level==="verified";
 /* OSRM 僅開車/步行且真實座標；機車與大眾運輸用各自估算，不以開車冒充 */
 if(!bothVerified||trip.transport==="scooter"||trip.transport==="transit")return sync;
 const profile=trip.transport==="walk"?"foot":"driving";
 try{const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),6000);
  if(signal){if(signal.aborted)ctl.abort();else signal.addEventListener("abort",()=>ctl.abort(),{once:true})}
  const r=await fetch(`https://router.project-osrm.org/route/v1/${profile}/${pa.coord[1]},${pa.coord[0]};${pb.coord[1]},${pb.coord[0]}?overview=false`,{signal:ctl.signal});
  clearTimeout(to);if(!r.ok)throw 0;const j=await r.json();const route=j.routes&&j.routes[0];
  if(route)return{min:Math.max(2,Math.round(route.duration/60)),km:route.distance/1000,known:true,
   label:(trip.transport==="walk"?"步行路線":"開車路線")+"・估算值"};
 }catch(e){}
 return sync}
function syncLeg(a,b){return TripPlanner.travelEstimate(pointOf(a),pointOf(b),trip.transport,tripHelpers)}
function legPairs(){const active=trip.stops.map((s,i)=>({item:s.item,i})).filter(x=>x.item&&!trip.stops[x.i].removed);
 const pairs=[];let prev=tripPoint(trip.startPlace),prevName="出發地點";
 active.forEach(x=>{pairs.push({from:prev,to:x.i,item:x.item,fromName:prevName});
  prev=x.item;prevName=x.item.title||x.item.name});
 pairs.push({from:prev,to:trip.stops.length,item:tripPoint(trip.endPlace||trip.startPlace),fromName:prevName});
 return pairs}
async function computeLegs(){const reqId=++legReqId;
 if(legAbort)try{legAbort.abort()}catch(e){}
 legAbort=(typeof AbortController!=="undefined")?new AbortController():null;
 const signal=legAbort?legAbort.signal:null;
 trip.recalculating=true;
 const pairs=legPairs();
 trip.legs=pairs.map(pr=>({to:pr.to,fromName:pr.fromName,...syncLeg(pr.from,pr.item)}));
 if(state.tab==="trip")renderTripBody();
 try{
  const refined=await Promise.all(pairs.map(async pr=>({to:pr.to,fromName:pr.fromName,
   ...await legEstimate(pr.from,pr.item,signal)})));
  if(reqId!==legReqId)return; /* 舊請求不得覆蓋新行程 */
  trip.legs=refined;
 }finally{
  if(reqId===legReqId){trip.recalculating=false;
   if(state.tab==="trip")renderTripBody()}}}
function fmtTime(mins){return String(Math.floor(mins/60)%24).padStart(2,"0")+":"+String(mins%60).padStart(2,"0")}
function renderTrip(){if(!trip.date)trip.date=nearestSaturday();
 if(!trip.stops.length&&!trip.cleared)generateTrip(false);
 const chipGroup=(title,inner)=>`<div class="trip-group"><h3>${title}</h3><div class="chips">${inner}</div></div>`;
 $("#main").innerHTML=`<div class="route-controls">
 <div class="trip-group"><h3>旅遊縣市（可多選）</h3><div class="chips">${CITIES.map(c=>
   `<button class="chip" data-trip-city="${c}" aria-pressed="${trip.cities.includes(c)}">${c}</button>`).join("")}</div></div>
 <div class="trip-settings">
 <label>旅遊日期 <input type="date" id="tripDate" value="${trip.date}"></label>
 <label>出發地點 <input type="text" id="tripStartPlace" value="${esc(trip.startPlace)}" placeholder="例：嘉義火車站（空白＝縣市中心概略）"></label>
 <label>結束地點 <input type="text" id="tripEndPlace" value="${esc(trip.endPlace)}" placeholder="空白＝同出發地點"></label>
 <label>出發時間 <input type="time" id="tripStartTime" value="${trip.startTime}"></label>
 <label>預計結束 <input type="time" id="tripEndTime" value="${trip.endTime}"></label>
 <label>每人預算（元） <input type="number" id="tripBudget" min="0" step="100" value="${trip.budget}" placeholder="空白＝不設限"></label>
 <label>旅遊人數 <input type="number" id="tripPeople" min="1" max="30" value="${trip.people}"></label>
 </div>
 ${chipGroup("交通方式",TRANSPORTS.map(([k,l,ic])=>
   `<button class="chip" data-transport="${k}" aria-pressed="${trip.transport===k}"><i data-lucide="${ic}"></i>${l}</button>`).join(""))}
 ${chipGroup("行程模式",[["leisure","悠閒"],["moderate","適中"],["compact","緊湊"]].map(([k,l])=>
   `<button class="chip" data-pace="${k}" aria-pressed="${trip.pace===k}">${l}</button>`).join(""))}
 ${chipGroup("餐食安排",[["breakfast","早餐"],["lunch","午餐"],["dinner","晚餐"]].map(([k,l])=>
   `<button class="chip" data-meal="${k}" aria-pressed="${trip.meals[k]}">${l}</button>`).join("")+
   `<button class="chip" data-favfirst aria-pressed="${trip.favFirst}">收藏優先</button>`)}
 ${chipGroup("景點偏好",SPOT_PREFS.map(x=>
   `<button class="chip" data-spot-pref="${x}" aria-pressed="${trip.spotPrefs.includes(x)}">${x}</button>`).join(""))}
 ${chipGroup("美食偏好",FOOD_PREFS.map(x=>
   `<button class="chip" data-food-pref="${x}" aria-pressed="${trip.foodPrefs.includes(x)}">${x}</button>`).join(""))}
 <button class="btn primary" id="genBtn"><i data-lucide="sparkles"></i>生成路線</button>
 <button class="btn" id="regenBtn"><i data-lucide="refresh-cw"></i>重新生成</button>
 <button class="btn purple" id="shareRoute"><i data-lucide="share-2"></i>分享路線</button>
 <button class="btn" id="tripMapBtn"><i data-lucide="map"></i>地圖看路線</button>
 <button class="btn purple" id="addStopBtn" aria-expanded="${trip.addOpen}"><i data-lucide="plus"></i>新增地點</button>
 <button class="btn" id="undoBtn" disabled><i data-lucide="undo-2"></i>復原</button>
 <button class="btn" id="redoBtn" disabled><i data-lucide="redo-2"></i>重做</button>
 <button class="btn" id="clearTripBtn"><i data-lucide="trash-2"></i>清空行程</button>
 <button class="chip" id="autoShiftBtn" aria-pressed="${trip.autoShift}"><i data-lucide="clock"></i>後續自動順延：${trip.autoShift?"開":"關"}</button>
 <p class="meta" style="width:100%"><i data-lucide="info"></i><span>改完設定按「生成路線」套用。規劃會檢查公休與營業時間、固定場次、預算與結束時間；營業時間或費用未知會明確標示，不會當成已知。交通時間為估算值。</span></p>
 </div><div id="addPanel"></div><div id="tripBody"></div>${libraryPanelHtml()}`;
 icons();
 const readSettings=()=>{trip.date=$("#tripDate").value||trip.date;
  trip.startPlace=$("#tripStartPlace").value.trim();
  trip.endPlace=$("#tripEndPlace").value.trim();
  trip.startTime=$("#tripStartTime").value||"08:00";
  trip.endTime=$("#tripEndTime").value||"20:00";
  trip.budget=$("#tripBudget").value===""?"":Math.max(0,+$("#tripBudget").value||0);
  trip.people=Math.max(1,+$("#tripPeople").value||1)};
 $$("[data-trip-city]").forEach(b=>b.onclick=()=>{const c=b.dataset.tripCity;
  if(trip.cities.includes(c)){if(trip.cities.length>1)trip.cities=trip.cities.filter(x=>x!==c)}
  else trip.cities.push(c);
  trip.city=trip.cities[0];
  $$("[data-trip-city]").forEach(x=>x.setAttribute("aria-pressed",trip.cities.includes(x.dataset.tripCity)))});
 $("#genBtn").onclick=()=>{readSettings();pushHistory();trip.seed=0;generateTrip(false);renderTripBody()};
 $("#regenBtn").onclick=()=>{readSettings();pushHistory();trip.seed++;generateTrip(true);renderTripBody()};
 $("#undoBtn").onclick=undoTrip;$("#redoBtn").onclick=redoTrip;syncHistoryBtns();
 $("#clearTripBtn").onclick=()=>{if(!trip.stops.some(s=>s.item&&!s.removed)){toast("行程已是空的");return}
  if(!confirm("確定要清空目前一日遊行程嗎？清空後可用「復原」還原。"))return;
  pushHistory();legReqId++;if(legAbort)try{legAbort.abort()}catch(e){}
  trip.stops=[];trip.legs=[];trip.plan=null;trip.cleared=true;trip.recalculating=false;renderTripBody()};
 $("#shareRoute").onclick=shareRoute;
 $("#addStopBtn").onclick=()=>{readSettings();trip.replaceIdx=null;trip.addOpen=!trip.addOpen;renderTrip()};
 $("#autoShiftBtn").onclick=()=>{readSettings();trip.autoShift=!trip.autoShift;renderTrip()};
 $("#tripMapBtn").onclick=()=>{state.showTrip=true;state.view="map";switchTab("events")};
 $$("[data-transport]").forEach(b=>b.onclick=()=>{readSettings();if(trip.transport!==b.dataset.transport)pushHistory();trip.transport=b.dataset.transport;
  $$("[data-transport]").forEach(x=>x.setAttribute("aria-pressed",x===b));computeLegs()});
 $$("[data-pace]").forEach(b=>b.onclick=()=>{trip.pace=b.dataset.pace;
  $$("[data-pace]").forEach(x=>x.setAttribute("aria-pressed",x===b))});
 $$("[data-meal]").forEach(b=>b.onclick=()=>{const k=b.dataset.meal;trip.meals[k]=!trip.meals[k];
  b.setAttribute("aria-pressed",trip.meals[k])});
 const favBtnEl=$("[data-favfirst]");if(favBtnEl)favBtnEl.onclick=()=>{trip.favFirst=!trip.favFirst;
  favBtnEl.setAttribute("aria-pressed",trip.favFirst)};
 const prefToggle=(attr,list)=>$$(`[data-${attr}]`).forEach(b=>b.onclick=()=>{
  const v=b.dataset[attr==="spot-pref"?"spotPref":"foodPref"];
  const i=list.indexOf(v);if(i>=0)list.splice(i,1);else list.push(v);
  b.setAttribute("aria-pressed",list.includes(v))});
 prefToggle("spot-pref",trip.spotPrefs);prefToggle("food-pref",trip.foodPrefs);
 renderAddPanel();renderTripBody();bindLibraryPanel()}
function addItemToTrip(item){
 pushHistory();trip.cleared=false;
 if(trip.replaceIdx!=null&&trip.stops[trip.replaceIdx]){const idx=trip.replaceIdx;
  if(!trip.autoShift)freezeAfter(idx);
  trip.stops[idx].item=item;trip.stops[idx].removed=false;
  trip.replaceIdx=null;trip.addOpen=false;computeLegs();
  const t=document.createElement("div");t.className="toast";t.textContent="已更換此站為："+(item.title||item.name);
  document.body.appendChild(t);setTimeout(()=>t.remove(),2200);return}
 const posEl=$("#addPos");const pos=posEl?posEl.value:"end";
 const isEv=!!item.title;
 const label=item.landmark?"地標":item.custom?"自訂地點":isEv?"活動":item.type==="景點"?"景點":isBreakfast(item)?"早餐":"美食";
 const icon=item.landmark?"landmark":item.custom?"map-pin":isEv?"calendar-days":item.type==="景點"?"camera":"utensils";
 const stop={item,locked:false,removed:false,manual:true,note:"",dur:isEv?90:item.type==="景點"?90:60,fixed:false,startMin:null,label,icon,reason:"你手動加入"};
 if(pos==="end")trip.stops.push(stop);else trip.stops.splice(+pos,0,stop);
 computeLegs();const t=document.createElement("div");t.className="toast";t.textContent="已加入行程："+(item.title||item.name);
 document.body.appendChild(t);setTimeout(()=>t.remove(),2200)}
function renderAddPanel(){const el=$("#addPanel");if(!el)return;
 if(!trip.addOpen){el.innerHTML="";return}
 const replacing=trip.replaceIdx!=null&&trip.stops[trip.replaceIdx]?trip.stops[trip.replaceIdx]:null;
 const act=replacing?"更換":"加入";
 const posOpts=trip.stops.map((s,i)=>`<option value="${i}">插在第 ${i+1} 站前（${esc(s.item?(s.item.title||s.item.name):"已移除")}）</option>`).join("");
 el.innerHTML=`<div class="addpanel"><div class="addpanel-head"><h3><i data-lucide="${replacing?"repeat":"plus"}"></i>${replacing?`更換第 ${trip.replaceIdx+1} 站（目前：${esc(replacing.item?(replacing.item.title||replacing.item.name):"已移除")}）`:"新增地點"}</h3>
 <button class="btn" id="addCancel" type="button"><i data-lucide="x"></i>取消</button></div>
 ${replacing?'<p class="meta" style="margin:0 0 10px">選一個新地點原地取代此站，開始時間、停留時長與鎖定狀態會保留。</p>':""}
 <div class="addrow"><div class="search"><i data-lucide="search"></i><input id="addQ" type="search" placeholder="打店名、店名+地址，或貼 Google 地圖完整連結" aria-label="搜尋要${act}的地點"></div>
 ${replacing?"":`<label style="font-weight:700;font-size:14px">插入位置 <select id="addPos"><option value="end">加到最後</option>${posOpts}</select></label>`}</div>
 <div class="addresults" id="addResults"></div><div class="addresults" id="geoResults"></div>
 <div class="custombox"><h3><i data-lucide="pencil"></i>自訂地點</h3>
 <div class="addrow"><input type="text" id="customName" placeholder="地點名稱（必填）" aria-label="自訂地點名稱" style="flex:1 1 170px">
 <input type="text" id="customArea" placeholder="區域／地址（例：東區文化路）" aria-label="自訂地點區域或地址" style="flex:1 1 190px">
 <button class="btn primary" id="customAdd"><i data-lucide="plus"></i>${act}自訂地點</button></div>
 <p class="meta" style="margin-top:8px"><i data-lucide="info"></i><span>自訂地點無真實座標，僅以行政區／城市中心概略展示（位置待確認），不用於精確導航；通勤為估算值，實際以 Google Maps 搜尋導航為準。</span></p></div></div>`;
 icons();
 $("#addCancel").onclick=()=>{trip.replaceIdx=null;trip.addOpen=false;renderTrip()};
 const draw=()=>{const q=($("#addQ").value||"").trim().toLowerCase();
   const evs=windowEvents().filter(e=>e.startDate<=trip.date&&trip.date<=e.endDate)
.filter(e=>matchQuery(q,[e.title,e.city,districtOf(e.city,e.venue||""),e.venue,e.category,(e.lineup||[]).join(" ")]))
   .sort((a,b)=>trip.cities.includes(b.city)-trip.cities.includes(a.city)).slice(0,8);
   const pls=PLACES.filter(p=>matchQuery(q,[p.name,p.city,districtOf(p.city,p.area||""),p.area,p.category,p.type,(p.tags||[]).join(" ")]))
   .sort((a,b)=>(trip.cities.includes(b.city)-trip.cities.includes(a.city))||((b.rating||0)-(a.rating||0))).slice(0,q?24:12);
  const row=(it,isEv)=>`<button class="addres" data-add="${isEv?"e:"+evId(it):"p:"+plId(it)}">
   <span class="tag ${isEv?"p":it.type==="景點"?"b":"y"}">${isEv?"活動":esc(it.type)}</span>
   <b>${esc(isEv?it.title:it.name)}</b>
   <span class="meta">${esc(it.city)}・${esc(isEv?(it.venue||""):it.area||"")}${!isEv&&it.rating?"・★"+it.rating:""}${isEv?"・"+esc(it.timeText||""):""}</span>
   <span class="plus"><i data-lucide="plus"></i>${act}</span></button>`;
  $("#addResults").innerHTML='<p class="meta" style="margin:4px 2px"><b>資料庫景點美食與當日活動</b></p>'+(evs.map(e=>row(e,true)).join("")+pls.map(p=>row(p,false)).join(""))
   ||'<div class="empty">找不到，換個關鍵字或用下方自訂地點</div>';
  icons();
  $$("#addResults [data-add]").forEach(b=>b.onclick=()=>{const[k,id]=b.dataset.add.split(/:(.+)/);
   const item=k==="e"?EVENTS.find(e=>evId(e)===id):PLACES.find(p=>plId(p)===id);
   if(item){addItemToTrip(item);renderAddPanel()}})};
 $("#addQ").addEventListener("input",draw);draw();
 let geoTimer=null,geoCtl=null;
 function parseGoogleLink(q){
  if(/share\.google\/|maps\.app\.goo\.gl\/|goo\.gl\/maps/.test(q))return{short:true};
  if(!/google\.[^/]+\/maps|maps\.google\./.test(q))return null;
  let name="",lat=null,lng=null;
  const pm=q.match(/\/maps\/place\/([^/@]+)/);
  if(pm){try{name=decodeURIComponent(pm[1].replace(/\+/g," "))}catch(e){name=pm[1]}}
  const d=q.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  const at=q.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  const qq=q.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
  const m=d||at||qq;
  if(m){lat=parseFloat(m[1]);lng=parseFloat(m[2])}
  if(!name){const nq=q.match(/[?&]q=([^&]+)/);if(nq&&!/^-?\d/.test(nq[1])){try{name=decodeURIComponent(nq[1].replace(/\+/g," "))}catch(e){}}}
  if(lat==null&&!name)return null;
  return{name:name||"Google 地圖地點",lat,lng}}

 const CITY_BBOX={"台中":[23.9,120.4,24.4,121.0],"彰化":[23.75,120.25,24.15,120.75],"南投":[23.4,120.55,24.25,121.35],"雲林":[23.45,120.1,23.95,120.75],"嘉義":[23.2,120.1,23.65,120.85],"台南":[22.85,120.0,23.4,120.65],"高雄":[22.45,120.15,23.25,120.95],"屏東":[21.9,120.35,22.9,121.0]};
 /* 地標搜尋政策：Nominatim 每秒至多 1 次、結果快取（記憶體+localStorage 7 天）、
    逾時與錯誤處理；資料 © OpenStreetMap 貢獻者。Photon/Overpass 同樣節流。 */
 const geoCacheMem=new Map();const geoLastReq={};
 function geoCacheGet(k){if(geoCacheMem.has(k))return geoCacheMem.get(k);
  try{const raw=store.get("south-geo-cache");if(!raw)return null;
   const obj=JSON.parse(raw);const ent=obj&&obj[k];
   if(ent&&Date.now()-ent.t<7*864e5){geoCacheMem.set(k,ent.v);return ent.v}}catch(e){}
  return null}
 function geoCacheSet(k,v){geoCacheMem.set(k,v);
  try{let obj={};try{obj=JSON.parse(store.get("south-geo-cache")||"{}")}catch(e){obj={}}
   obj[k]={t:Date.now(),v};const keys=Object.keys(obj);
   if(keys.length>60)keys.slice(0,keys.length-60).forEach(x=>delete obj[x]);
   store.set("south-geo-cache",JSON.stringify(obj))}catch(e){}}
 async function geoThrottle(svc,minGap){const now=Date.now(),last=geoLastReq[svc]||0;
  const wait=Math.max(0,last+minGap-now);if(wait)await new Promise(r=>setTimeout(r,wait));
  geoLastReq[svc]=Date.now()}
 async function geoFetchJson(svc,url,opts,timeoutMs,sig){
  const cached=geoCacheGet(svc+"|"+url);if(cached)return cached;
  await geoThrottle(svc,1100);
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),timeoutMs||8000);
  const onA=()=>ctl.abort();if(sig)sig.addEventListener("abort",onA,{once:true});
  try{const r=await fetch(url,{...(opts||{}),signal:ctl.signal});
   if(!r.ok)throw new Error("HTTP "+r.status);
   const j=await r.json();geoCacheSet(svc+"|"+url,j);return j}
  finally{clearTimeout(to);if(sig)sig.removeEventListener("abort",onA)}}
 const drawGeo=()=>{const q=($("#addQ").value||"").trim();const box=$("#geoResults");if(!box)return;
  if(q.length<2){box.innerHTML="";return}
  const gLink=parseGoogleLink(q);
  if(gLink&&gLink.short){
   /* 不使用不可靠的公開 CORS Proxy 解析短連結（政策與穩定性考量） */
   const urlMatch=q.match(/https?:\/\/\S+/);const shortUrl=urlMatch?urlMatch[0]:q;
   box.innerHTML='<p class="meta" style="margin:4px 2px"><b>Google 短連結無法在此直接解析。</b>請開啟連結後複製瀏覽器網址列的完整 Google 地圖網址再貼回，或直接打「店名＋地址」搜尋，也可用下方手動輸入名稱與地址加入。</p>'
    +'<p class="meta" style="margin:4px 2px"><a class="btn" target="_blank" rel="noopener noreferrer" href="'+esc(safeUrl(shortUrl))+'">開啟此短連結（Google Maps）</a> '
    +'<button class="btn" id="geoManual">手動輸入地址</button></p>';
   icons();const mb=box.querySelector("#geoManual");
   if(mb)mb.onclick=()=>{const a=$("#customArea");if(a){a.focus();a.scrollIntoView({block:"center"})}};
   return}
  if(gLink&&(gLink.lat!=null)){const item={name:gLink.name,city:trip.city,area:"Google 地圖連結地點",category:"地標",type:"地標",desc:"",hours:"",price:"",tags:[],coord:[gLink.lat,gLink.lng],landmark:true};
   box.innerHTML='<p class="meta" style="margin:4px 2px"><b>Google 地圖連結</b></p><button class="addres" data-glink="1"><span class="tag b">地標</span><b>'+esc(item.name)+'</b><span class="meta">座標 '+gLink.lat.toFixed(5)+", "+gLink.lng.toFixed(5)+'</span><span class="plus"><i data-lucide="plus"></i>'+act+'</span></button>';
   icons();box.querySelector("[data-glink]").onclick=()=>{addItemToTrip(item);renderAddPanel()};return}
  const query=(gLink&&gLink.name)?gLink.name:q;
  box.innerHTML='<p class="meta" style="margin:4px 2px">地圖地標搜尋中…</p>';
  if(geoCtl)geoCtl.abort();geoCtl=new AbortController();const sig=geoCtl.signal;
  const stripped=query.replace(/(分店|店)$/,"").trim();
  const queries=[...new Set([query,trip.city+" "+query,stripped].filter(Boolean))];
  const fetchNom=async qq=>{
   try{const raw=await geoFetchJson("nominatim",
    "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=10&countrycodes=tw&accept-language=zh-TW&q="+encodeURIComponent(qq),
    {headers:{"Accept-Language":"zh-TW"}},8000,sig);
    return raw.map(g=>({name:(g.name||g.display_name.split(",")[0]).trim(),addr:g.display_name,type:g.type,lat:parseFloat(g.lat),lng:parseFloat(g.lon),src:"OSM"}))}
   catch(e){if(sig.aborted)throw e;return null}};
  const pNom=(async()=>{let anyOk=false;const out=[];
   for(const qq of queries){const r=await fetchNom(qq);
    if(r===null)break;anyOk=true;out.push(...r);
    if(out.length)break}
   return anyOk?out:null})();
  const phoUrl="https://photon.komoot.io/api/?limit=8&lang=zh&bbox=119.3,21.8,122.1,25.4&q="+encodeURIComponent(trip.city+" "+query);
  const pPho=geoFetchJson("photon",phoUrl,{},8000,sig)
   .then(j=>(j.features||[]).map(f=>{const p=f.properties||{},c=(f.geometry&&f.geometry.coordinates)||[];
    const addr=[p.street&&(p.street+(p.housenumber||"")),p.district,p.city,p.state,p.country].filter(Boolean).join("，");
    return{name:(p.name||addr||"地標").trim(),addr:addr||"",type:p.osm_value||p.type||"",lat:c[1],lng:c[0],src:"Photon"}})
    .filter(g=>g.lat!=null&&g.lng!=null)).catch(e=>{if(sig.aborted)throw e;return null});
  const bb=CITY_BBOX[trip.city]||[21.8,119.3,25.4,122.1];
  const escRe=stripped.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const ovQ=`[out:json][timeout:8];(node["name"~"${escRe}"](${bb.join(",")});way["name"~"${escRe}"](${bb.join(",")}););out center 15 tags;`;
  const pOv=geoFetchJson("overpass","https://overpass-api.de/api/interpreter#"+encodeURIComponent(ovQ),
   {method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"data="+encodeURIComponent(ovQ)},10000,sig)
   .then(j=>(j.elements||[]).map(e=>{const t=e.tags||{},c=e.center||e;
    const addr=t["addr:full"]||[t["addr:city"],t["addr:district"],t["addr:street"]&&(t["addr:street"]+(t["addr:housenumber"]||""))].filter(Boolean).join("，");
    return{name:(t.name||"地標").trim(),addr:addr||"",type:t.amenity||t.shop||t.tourism||t.leisure||"",lat:c.lat,lng:c.lon,src:"Overpass"}})
    .filter(g=>g.lat!=null&&g.lng!=null))
   .catch(e=>{if(sig.aborted)throw e;return null});
  Promise.all([pNom,pPho,pOv]).then(([nom,pho,ov])=>{
   const altHtml='<p class="meta" style="margin:4px 2px"><a class="btn" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(trip.city+" "+query)+'">在 Google Maps 搜尋</a> <button class="btn" id="geoManual2">手動輸入地址</button></p>';
   const bindManual=()=>{const b=box.querySelector("#geoManual2");if(b)b.onclick=()=>{const a=$("#customArea");if(a){a.focus();a.scrollIntoView({block:"center"})}}};
   if(nom===null&&pho===null&&ov===null){box.innerHTML='<p class="meta" style="margin:4px 2px">地標搜尋失敗（網路或服務限制），可稍後再試、改用 Google Maps 搜尋，或手動輸入地址加入。</p>'+altHtml;icons();bindManual();return}
   let all=[...(nom||[]),...(pho||[]),...(ov||[])];
   const bodyNames=new Set(all.filter(g=>!GEO_DEMOTE.has(g.type)).map(g=>g.name));
   all=all.filter(g=>!(GEO_DEMOTE.has(g.type)&&bodyNames.has(g.name)));
   const seen=new Set(),list=[];
   const inCity=g=>g.lat>=bb[0]&&g.lat<=bb[2]&&g.lng>=bb[1]&&g.lng<=bb[3];
   const score=g=>(g.name===query||g.name===stripped?0:g.name.includes(stripped)?1:2)*10+(inCity(g)?0:3)+(GEO_DEMOTE.has(g.type)?5:0);
   all.sort((a,b)=>score(a)-score(b));
   for(const g of all){const k=g.name+"|"+g.lat.toFixed(3)+"|"+g.lng.toFixed(3);
    if(seen.has(k))continue;seen.add(k);list.push(g);if(list.length>=8)break}
   if(!list.length){box.innerHTML='<p class="meta" style="margin:4px 2px">地圖上找不到這個地標，可改打「店名＋地址」、用 Google Maps 搜尋，或手動輸入地址加入。</p>'+altHtml;icons();bindManual();return}
   box.innerHTML='<p class="meta" style="margin:4px 2px"><b>地圖地標（OSM＋Photon＋Overpass）</b>・資料 © OpenStreetMap 貢獻者・請依完整地址辨識同名地點</p>'+list.map((g,i)=>
    `<button class="addres" data-geo="${i}"><span class="tag b">${esc(geoTypeZh(g.type))}</span><b>${esc(g.name)}</b>
     <span class="meta">${esc(g.addr||"完整地址未提供")}・來源 ${esc(g.src)}</span>
     <span class="plus"><i data-lucide="plus"></i>${act}</span></button>`).join("");
   icons();
   box.querySelectorAll("[data-geo]").forEach(b=>b.onclick=()=>{const g=list[+b.dataset.geo];
    addItemToTrip({name:g.name,city:trip.city,area:g.addr||trip.city,
     category:geoTypeZh(g.type),type:"地標",desc:"",hours:"",price:"",tags:[],
     coord:[g.lat,g.lng],landmark:true});
    renderAddPanel()})})
  .catch(e=>{})};
 $("#addQ").addEventListener("input",()=>{clearTimeout(geoTimer);geoTimer=setTimeout(drawGeo,650)});
 $("#customAdd").onclick=()=>{const name=$("#customName").value.trim();if(!name){$("#customName").focus();return}
  addItemToTrip({name,city:trip.city,area:$("#customArea").value.trim(),category:"自訂地點",type:"自訂",
   desc:"自訂地點（位置待確認，通勤為估算值）",hours:"",price:"",tags:[],custom:true});
  renderAddPanel()}}
function tripValidation(){if(!window.TripPlanner)return null;
 const active=trip.stops.map((s,i)=>({s,i})).filter(x=>x.s.item&&!x.s.removed);
 const stops=active.map(x=>({item:x.s.item,dur:stopDur(x.s,x.i),meal:x.s.meal,
  fixedStart:x.s.fixed&&x.s.startMin!=null?x.s.startMin:x.s.fixedStart,
  userFixed:!!(x.s.fixed&&x.s.startMin!=null),
  desiredStart:x.s.fixed?null:x.s.desiredStart,
  label:x.s.label,priority:x.s.priority,locked:x.s.locked,manual:x.s.manual}));
 const r=TripPlanner.scheduleStops(stops,tripSettings(),tripHelpers);
 r.activeIndex=active.map(x=>x.i);return r}
const ISSUE_LABEL={time:"時間衝突","hours-unknown":"營業時間未知",
 transport:"交通資料不足",budget:"超出預算"};
function renderTripBody(){const el=$("#tripBody");if(!el)return;autosaveDraft();
 const totalLeg=trip.legs.reduce((a,l)=>a+l.min,0);
 const times=computeTimes();let h="";
 const val=tripValidation();
 const waitByIdx={};if(val)val.stops.forEach((s,k)=>waitByIdx[val.activeIndex[k]]=s.wait);
 if(totalLeg>150)h+=`<div class="warn">⚠ 總通勤約 ${totalLeg} 分鐘偏長，建議換近一點的站或改交通方式。通勤為估算值，實際以導航為準。</div>`;
 h+=trip.recalculating?`<p class="count recalc" role="status" aria-live="polite">路線重新計算中…</p>`:"";
 h+=`<p class="count">${trip.cities.join("＋")}・${fmtD(trip.date)}・${TRANSPORTS.find(t=>t[0]===trip.transport)[1]}・${TripPlanner.PACES[trip.pace].label}模式・共 ${trip.stops.filter(s=>s.item&&!s.removed).length} 站・可拖曳排序、改時間、點站名更換地點</p>`;
 if(val){const t=val.totals;
  const km=trip.legs.every(l=>l.km!=null)?trip.legs.reduce((a,l)=>a+l.km,0):null;
  h+=`<section class="trip-summary" aria-label="行程摘要與合理性檢查"><div class="trip-stats">
  <div class="trip-stat"><b>${km==null?"未知":km.toFixed(1)+" km"}</b><span>總距離（估算）</span></div>
  <div class="trip-stat"><b>${totalLeg} 分鐘</b><span>交通時間（估算，含出發/結束）</span></div>
  <div class="trip-stat"><b>${t.stayMin} 分鐘</b><span>停留時間</span></div>
  <div class="trip-stat"><b>${t.waitMin} 分鐘</b><span>等待／彈性時間</span></div>
  <div class="trip-stat"><b>每人約 ${t.knownPerPerson.toLocaleString()} 元</b><span>已知預估花費・${trip.people} 人共約 ${t.knownTotal.toLocaleString()} 元${t.unknownCostCount?"・另 "+t.unknownCostCount+" 站費用未知（未計為零）":""}</span></div>
  <div class="trip-stat"><b>${fmtTime(val.finish)}</b><span>預計抵達結束地點（目標 ${trip.endTime}）</span></div>
  </div>`;
  const seen=new Set(),allIssues=[];
  [...(trip.plan?trip.plan.issues:[]),...val.issues].forEach(i=>{
   if(seen.has(i.msg))return;seen.add(i.msg);allIssues.push(i)});
  if(allIssues.length)h+=allIssues.map(i=>
   `<div class="issue ${i.type}"><b>${ISSUE_LABEL[i.type]||"提醒"}：</b>${esc(i.msg)}</div>`).join("");
  else h+=`<div class="issue transport"><b>合理性檢查：</b>未發現時間衝突、營業時間未知、交通資料不足或超出預算問題（交通與費用仍為估算，出發前請再確認）。</div>`;
  h+=`</section>`}
 if(!trip.stops.some(s=>s.item&&!s.removed))h+=`<div class="empty">目前沒有行程站點。可按「生成路線」、從活動／景點／美食／收藏加入，或按「新增地點」手動加入。</div>`;
 h+=`<div class="stops" id="stops">`;
 const activeIdx=trip.stops.map((s,i)=>i).filter(i=>trip.stops[i].item&&!trip.stops[i].removed);
 trip.stops.forEach((s,i)=>{const leg=trip.legs.find(l=>l.to===i);
  if(leg&&s.item&&!s.removed){
   h+=`<div class="leg"><i data-lucide="${TRANSPORTS.find(t=>t[0]===trip.transport)[2]}"></i>${esc(leg.fromName||"")} → 通勤約 ${leg.min} 分鐘${leg.km!=null?"・"+leg.km.toFixed(1)+" km":""}（${leg.label}）</div>`}
  const start=times[i],meta=stopMeta(s,i);
  if(s.removed||!s.item){h+=`<div class="stop" data-idx="${i}"><div class="stop-head"><span class="timepill">${fmtTime(start)}</span>
   <span class="stopkind"><i data-lucide="${meta[1]}"></i>${meta[0]}</span></div>
   <p class="meta">此站已移除</p><div class="actions"><button class="btn" data-addback="${i}"><i data-lucide="plus"></i>加回來</button></div></div>`;return}
  const it=s.item,isEv=!!it.title,name=isEv?it.title:it.name;
  const cost=TripPlanner.itemCost(it);
  const hoursUnknown=!isEv&&!TripPlanner.parseHours(it.hours,trip.date,HOLIDAYS).known;
  h+=`<div class="stop ${s.locked?"locked":""}" data-idx="${i}">
   <div class="stop-head"><span class="timepill">${fmtTime(start)}</span>
   <span class="stopkind"><i data-lucide="${meta[1]}"></i>${meta[0]}・${esc(isEv?it.category:geoTypeZh(it.category||it.type))}</span>
   <span class="drag" aria-label="拖曳排序"><i data-lucide="grip-vertical"></i></span></div>
   <h3><button type="button" class="stop-title" data-change="${i}" aria-label="更換第 ${i+1} 站地點：${esc(name)}" title="點擊更換地點"><span class="stop-name">${esc(name)}</span><i data-lucide="pencil"></i><span class="change-hint">點擊更換</span></button></h3>${!isEv?ratingHtml(it):""}
   ${s.reason?`<p class="reason">推薦原因：${esc(s.reason)}</p>`:""}
   ${(!isEv&&(it.desc||"")&&(it.desc===it.area))?"":`<p class="desc">${esc(isEv?it.description||"":it.desc||"")}</p>`}
   <div class="meta"><i data-lucide="map-pin"></i><span>${esc(it.city||"")}・${esc(isEv?it.venue||"位置待確認":it.area||"位置待確認")}・${coordInfo(it).label}・${esc(isEv?it.timeText||"":it.hours||"時間未公布")}${hoursUnknown?"（出發前請確認）":""}・費用：${esc(cost.label)}${waitByIdx[i]>0?"・等待／彈性約 "+waitByIdx[i]+" 分鐘":""}</span></div>
   <div class="timeedit">
   <label><i data-lucide="clock"></i>開始 <input type="time" data-start="${i}" value="${fmtTime(start)}" aria-label="第 ${i+1} 站開始時間"></label>
   <label>停留 <select data-dur="${i}" aria-label="第 ${i+1} 站停留時長">${[15,30,45,60,75,90,105,120,150,180,240].map(m=>`<option value="${m}" ${stopDur(s,i)===m?"selected":""}>${m} 分鐘</option>`).join("")}</select></label>
   <button class="chip" data-fixed="${i}" aria-pressed="${!!s.fixed}">${s.fixed?"固定時間":"自動時間"}</button>
   <span class="meta">${fmtTime(start)}–${fmtTime(start+stopDur(s,i))}${s.fixed?"（手動固定）":s.fixedStart!=null?"（固定場次）":"（依前站順延）"}</span>
   </div>
   <input class="note" data-note="${i}" value="${esc(s.note||"")}" placeholder="備註（選填，鎖定後重新生成會保留）" aria-label="第 ${i+1} 站備註">
   <div class="actions">
   <button class="btn" data-up="${i}" ${activeIdx.indexOf(i)<=0?"disabled":""} aria-label="上移第 ${i+1} 站"><i data-lucide="arrow-up"></i>上移</button>
   <button class="btn" data-down="${i}" ${activeIdx.indexOf(i)>=activeIdx.length-1?"disabled":""} aria-label="下移第 ${i+1} 站"><i data-lucide="arrow-down"></i>下移</button>
   <a class="btn" target="_blank" rel="noopener noreferrer" href="${itemNavUrl(it)}"><i data-lucide="navigation"></i>Google Maps</a>
   <button class="btn" data-swap="${i}" ${s.locked?"disabled":""}><i data-lucide="repeat"></i>只換此站</button>
   <button class="btn" data-lock="${i}"><i data-lucide="${s.locked?"lock":"lock-open"}"></i>${s.locked?"已鎖定":"鎖定"}</button>
   <button class="btn" data-remove="${i}" ${s.locked?"disabled":""}><i data-lucide="trash-2"></i>移除</button>
   </div></div>`});
 const endLeg=trip.legs.find(l=>l.to===trip.stops.length);
 if(endLeg&&trip.stops.some(s=>s.item&&!s.removed))
  h+=`<div class="leg"><i data-lucide="${TRANSPORTS.find(t=>t[0]===trip.transport)[2]}"></i>${esc(endLeg.fromName||"")} → 結束地點 ${esc(trip.endPlace||trip.startPlace||trip.cities[0]+"市中心")}・通勤約 ${endLeg.min} 分鐘${endLeg.km!=null?"・"+endLeg.km.toFixed(1)+" km":""}（${endLeg.label}）</div>`;
 h+=`</div>`;el.innerHTML=h;icons();animateIn();
 el.querySelectorAll("[data-start]").forEach(inp=>inp.onchange=()=>{pushHistory();const i=+inp.dataset.start;
  const[m,hh]=inp.value.split(":").map(Number);if(isNaN(m))return;
  if(!trip.autoShift)freezeAfter(i);
  trip.stops[i].fixed=true;trip.stops[i].startMin=m*60+hh;renderTripBody()});
 el.querySelectorAll("[data-dur]").forEach(sel=>sel.onchange=()=>{pushHistory();const i=+sel.dataset.dur;
  if(!trip.autoShift)freezeAfter(i);
  trip.stops[i].dur=+sel.value;renderTripBody()});
 el.querySelectorAll("[data-fixed]").forEach(b=>b.onclick=()=>{pushHistory();const i=+b.dataset.fixed;const s=trip.stops[i];
  if(s.fixed){s.fixed=false;s.startMin=null}else{s.fixed=true;s.startMin=computeTimes()[i]}
  renderTripBody()});
 el.querySelectorAll("[data-change]").forEach(b=>b.onclick=()=>{trip.replaceIdx=+b.dataset.change;trip.addOpen=true;renderTrip();
  setTimeout(()=>{const panel=$("#addPanel");if(panel)panel.scrollIntoView({behavior:REDUCED?"auto":"smooth",block:"start"});
   const q=$("#addQ");if(q)q.focus({preventScroll:true})},60)});
 el.querySelectorAll("[data-swap]").forEach(b=>b.onclick=()=>{pushHistory();const i=+b.dataset.swap;
  const used=new Set(trip.stops.filter(s=>s.item).map(s=>s.item.title?evId(s.item):plId(s.item)));
  const prevStop=[...trip.stops.slice(0,i)].reverse().find(x=>x.item&&!x.removed);
  const prev=prevStop?itemCoord(prevStop.item):tripPoint(trip.startPlace).coord;
  const next=pickStop(i,prev,used,null);
  if(next)trip.stops[i].item=next;else toast("找不到符合當日條件的替代地點");
  computeLegs()});
 el.querySelectorAll("[data-lock]").forEach(b=>b.onclick=()=>{pushHistory();const i=+b.dataset.lock;trip.stops[i].locked=!trip.stops[i].locked;renderTripBody()});
 el.querySelectorAll("[data-note]").forEach(inp=>inp.onchange=()=>{pushHistory();trip.stops[+inp.dataset.note].note=inp.value;renderTripBody()});
 const moveStop=(i,dir)=>{const act=trip.stops.map((s,k)=>k).filter(k=>trip.stops[k].item&&!trip.stops[k].removed);
  const pos=act.indexOf(i),npos=pos+dir;if(pos<0||npos<0||npos>=act.length)return;
  pushHistory();const j=act[npos];const tmp=trip.stops[i];trip.stops[i]=trip.stops[j];trip.stops[j]=tmp;computeLegs()};
 el.querySelectorAll("[data-up]").forEach(b=>b.onclick=()=>moveStop(+b.dataset.up,-1));
 el.querySelectorAll("[data-down]").forEach(b=>b.onclick=()=>moveStop(+b.dataset.down,1));
 el.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{pushHistory();trip.stops[+b.dataset.remove].removed=true;computeLegs()});
 el.querySelectorAll("[data-addback]").forEach(b=>b.onclick=()=>{pushHistory();trip.stops[+b.dataset.addback].removed=false;computeLegs()});
 if(sortableInst){try{sortableInst.destroy()}catch(e){}sortableInst=null}
 if(!window.Sortable&&$("#stops"))ensureSortable().then(ok=>{if(ok&&state.tab==="trip"&&$("#stops")&&!sortableInst)renderTripBody()});
 if(window.Sortable&&$("#stops"))sortableInst=Sortable.create($("#stops"),{handle:".drag",draggable:".stop",
  animation:REDUCED?0:180,ghostClass:"sortable-ghost",
  delay:180,delayOnTouchOnly:true,touchStartThreshold:5,fallbackTolerance:5,
  onEnd:e=>{const oi=e.oldDraggableIndex!=null?e.oldDraggableIndex:e.oldIndex,ni=e.newDraggableIndex!=null?e.newDraggableIndex:e.newIndex;
   if(oi===ni||oi==null||ni==null)return;
   const act=trip.stops.map((s,k)=>k).filter(k=>trip.stops[k].item&&!trip.stops[k].removed);
   const removedSlots=trip.stops.map((s,k)=>({s,k})).filter(x=>!(x.s.item&&!x.s.removed));
   const activeStops=act.map(k=>trip.stops[k]);
   const[moved]=activeStops.splice(oi,1);activeStops.splice(ni,0,moved);
   pushHistory();
   const rebuilt=[];let ai=0;
   trip.stops.forEach((s,k)=>{if(s.item&&!s.removed)rebuilt.push(activeStops[ai++]);else rebuilt.push(s)});
   trip.stops=rebuilt;computeLegs()}})}
/* ---------- 收藏頁 / 行程儲存 / 分享（第八階段） ---------- */
const favPage={kind:"all",q:"",city:"全部",sort:"added"};
function favRecords(){return [...favs].map(id=>{
 const live=EVENTS.find(x=>evId(x)===id)||PLACES.find(x=>plId(x)===id);
 const meta=favMeta[id];const item=live||(meta&&meta.item)||null;
 return{id,item,kind:meta?meta.kind:(item?favKindOf(item):"spot"),
  addedAt:(meta&&meta.addedAt)||"",
  expired:!!(item&&item.title&&item.endDate&&item.endDate<todayStr())}})}
function renderFavs(){const all=favRecords();
 let list=all.filter(r=>r.item);
 if(favPage.kind!=="all")list=list.filter(r=>r.kind===favPage.kind);
 if(favPage.city!=="全部")list=list.filter(r=>r.item.city===favPage.city);
 if(favPage.q)list=list.filter(r=>matchQuery(favPage.q,
  [r.item.title||r.item.name,r.item.city,r.item.area,r.item.venue,r.item.category]));
 if(favPage.sort==="name")list.sort((a,b)=>(a.item.title||a.item.name).localeCompare(b.item.title||b.item.name,"zh-Hant"));
 else if(favPage.sort==="date")list.sort((a,b)=>String(a.item.startDate||"9999").localeCompare(String(b.item.startDate||"9999")));
 else list.sort((a,b)=>String(b.addedAt).localeCompare(String(a.addedAt)));
 const kindBtn=(k,l)=>`<button class="chip" data-favkind="${k}" aria-pressed="${favPage.kind===k}">${l}</button>`;
 let h=`<h2 class="sec"><i data-lucide="star"></i>我的收藏（${all.length}）</h2>
 <p class="meta"><i data-lucide="info"></i><span>收藏儲存在目前瀏覽器（localStorage），重新整理或關閉瀏覽器後仍保留，但不保證跨裝置同步；換裝置請用下方匯出／匯入備份。</span></p>
 <div class="chips" style="margin:10px 0">${kindBtn("all","全部")}${kindBtn("event","活動")}${kindBtn("spot","景點")}${kindBtn("food","美食")}</div>
 <div class="favtools"><input type="search" id="favQ" placeholder="搜尋收藏…" value="${esc(favPage.q)}" aria-label="搜尋收藏">
 <select id="favCity" aria-label="縣市篩選">${["全部",...CITIES].map(c=>`<option ${favPage.city===c?"selected":""}>${c}</option>`).join("")}</select>
 <select id="favSort" aria-label="排序">
 <option value="added" ${favPage.sort==="added"?"selected":""}>依收藏日期</option>
 <option value="date" ${favPage.sort==="date"?"selected":""}>依活動日期</option>
 <option value="name" ${favPage.sort==="name"?"selected":""}>依名稱</option></select></div>`;
 if(!list.length)h+=`<div class="empty">${all.length?"沒有符合條件的收藏":"還沒有收藏，在活動／景點／美食卡片點星星加入"}</div>`;
 else h+=`<div class="grid">${list.map(r=>{const it=r.item;
  const card=r.kind==="event"?eventCard(it):placeCard(it);
  return `<div>${r.expired?'<p style="margin:0 0 6px"><span class="expiredtag">已過期活動（保留收藏紀錄）</span></p>':""}${card}
  <div class="librow"><button class="btn" data-fav-addtrip="${r.id}">＋加入目前行程</button>
  <button class="btn" data-fav-remove="${r.id}">取消收藏</button></div></div>`}).join("")}</div>`;
 h+=`<section class="libbar"><h3>備份</h3>
 <div class="librow"><button class="btn" id="exportBtn2"><i data-lucide="download"></i>匯出收藏＋行程 JSON</button>
 <label class="btn" style="cursor:pointer"><i data-lucide="upload"></i>匯入備份<input type="file" id="importFile2" accept="application/json,.json" hidden></label></div>
 <p class="meta">匯入會驗證格式與欄位，損毀或惡意內容會被拒絕或過濾，不會傳送到任何伺服器。</p></section>`;
 $("#main").innerHTML=h;icons();bindCards($("#main"));
 $$("[data-favkind]").forEach(b=>b.onclick=()=>{favPage.kind=b.dataset.favkind;renderFavs()});
 let fqT=null;const fq=$("#favQ");
 if(fq)fq.oninput=()=>{clearTimeout(fqT);fqT=setTimeout(()=>{favPage.q=fq.value;
  const pos=fq.selectionStart;renderFavs();const n=$("#favQ");
  if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}},250)};
 const fc=$("#favCity");if(fc)fc.onchange=()=>{favPage.city=fc.value;renderFavs()};
 const fs=$("#favSort");if(fs)fs.onchange=()=>{favPage.sort=fs.value;renderFavs()};
 $$("[data-fav-remove]").forEach(b=>b.onclick=()=>{removeFav(b.dataset.favRemove,true);renderFavs()});
 $$("[data-fav-addtrip]").forEach(b=>b.onclick=()=>{const r=favRecords().find(x=>x.id===b.dataset.favAddtrip);
  if(r&&r.item){addToTripFromCard(r.item);switchTab("trip")}});
 bindBackupButtons("2")}
/* ----- 行程序列化 / 儲存 / 草稿 ----- */
let currentTripId=null,currentTripName="",savedFingerprint="",draftTimer=null;
function serializeTrip(name){const raw={id:currentTripId||"",name:name!=null?name:currentTripName,
 date:trip.date,cities:trip.cities,city:trip.city,startPlace:trip.startPlace,endPlace:trip.endPlace,
 startTime:trip.startTime,endTime:trip.endTime,transport:trip.transport,budget:trip.budget,
 people:trip.people,spotPrefs:trip.spotPrefs,foodPrefs:trip.foodPrefs,meals:trip.meals,
 favFirst:trip.favFirst,pace:trip.pace,autoShift:trip.autoShift,cleared:trip.cleared,
 stops:trip.stops};
 return window.SouthLibrary?SouthLibrary.sanitizeTrip(raw):raw}
function tripFingerprint(){try{const t=serializeTrip();delete t.id;
 return JSON.stringify(t)}catch(e){return""}}
function isTripDirty(){return trip.stops.some(s=>s.item&&!s.removed)&&
 tripFingerprint()!==savedFingerprint}
function loadSavedTrips(){try{const v=JSON.parse(store.get("south-trips-v1")||"[]");
 if(!Array.isArray(v))throw new Error("bad");
 return window.SouthLibrary?v.map(t=>SouthLibrary.sanitizeTrip(t)).filter(Boolean):[]}
 catch(e){store.del("south-trips-v1");return[]}}
let savedTrips=loadSavedTrips();
function persistSavedTrips(){store.set("south-trips-v1",JSON.stringify(savedTrips))}
function applyTripData(t,opts){opts=opts||{};if(!t)return false;
 const c=window.SouthLibrary?SouthLibrary.sanitizeTrip(t):t;if(!c)return false;
 Object.assign(trip,{cities:c.cities,city:c.city,date:c.date||nearestSaturday(),
  startPlace:c.startPlace,endPlace:c.endPlace,startTime:c.startTime,endTime:c.endTime,
  transport:c.transport,budget:c.budget,people:c.people,spotPrefs:c.spotPrefs,
  foodPrefs:c.foodPrefs,meals:c.meals,favFirst:c.favFirst,pace:c.pace,
  autoShift:c.autoShift,cleared:c.cleared,addOpen:false,replaceIdx:null,plan:null});
 trip.stops=c.stops.map(s=>({...s}));
 currentTripId=opts.keepId?(c.id||null):null;
 currentTripName=c.name||"";
 savedFingerprint=opts.markSaved?tripFingerprint():"";
 computeLegs();return true}
function saveCurrentTrip(){const nameEl=$("#tripName");
 const name=(nameEl?nameEl.value.trim():"")||currentTripName||
  (trip.cities.join("＋")+"一日遊 "+(trip.date||""));
 const now=new Date().toISOString();
 const data=serializeTrip(name);
 if(currentTripId&&savedTrips.some(t=>t.id===currentTripId)){
  const i=savedTrips.findIndex(t=>t.id===currentTripId);
  data.id=currentTripId;data.savedAt=savedTrips[i].savedAt||now;data.updatedAt=now;
  savedTrips[i]=data}
 else{data.id="trip-"+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
  data.savedAt=now;data.updatedAt=now;currentTripId=data.id;savedTrips.unshift(data)}
 currentTripName=name;persistSavedTrips();
 savedFingerprint=tripFingerprint();store.del("south-trip-draft-v1");
 toast("已儲存行程："+name);renderTrip()}
function autosaveDraft(){clearTimeout(draftTimer);draftTimer=setTimeout(()=>{
 try{if(!trip.stops.some(s=>s.item&&!s.removed))return;
  store.set("south-trip-draft-v1",JSON.stringify(
   {savedAt:new Date().toISOString(),currentTripId,currentTripName,
    savedFingerprint,trip:serializeTrip()}));
  const d=$("#dirtyTag");if(d)d.textContent=isTripDirty()?"● 未儲存修改（已自動存草稿）":""}
 catch(e){}},600)}
function restoreDraft(){try{const raw=store.get("south-trip-draft-v1");if(!raw)return false;
 const d=JSON.parse(raw);if(!d||!d.trip||!Array.isArray(d.trip.stops)||!d.trip.stops.length)return false;
 const ok=applyTripData(d.trip,{keepId:false});
 if(ok){currentTripId=d.currentTripId||null;currentTripName=d.currentTripName||"";
  savedFingerprint=d.savedFingerprint||"";
  toast("已恢復自動儲存的草稿")}return ok}
 catch(e){store.del("south-trip-draft-v1");return false}}
window.addEventListener("beforeunload",e=>{if(isTripDirty()){
 e.preventDefault();e.returnValue="行程有未儲存修改"}});
/* ----- 匯出 / 匯入 ----- */
function exportBackup(){if(!window.SouthLibrary){toast("備份模組未載入");return}
 const trips=savedTrips.slice();
 if(trip.stops.some(s=>s.item&&!s.removed)&&isTripDirty())
  trips.unshift(serializeTrip(currentTripName||"目前行程（未儲存）"));
 const data=SouthLibrary.makeBackup(Object.values(favMeta),trips);
 const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);
 a.download="south-taiwan-events-backup-"+todayStr()+".json";
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast("已匯出備份 JSON")}
async function importBackupFile(file){if(!file)return;
 if(file.size>2*1024*1024){toast("檔案過大（上限 2 MB），已拒絕匯入");return}
 let text;try{text=await file.text()}catch(e){toast("讀取檔案失敗");return}
 if(!window.SouthLibrary){toast("備份模組未載入");return}
 const r=SouthLibrary.parseBackup(text);
 if(!r.ok){toast("匯入失敗："+r.error);return}
 let favAdded=0;r.favs.forEach(f=>{if(!favs.has(f.id)){favs.add(f.id);favAdded++}
  favMeta[f.id]=f});saveFavs();
 let tripAdded=0;r.trips.forEach(t=>{const c={...t};
  if(!c.id||savedTrips.some(x=>x.id===c.id))
   c.id="trip-"+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36)+tripAdded;
  savedTrips.unshift(c);tripAdded++});persistSavedTrips();
 toast("匯入完成：收藏 +"+favAdded+"、行程 +"+tripAdded+
  (r.dropped?"（"+r.dropped+" 筆格式異常已過濾）":""));
 refresh()}
function bindBackupButtons(suffix){const ex=$("#exportBtn"+suffix);
 if(ex)ex.onclick=exportBackup;
 const im=$("#importFile"+suffix);
 if(im)im.onchange=()=>{importBackupFile(im.files&&im.files[0]);im.value=""}}
/* ----- 分享 ----- */
function tripShareText(includeUrl){const times=computeTimes();const val=tripValidation();
 const lines=[(currentTripName||trip.cities.join("＋")+"一日遊")+"・"+fmtD(trip.date)+"・"+
  TRANSPORTS.find(t=>t[0]===trip.transport)[1]+"・"+TripPlanner.PACES[trip.pace].label+"模式",
  trip.startTime+" "+(trip.startPlace||trip.cities[0]+"市中心")+" 出發 → 預計 "+
  trip.endTime+" 抵達 "+(trip.endPlace||trip.startPlace||"出發地點")];
 trip.stops.forEach((s,i)=>{const leg=trip.legs.find(l=>l.to===i);
  if(leg&&s.item&&!s.removed)lines.push("　↓ 通勤約 "+leg.min+" 分鐘"+
   (leg.km!=null?"（"+leg.km.toFixed(1)+" km）":"")+"（估算值）");
  if(s.item&&!s.removed){const it=s.item;
   lines.push(fmtTime(times[i])+"–"+fmtTime(times[i]+stopDur(s,i))+" "+
    stopMeta(s,i)[0]+"："+(it.title||it.name)+
    (it.city?"（"+it.city+"）":"")+(s.note?"・備註："+s.note:""));
   const addr=it.address||it.area||it.venue;
   if(addr)lines.push("　地址："+addr);
   lines.push("　導航："+itemNavUrl(it))}});
 const endLeg=trip.legs.find(l=>l.to===trip.stops.length);
 if(endLeg)lines.push("　↓ 回結束地點約 "+endLeg.min+" 分鐘（估算值）");
 if(val)lines.push("總距離 "+(val.totals.km==null?"未知":val.totals.km+" km")+
  "・交通 "+trip.legs.reduce((a,l)=>a+l.min,0)+" 分鐘・停留 "+val.totals.stayMin+
  " 分鐘・等待 "+val.totals.waitMin+" 分鐘・已知花費每人約 "+val.totals.knownPerPerson+" 元"+
  (val.totals.unknownCostCount?"（另 "+val.totals.unknownCostCount+" 站費用未知）":""));
 if(includeUrl)lines.push(includeUrl);
 return lines.join("\n")}
function sharePrivacyOk(){if(!trip.startPlace&&!trip.endPlace)return true;
 return confirm("分享前請檢查：行程包含自訂出發／結束地點「"+
  [trip.startPlace,trip.endPlace].filter(Boolean).join("／")+
  "」，若是私人地址請先修改。確定要分享嗎？")}
function shareLink(){if(!window.SouthLibrary){toast("分享模組未載入");return null}
 const r=SouthLibrary.encodeShareTrip(serializeTrip());
 if(!r.ok){toast(r.error);return null}
 return location.origin+location.pathname+"#trip="+r.fragment}
function shareRoute(){if(!sharePrivacyOk())return;
 const url=shareLink();
 shareText(currentTripName||"一日遊路線",tripShareText(url||""))}
function copyShareLink(){if(!sharePrivacyOk())return;
 const url=shareLink();if(url)copyText(url)}
function shareToLine(){if(!sharePrivacyOk())return;
 const url=shareLink();
 const text=tripShareText(url||"");
 window.open("https://line.me/R/share?text="+encodeURIComponent(text),"_blank","noopener")}
function loadSharedTripFromHash(){const m=location.hash.match(/#trip=([A-Za-z0-9._-]+)/);
 if(!m||!window.SouthLibrary)return false;
 const r=SouthLibrary.decodeShareTrip(m[1]);
 if(!r.ok){toast(r.error);return false}
 if(applyTripData(r.trip,{keepId:false})){state.tab="trip";
  toast("已開啟分享的行程（尚未儲存，可按儲存行程保留）");return true}
 return false}
function libraryPanelHtml(){const dirty=isTripDirty();
 const saved=savedTrips.map(t=>{const n=(t.stops||[]).filter(s=>s.item&&!s.removed).length;
  return `<div class="savedtrip"><div class="meta"><b>${esc(t.name||"未命名行程")}</b><br>
  ${esc(t.date||"日期未定")}・${esc((t.cities||[]).join("＋"))}・${n} 站・
  ${esc(TRANSPORTS.find(x=>x[0]===t.transport)?TRANSPORTS.find(x=>x[0]===t.transport)[1]:"")}</div>
  <button class="btn" data-trip-open="${esc(t.id)}">開啟</button>
  <button class="btn" data-trip-copy="${esc(t.id)}">複製</button>
  <button class="btn" data-trip-del="${esc(t.id)}">刪除</button></div>`}).join("");
 return `<section class="libbar" aria-label="行程儲存與分享"><h3>儲存與分享</h3>
 <div class="librow"><input type="text" id="tripName" placeholder="行程名稱（例：台南週六小旅行）"
  value="${esc(currentTripName)}" aria-label="行程名稱">
 <button class="btn primary" id="saveTripBtn"><i data-lucide="save"></i>儲存行程</button>
 <span class="dirtytag" id="dirtyTag">${dirty?"● 未儲存修改（已自動存草稿）":""}</span></div>
 <div class="librow">
 <button class="btn" id="copyTextBtn"><i data-lucide="copy"></i>複製文字行程</button>
 <button class="btn purple" id="nativeShareBtn"><i data-lucide="share-2"></i>原生分享</button>
 <button class="btn" id="copyLinkBtn"><i data-lucide="link"></i>複製分享連結</button>
 <button class="btn" id="lineShareBtn">分享到 LINE</button>
 <button class="btn" id="printBtn"><i data-lucide="printer"></i>列印／另存 PDF</button></div>
 <div class="librow">
 <button class="btn" id="exportBtn"><i data-lucide="download"></i>匯出收藏＋行程 JSON</button>
 <label class="btn" style="cursor:pointer"><i data-lucide="upload"></i>匯入備份<input type="file" id="importFile" accept="application/json,.json" hidden></label></div>
 <p class="meta">分享連結把行程編碼在網址裡，對方開啟即可還原，不依賴你的瀏覽器紀錄，也不會把私人行程傳到第三方伺服器。行程與收藏儲存在目前瀏覽器，不保證跨裝置同步。</p>
 <h3 style="margin-top:14px">已儲存行程（${savedTrips.length}）</h3>
 ${saved||'<p class="meta">尚無已儲存行程</p>'}</section>`}
function bindLibraryPanel(){const sv=$("#saveTripBtn");if(sv)sv.onclick=saveCurrentTrip;
 const ct=$("#copyTextBtn");if(ct)ct.onclick=()=>{if(sharePrivacyOk())copyText(tripShareText(shareLink()||""))};
 const ns=$("#nativeShareBtn");if(ns)ns.onclick=shareRoute;
 const cl=$("#copyLinkBtn");if(cl)cl.onclick=copyShareLink;
 const ln=$("#lineShareBtn");if(ln)ln.onclick=shareToLine;
 const pr=$("#printBtn");if(pr)pr.onclick=()=>window.print();
 bindBackupButtons("");
 $$("[data-trip-open]").forEach(b=>b.onclick=()=>{const t=savedTrips.find(x=>x.id===b.dataset.tripOpen);
  if(!t)return;if(isTripDirty()&&!confirm("目前行程有未儲存修改，開啟其他行程會覆蓋（草稿已自動儲存）。確定開啟？"))return;
  applyTripData(t,{keepId:true,markSaved:true});renderTrip();toast("已開啟："+(t.name||"行程"))});
 $$("[data-trip-copy]").forEach(b=>b.onclick=()=>{const t=savedTrips.find(x=>x.id===b.dataset.tripCopy);
  if(!t)return;const c=JSON.parse(JSON.stringify(t));
  c.id="trip-"+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
  c.name=(t.name||"行程")+"（副本）";c.savedAt=new Date().toISOString();c.updatedAt=c.savedAt;
  savedTrips.unshift(SouthLibrary?SouthLibrary.sanitizeTrip(c):c);
  persistSavedTrips();renderTrip();toast("已複製行程")});
 $$("[data-trip-del]").forEach(b=>b.onclick=()=>{const t=savedTrips.find(x=>x.id===b.dataset.tripDel);
  if(!t||!confirm("確定刪除已儲存行程「"+(t.name||"未命名")+"」？"))return;
  savedTrips=savedTrips.filter(x=>x.id!==t.id);
  if(currentTripId===t.id)currentTripId=null;
  persistSavedTrips();renderTrip();toast("已刪除行程")})}

/* ---------- shell ---------- */
function syncShell(){
 $$(".tabs button").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===state.tab));
 $$("[data-bottom]").forEach(b=>{const k=b.dataset.bottom;
  const cur=state.tab===k;
  if(cur)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 const qmap={today:state.tab==="events"&&state.dateMode==="today",weekend:state.tab==="events"&&state.dateMode==="weekend",free:!!state.free,indoor:!!state.indoor,fav:state.tab==="favs"};
 $$("[data-quick]").forEach(b=>b.setAttribute("aria-pressed",!!qmap[b.dataset.quick]));
 const qr=$("#quickRow");if(qr)qr.style.display=(state.tab==="trip"||state.tab==="favs")?"none":"flex";
}
function refresh(){renderPanel();syncShell();if(state.tab==="trip"||state.tab==="favs"){$("#filterPanel").hidden=true;document.body.classList.remove("filter-open")}else if(store.get("south-events-filter-open")==="1"){$("#filterPanel").hidden=false;document.body.classList.add("filter-open")}
 $("#toolbar").style.display=(state.tab==="trip"||state.tab==="favs")?"none":"flex";
 $("#viewLabel").textContent=state.view==="map"?"列表":"地圖";
  if(state.tab==="trip"){const rc=$("#resultCount");if(rc)rc.textContent="";renderTrip();return}
 if(state.tab==="favs"){const rc=$("#resultCount");if(rc)rc.textContent="";renderFavs();return}
if(state.view==="map"){state.mapType=FILTER_TABS.includes(state.tab)?state.tab:"events";
renderMap();return}
$("#main").innerHTML=state.tab==="events"?renderEvents():renderPlaces();
icons();bindCards($("#main"));bindEmpty($("#main"));animateIn();updateResultCount();
 const more=$("#moreBtn");if(more)more.onclick=()=>{
  /* 分批附加：只新增下一批卡片，不重建既有 DOM */
  if(moreState){const grid=$("#cardGrid");const next=moreState.items.slice(moreState.shown,moreState.shown+60);
   if(grid&&next.length){const tmp=document.createElement("div");
    tmp.innerHTML=next.map(moreState.render).join("");
    const nodes=[...tmp.children];nodes.forEach(n=>grid.appendChild(n));
    icons(grid);bindCards(grid);moreState.shown+=next.length;state.limit=moreState.shown;
    const remain=moreState.items.length-moreState.shown;
    if(remain>0)more.textContent="載入更多（還有 "+remain+"）";else more.remove();
    return}}
  state.limit+=60;refresh()}}
$$(".tabs button").forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
let qTimer=null;
$("#q").addEventListener("input",e=>{state.q=e.target.value;state.limit=60;updateClearBtn();
clearTimeout(qTimer);
qTimer=setTimeout(()=>{if(state.tab!=="trip")refresh()},250)});
const clearAllBtn=$("#clearAll");if(clearAllBtn)clearAllBtn.onclick=clearAllFilters;
function setFilterOpen(open){const p=$("#filterPanel");p.hidden=!open;document.body.classList.toggle("filter-open",open);
 $("#filterBtn").setAttribute("aria-expanded",String(open));
 store.set("south-events-filter-open",open?"1":"0");
 if(open&&innerWidth<=768)setTimeout(()=>{const c=$("#closePanel");if(c)c.focus()},0)}
$("#filterBtn").onclick=()=>setFilterOpen($("#filterPanel").hidden);
$("#heroTrip").onclick=()=>switchTab("trip");
$("#heroMap").onclick=()=>{if(state.tab==="trip"||state.tab==="favs")switchTab("events");state.view="map";state.mapType=FILTER_TABS.includes(state.tab)?state.tab:"events";refresh()};
$$("[data-bottom]").forEach(b=>b.onclick=()=>switchTab(b.dataset.bottom));
$$("[data-quick]").forEach(b=>b.onclick=()=>{const k=b.dataset.quick;
 if(k==="today"||k==="weekend"){if(state.tab!=="events")switchTab("events");
  state.dateMode=state.dateMode===k?null:k;if(!state.dateMode)state.date=null}
 else if(k==="free")state.free=!state.free;
 else if(k==="indoor"){state.indoor=!state.indoor;if(state.indoor)state.outdoor=false}
 else if(k==="fav"){switchTab("favs");return}
 state.limit=60;refresh()});
/* 桌面分頁鍵盤左右切換 */
$(".tabs").addEventListener("keydown",e=>{if(e.key!=="ArrowRight"&&e.key!=="ArrowLeft")return;
 const btns=$$(".tabs button");let i=btns.indexOf(document.activeElement);if(i<0)return;
 i=(i+(e.key==="ArrowRight"?1:-1)+btns.length)%btns.length;btns[i].focus();switchTab(btns[i].dataset.tab)});
$("#viewBtn").onclick=()=>{
if(state.view!=="map"){saveTabState();state.view="map";state.mapType=state.tab;refresh()}
else{state.view="list";refresh();
const y=(tabStates[state.tab]&&tabStates[state.tab].scrollY)||0;
requestAnimationFrame(()=>{try{window.scrollTo(0,y)}catch(e){}})}};
const loadState={events:"loading",places:"loading"};
function showLoadErrors(){const bad=[];
 if(loadState.events==="error")bad.push("活動資料");
 if(loadState.places==="error")bad.push("景點美食資料");
 const bar=$("#errBar");if(!bar)return;
 if(!bad.length){bar.innerHTML="";return}
 bar.innerHTML=`<div class="errbar" role="alert"><span>${bad.join("、")}載入失敗，其他功能仍可使用。</span><button class="btn" id="retryLoad">重新載入資料</button><button class="btn" onclick="location.reload()">重新整理頁面</button></div>`;
 const b=$("#retryLoad");if(b)b.onclick=()=>{b.disabled=true;b.textContent="載入中…";loadData(true)}}
async function fetchJsonRetry(url,validate){
 let lastErr;
 for(let attempt=0;attempt<3;attempt++){
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),8000);
  try{
   const r=await fetch(url,{signal:ctl.signal,cache:"no-cache"});clearTimeout(to);
   if(!r.ok)throw new Error("HTTP "+r.status);
   let j;try{j=await r.json()}catch(e){throw new Error("JSON 格式錯誤")}
   const v=validate(j);if(v===null)throw new Error("資料欄位不完整");
   return v;
  }catch(e){clearTimeout(to);lastErr=e;
   if(attempt<2)await new Promise(res=>setTimeout(res,600*(attempt+1)))}}
 throw lastErr}
function validEvents(j){const list=Array.isArray(j)?j:(j&&Array.isArray(j.events)?j.events:null);
 if(!list)return null;
 const ok=list.filter(e=>e&&typeof e.title==="string"&&e.title&&typeof e.city==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(e.startDate||"")&&/^\d{4}-\d{2}-\d{2}$/.test(e.endDate||e.startDate||""));
 return ok.length?{list:ok,updatedAt:(j&&j.updatedAt)||""}:null}
function validPlaces(j){const list=Array.isArray(j)?j:(j&&Array.isArray(j.places)?j.places:null);
 if(!list)return null;
 const ok=list.filter(x=>x&&typeof x.name==="string"&&x.name&&typeof x.city==="string"&&(x.type==="景點"||x.type==="美食"));
 return ok.length?ok:null}
function updateHero(){try{$("#heroSub").textContent=`未來 14 天 ${windowEvents().length} 場活動・${PLACES.length} 個景點美食・每天自動更新`}catch(e){}}
let loadDataPromise=null;
function loadData(isRetry){if(loadDataPromise)return loadDataPromise;
 loadDataPromise=loadDataInner(isRetry).finally(()=>{loadDataPromise=null});
 return loadDataPromise}
async function loadDataInner(isRetry){
 const jobs=[];
 if(loadState.events!=="ok"||isRetry&&loadState.events==="error"){loadState.events="loading";
  jobs.push(fetchJsonRetry("data/events.json",validEvents)
   .then(v=>{EVENTS=v.list;UPDATED=v.updatedAt;loadState.events="ok"})
   .catch(e=>{loadState.events="error";console.error("events load failed",e)}))}
 if(loadState.places!=="ok"||isRetry&&loadState.places==="error"){loadState.places="loading";
  jobs.push(fetchJsonRetry("data/places.json",validPlaces)
   .then(v=>{PLACES=v;loadState.places="ok"})
   .catch(e=>{loadState.places="error";console.error("places load failed",e)}))}
 await Promise.allSettled(jobs);
 updateHero();
 try{const ageH=UPDATED?(Date.now()-new Date(UPDATED).getTime())/36e5:1e9;
 $("#foot").innerHTML=`資料最後成功更新：${UPDATED?esc(String(UPDATED).slice(0,16).replace("T"," ")):"未知"}${ageH>36?"（已超過 36 小時，資料可能過期，出發前請再確認）":""}・活動來源：文化部開放資料與人工整理，費用/卡司以官方公告為準<br>Google 評價為查證當下數值，會隨時間變動・地圖 © OpenStreetMap 貢獻者・通勤為估算值、概略位置不用於精確導航`}catch(e){}
 showLoadErrors();
 try{refresh()}catch(e){console.error(e);
  $("#main").innerHTML='<div class="empty">畫面顯示失敗，請重新整理</div>'}
 return loadState}
async function init(){
 const params=new URLSearchParams(location.search);
 if(params.get("tab")&&["events","spots","food","trip","favs"].includes(params.get("tab"))){state.tab=params.get("tab");
if(FILTER_TABS.includes(state.tab)){loadTabState(state.tab);state.mapType=state.tab}}
 if(store.get("south-events-filter-open")==="1"){$("#filterPanel").hidden=false;document.body.classList.add("filter-open");$("#filterBtn").setAttribute("aria-expanded","true")}
 icons();
 await loadData(false);
 migrateFavs();
 const shared=loadSharedTripFromHash();
 if(!shared)restoreDraft();
 if(shared||state.tab==="trip"||state.tab==="favs")refresh();
 const ev=params.get("event");
 if(ev&&loadState.events==="ok"){const hit=EVENTS.find(e=>evId(e)===ev||legacyEvId(e)===ev);
  if(hit)openEvent(evId(hit));else toast("這場活動已結束或不在目前清單")}}
init();
