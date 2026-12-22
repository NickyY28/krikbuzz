import type { Ball } from '@krikbuzz/contracts/balls';
const outcomes = [
  '0',
  '0',
  '0',
  '1',
  '1',
  '1',
  '1',
  '2',
  '2',
  '3',
  '4',
  '4',
  '6',
  'W',
  'Wd',
  'Nb',
] as const;
type Outcome = (typeof outcomes)[number];
export function nextPeriod(last?: Ball) {
  const restart = last?.ended && last.innings === 2;
  return {
    game: !last ? 1 : last.game + Number(restart),
    innings: !last || restart ? 1 : last.ended ? 2 : last.innings,
  };
}
export function predictionWindow(last?: Ball) {
  if (!last || last.ended) return { ...nextPeriod(last), over: 1 };
  if (last.over === 5)
    return {
      game: last.game + Number(last.innings === 2),
      innings: last.innings === 1 ? 2 : 1,
      over: 1,
    };
  return { ...nextPeriod(last), over: last.over + 1 };
}
export function deliver(
  last?: Ball,
  outcome: Outcome = outcomes[Math.floor(Math.random() * outcomes.length)],
): Ball {
  const prev = last?.ended ? undefined : last;
  const before = prev?.legal ?? 0;
  const over = Math.floor(before / 6) + 1;
  const extra = outcome === 'Wd' || outcome === 'Nb';
  const legal = before + Number(!extra);
  const added = extra ? 1 : outcome === 'W' ? 0 : Number(outcome);
  const runs = (prev?.runs ?? 0) + added;
  const wickets = (prev?.wickets ?? 0) + Number(outcome === 'W');
  const target = prev?.target ?? (last?.innings === 1 ? last.runs + 1 : 0);
  const commentary =
    outcome === 'Wd'
      ? 'Wide, one extra'
      : outcome === 'Nb'
        ? 'No ball, one extra'
        : outcome === 'W'
          ? 'Wicket!'
          : added === 0
            ? 'Dot ball'
            : added === 4
              ? 'Four!'
              : added === 6
                ? 'Six!'
                : added === 1
                  ? 'Single'
                  : added + ' runs';
  return {
    ...nextPeriod(last),
    seq: (last?.seq ?? 0) + 1,
    over,
    legal,
    runs,
    wickets,
    target,
    outcome,
    commentary,
    overRuns: (prev?.over === over ? prev.overRuns : 0) + added,
    ended: legal === 30 || wickets === 10 || (target > 0 && runs >= target),
  };
}
export function points(bucket: string, runs: number) {
  const distance = Math.abs(
    ['0-5', '6-10', '11+'].indexOf(bucket) -
      (runs <= 5 ? 0 : runs <= 10 ? 1 : 2),
  );
  return distance === 0 ? 10 : distance === 1 ? 3 : 0;
}
