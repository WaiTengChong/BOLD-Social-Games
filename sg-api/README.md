# Social Games API

NestJS service under `/api/v1` for Social Games only (guest flow + `/social-games-admin`). Uses its own PostgreSQL database via `DATABASE_URL`.

Pair with the Astro frontend via `PUBLIC_SG_API_BASE` (see repo `.env.example`). BOLD uses `api/` and `PUBLIC_API_BASE` separately.

## Local / UAT (docker compose)

From repo root:

```bash
docker compose up postgres-sg sg-api
# or full stack: docker compose up
```

- UAT SG database: `localhost:5434` / `social_games`
- API: `http://localhost:3001/api/v1`
- Seed admin: user `sgadmin` (demo password documented below — dev/UAT only)

```bash
PUBLIC_SG_API_BASE=http://localhost:3001/api/v1 npm run dev
```

## Env

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL URL for Social Games DB |
| `JWT_SECRET` | Signs SG admin tokens |
| `PORT` | Default `3001` |
| `CORS_ORIGINS` | Comma-separated Astro origins |
| `COMMIT_SHA` | Optional; shown on `/health` |

## Seed admin

| Field | Value |
| --- | --- |
| Username | `sgadmin` |
| Login | `POST /api/v1/auth/social-games-admin/login` |

UAT password is the same bcrypt seed as before the split (`admin1234` — dev/UAT only; rotate before any real deployment).