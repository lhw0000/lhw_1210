/**
 * 作品集後台 JSON API（Google Apps Script）
 * 對應試算表：作品集後台管理（lhw_1210）
 * 對應網站：https://lhw0000.github.io/lhw_1210/
 *
 * 部署方式：
 * 1. 開啟試算表 → 上方選單「擴充功能」→「Apps Script」
 * 2. 將本檔案內容貼入 Code.gs 並儲存
 * 3. 點選右上角「部署」→「新增部署作業」→ 類型選擇「網頁應用程式」
 *    - 執行身分：我
 *    - 誰可以存取：所有人
 * 4. 授權後複製產生的 /exec 網址，填入 index.html 的 CMS_ENDPOINT
 *
 * 隱私與安全說明：
 * - 試算表本身可維持「私人」權限，不需公開分享整份檔案
 * - 本腳本僅讀取「基本設定」「作品分類」「作品清單」三個公開分頁
 * - 絕對不會讀取或回傳「聯絡紀錄」分頁，也不會回傳「草稿」或「已封存」作品
 */

const CACHE_KEY = 'lhw_1210_cms_payload_v1';
const CACHE_TTL_SECONDS = 60; // 預設快取 60 秒；編輯後可由上方選單手動清除快取

/**
 * 試算表開啟時建立快捷選單
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('作品集後台')
    .addItem('清除前台快取（立即更新）', 'clearPortfolioCache')
    .addToUi();
}

/**
 * 手動清除快取
 */
function clearPortfolioCache() {
  CacheService.getScriptCache().remove(CACHE_KEY);
  SpreadsheetApp.getActiveSpreadsheet().toast('前台快取已清除，重新整理網站即可看到最新內容。', '作品集後台', 4);
}

/**
 * 公開 GET API：回傳作品集所需的 JSON 資料
 * 可加上 ?refresh=1 略過快取（僅供測試用）
 */
function doGet(e) {
  try {
    const cache = CacheService.getScriptCache();
    const forceRefresh = e && e.parameter && e.parameter.refresh === '1';

    if (!forceRefresh) {
      const cached = cache.get(CACHE_KEY);
      if (cached) {
        return jsonResponse_(cached);
      }
    }

    const payload = buildPayload_();
    const json = JSON.stringify(payload);
    // CacheService 單筆上限 100KB
    if (json.length < 95000) {
      cache.put(CACHE_KEY, json, CACHE_TTL_SECONDS);
    }
    return jsonResponse_(json);
  } catch (err) {
    return jsonResponse_(JSON.stringify({
      ok: false,
      error: String(err && err.message ? err.message : err)
    }));
  }
}

function jsonResponse_(jsonString) {
  return ContentService
    .createTextOutput(jsonString)
    .setMimeType(ContentService.MimeType.JSON);
}

function buildPayload_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone() || 'Asia/Taipei';

  return {
    ok: true,
    updatedAt: Utilities.formatDate(new Date(), tz, "yyyy-MM-dd'T'HH:mm:ssXXX"),
    settings: readSettings_(ss),
    categories: readCategories_(ss),
    projects: readProjects_(ss, tz)
  };
}

function readSettings_(ss) {
  const sheet = ss.getSheetByName('基本設定');
  if (!sheet) return {};
  const values = sheet.getDataRange().getValues();
  const result = {};

  for (let i = 1; i < values.length; i++) {
    const key = String(values[i][0] || '').trim();
    if (!key) continue;
    const raw = values[i][3];
    result[key] = formatCellValue_(raw, ss.getSpreadsheetTimeZone() || 'Asia/Taipei');
  }
  return result;
}

function readCategories_(ss) {
  const sheet = ss.getSheetByName('作品分類');
  if (!sheet) return [];
  const values = sheet.getDataRange().getValues();
  const items = [];

  for (let i = 1; i < values.length; i++) {
    const code = String(values[i][0] || '').trim();
    const name = String(values[i][1] || '').trim();
    const order = Number(values[i][2]) || i;
    const status = String(values[i][3] || '').trim();
    if (!code || !name || status !== '啟用') continue;
    items.push({ code: code, name: name, order: order });
  }

  items.sort(function (a, b) { return a.order - b.order; });
  return items;
}

function readProjects_(ss, tz) {
  const sheet = ss.getSheetByName('作品清單');
  if (!sheet) return [];
  const values = sheet.getDataRange().getValues();
  const items = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const id = String(row[0] || '').trim();
    const category = String(row[1] || '').trim();
    const title = String(row[2] || '').trim();
    const summary = String(row[3] || '').trim();
    const tags = String(row[4] || '').trim();
    const order = Number(row[5]) || i;
    const status = String(row[6] || '').trim();
    const featured = String(row[7] || '').trim() === '是';
    const rawUrl = String(row[8] || '').trim();
    const updatedAt = formatCellValue_(row[9], tz);

    if (!title || status !== '已發布') continue;

    items.push({
      id: id,
      category: category,
      title: title,
      summary: summary,
      tags: tags,
      order: order,
      featured: featured,
      url: isSafeHttpUrl_(rawUrl) ? rawUrl : '',
      updatedAt: updatedAt
    });
  }

  items.sort(function (a, b) { return a.order - b.order; });
  return items;
}

function formatCellValue_(value, tz) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, tz, 'yyyy-MM-dd');
  }
  return String(value == null ? '' : value).trim();
}

function isSafeHttpUrl_(value) {
  return /^https?:\/\/\S+$/i.test(value);
}
