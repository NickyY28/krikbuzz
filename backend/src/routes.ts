import { auth, requireUser } from './auth.js';
import { simulate } from './simulator.js';
import { Router } from 'express';
import { redis } from './bus.js';
import { z } from 'zod';
import {
  db,
  current,
  scorecard,
  history,
  pick,
  rankings,
  broadcast,
  windowForPick,
} from './live.js';
import { allowed, ask } from './ai.js';

export const routes = Router();
routes.use('/auth', auth);
routes.get('/health', (_, res) => res.json({ status: 'ok' }));
routes.get('/matches', (_, res) =>
  res.json({
    matches: [{ id: 'demo', last: current(), next: windowForPick() }],
  }),
);
const demo = Router();
routes.use('/matches/demo', demo);
demo.get('/recap', async (_, res) =>
  res.json(JSON.parse((await redis.get('krikbuzz:recap')) ?? 'null')),
);
demo.get('/scorecard', (_, res) => res.json(scorecard() ?? null));
demo.get('/balls', async (req, res) => {
  const since = z.coerce
    .number()
    .int()
    .min(0)
    .max(2147483647)
    .safeParse(req.query.since ?? 0);
  if (!since.success) return res.sendStatus(400);
  res.json({ balls: await history(since.data) });
});
demo.get('/leaderboard', async (_, res) =>
  res.json({ rows: await rankings() }),
);
async function recentMessages() {
  const rows = await db.message.findMany({ orderBy: { id: 'desc' }, take: 50 });
  const users = await db.user.findMany({
    where: { id: { in: rows.map((m) => m.userId) } },
    select: { id: true, name: true },
  });
  return rows
    .reverse()
    .map((m) => ({ ...m, name: users.find((u) => u.id === m.userId)?.name }));
}
demo.get('/chat', async (_, res) =>
  res.json({
    messages: await recentMessages(),
  }),
);
demo.post('/ask', async (req, res) => {
  const q = z.string().trim().min(1).max(240).safeParse(req.body?.question);
  const ball = current();
  if (!q.success || !ball) return res.sendStatus(400);
  res.json({ answer: await ask(q.data, ball) });
});
demo.use(requireUser);
demo.post('/simulate', async (_, res) => {
  if (res.locals.user.role !== 'admin') return res.sendStatus(403);
  res.json(await simulate());
});
demo.post('/predictions', async (req, res) => {
  const p = z
    .object({
      game: z.number().int().positive().optional(),
      innings: z.number().int(),
      over: z.number().int(),
      bucket: z.enum(['0-5', '6-10', '11+']),
    })
    .safeParse(req.body);
  if (!p.success) return res.sendStatus(400);
  if (!(await pick(res.locals.user.id, p.data)))
    return res.status(409).send('Already picked or over locked');
  res.status(201).json(p.data);
});
demo.post('/chat', async (req, res) => {
  const userId = res.locals.user.id;
  const text = z.string().trim().min(1).max(280).safeParse(req.body?.text);
  if (!text.success) return res.sendStatus(400);
  const ok = await redis.eval(
    `
 local t=redis.call('TIME')
 local now=t[1]*1000+math.floor(t[2]/1000)
 redis.call('ZREMRANGEBYSCORE',KEYS[1],'-inf',now-10000)
 if redis.call('ZCARD',KEYS[1])>=5 then return 0 end
 redis.call('ZADD',KEYS[1],now,ARGV[1])
 redis.call('PEXPIRE',KEYS[1],10000)
 return 1`,
    1,
    'krikbuzz:chat:' + userId,
    crypto.randomUUID(),
  );
  if (!ok) return res.status(429).send('Slow down. Try again in 10 seconds.');
  if (!(await allowed(text.data)))
    return res.status(422).send('Please keep chat respectful.');
  const message = await db.message.create({
    data: { userId, text: text.data },
  });
  broadcast({
    type: 'chat',
    message: { ...message, name: res.locals.user.name },
  });
  res.status(201).json(message);
});
