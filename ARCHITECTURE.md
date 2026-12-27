# Krikbuzz Live architecture

[README](README.md) · [HTTP contract](docs/api-contracts.md) · [WebSocket events](docs/websocket-events.md) · [Testing](docs/testing.md)

## 1. System overview

```mermaid
flowchart TD
  Client[Next.js match centre] <-->|HTTP and WebSocket| Hub[Express API and ws hub]
  Hub -->|Claim tick| Redis[(Redis)]
  Hub --> Engine[Cricket simulator]
  Engine -->|Commit ball and settle picks| DB[(PostgreSQL)]
  Hub <-->|Prisma queries and replay| DB
  Hub <-->|Publish and subscribe| Redis
  Redis <-->|Pub/Sub| Peer[Additional hub]
  Peer -->|Recover gaps| DB
  Hub <-->|Moderation and fact selection| AI[Groq]
```

Each backend process serves HTTP and WebSocket traffic on one port. Hubs share the database and Redis. The diagram shows an optional second hub.

## 2. Technology stack

| Layer | Implementation |
| --- | --- |
| Client | Next.js, React and Tailwind CSS. [useLiveMatch](frontend/src/app/useLiveMatch.ts) tracks the feed and reconnect cursor. |
| API | Express and TypeScript. [Routes](backend/src/routes.ts) validate requests with Zod. [Auth](backend/src/auth.ts) uses bcrypt and signed JWTs. |
| State | Prisma reads and writes PostgreSQL. ioredis coordinates simulation, events, caching and rate limits. |
| Workspace | Nx and pnpm run tasks across the frontend, backend and shared [contracts](packages/contracts). |

## 3. Data model

```mermaid
erDiagram
  User ||..o{ Pick : submits
  User ||..o{ Message : posts
  User {
    string id PK
    string email UK
    string passwordHash
    string name
    Role role
    DateTime createdAt
  }
  Pick {
    int game PK
    int innings PK
    int over PK
    string userId PK
    string bucket
    int points
  }
  Message {
    int id PK
    string userId
    string text
    DateTime createdAt
  }
  Delivery {
    int seq PK
    json data
  }
```

The [Prisma schema](backend/prisma/schema.prisma) stores user IDs without foreign keys. The dotted lines show application-level relationships. A pick has four fields in its primary key. Its points stay null until settlement.

One match ID, `demo`, spans successive games. Each delivery stores the outcome and score snapshot as JSON. The [scorecard](backend/src/scorecard.ts) rebuilds player figures from the current game's deliveries and a fixed batting and bowling order.

## 4. Ball simulation

1. [server.ts](backend/src/server.ts) checks for a tick every 150 ms. One hub claims a Redis key for 2.8 seconds.
2. [cricketEngine.ts](backend/src/cricketEngine.ts) computes the next ball. Wides and no-balls add runs without advancing the legal ball count.
3. [live.ts](backend/src/live.ts) locks the write transaction, checks the latest sequence and commits the delivery with any prediction settlements.
4. The hub updates the scorecard and broadcasts the ball. [simulator.ts](backend/src/simulator.ts) starts commentary and any innings recap asynchronously.

An innings ends after 30 legal balls, ten wickets or a successful chase. The next game resets the score and keeps the delivery sequence increasing.

## 5. WebSocket replay

```mermaid
sequenceDiagram
  participant C as Browser
  participant H as Hub
  participant D as PostgreSQL
  C->>H: Connect with matchId=demo and since=120
  H->>H: Buffer incoming events
  H->>D: Read deliveries after 120 in sequence order
  D-->>H: Committed deliveries
  H-->>C: Replay balls, then drain buffered events
  H-->>C: Send ready with scorecard and prediction window
  H-->>C: Stream new balls
```

The first connection uses `since=recent` for up to 30 deliveries. Only ball events advance the cursor. The hub skips duplicate sequences. If the browser detects a gap, it reconnects after 1.2 seconds with the last contiguous sequence. HTTP clients can use `GET /api/matches/demo/balls?since=120`.

## 6. Predictions and leaderboard

Fans pick `0-5`, `6-10` or `11+` before the over starts. Prediction submissions and deliveries take the same PostgreSQL advisory lock. The API checks the committed head inside that lock, so even a wide closes the window. The compound key prevents repeat picks.

An exact pick earns 10 points, an adjacent bucket earns 3 and any other pick earns 0. The API sums settled points across games and publishes the top 20. If an innings ends early, it removes pending picks for unplayed overs.

## 7. AI integration and guardrails

[ai.ts](backend/src/ai.ts) limits what the model can change.

| Feature | Data and behavior |
| --- | --- |
| Commentary | Groq chooses between two lines for the outcome. Redis caches the choice for 90 seconds. The delivery label remains if the request fails. |
| Ask Match | Groq maps a question to an allowed intent. The server supplies the figures and rejects unknown intents. Misclassification remains possible. |
| Chat | Redis allows five attempts per account per ten seconds. A word filter runs first. With Groq enabled, only a SAFE decision permits publication. |
| Recap | Groq chooses an additional fact. Code computes the score, result and three highlights. Redis keeps the latest recap for 24 hours. |

Without a key, the app uses delivery labels, limited question matching, a word filter and a facts-only recap.

## 8. Redis and scaling

[bus.ts](backend/src/bus.ts) publishes events on `krikbuzz:demo:v1`. Each hub ignores its own messages. Hubs check PostgreSQL for missed deliveries on a sequence gap and every five seconds. Chat and rankings refresh on reconnect.

Use a dedicated Redis service per environment. Hubs for the same match need the same database, Redis service and JWT secret. See [scaling notes](docs/scaling.md).

## 9. Trade-offs

- The shared lock keeps scoring consistent but serializes writes for the demo.
- Pub/Sub keeps fan-out simple but loses events during outages. PostgreSQL supports delivery replay. A Redis outage pauses scheduled simulation.
- Replay loads the requested history into memory. Large reconnect bursts can strain memory and bandwidth. Paginated replay, smaller updates and retry jitter are possible next steps.

## 10. Deployment

The README links to the Vercel frontend and Render API. The [frontend configuration](frontend/vercel.json) builds Next.js. The [Dockerfile](Dockerfile) builds the backend and starts `node dist/server.js`. Apply migrations before serving traffic. The container startup command alone does not run them.

Set the public API and WebSocket URLs before building the frontend. Set `WEB_ORIGIN` to the exact frontend origin. The repo also includes an [alternative Railway configuration](railway.toml) and [deployment guide](docs/deployment.md).
