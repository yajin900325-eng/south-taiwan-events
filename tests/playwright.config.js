const {defineConfig,devices}=require("@playwright/test");
module.exports=defineConfig({
 testDir:".",testMatch:"e2e.spec.js",timeout:60000,retries:0,
 reporter:[["list"],["html",{outputFolder:"../playwright-report",open:"never"}]],
 use:{baseURL:process.env.BASE_URL||"http://127.0.0.1:8000/",trace:"retain-on-failure",screenshot:"only-on-failure",video:"retain-on-failure"},
 outputDir:"../test-results",
 projects:[
  {name:"chromium",use:{...devices["Desktop Chrome"]}},
  {name:"firefox",use:{...devices["Desktop Firefox"]}},
  {name:"webkit",use:{...devices["Desktop Safari"]}},
  {name:"iphone-safari",use:{...devices["iPhone 14"]}},
  {name:"android-chrome",use:{...devices["Pixel 7"]}},
 ]});
