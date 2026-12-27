# Krikbuzz Live

[Live match](https://krkibuzz.vercel.app/) · [API health](https://krikbuzz-t4ys.onrender.com/api/health) · [Architecture](ARCHITECTURE.md) · [API reference](docs/api-contracts.md)

## Overview

Krikbuzz Live lets cricket fans follow a simulated five-over match between Mumbai Waves and Delhi Kites. Fans can predict the next over, compare rankings, chat and ask questions about the innings.

**Feature status:** Live scores, replay, predictions, chat, authentication and AI recaps are implemented. Local tests covered two hubs and 50 concurrent clients. Production latency at scale remains unverified.

## Project structure

```text
frontend/src/app/     Next.js match centre, account UI and live feed
backend/src/          Express routes, WebSocket hub and cricket engine
backend/prisma/       PostgreSQL schema and migrations
packages/contracts/   Shared TypeScript types
tests/load/           k6 WebSocket scenario
docs/                 API, deployment and testing guides
docker-compose.yml    Local PostgreSQL and Redis
nx.json               Workspace task configuration
```

## Prerequisites & setup

Use Node.js 20.19.4 or 22, pnpm 10.34.10 and Docker Compose. Run these commands in PowerShell from the repo root. Copy the examples only on first setup.

```powershell
pnpm install --frozen-lockfile
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Paste the generated value into `JWT_SECRET` in `backend/.env`. Start the services and apply migrations once PostgreSQL is ready.

```powershell
docker compose up -d
pnpm generate
pnpm --filter @krikbuzz/backend exec prisma migrate deploy
pnpm dev
```

## Configuration

See the [backend](backend/.env.example) and [frontend](frontend/.env.example) examples. Keep secrets in the backend only.

| Variable | Default or requirement | Reader |
| --- | --- | --- |
| `PORT` | `4000` | `backend/src/config/env.ts` |
| `WEB_ORIGIN` | `http://localhost:3000` | `backend/src/config/env.ts` |
| `DATABASE_URL` | Required. Compose uses PostgreSQL on port 55432 | `backend/prisma/schema.prisma` |
| `REDIS_URL` | `redis://127.0.0.1:56379` | `backend/src/bus.ts` |
| `JWT_SECRET` | Required, at least 32 characters | `backend/src/auth.ts` |
| `GROQ_API_KEY` | Optional. Omit for local fallbacks | `backend/src/ai.ts` |
| `GROQ_MODEL` | `openai/gpt-oss-20b` | `backend/src/ai.ts` |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api` | `frontend/src/app/useLiveMatch.ts` |
| `NEXT_PUBLIC_WS_URL` | Derived from the API URL, locally `ws://localhost:4000/ws` | `frontend/src/app/useLiveMatch.ts` |
| `LOCAL_PREVIEW` | Off unless set to `1` to proxy local API requests | `frontend/next.config.ts` |

## Usage & examples

- **Guest:** Open the [local match](http://localhost:3000), check [available matches](http://localhost:4000/api/matches) or ask “Who is the top scorer?”
- **Fan:** Choose **Sign in → Create account** to chat and predict. Use a unique password of at least eight characters.
- **Test logins:** Run `pnpm --filter @krikbuzz/backend exec node tests/fixtures/reviewer.mjs` in a second terminal. It prints local passwords for `review-fan@example.invalid` and `review-admin@example.invalid`. Append `--clean` to remove both accounts.
- **Checks:** Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. See [integration and load tests](docs/testing.md).

## Architecture notes

```mermaid
flowchart LR
  UI[Next.js] <-->|HTTP and WebSocket| API[Express and ws]
  API <-->|Prisma| DB[(PostgreSQL)]
  API <-->|Pub/Sub| R[(Redis)]
  API <-->|AI requests| G[Groq]
```

The simulator commits each ball before broadcasting it. Redis distributes updates quickly, while PostgreSQL lets reconnecting clients recover missed balls. [Explore the data model, replay flow and trade-offs](ARCHITECTURE.md).

## AI usage log

- **Development:** OpenAI Codex generated substantial parts of the code, tests, configuration and documentation and helped debug deployment.
- **Runtime:** Groq selects commentary, moderates chat, classifies questions and helps compose recaps. After a test produced an invented shot trajectory, commentary switched to verified phrases. [AI checks](backend/tests/integration/groq.mjs)

The first 21 commits reconstruct the workspace on 27 December 2026. Their author dates are illustrative. Committer dates record when Git created them.
