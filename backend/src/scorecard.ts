import type { Ball } from '@krikbuzz/contracts/balls';
import type { Scorecard, InningsCard } from '@krikbuzz/contracts/scorecard';

const squads = [
  [
    'A. Mehta',
    'R. Patil',
    'S. Naik',
    'M. Desai',
    'V. Shah',
    'K. Rao',
    'N. Kale',
    'I. Joshi',
    'P. More',
    'D. Rane',
    'Z. Khan',
  ],
  [
    'I. Verma',
    'A. Sethi',
    'N. Batra',
    'J. Kapoor',
    'R. Malik',
    'V. Singh',
    'D. Khanna',
    'K. Gill',
    'M. Ali',
    'S. Das',
    'T. Arora',
  ],
];
function batter(innings: number, index: number) {
  return {
    name: squads[innings - 1][index],
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    out: false,
  };
}
function openInnings(innings: number): InningsCard {
  return {
    innings,
    runs: 0,
    wickets: 0,
    legal: 0,
    wides: 0,
    noBalls: 0,
    batters: [batter(innings, 0), batter(innings, 1)],
    bowlers: [],
    striker: 0,
    partner: 1,
    ended: false,
  };
}
// The demo assigns one different bowler to each of the five overs.
export function recordBall(
  previous: Scorecard | undefined,
  ball: Ball,
): Scorecard {
  const card: Scorecard =
    previous?.game === ball.game
      ? structuredClone(previous)
      : { game: ball.game, seq: 0, innings: [] };
  if (ball.seq <= card.seq) return card;
  card.seq = ball.seq;
  const c = (card.innings[ball.innings - 1] ??= openInnings(ball.innings));
  const bat = c.batters[c.striker];
  const bowl = (c.bowlers[ball.over - 1] ??= {
    name: squads[2 - ball.innings][11 - ball.over],
    runs: 0,
    balls: 0,
    wickets: 0,
  });
  const runs = ball.runs - c.runs;
  bowl.runs += runs;
  if (ball.outcome === 'Wd') c.wides++;
  else if (ball.outcome === 'Nb') c.noBalls++;
  else {
    bat.balls++;
    bowl.balls++;
    bat.runs += runs;
    if (runs === 4) bat.fours++;
    if (runs === 6) bat.sixes++;
    if (ball.outcome === 'W') {
      bat.out = true;
      bowl.wickets++;
      if (!ball.ended)
        c.striker = c.batters.push(batter(ball.innings, c.batters.length)) - 1;
    }
    if (!ball.ended && (runs % 2 === 1) !== (ball.legal % 6 === 0)) {
      [c.striker, c.partner] = [c.partner, c.striker];
    }
  }
  Object.assign(c, {
    runs: ball.runs,
    wickets: ball.wickets,
    legal: ball.legal,
    ended: ball.ended,
  });
  return card;
}
export function topScorer(c?: InningsCard) {
  if (!c) return 'No innings data yet.';
  const highest = Math.max(...c.batters.map((b) => b.runs));
  if (!highest) return 'No batter has scored yet.';
  return (
    c.batters
      .filter((b) => b.runs === highest)
      .map((b) => b.name)
      .join(' and ') +
    ' — ' +
    highest +
    ' runs this innings.'
  );
}
