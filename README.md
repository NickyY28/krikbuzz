# Krikbuzz Live

[Live match](https://krkibuzz.vercel.app/) | [API health](https://krikbuzz-t4ys.onrender.com/api/health) | [Architecture and diagram](ARCHITECTURE.md) | [Endpoint contract](docs/api-contracts.md)

Next.js and Express serve a rolling five-over match between Mumbai Waves and Delhi Kites. Each delivery has a permanent sequence number across innings and games. Redis coordinates simulator ticks across backend instances. PostgreSQL holds scores, picks and chat. Redis limits chat requests.

## Test logins

- **Live guest** ? Open the live match in a private window. Scores, standings, recaps and Ask Match are public. Try "Who is the top scorer?"
- **Live fan** ? Choose Sign in, then Create an account. Use a fresh email, display name and a unique password of at least 8 characters. No shared production password is published. Use this account to predict and chat.
- **Local fan and admin** ? After the database setup below, run `pnpm --filter @krikbuzz/backend exec node tests/fixtures/reviewer.mjs`. It prints fresh local passwords for `review-fan@example.invalid` and `review-admin@example.invalid`. Use those accounts only on localhost. Run the command again with `--clean` to remove the users. Only admins can POST to `/api/matches/demo/simulate` with a bearer token.

## Feature status

| Capability     | Status                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------ |
| Auth and roles | JWT, bcrypt, fan and admin permissions implemented                                         |
| Cricket        | Looping five-over demo, extras, chase, scorecard and ball history implemented              |
| Realtime       | WebSocket replay and Redis Pub/Sub implemented. Two local hubs tested                      |
| Predictions    | One pick per over, locked at first delivery, 10/3/0 scoring and live rankings              |
| Chat           | Five attempts per ten seconds per account, moderation before broadcast                     |
| AI             | Groq commentary selection, grounded Q&A, moderation and recap with three highlights tested |
| Load           | 50 local k6 clients tested. Public latency at scale remains unverified                     |
| Future work    | Offline scorecard, wicket notifications and voice input                                    |

## Local development

Use Node 20.19.4 or Node 22, pnpm 10.34.10 and Docker Compose. Copy [backend/.env.example](backend/.env.example) and [frontend/.env.example](frontend/.env.example) only on first setup. Keep real secrets out of Git.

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

## AI usage log

| Area                  | Assistance and verification                                                                                                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Development           | OpenAI Codex generated substantial parts of the application, tests, configuration and documentation from the brief and user feedback. It also helped diagnose deployment issues. Verification included TypeScript, Vitest, builds and API checks. |
| Runtime               | Groq with openai/gpt-oss-20b receives delivery options, chat text, questions or innings facts. Tests covered commentary, safe and abusive messages, supported and unsupported questions, and three highlights.                                    |
| Changes after testing | A free-form line invented a shot trajectory. Commentary now selects from verified phrases. The server computes score values. See [AI integration checks](backend/tests/integration/groq.mjs).                                                     |

The first 21 commits were reconstructed from the existing workspace on 27 December 2026. Their author dates are illustrative. Committer dates record when Git created them.

## Checks

With the local server running, run `cd backend` then `node tests/integration/accounts.mjs` to test signup, login and permissions. This creates and removes a temporary user and simulates an extra ball. Return to the root for the other checks.

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. With the backend running, use `node backend/tests/realtime/smoke.mjs` to check ordered replay and live updates on 50 local connections. The smoke test checks broadcast-to-receipt time on the same host and reports arrival spread. See [load checks](docs/testing.md) for k6.
