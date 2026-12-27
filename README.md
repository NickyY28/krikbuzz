# Krikbuzz Live

Next.js and Express serve a rolling five-over match between Mumbai Waves and Delhi Kites. Each delivery has a permanent sequence number across innings and games. One backend process runs the simulator. PostgreSQL holds scores, picks and chat. Redis limits chat requests.

## Local development

Use Node 20.19.4 or Node 22, pnpm 10.34.10 and Docker Compose. Copy each env example only on first setup.

```powershell
pnpm install --frozen-lockfile
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
# Set JWT_SECRET in backend/.env to a fresh random secret before startup.
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
docker compose up -d
pnpm generate
pnpm --filter @krikbuzz/backend exec prisma migrate deploy
pnpm dev
```

Open [the match](http://localhost:3000) or [the API](http://localhost:4000/api/matches). PostgreSQL and Redis bind to loopback ports 55432 and 56379. All hubs for a match must share PostgreSQL, Redis and JWT_SECRET. Use a separate Redis service per environment.

Fans can read scores without signing in. Sign up to chat and predict. The browser keeps a 12-hour bearer token in session storage. Sign-out removes it from this tab. Only an administrator in the database can trigger an extra delivery. Rankings accumulate across games. Set GROQ_API_KEY in backend/.env to enable external commentary, question classification and chat moderation. Without a key, the app uses delivery labels, a small set of score queries and a basic word filter.

See [deployment](docs/deployment.md), [architecture](docs/architecture.md) and [testing](docs/testing.md).

## Checks

With the local server running, run `cd backend` then `node tests/integration/accounts.mjs` to test signup, login and permissions. This creates and removes a temporary user and simulates an extra ball. Return to the root for the other checks.

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. With the backend running, use `node backend/tests/realtime/smoke.mjs` to check ordered replay and live updates on 50 local connections. The smoke test checks broadcast-to-receipt time on the same host and reports arrival spread. See [load checks](docs/testing.md) for k6.
