/* Playwright E2E：npm i -D @playwright/test && npx playwright install chromium firefox webkit
   npx playwright test tests/e2e.spec.js（需本機靜態伺服器或 BASE_URL 指向正式站） */
const {test,expect}=require("@playwright/test");
const BASE=process.env.BASE_URL||"https://yajin900325-eng.github.io/south-taiwan-events/";
const SIZES=[[1920,1080],[1440,900],[1366,768],[1280,720],[768,1024],[820,1180],[1024,768],
[320,568],[360,800],[375,667],[390,844],[393,852],[412,915],[430,932]];
test.beforeEach(async({page})=>{
 page.on("pageerror",e=>{throw e});
 await page.goto(BASE);
 await expect(page.locator(".card").first()).toBeVisible({timeout:15000});
});
test("首頁與分頁",async({page})=>{
 for(const t of["spots","food","trip","favs","events"]){
  await page.locator(`[data-tab="${t}"]`).click();
  await expect(page.locator("#main")).toBeVisible();}
});
test("搜尋篩選多縣市",async({page})=>{
 await page.locator("#filterBtn").click();
 await page.locator('[data-city="台南"]').click();
 await page.locator('[data-city="高雄"]').click();
 await expect(page.locator("#showResults")).toContainText("筆結果");
 await page.locator("#q").fill("臺南");
 await page.waitForTimeout(400);
 await expect(page.locator("#resultCount")).toContainText("共");
});
test("詳細收藏持久化",async({page})=>{
 await page.locator("[data-fav]").first().click();
 await expect(page.locator("#drawerWrap")).not.toHaveClass(/open/);
 await page.reload();
 await page.locator('[data-tab="favs"]').click();
 await expect(page.locator(".card").first()).toBeVisible();
});
test("地圖清單切換",async({page})=>{
 await page.locator("#viewBtn").click();
 await expect(page.locator(".maplist")).toBeVisible();
 await page.locator("#viewBtn").click();
 await expect(page.locator(".card").first()).toBeVisible();
});
test("一日遊生成",async({page})=>{
 await page.locator('[data-tab="trip"]').click();
 await expect(page.locator("#main")).toContainText("一日遊");
});
for(const[w,h]of SIZES){
 test(`無橫向溢出 ${w}x${h}`,async({page})=>{
  await page.setViewportSize({width:w,height:h});
  await page.waitForTimeout(300);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  if(w<=768)await expect(page.locator(".bottomnav")).toBeVisible();
 });
}
test("JSON 失敗仍可用",async({page})=>{
 await page.route("**/data/places.json",r=>r.fulfill({status:500,body:"x"}));
 await page.goto(BASE);
 await expect(page.locator(".card").first()).toBeVisible({timeout:20000});
});
