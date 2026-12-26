import assert from 'node:assert/strict';
import WebSocket from 'ws';
const api = 'http://127.0.0.1:4000/api/matches/demo';
const get = async (path) => (await fetch(api + path)).json();
const { seq: start } = await get('/scorecard');
const latency = [];
const received = [];
let connected = 0,
  highest = start,
  firstLive = Infinity;
const timeout = setTimeout(() => {
  console.error('Timed out');
  process.exit(1);
}, 26000);
await Promise.all(
  Array.from(
    { length: 50 },
    () =>
      new Promise((resolve, reject) => {
        let cursor = start - 1,
          live = 0;
        const ws = new WebSocket(
          'ws://127.0.0.1:4000/ws?matchId=demo&since=' + cursor,
        );
        ws.on('error', reject);
        ws.on('message', (data) => {
          const event = JSON.parse(data.toString());
          if (event.type === 'ready' && ++connected === 50)
            firstLive = highest + 1;
          if (event.type !== 'ball') return;
          assert.equal(event.seq, ++cursor);
          highest = Math.max(highest, event.seq);
          if (event.seq < firstLive) return;
          const delay = Date.now() - event.sentAt;
          assert.ok(
            delay >= 0 && delay < 1000,
            'Invalid broadcast latency: ' + delay,
          );
          latency.push(delay);
          if (++live === 5) {
            received.push(Date.now());
            ws.close();
            resolve();
          }
        });
      }),
  ),
);
clearTimeout(timeout);
assert.equal(latency.length, 250);
console.log('Max broadcast latency (ms)', Math.max(...latency));
const spread = Math.max(...received) - Math.min(...received);
assert.ok(spread < 1000);
console.log(
  '50 clients received replay and five live deliveries. Arrival spread (ms)',
  spread,
);
const after = await get('/balls?since=' + start);
assert.equal(after.balls[0].seq, start + 1);
assert.equal(after.balls[1].seq, start + 2);
