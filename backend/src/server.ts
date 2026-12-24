import { claimTick } from './bus.js';
import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { app } from './app.js';
import { env } from './config/env.js';
import {
  connectHub,
  reconcile,
  scorecard,
  history,
  subscribe,
  current,
  windowForPick,
} from './live.js';
import { simulate } from './simulator.js';
import { signingKey } from './auth.js';
signingKey();
const server = createServer(app);
const hub = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 });
hub.on('connection', (ws, req) => {
  const q = new URL(req.url!, 'http://localhost').searchParams;
  let cursor =
    q.get('since') === 'recent'
      ? Math.max(0, (current()?.seq ?? 0) - 30)
      : Number(q.get('since') ?? 0);
  if (
    q.get('matchId') !== 'demo' ||
    !Number.isSafeInteger(cursor) ||
    cursor < 0 ||
    cursor > (current()?.seq ?? 0)
  )
    return ws.close(1008, 'Invalid subscription');
  let queue: object[] | null = [];
  function send(event: object) {
    if (ws.readyState !== WebSocket.OPEN) return;
    if (ws.bufferedAmount > 2_000_000) return ws.terminate();
    if (
      'type' in event &&
      event.type === 'ball' &&
      'seq' in event &&
      typeof event.seq === 'number'
    ) {
      if (event.seq <= cursor) return;
      cursor = event.seq;
    }
    ws.send(JSON.stringify(event));
  }
  const off = subscribe((event) => (queue ? queue.push(event) : send(event)));
  ws.once('close', off);
  ws.on('error', () => ws.terminate());
  history(cursor)
    .then((balls) => {
      for (const b of balls) send({ ...b, type: 'ball' });
      for (const event of queue ?? []) send(event);
      queue = null;
      send({ type: 'ready', card: scorecard(), next: windowForPick() });
    })
    .catch(() => ws.close(1011));
});
await connectHub();
server.listen(env.PORT, () => console.log('API listening on', env.PORT));
let busy = false;
async function schedule() {
  if (busy) return;
  busy = true;
  try {
    if (await claimTick()) await simulate();
  } finally {
    busy = false;
  }
}
void schedule().catch(console.error);
setInterval(() => void schedule().catch(console.error), 150);
setInterval(() => void reconcile().catch(console.error), 5000);
