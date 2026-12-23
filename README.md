# 台中到屏東 每週活動（公開連結＋自動更新版）

未來 14 天台中、彰化、南投、雲林、嘉義（市／縣分開判定）、台南、高雄、屏東的
市集、展覽、音樂、演唱會、音樂祭、美食、燈飾、節慶、親子、地方特色活動。
可依城市、分類、日期篩選與搜尋，收藏存在各自瀏覽器，不需登入，連結可直接傳給朋友。
另有景點／美食分頁（641 筆，卡片顯示 Google 地圖評價，可依評價排序；查不到不顯示、不編造）
與一日遊智慧規劃（多縣市、營業時間與公休檢查、預算、合理性檢查）。

正式版：https://yajin900325-eng.github.io/south-taiwan-events/

## 自動更新怎麼運作

- 每天台灣時間 08:00（UTC 00:00，cron `0 0 * * *`），GitHub Actions 執行
  `scripts/fetch_events.py`；也可到 Actions 手動 Run workflow（workflow_dispatch）
- 來源：文化部 iCulture 全國藝文活動開放資料（官方開放資料）＋
  `data/curated.json` 人工查證種子（市集、燈飾、美食等開放資料較少涵蓋者）
- 每個場次獨立判定縣市與日期；同名不同縣市／地點／場次正確保留；
  去重鍵為名稱＋縣市＋地點＋場次，人工種子優先
- 欄位盡量完整（縣市、行政區、地址、起訖時間、場次、費用、主辦、官方網址、
  最後確認時間、狀態）；來源未提供者為 null，不捏造；卡司只在來源有演出單位時填
- 已結束活動自動移出；已取消不進一般搜尋、已延期標示；
  長期展覽標示開放日依場館公告，不以日期區間判定每天開放
- 抓取失敗保留仍有效的舊資料，不以空白覆蓋；正常零活動不誤判失敗；
  安全暫存檔驗證後才原子取代，避免不完整 JSON 覆蓋
- 各來源更新時間、筆數、錯誤記錄於 `data/update-status.json`；
  網站頁尾顯示最後成功更新時間，超過 36 小時提醒資料可能過期
- 有變更才提交，GitHub Pages 隨即重新部署，網址不變

## 部署（GitHub Pages）

1. 在 GitHub 建公開 repo，把本資料夾檔案上傳到 repo 根目錄
   （`.github/workflows/update-events.yml` 路徑要正確；範本見 `docs/workflow-update-events.yml`）
2. Settings → Pages → Source 選 `Deploy from a branch`，Branch `main` / `(root)`
3. Actions →「每天更新活動資料」→ Run workflow 手動跑一次確認成功

## 測試

- `python3 tests/test_fetch_events.py`：資料驗證、去重、狀態、分類、安全寫入
- `node tests/trip-planner.test.js`：一日遊規劃邏輯

## 資料限制（老實說）

- 音樂、展覽、演唱會主要來自文化部開放資料，自動更新覆蓋較完整
- 市集、燈飾、美食在開放資料裡較少，靠人工種子補；種子結束後數量可能變少，
  需不定期補新種子進 `data/curated.json`（每週一人工補卡司、節目表與新店家）
- 標示「第三方整理」者出發前請點來源再確認；費用查不到顯示「未公布」
- 座標只有來源提供時才標已驗證，其餘為行政區／城市中心概略位置，不用於精確導航

## 效能與模組（第九階段）

- `index.html` 只留結構與 SEO meta；樣式 `styles.css`、主程式 `app.js`、
  行程規劃 `trip-planner.js`、收藏儲存分享 `library.js`、圖示子集 `icons.js`
  （取代 529KB Lucide CDN 全包），皆相對路徑、GitHub Pages 子目錄相容
- Leaflet／markercluster 開地圖時才載入、Sortable 進一日遊才載入，
  固定版本並加 SRI 完整性驗證；GSAP 已移除，動畫改原生 Web Animations
- 活動與景點美食分批渲染（每批 60），「載入更多」只附加不重建 DOM
- 資料以 `cache: no-cache` 重新驗證（ETag），每日更新不被舊快取遮住
