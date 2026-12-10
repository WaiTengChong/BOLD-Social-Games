# BOLD Social Games

獨立的 Social Games 產品：Astro + React 前端與 NestJS `sg-api` 後端（源自 [Bold-website](https://github.com/WaiTengChong/Bold-website) 分支 `cursor/sg-backend-split-03ac`）。

## 本機執行

### 需求

- Node.js ≥ 22.12
- Docker（用於 PostgreSQL 與 `sg-api`）

### 後端（sg-api，port 3001）

```bash
docker compose up -d postgres-sg sg-api
```

資料庫使用本機 **5434**（UAT）。種子帳密見 `sg-api/README.md` 與 `sg-api/src/database/seed.ts`（僅限本機開發預設值）。

僅建置後端映像／編譯：

```bash
cd sg-api && npm ci && npm run build
```

### 前端（Astro，預設 dev port 4321）

```bash
cp .env.example .env
npm ci
npm run dev
```

建置靜態站點（GitHub Pages 路徑前綴為 `/BOLD-Social-Games/`，**此 repo 未設定自動發佈**）：

```bash
npm run build
```

### 前後端連線

前端透過環境變數 **`PUBLIC_SG_API_BASE`** 呼叫 Social Games API（**不要**指向 BOLD 主站 `api/`）：

```bash
PUBLIC_SG_API_BASE=http://localhost:3001/api/v1
```

寫入 `.env` 或啟動 dev 時一併傳入。值須包含 `/api/v1` 後綴。

### 主要路徑

| 路徑 | 說明 |
|------|------|
| `/social-games/` | 賓客預訂流程 |
| `/social-games-admin/` | 後台（需 `PUBLIC_SG_API_BASE`） |
| `/social-games-admin-demo/` | 靜態示範後台（不需 API） |

本機 dev 時 Astro 的 `base` 仍會套用；瀏覽器請依終端機顯示的 URL 開啟。

### 賓客頁內容（場地、簡介、相簿、票價、收款銀行）

`/social-games/` **不**在程式內寫死場次或文案；須設定 `PUBLIC_SG_API_BASE` 後，由 API 提供：

| 資料 | 賓客 API | 後台編輯 |
|------|-----------|----------|
| 場次與已訂人數 | `GET /social-games/sessions` | Sessions |
| 場館名稱、地點、簡介、相簿、每人票價、銀行轉帳資料 | `GET /social-games/content`（已發佈） | Content → 儲存草稿 → Publish |

內容儲存在 PostgreSQL 的 `sg_content`（`draft_payload` / `published_payload` JSON）。**首次**空資料庫時 `seed` 會寫入一份預設 JSON；之後重啟 `sg-api` **不會**覆寫管理員已儲存的內容。`GET /social-games/content` 回傳資料庫內已發佈 JSON，**不會**在讀取時以程式預設值補欄位。

於 `/social-games-admin/` → **Content** 以表單編輯（中英文分欄）並 **Save draft** / **Publish**。主要欄位：

- `venueNameEn` / `venueNameZh`、`locationTextEn` / `locationTextZh`、`descriptionTextEn` / `descriptionTextZh`
- `rateMopPerPerson`（整數，澳門元）
- `gallery`：`[{ "url", "alt", "objectPosition?" }]`
- `banks`：`[{ "id", "labelEn", "labelZh", "iconSrc", "accountLinesEn", "accountLinesZh" }]`

賓客頁依介面語言顯示對應 EN 或中文文案；若該語言欄位缺失或內容不完整，顯示「無法預訂」而非前端寫死文案。

未設定 API 或連線失敗時，賓客頁會顯示「無法預訂」狀態，**不會**退回假場次或假訂單。

`/social-games-admin-demo/` 仍為離線示範後台，與上述 API 無關。

### 其他服務

`docker compose up -d postgres-sg-prod` 可啟動 **5435** 上的 prod 模擬資料庫（與 UAT 分離），供驗收腳本使用；預設不會自動掛載到 `sg-api`。