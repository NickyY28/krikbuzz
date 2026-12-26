import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
const child = spawn(process.execPath, ['dist/server.js'], {
  env: { ...process.env, PORT: '4011' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const sockets = [];
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 28000);
try {
  await once(child.stdout, 'data', { signal: controller.signal });
  const read = async (port) => {
    const socket = new WebSocket(
      'ws://127.0.0.1:' + port + '/ws?matchId=demo&since=recent',
    );
    sockets.push(socket);
    let ready = false;
    const results = [];
    for await (const [raw] of (await import('node:events')).on(
      socket,
      'message',
      { signal: controller.signal },
    )) {
      const e = JSON.parse(raw.toString());
      if (e.type === 'ready') ready = true;
      if (ready && e.type === 'ball') {
        assert.equal(e.seq, e.card.seq);
        results.push([e.seq, e.runs, e.wickets, e.sentAt]);
        if (results.length === 5) return results;
      }
    }
  };
  const [a, b] = await Promise.all([read(4000), read(4011)]);
  assert.deepEqual(a, b);
  for (let i = 1; i < a.length; i++) assert.equal(a[i][0], a[i - 1][0] + 1);
  console.log(
    'Two hubs share five ordered deliveries',
    a.map((r) => r[0]),
  );
} finally {
  clearTimeout(timer);
  sockets.forEach((s) => s.terminate());
  child.kill();
  await wait(100);
}
