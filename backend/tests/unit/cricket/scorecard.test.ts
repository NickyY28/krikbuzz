import { test, expect } from 'vitest';
import { deliver } from '../../../src/cricketEngine.js';
import { recordBall, topScorer } from '../../../src/scorecard.js';
import type { Scorecard } from '@krikbuzz/contracts/scorecard';
import type { Ball } from '@krikbuzz/contracts/balls';
function game() {
  let last: Ball | undefined, card: Scorecard | undefined;
  return (outcome: Parameters<typeof deliver>[1]) => {
    last = deliver(last, outcome);
    card = recordBall(card, last);
    const c = card.innings.at(-1)!;
    expect(c.batters.reduce((n, b) => n + b.runs, c.wides + c.noBalls)).toBe(
      last.runs,
    );
    expect(c.bowlers.reduce((n, b) => n + b.runs, 0)).toBe(last.runs);
    expect(c.bowlers.reduce((n, b) => n + b.balls, 0)).toBe(last.legal);
    expect(c.batters.filter((p) => p.out)).toHaveLength(last.wickets);
    return c;
  };
}
test('extras, odd runs and end of over determine strike', () => {
  const ball = game();
  ball('Wd');
  ball('Nb');
  const first = ball('1');
  expect(first.striker).toBe(1);
  ball('4');
  ball('6');
  ball('0');
  ball('2');
  const end = ball('1');
  expect(end.striker).toBe(1);
  expect(end.batters[1]).toMatchObject({
    runs: 13,
    balls: 5,
    fours: 1,
    sixes: 1,
  });
  expect(topScorer(end)).toContain('R. Patil');
  expect(first.batters[1].runs).toBe(0);
  expect(ball('W').striker).toBe(2);
});
test('tied top scorers, final wicket, chase and new game', () => {
  const ball = game();
  ball('1');
  expect(topScorer(ball('1'))).toContain('A. Mehta and R. Patil');
  for (let i = 0; i < 9; i++) ball('W');
  expect(ball('W').batters).toHaveLength(11);
  expect(ball('4')).toMatchObject({ innings: 2, ended: true, runs: 4 });
  expect(ball('Wd')).toMatchObject({ innings: 1, wides: 1, wickets: 0 });
});
