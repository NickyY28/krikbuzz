import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Scorecard } from '../../src/app/Scorecard';
test('shows chase first and lets fans review the first innings', () => {
  const innings = {
    innings: 1,
    runs: 4,
    wickets: 0,
    legal: 1,
    wides: 0,
    noBalls: 0,
    striker: 0,
    partner: 1,
    ended: true,
    batters: [
      { name: 'A. Mehta', runs: 4, balls: 1, fours: 1, sixes: 0, out: false },
    ],
    bowlers: [{ name: 'T. Arora', runs: 4, balls: 1, wickets: 0 }],
  };
  render(
    <Scorecard
      card={{
        game: 1,
        seq: 2,
        innings: [innings, { ...innings, innings: 2, ended: false }],
      }}
    />,
  );
  expect(screen.getByText('Delhi Kites')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '1st innings' }));
  expect(screen.getByText('Mumbai Waves')).toBeTruthy();
  expect(screen.getByText('400.00')).toBeTruthy();
  expect(screen.getByText('24.00')).toBeTruthy();
});
