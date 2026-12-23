import { publish, listen } from './bus.js';
import { recordBall } from './scorecard.js';
import type { Scorecard } from '@krikbuzz/contracts/scorecard';
import './config/env.js';
import { PrismaClient } from '@prisma/client';
import type { Ball } from '@krikbuzz/contracts/balls';
import type { Prediction } from '@krikbuzz/contracts/predictions';
import { deliver, points, predictionWindow } from './cricketEngine.js';
export const db = new PrismaClient();
let last: Ball | undefined;
let card: Scorecard | undefined;
export const scorecard = () => card;
export const current = () => last;
export const windowForPick = () => predictionWindow(last);
export async function restore() {
  const row = await db.delivery.findFirst({ orderBy: { seq: 'desc' } });
  last = row?.data as Ball | undefined;
  card = undefined;
  if (!last) return;
  // Rebuild both innings even for games started before scorecards existed.
  const recent: Ball[] = [];
  let end = last.seq + 1;
  while (end > 1) {
    const page = await db.delivery.findMany({
      where: { seq: { lt: end } },
      orderBy: { seq: 'desc' },
      take: 100,
    });
    if (!page.length) break;
    const sameGame = page
      .map((r) => r.data as Ball)
      .filter((b) => b.game === last?.game);
    recent.push(...sameGame);
    if (sameGame.length < page.length) break;
    end = page[page.length - 1].seq;
  }
  for (const ball of recent.reverse()) card = recordBall(card, ball);
}
export async function history(since: number) {
  return (
    await db.delivery.findMany({
      where: { seq: { gt: since } },
      orderBy: { seq: 'asc' },
    })
  ).map((r) => r.data as Ball);
}
const listeners = new Set<(event: object) => void>();
export function subscribe(fn: (event: object) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function broadcast(event: object) {
  publish(event);
  local(event);
}
function local(event: object) {
  for (const fn of listeners) fn(event);
}
// Keep Redis updates and the local simulator in sequence on each hub.
export async function connectHub() {
  await listen((event) => {
    void serial(async () => {
      if ('type' in event && event.type === 'ball') {
        const next = event as Ball & { type: 'ball'; card: Scorecard };
        if (next.seq <= (last?.seq ?? 0)) return;
        if (next.seq !== (last?.seq ?? 0) + 1) await catchUp(next.seq);
        last = next;
        card = next.card;
      }
      local(event);
    }).catch(console.error);
  });
  await serial(restore);
}
async function catchUp(before = Infinity) {
  for (const b of await history(last?.seq ?? 0)) {
    if (b.seq >= before) break;
    last = b;
    card = recordBall(card, b);
    local({ ...b, type: 'ball', card, next: windowForPick() });
  }
}
export function reconcile() {
  return serial(() => catchUp());
}

let tail = Promise.resolve();
function serial<T>(work: () => Promise<T>) {
  const task = tail.then(work);
  tail = task.then(
    () => {},
    () => {},
  );
  return task;
}
export function pick(userId: string, p: Prediction & { game?: number }) {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(783921)`;
    const row = await tx.delivery.findFirst({ orderBy: { seq: 'desc' } });
    const w = predictionWindow(row?.data as Ball | undefined);
    if (
      (p.game !== undefined && p.game !== w.game) ||
      w.innings !== p.innings ||
      w.over !== p.over
    )
      return false;
    return (
      (
        await tx.pick.createMany({
          data: [{ ...w, userId, bucket: p.bucket }],
          skipDuplicates: true,
        })
      ).count === 1
    );
  });
}
export async function rankings() {
  const rows = await db.pick.groupBy({
    by: ['userId'],
    where: { points: { not: null } },
    _sum: { points: true },
    orderBy: [{ _sum: { points: 'desc' } }, { userId: 'asc' }],
    take: 20,
  });
  const names = await db.user.findMany({
    where: { id: { in: rows.map((r) => r.userId) } },
    select: { id: true, name: true },
  });
  return rows.map((r) => ({
    userId: r.userId,
    name: names.find((u) => u.id === r.userId)?.name,
    points: r._sum.points ?? 0,
  }));
}
export function tick() {
  return serial(async () => {
    await catchUp();
    const ball = deliver(last);
    const { game, innings, over } = ball;
    const settled = ball.ended || ball.legal === over * 6;
    const committed = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(783921)`;
      const head = await tx.delivery.findFirst({
        orderBy: { seq: 'desc' },
        select: { seq: true },
      });
      if ((head?.seq ?? 0) !== ball.seq - 1) return false;
      await tx.delivery.create({ data: { seq: ball.seq, data: ball } });
      if (settled)
        for (const bucket of ['0-5', '6-10', '11+']) {
          await tx.pick.updateMany({
            where: { game, innings, over, bucket, points: null },
            data: { points: points(bucket, ball.overRuns) },
          });
        }
      if (ball.ended)
        await tx.pick.deleteMany({
          where: { game, innings, over: { gt: over }, points: null },
        });
      return true;
    });
    if (!committed) {
      await catchUp();
      throw new Error('Another delivery was committed concurrently');
    }
    last = ball;
    card = recordBall(card, ball);
    broadcast({
      ...ball,
      type: 'ball',
      sentAt: Date.now(),
      next: windowForPick(),
      card,
    });
    if (settled) broadcast({ type: 'ranking', rows: await rankings() });
    return ball;
  });
}
