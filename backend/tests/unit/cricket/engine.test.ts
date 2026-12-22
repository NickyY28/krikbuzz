import { test, expect } from 'vitest';
import {
  deliver,
  points,
  predictionWindow,
} from '../../../src/cricketEngine.js';
test('extras do not advance overs and lock the first over', () => {
  let b = deliver(undefined, 'Wd');
  expect(predictionWindow(b).over).toBe(2);
  b = deliver(b, 'Nb');
  for (let n = 0; n < 6; n++) b = deliver(b, '1');
  expect(b).toMatchObject({ runs: 8, legal: 6, over: 1, overRuns: 8 });
  expect(deliver(b, 'W')).toMatchObject({ over: 2, overRuns: 0, wickets: 1 });
});
test('chase and restart keep sequence', () => {
  let b = deliver(undefined, '0');
  for (let n = 1; n < 30; n++) b = deliver(b, '0');
  expect(b.ended).toBe(true);
  const win = deliver(b, '1');
  expect(win).toMatchObject({ target: 1, innings: 2, ended: true });
  expect(deliver(win, '4')).toMatchObject({
    seq: 32,
    game: 2,
    innings: 1,
    runs: 4,
    target: 0,
  });
});
test('all out and bucket boundaries', () => {
  let b = deliver(undefined, 'W');
  for (let i = 1; i < 10; i++) b = deliver(b, 'W');
  expect(b.ended).toBe(true);
  expect([5, 6, 10, 11].map((n) => points('0-5', n))).toEqual([10, 3, 3, 0]);
});
