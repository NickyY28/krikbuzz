import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import MatchCentre from '../../src/app/MatchCentre';

vi.mock('../../src/app/useLiveMatch', () => ({
  api: '/api/matches/demo',
  useLiveMatch: () => ({
    online: true,
    card: {
      game: 1,
      innings: [
        {
          innings: 1,
          runs: 6,
          wickets: 0,
          legal: 2,
          batters: [],
          bowlers: [],
          striker: 0,
          partner: 1,
          wides: 0,
          noBalls: 0,
        },
      ],
    },
    balls: [
      {
        game: 1,
        innings: 1,
        seq: 2,
        legal: 2,
        over: 1,
        runs: 6,
        wickets: 0,
        outcome: '6',
        overRuns: 6,
        commentary: 'Six runs.',
      },
    ],
    rows: [],
    messages: [],
    next: { game: 1, innings: 1, over: 2 },
    recap: {
      game: 1,
      innings: 1,
      summary: 'Mumbai finish on 50.',
      highlights: ['First', 'Second', 'Third'],
    },
  }),
}));
afterEach(cleanup);
test('moves between the live feed, scorecard, highlights and fan views', () => {
  render(<MatchCentre />);
  expect(screen.getByText('Six runs.')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Filter deliveries'), {
    target: { value: 'Wickets' },
  });
  expect(screen.getByText('No matching deliveries yet.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Scorecard' }));
  expect(screen.getByRole('table', { name: 'Batting figures' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Highlights' }));
  expect(screen.getByText('Mumbai finish on 50.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Ask AI' }));
  expect(screen.getByText('Top scorer?')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Rankings' }));
  expect(screen.getByText(/Rankings appear/)).toBeTruthy();
});
