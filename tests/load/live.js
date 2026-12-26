import ws from 'k6/ws';
import { check } from 'k6';
import { Trend } from 'k6/metrics';
const target = __ENV.WS_URL || 'ws://host.docker.internal:4000/ws';
const timed = __ENV.SYNC_CLOCK === '1';
const delay = new Trend('broadcast_ms', true);
// Latency is measured by the same-host Node smoke test to avoid Docker clock drift.
export const options = {
  scenarios: {
    fans: {
      executor: 'per-vu-iterations',
      vus: 50,
      iterations: 1,
      maxDuration: '35s',
    },
  },
  thresholds: {
    ...(timed ? { broadcast_ms: ['max<1000', 'min>=0'] } : {}),
    checks: ['rate==1'],
    iterations: ['count==50'],
  },
};
export default function () {
  let last = 0,
    live = 0,
    ready = false;
  const response = ws.connect(
    target + '?matchId=demo&since=recent',
    {},
    (socket) => {
      socket.on('message', (raw) => {
        const e = JSON.parse(raw);
        if (e.type === 'ready') {
          ready = true;
          return;
        }
        if (e.type !== 'ball') return;
        check(e, { 'ordered delivery': (b) => !last || b.seq === last + 1 });
        last = e.seq;
        if (!ready) return;
        if (timed) delay.add(Date.now() - e.sentAt);
        check(e, {
          'matching totals': (b) => {
            const c = b.card.innings[b.innings - 1];
            return (
              b.card.seq === b.seq &&
              c.runs === b.runs &&
              c.batters.reduce(
                (sum, p) => sum + p.runs,
                c.noBalls + c.wides,
              ) === b.runs
            );
          },
        });
        if (++live === 5) socket.close();
      });
      socket.setTimeout(() => socket.close(), 22000);
    },
  );
  check(response, {
    connected: (r) => r && r.status === 101,
    'five live deliveries': () => live === 5,
  });
}
