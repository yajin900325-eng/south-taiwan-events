/* SouthLibrary：收藏/行程儲存/分享的純邏輯（瀏覽器與 Node 共用，可獨立測試）
   原則：白名單欄位、長度上限、URL 僅 http/https、座標範圍驗證、拒絕污染鍵。
   分享連結用 URL fragment 編碼，不依賴原使用者 localStorage、不傳第三方。 */
(function(root){
"use strict";
const CITIES=["台中","彰化","南投","雲林","嘉義","台南","高雄","屏東"];
const MAX_IMPORT_BYTES=2*1024*1024, MAX_SHARE_CHARS=6000, MAX_STOPS=40, MAX_TRIPS=100, MAX_FAVS=1000;
function isObj(v){return v&&typeof v==="object"&&!Array.isArray(v)}
function str(v,max){return typeof v==="string"?v.slice(0,max||200):""}
function num(v,lo,hi,dft){const n=+v;return isFinite(n)?Math.min(hi,Math.max(lo,n)):dft}
function bool(v){return v===true}
function safeUrl(v){const s=str(v,500);return /^https?:\/\//i.test(s)?s:""}
function dateStr(v){return /^\d{4}-\d{2}-\d{2}$/.test(v||"")?v:""}
function timeStr(v,dft){return /^\d{2}:\d{2}$/.test(v||"")?v:(dft||"")}
function coord(v){if(!Array.isArray(v)||v.length!==2)return null;
 const a=+v[0],b=+v[1];
 return (isFinite(a)&&isFinite(b)&&a>21&&a<26.5&&b>118&&b<123)?[a,b]:null}
function strList(v,maxItems,maxLen){return Array.isArray(v)?v.filter(x=>typeof x==="string").slice(0,maxItems||10).map(x=>x.slice(0,maxLen||40)):[]}
/* 站點/收藏項目快照：只保留白名單欄位 */
function sanitizeItem(it){
 if(!isObj(it))return null;
 const name=str(it.title||it.name,200);if(!name)return null;
 const isEv=!!it.title;
 const out={city:CITIES.includes(it.city)?it.city:str(it.city,20),
  category:str(it.category,40),area:str(it.area,200),address:str(it.address,200),
  venue:str(it.venue,200),desc:str(it.desc||it.description,500),hours:str(it.hours,200),
  price:str(it.price,200),feeText:str(it.feeText,200),timeText:str(it.timeText,100),
  type:["景點","美食","地標","自訂"].includes(it.type)?it.type:(isEv?"":"景點"),
  tags:strList(it.tags,12,30),coord:coord(it.coord),
  rating:(+it.rating>0&&+it.rating<=5)?+it.rating:null,
  reviews:isFinite(+it.reviews)?Math.max(0,Math.floor(+it.reviews)):null,
  sourceUrl:safeUrl(it.sourceUrl),landmark:bool(it.landmark)};
 if(isEv){out.title=name;out.startDate=dateStr(it.startDate);out.endDate=dateStr(it.endDate)||out.startDate;
  out.status=str(it.status,20)||"正常";out.lineup=strList(it.lineup,30,60)}
 else out.name=name;
 return out}
function sanitizeStop(s){
 if(!isObj(s))return null;
 const item=sanitizeItem(s.item);if(!item)return null;
 return{item,locked:bool(s.locked),manual:bool(s.manual),removed:bool(s.removed),
  note:str(s.note,300),dur:num(s.dur,5,600,60),fixed:bool(s.fixed),
  startMin:(s.startMin==null||!isFinite(+s.startMin))?null:num(s.startMin,0,1800,null),
  label:str(s.label,40),icon:str(s.icon,40)||"map-pin",reason:str(s.reason,200)}}
function sanitizeTrip(t){
 if(!isObj(t))return null;
 const stops=Array.isArray(t.stops)?t.stops.slice(0,MAX_STOPS).map(sanitizeStop).filter(Boolean):[];
 const cities=Array.isArray(t.cities)?t.cities.filter(c=>CITIES.includes(c)).slice(0,8):[];
 return{id:str(t.id,64),name:str(t.name,80),
  savedAt:str(t.savedAt,40),updatedAt:str(t.updatedAt,40),
  date:dateStr(t.date),cities:cities.length?cities:["嘉義"],
  city:CITIES.includes(t.city)?t.city:(cities[0]||"嘉義"),
  startPlace:str(t.startPlace,200),endPlace:str(t.endPlace,200),
  startTime:timeStr(t.startTime,"08:00"),endTime:timeStr(t.endTime,"20:00"),
  transport:["car","scooter","transit","walk"].includes(t.transport)?t.transport:"car",
  budget:(t.budget===""||t.budget==null)?"":num(t.budget,0,1000000,""),
  people:num(t.people,1,30,2),
  spotPrefs:strList(t.spotPrefs,12,30),foodPrefs:strList(t.foodPrefs,12,30),
  meals:isObj(t.meals)?{breakfast:t.meals.breakfast!==false,lunch:t.meals.lunch!==false,dinner:t.meals.dinner!==false}
   :{breakfast:true,lunch:true,dinner:true},
  favFirst:t.favFirst!==false,
  pace:["leisure","relaxed","moderate","compact"].includes(t.pace)?t.pace:"moderate",
  autoShift:t.autoShift!==false,cleared:bool(t.cleared),stops}}
function sanitizeFav(f){
 if(!isObj(f)||typeof f.id!=="string"||!f.id||f.id.length>128)return null;
 const item=sanitizeItem(f.item||f); /* 允許舊格式直接帶項目欄位 */
 return{id:f.id,kind:["event","spot","food"].includes(f.kind)?f.kind:
   (item&&item.title?"event":item&&item.type==="美食"?"food":"spot"),
  addedAt:str(f.addedAt,40),item}}
/* 匯入備份驗證：回傳 {ok,favs,trips,error}，惡意/損毀整包拒絕或逐筆過濾並報告 */
function parseBackup(text){
 if(typeof text!=="string"||!text)return{ok:false,error:"檔案內容為空"};
 if(text.length>MAX_IMPORT_BYTES)return{ok:false,error:"檔案過大（上限 2 MB）"};
 let j;try{j=JSON.parse(text)}catch(e){return{ok:false,error:"不是有效的 JSON 檔案"}}
 if(!isObj(j)||j.app!=="south-taiwan-events"||![1].includes(j.version))
  return{ok:false,error:"格式不符：不是本站匯出的備份檔"};
 const rawFavs=Array.isArray(j.favs)?j.favs:[];
 const rawTrips=Array.isArray(j.trips)?j.trips:[];
 if(rawFavs.length>MAX_FAVS||rawTrips.length>MAX_TRIPS)
  return{ok:false,error:"筆數超過上限，拒絕匯入"};
 const favs=rawFavs.map(sanitizeFav).filter(Boolean);
 const trips=rawTrips.map(sanitizeTrip).filter(Boolean);
 return{ok:true,favs,trips,
  dropped:(rawFavs.length-favs.length)+(rawTrips.length-trips.length)}}
function makeBackup(favs,trips,nowIso){
 return{app:"south-taiwan-events",version:1,exportedAt:nowIso||new Date().toISOString(),
  favs:(favs||[]).map(sanitizeFav).filter(Boolean),
  trips:(trips||[]).map(sanitizeTrip).filter(Boolean)}}
/* fragment 編碼：JSON -> UTF-8 -> base64url + FNV-1a 校驗 */
function fnv(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}
 return h.toString(36)}
function b64urlEncode(bytes){let bin="";bytes.forEach(b=>bin+=String.fromCharCode(b));
 const b64=(typeof btoa!=="undefined")?btoa(bin):Buffer.from(bytes).toString("base64");
 return b64.replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function b64urlDecode(s){const b64=s.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-s.length%4)%4);
 const bin=(typeof atob!=="undefined")?atob(b64):Buffer.from(b64,"base64").toString("binary");
 const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
 return bytes}
function encodeShareTrip(trip){
 const clean=sanitizeTrip(trip);if(!clean)return{ok:false,error:"行程資料無效"};
 /* 分享精簡：描述/標籤不影響還原行程，移除以縮短網址 */
 clean.stops.forEach(st=>{st.item.desc="";st.item.tags=(st.item.tags||[]).slice(0,4);
  if(st.item.lineup)st.item.lineup=st.item.lineup.slice(0,10)});
 const payload=JSON.stringify({v:1,trip:clean});
 const bytes=new TextEncoder().encode(payload);
 const body=b64urlEncode(bytes);
 const frag=body+"."+fnv(body);
 if(frag.length>MAX_SHARE_CHARS)
  return{ok:false,tooLong:true,length:frag.length,
   error:"行程太長，分享網址會過長（"+frag.length+" 字元），請改用文字或 JSON 分享"};
 return{ok:true,fragment:frag,length:frag.length}}
function decodeShareTrip(frag){
 if(typeof frag!=="string"||!frag||frag.length>MAX_SHARE_CHARS+100)
  return{ok:false,error:"分享連結格式不正確或過長"};
 const dot=frag.lastIndexOf(".");if(dot<1)return{ok:false,error:"分享連結缺少校驗碼"};
 const body=frag.slice(0,dot),chk=frag.slice(dot+1);
 if(fnv(body)!==chk)return{ok:false,error:"分享連結校驗失敗，連結可能不完整"};
 let j;try{j=JSON.parse(new TextDecoder().decode(b64urlDecode(body)))}
 catch(e){return{ok:false,error:"分享連結內容無法解析"}}
 if(!isObj(j)||j.v!==1)return{ok:false,error:"分享連結版本不支援"};
 const trip=sanitizeTrip(j.trip);
 if(!trip||!trip.stops.length)return{ok:false,error:"分享連結內沒有有效行程站點"};
 return{ok:true,trip}}
const api={CITIES,MAX_IMPORT_BYTES,MAX_SHARE_CHARS,sanitizeItem,sanitizeStop,sanitizeTrip,
 sanitizeFav,parseBackup,makeBackup,encodeShareTrip,decodeShareTrip};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.SouthLibrary=api;
})(typeof window!=="undefined"?window:globalThis);
