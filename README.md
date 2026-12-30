# lhw_1210

個人作品集網站（GitHub Pages），支援透過 Google Sheet 作為後台管理系統動態更新文案、分類與作品清單。

- 網站網址：https://lhw0000.github.io/lhw_1210/
- 後台試算表：[作品集後台管理（lhw_1210）](https://docs.google.com/spreadsheets/d/1OPvZSz0yZPL9E9V74rnP59SmuGqQPBEi4JJqHyQUqW4/edit)

## 串接 Google Sheet 後台（約 3 分鐘）

本專案採用 **Google Apps Script 網頁應用程式** 作為唯讀 JSON API，優點是：
- Google Sheet 本身可以維持 **私人權限**，無須公開整份試算表
- 後端僅回傳 `基本設定`、`作品分類`（啟用）、`作品清單`（已發布）三個公開分頁
- **不會** 對外暴露 `聯絡紀錄` 分頁，也**不會** 回傳 `草稿` 或 `已封存` 的作品
- `index.html` 仍保留完整靜態備援內容，未設定或後台暫時無法連線時網站依然能正常瀏覽

### 設定步驟

1. 開啟上方「作品集後台管理（lhw_1210）」試算表。
2. 點選上方選單 **「擴充功能」→「Apps Script」**。
3. 將本儲存庫中的 [`apps-script/Code.gs`](apps-script/Code.gs) 內容完整貼入 `Code.gs`，按 `Ctrl + S` 儲存。
4. 點選右上角 **「部署」→「新增部署作業」**：
   - 類型選擇 **網頁應用程式**
   - 執行身分：**我**
   - 誰可以存取：**所有人**
5. 完成授權後，複製產生的 `https://script.google.com/macros/s/.../exec` 網址，貼到 `index.html` 中的 `CMS_ENDPOINT` 並提交推送即可。

> **小提示：** Apps Script 預設快取 60 秒；編輯試算表後如果想立即看到更新，可點選試算表上方選單 **「作品集後台」→「清除前台快取（立即更新）」**。
