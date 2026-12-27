# Krikbuzz Live architecture

The demo loops a five-over match. Each delivery has a unique, increasing sequence number across innings and games. PostgreSQL is the durable record. Redis coordinates workers and forwards committed events to the connected browsers.

## Request and event flow

```mermaid
flowchart TD
  UI["Next.js match centre on Vercel"]
  API["Express API and ws hub on Render"]
  HUB["Additional API and ws hub when scaled"]
  DB[("PostgreSQL via Prisma")]
  CACHE[("Redis")]
  AI["Groq"]
  UI <-->|HTTPS and WSS| API
  UI <-->|HTTPS and WSS| HUB
  API <-->|Transactions and replay| DB
  HUB <-->|Transactions and replay| DB
  API <-->|Tick claim, Pub/Sub and rate limits| CACHE
  HUB <-->|Tick claim, Pub/Sub and rate limits| CACHE
  API <-->|Moderation, commentary and intent| AI
  HUB <-->|Moderation, commentary and intent| AI
```

## Data model

| Record   | Identity                       | Stored data and purpose                                                                                |
| -------- | ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| User     | id, unique email               | Display name, bcrypt hash, role and creation time. Signup creates a fan.                               |
| Delivery | seq                            | JSON snapshot of game, innings, over, legal deliveries, outcome, runs, wickets, target and commentary. |
| Pick     | game + innings + over + userId | Bucket and nullable points. A null score means pending.                                                |
| Message  | id                             | userId, accepted text and creation time.                                                               |

Pick and Message reference users by ID in application code. There are no database foreign keys for those fields. A single demo match is implicit. The deterministic squad order and delivery log rebuild batting and bowling statistics after restart. Redis stores short-lived coordination keys, chat windows, cached commentary and the latest recap. See the [Prisma schema](backend/prisma/schema.prisma).

## Correctness and trade-offs

- **Reconnect.** The browser sends the last contiguous sequence. The hub buffers incoming events, reads newer rows in order, drains the buffer and drops duplicates. Only deliveries advance the cursor. The initial screen requests up to 30 recent deliveries. A full replay can use significant memory.
- **Simulator and predictions.** Hubs compete for a short Redis lease. The winner computes a delivery. A PostgreSQL advisory lock and a head check protect the commit. Prediction writes take the same lock and verify the open over. Settling an over and writing its final delivery share a transaction. This prioritizes consistent scoring over concurrent writes to one match.
- **AI boundaries.** The API publishes the score before requesting commentary. Groq selects an outcome-specific phrase or an allowed question intent. Code supplies the actual numbers and refuses unknown intents. Recaps combine verified facts with three deterministic highlights. Classification can still be wrong. Chat waits for moderation before publication.
- **Scale.** Pub/Sub is transient. Hubs repair missing deliveries from PostgreSQL. Redis outages pause scheduled simulation. At 100,000 clients, measure network egress, per-socket queues, serialization and replay bursts first. Next steps include smaller score deltas, paginated replay and jittered retries. That scale has not been tested.

See [protocol](docs/websocket-events.md), [endpoints](docs/api-contracts.md), [test scenarios](docs/testing.md) and [deployment](docs/deployment.md).
