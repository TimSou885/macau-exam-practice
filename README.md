# 澳門統考練習 | 430 / 260 綜合能力評估

macau430.com 是澳門公職 **430 統考**（學士學位學歷程度綜合能力評估開考）與 **260 統考**（高中畢業學歷程度）的免費練習網站。

## 功能

- **分科練習**：每輪 10 至 50 題，優先抽未做過的題目；法例可按個別法律篩選
- **圖表題**：直接繪製棒形圖、折線圖、圓形圖和表格
- **續做與回顧**：中途離開可續做；結果頁列出各科表現和逐題解析，可一鍵重做錯題
- **挑戰模式**：各科隨機出題，錯滿 5 題結束
- **錯題本、收藏、間隔複習**：按 1、3、7、15、30 天安排複習
- **學習進度**：作答量、連續天數、各科進度、最近紀錄；可匯出和匯入備份
- **筆記與報錯**：每題可加個人筆記，或匿名回報疑似錯題
- **目標**：每日題數目標和考試倒數
- 深色模式、鍵盤操作（1–4 / A–D、Enter）、PWA

## 技術

React 18、Vite、React Router 7、Tailwind CSS、Cloudflare Workers 與 D1。

## 開發

```bash
npm install
npm run db:setup:local   # 首次：本機 D1 匯入題庫
npm run dev:worker       # 全棧，http://localhost:8787
```

只改介面時，可在 `wrangler dev` 運行期間另開 `npm run dev`（:5173）。

## 測試

```bash
npm run build
npm test          # 路由、SEO、題庫、型別、單元測試、Worker 測試
npm run test:e2e  # 需先運行 dev:worker；首次執行 npx playwright install chromium
```

## 部署

見 [DEPLOY.md](./DEPLOY.md)。題庫有改動時，部署前要執行 `npm run db:seed:remote`。

## 程式結構

| 位置 | 內容 |
|------|------|
| `src/lib/` | 抽題、複習排程、作答流程、本機儲存 |
| `src/pages/Session.jsx` | 所有作答模式共用的頁面 |
| `src/data/examMeta.js` | 考試資料與科目名稱 |
| `worker/` | API 與 SEO |
| `question-banks/` | 題庫原始檔，不會打包進前端 |

## 題庫

修改後執行 `npm run seed:generate`。它會先跑 `scripts/check-bank.mjs`，檢查重複題、答案分佈和圖表格式。

| 檔案 | 內容 |
|------|------|
| `questions-430-law-official.js` | 公職局[法例選擇題](https://concurso-uni.safp.gov.mo/sites/concurso/files/%E6%B3%95%E4%BE%8B%E9%81%B8%E6%93%87%E9%A1%8C%28%E4%B8%AD%29_%E5%AD%B8%E5%A3%AB%26%E9%AB%98%E7%AD%89%E5%B0%88%E7%A7%91_201909_202011_0.pdf)（2019–2020 年版） |
| `law-updates/` | 按 2027 年 1 月現行法例對官方題的修訂與下架，核對紀錄見 `.audit/law-audit.md` |
| `questions-*-extra.js` | 依法例原文自編的補充題；`security` 只用於 430 |
| `questions-430-past.js`、`questions-260-past.js` | 經核對的歷屆回憶題 |
| `generated/*.js` | 自編題。260 的 `chart` 類別是行政技能 |

自編題使用 `question-banks/lib/build.js`，由它平均分配答案位置，所以題幹和解析不可提及選項字母。題號格式為 `<考試>-<科目>-<題型>-<序號>`，抽題時會按題型分散。

題幹格式：空行分隔文章與問題；以 `|` 包住的連續行是表格，表格前一行加 `[[bar]]`、`[[line]]` 或 `[[pie]]` 會畫成圖表。

## 說明

本站僅供學習與練習。正式開考資訊以[公職開考網頁](https://concurso-uni.safp.gov.mo/)為準。
