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

### 其他服務

`docker compose up -d postgres-sg-prod` 可啟動 **5435** 上的 prod 模擬資料庫（與 UAT 分離），供驗收腳本使用；預設不會自動掛載到 `sg-api`。