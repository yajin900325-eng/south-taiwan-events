const {chromium}=require('playwright-core');
const http=require('http'),fs=require('fs'),path=require('path');
const SITE=process.argv[2], OUT=process.argv[3], LABEL=process.argv[4]||'pr';
const EXE=process.env.CHROME_EXE;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.txt':'text/plain','.xml':'application/xml','.png':'image/png','.md':'text/plain'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(SITE,p);if(!f.startsWith(SITE)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('nf')}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
const SIZES=[[1920,1080],[1440,900],[1366,768],[1280,720],[768,1024],[820,1180],[1024,768],[320,568],[360,800],[375,667],[390,844],[393,852],[412,915],[430,932]];
const results=[];const R=(name,ok,detail='')=>{results.push({name,ok,detail:String(detail).slice(0,300)});console.log((ok?'PASS ':'FAIL ')+name+(detail?' :: '+detail:''))};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const BASE=`http://127.0.0.1:${server.address().port}/`;
 fs.mkdirSync(OUT,{recursive:true});
 const browser=await chromium.launch({executablePath:EXE,args:['--no-sandbox']});
 const errors=[];
 async function newPage(w,h,opts={}){const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<=820,isMobile:w<=820,deviceScaleFactor:1,...opts});
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
  page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url())});
  return{ctx,page}}
 async function load(page){await page.goto(BASE,{waitUntil:'domcontentloaded'});await page.waitForSelector('.card',{timeout:20000});await page.waitForTimeout(600)}
 // 14 sizes overflow + bottomnav + touch targets
 for(const[w,h]of SIZES){const{ctx,page}=await newPage(w,h);await load(page);
  const m=await page.evaluate(()=>{const de=document.documentElement;const bn=document.querySelector('.bottomnav');const bnVisible=bn&&getComputedStyle(bn).display!=='none';
   const small=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height>0&&b.getBoundingClientRect().height<43.5).map(b=>(b.textContent||'').trim().slice(0,12)+':'+Math.round(b.getBoundingClientRect().height));
   return{overflow:de.scrollWidth-innerWidth,bnVisible,small:small.slice(0,6),cards:document.querySelectorAll('.card').length}});
  R(`尺寸 ${w}x${h} 無橫向溢出`,m.overflow<=1,`overflow=${m.overflow} cards=${m.cards}`);
  if(w<=768)R(`尺寸 ${w}x${h} 底部導覽可見`,m.bnVisible);
  if(w<=430)R(`尺寸 ${w}x${h} 按鈕>=44px`,m.small.length===0,m.small.join(','));
  await ctx.close()}
 // landscape rotation
 {const{ctx,page}=await newPage(390,844);await load(page);await page.setViewportSize({width:844,height:390});await page.waitForTimeout(400);
  const ov=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);R('橫直向切換無溢出',ov<=1,'overflow='+ov);await ctx.close()}
 // screenshots desktop + mobile 12 scenes
 async function scenes(w,h,prefix){
  const{ctx,page}=await newPage(w,h);await load(page);
  const shot=async n=>{await page.screenshot({path:path.join(OUT,`${LABEL}-${prefix}-${n}.png`)});};
  await shot('01-home');
  await page.click('#filterBtn');await page.waitForTimeout(500);
  try{await page.click('[data-city="台南"]');await page.click('[data-city="高雄"]');await page.waitForTimeout(400)}catch(e){}
  await shot('02-filter-multicity');
  const rc=await page.textContent('#resultCount').catch(()=> '');
  R(`${prefix} 多縣市篩選結果`,/共\s*\d+/.test(rc||''),rc);
  if(await page.locator('#showResults').count()){await page.click('#showResults');await page.waitForTimeout(500)}
  await page.fill('#q','臺南');await page.waitForTimeout(700);await shot('03-search');
  await page.fill('#q','');await page.waitForTimeout(700);
  if(await page.locator('#clearAll:not([hidden])').count()){await page.click('#clearAll');await page.waitForTimeout(600)}
  await load(page).catch(()=>{});
  await page.locator('.card').first().click();await page.waitForTimeout(700);await shot('04-detail');
  const drawerOpen=await page.evaluate(()=>document.querySelector('#drawerWrap').classList.contains('open'));
  R(`${prefix} 詳細資料開啟`,drawerOpen);
  await page.keyboard.press('Escape');await page.waitForTimeout(400);
  R(`${prefix} Escape關閉詳細`,await page.evaluate(()=>!document.querySelector('#drawerWrap').classList.contains('open')));
  await page.click(w<=768?'[data-bottom="spots"]':'[data-tab="spots"]');await page.waitForTimeout(700);await shot('05-spots');
  await page.click(w<=768?'[data-bottom="food"]':'[data-tab="food"]');await page.waitForTimeout(700);await shot('06-food');
  await page.click(w<=768?'[data-bottom="events"]':'[data-tab="events"]');await page.waitForTimeout(500);
  await page.click('#viewBtn');await page.waitForTimeout(3500);await shot('07-map');
  const mapOk=await page.evaluate(()=>!!document.querySelector('.leaflet-container')||!!document.querySelector('.maplist'));
  R(`${prefix} 地圖模式`,mapOk);
  await page.click('#viewBtn');await page.waitForTimeout(500);
  await page.click(w<=768?'[data-bottom="trip"]':'[data-tab="trip"]');await page.waitForTimeout(900);await shot('08-trip');
  await page.evaluate(()=>window.scrollTo(0,600));await page.waitForTimeout(400);await shot('09-trip-edit');
  // fav then favs page
  await page.click(w<=768?'[data-bottom="events"]':'[data-tab="events"]');await page.waitForTimeout(600);
  if(await page.locator('[data-fav]').count())await page.locator('[data-fav]').first().click();
  await page.waitForTimeout(400);
  await page.click(w<=768?'[data-bottom="favs"]':'[data-tab="favs"]');await page.waitForTimeout(700);await shot('10-favs');
  await page.click(w<=768?'[data-bottom="events"]':'[data-tab="events"]');await page.waitForTimeout(500);
  await page.fill('#q','zzzz不存在xyz');await page.waitForTimeout(800);await shot('11-noresult');
  const noRes=await page.evaluate(()=>document.querySelector('#main').textContent);
  R(`${prefix} 無結果提示`,/沒有|找不到|無/.test(noRes),noRes.slice(0,80));
  await ctx.close();
  // load failure scene
  const c2=await newPage(w,h);
  await c2.page.route('**/data/events.json',r=>r.fulfill({status:500,body:'x'}));
  await c2.page.route('**/data/places.json',r=>r.fulfill({status:500,body:'x'}));
  await c2.page.goto(BASE);await c2.page.waitForTimeout(6000);
  await c2.page.screenshot({path:path.join(OUT,`${LABEL}-${prefix}-12-loadfail.png`)});
  const failText=await c2.page.evaluate(()=>document.body.textContent);
  R(`${prefix} 資料載入失敗提示不白屏`,/失敗|重新載入|重新整理/.test(failText),failText.slice(0,100));
  await c2.ctx.close();
 }
 await scenes(1440,900,'desktop');
 await scenes(390,844,'mobile');
 // fav persistence + scroll restore + trip lock/regen smoke
 {const{ctx,page}=await newPage(390,844);await load(page);
  await page.locator('[data-fav]').first().click();await page.waitForTimeout(300);
  await page.reload();await page.waitForSelector('.card');await page.waitForTimeout(500);
  await page.click('[data-bottom="favs"]');await page.waitForTimeout(700);
  R('收藏重新整理保留',await page.locator('.card').count()>0);
  await page.click('[data-bottom="trip"]');await page.waitForTimeout(1200);
  const tripText=await page.evaluate(()=>document.querySelector('#main').textContent);
  R('一日遊生成內容',/一日遊|站|交通|估算/.test(tripText),tripText.slice(0,80));
  await ctx.close()}
 // JSON partial fail: places fail events ok
 {const{ctx,page}=await newPage(1280,720);
  await page.route('**/data/places.json',r=>r.fulfill({status:500,body:'x'}));
  await page.goto(BASE);await page.waitForSelector('.card',{timeout:20000});
  R('places失敗活動仍可用',await page.locator('.card').count()>0);await ctx.close()}
 // CDN fail: block unpkg
 {const{ctx,page}=await newPage(1280,720);
  await page.route('**unpkg.com**',r=>r.abort());
  await page.goto(BASE);await page.waitForSelector('.card',{timeout:20000});
  await page.click('#viewBtn');await page.waitForTimeout(2500);
  const t=await page.evaluate(()=>document.body.textContent);
  R('CDN失效清單仍可用',await page.locator('.card').count()>0||/地圖|失敗|清單/.test(t));await ctx.close()}
 await browser.close();server.close();
 const realErrors=[...new Set(errors)].filter(e=>!e.includes('favicon')&&!e.includes('HTTP 500')&&!e.includes('status of 500')&&!e.includes('load failed')); // 500 為故意注入的載入失敗情境
 R('Console/pageerror/404',realErrors.length===0,realErrors.slice(0,5).join(' | '));
 fs.writeFileSync(path.join(OUT,`${LABEL}-results.json`),JSON.stringify({label:LABEL,results,errors:realErrors},null,2));
 const fail=results.filter(r=>!r.ok);
 console.log(`\nTOTAL ${results.length} PASS ${results.length-fail.length} FAIL ${fail.length}`);
 process.exit(fail.length?1:0);
})().catch(e=>{console.error('FATAL',e);process.exit(2)});
