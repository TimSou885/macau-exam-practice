# 部署說明

本專案為 **Vite + React SPA**，題庫由 **Cloudflare Workers** 提供 API，並以 **Workers Static Assets** 託管前端。資料儲存在 **D1**。

---

## 方式一：Cloudflare Workers（推薦）

### 前置

1. [Cloudflare 帳號](https://dash.cloudflare.com/) 與 [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/)（本 repo 已列為 devDependency）。
2. 登入：`npx wrangler login`

### 1. 建立 D1 資料庫

```bash
npx wrangler d1 create macau-exam-practice
```

將輸出中的 `database_id` 填入 `wrangler.toml` 的 `[[d1_databases]]` → `database_id`（取代 placeholder）。

### 2. 套用 schema 與題庫

```bash
npm install
npm run db:migrate:remote
npm run db:seed:remote
```

若你修改了 `question-banks/` 內的題目，先重新產生 SQL。`npm run deploy` 不會更新題庫，發現 D1 與題庫不一致時會停止：

```bash
npm run seed:generate
npm run db:seed:remote
```

### 3. 建置並部署

```bash
npm run deploy
```

Workers 會同時提供：

- 靜態資源（`dist/`）
- SPA 路由（未匹配資產時回傳 `index.html`）
- `/api/*` 題庫 API

### Workers Static Assets（`ASSETS` 綁定）

生產環境必須使用 **`npm run deploy`**（內含 `vite build` + `wrangler deploy`），不可只部署 Worker 腳本。若只執行 `wrangler deploy` 而 `dist/` 未建置或 `[assets]` 未生效，`env.ASSETS` 會是 `undefined`，非 API 路徑會在 Observability 出現 `Cannot read properties of undefined (reading 'fetch')`。

Worker 已對缺失的 `ASSETS` 回傳 **503** 並記錄結構化錯誤日誌（含 `host`、`pathname`），避免未捕捉的 TypeError。

部署後請確認綁定存在：

```bash
npx wrangler deployments list
# 最新部署應包含 static assets；並以 curl 驗證下方靜態路徑
```

### robots.txt 與 Cloudflare AI 爬蟲設定

站方規則在 **`public/robots.txt`**（建置後在 `dist/robots.txt`），意圖為：**Allow 公開練習頁**、**Disallow `/api/`**、並對常見 AI 爬蟲明確 **Allow**（利於 AEO）。

若 `https://macau430.com/robots.txt` **開頭**出現 `# BEGIN Cloudflare Managed content` 且對 GPTBot／ClaudeBot 等寫 `Disallow: /`，而檔案**後段**又是站方 `Allow: /`，代表 Cloudflare **Bot Preference Sync** 在合併 robots 時與站方意圖衝突。請在 **macau430.com** 區域調整（需帳號權限，本 repo 無法代改）：

1. [Cloudflare 控制台](https://dash.cloudflare.com/) → 選擇 **macau430.com** 區域。
2. **Security** → **Settings**（或 **Bot traffic**）→ **Configure AI bot policies**（Bot Preference Sync）。
3. 將 **Training** 改為 **Allow**（或關閉 **Enable Bot Preference Sync**），使管理端不再對 AI 訓練爬蟲插入 `Disallow: /`。
4. 另可至 **AI Crawl Control** → **Crawlers**，對需要的爬蟲選 **Allow**（與站方 `Allow` 一致）。
5. 儲存後重新開啟 `https://macau430.com/robots.txt`，確認前段不再與後段 `Allow` 矛盾；`Sitemap` 仍指向 `https://macau430.com/sitemap.xml`。

參考：[Managed robots.txt](https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/)。

### 部署後驗證（curl）

Client 路由應回 **200** 且 body 含 SPA 的 `index.html`（`id="root"`），不可出現 Cloudflare **1101**：

```bash
BASE=https://macau430.com

for path in / /exam /practice/430 /practice/260 /wrong /challenge /progress; do
  code=$(curl -sS -o /tmp/body.html -w "%{http_code}" "$BASE$path")
  echo "$path -> HTTP $code"
  grep -q 'id="root"' /tmp/body.html || echo "  WARN: missing SPA shell"
done

curl -sS -o /dev/null -w "favicon.ico -> HTTP %{http_code}\n" "$BASE/favicon.ico"
curl -sS "$BASE/api/health"
curl -sS "$BASE/api/questions/count?examType=430"
curl -sS -o /dev/null -w "430-vs-260 -> HTTP %{http_code}\n" "$BASE/430-vs-260"
curl -sS "$BASE/robots.txt" | tail -20
curl -sS -o /dev/null -w "about.html -> HTTP %{http_code}\n" "$BASE/about.html"
```

成功時應看到各路由 `HTTP 200`，`favicon.ico` 為 200，`/api/health` 為 `{"ok":true}`。

### 本地開發

```bash
npm install
npm run db:setup:local    # 首次：建立本機 D1 並匯入題庫
npm run dev:worker        # 建置 SPA + wrangler dev（預設 http://localhost:8787）
```

僅改前端時，可另開終端：

```bash
npm run dev               # Vite（5173），/api 會 proxy 到 8787
```

需先執行 `wrangler dev` 或 `npm run dev:worker`。

### API 摘要

| 路徑 | 說明 |
|------|------|
| `GET /api/questions/catalog` | 各考試、各科目的題號清單（快取最多 1 小時） |
| `POST /api/questions/by-ids` | `{ ids, examType? }` 依 id 載入，最多 500 題，不含答案 |
| `GET /api/questions/count`、`GET /api/questions`、`GET /api/questions/by-ids` | 舊版前端仍在使用的相容端點 |
| `POST /api/questions/report` | `{ questionId }` 累加該題的報錯次數 |
| `POST /api/questions/verify` | `{ questionId, selectedKey }` → 正確與解析 |
| `POST /api/intent/event` | 考前衝刺包意向測試的匿名合計：`{ event, value? }`。只接受 `impression` / `interested` / `dismiss` / `exam_pick` / `wanted_pick`，不收集姓名、電話或電郵 |
| `GET /api/intent/stats` | 回傳上述合計數字（無個人資料） |

查看最多人報錯的題目：`npx wrangler d1 execute macau-exam-practice --remote --command "SELECT * FROM question_reports ORDER BY count DESC LIMIT 20"`。

報錯表由 `migrations/0003_question_reports.sql` 建立，意向合計表由 `migrations/0002_intent_counters.sql` 建立。部署含此功能的版本前，先執行 `npm run db:migrate:remote`。

---

## 方式二：Vercel（legacy）

先前的一鍵靜態部署仍可用 `vercel.json`，但 **題庫已不在前端 bundle**，需改為指向已部署的 Workers API（設定 `VITE_API_BASE`）或改用 Cloudflare 為主要環境。

1. 在 Vercel 專案設定 **Build Command**：`npm run build`，**Output Directory**：`dist`
2. 環境變數：`VITE_API_BASE=https://<你的-workers-域名>`

---

## 方式三：Supabase Storage

純靜態託管，無 Workers API。僅適合測試 UI；題目需透過 `VITE_API_BASE` 連到已部署的 Workers。

```bash
npm run build:supabase
```

詳見下方 Hash 路由說明（與先前相同）。

### Supabase 上傳步驟（摘要）

1. Storage 建立公開 bucket（例如 `web`）
2. 上傳 `dist/` 內所有檔案
3. 網址形如：`https://<project_ref>.supabase.co/storage/v1/object/public/web/index.html`

---

## 建置指令對照

| 用途 | 指令 | 路由 / API |
|------|------|------------|
| 本地前端 | `npm run dev` | BrowserRouter + API proxy |
| 本地全棧 | `npm run dev:worker` | Workers + D1 本機 |
| Cloudflare 部署 | `npm run deploy` | Workers Static Assets + API |
| Supabase 靜態 | `npm run build:supabase` | HashRouter |

---

## 題庫來源與匯入

- 原始題目模組：`question-banks/`（由舊 `src/data/questions-*.js` 移出，**不**打包進前端）
- 產生 D1 SQL：`npm run seed:generate` → `scripts/seed.sql`
- Schema：`migrations/0001_schema.sql`
