import './config/env.js';
import { Redis } from 'ioredis';
export const redis = new Redis(
  process.env.REDIS_URL || 'redis://127.0.0.1:56379',
  { lazyConnect: true, maxRetriesPerRequest: 1 },
);
const channel = 'krikbuzz:demo:v1';
const sender = crypto.randomUUID();
export function publish(event: object) {
  void redis
    .publish(channel, JSON.stringify({ sender, event }))
    .catch(() => console.warn('Redis publish failed'));
}
export async function listen(receive: (event: object) => void) {
  const subscriber = redis.duplicate();
  subscriber.on('message', (_, message) => {
    const envelope = JSON.parse(message);
    if (envelope.sender !== sender) receive(envelope.event);
  });
  await subscriber.subscribe(channel);
}
export async function claimTick() {
  return (
    (await redis.set(channel + ':tick', sender, 'PX', 2800, 'NX')) === 'OK'
  );
}
