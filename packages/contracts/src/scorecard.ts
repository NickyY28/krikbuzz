export type Batter = {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  out: boolean;
};
export type Bowler = {
  name: string;
  balls: number;
  runs: number;
  wickets: number;
};
export type InningsCard = {
  innings: number;
  runs: number;
  wickets: number;
  legal: number;
  wides: number;
  noBalls: number;
  batters: Batter[];
  bowlers: Bowler[];
  striker: number;
  partner: number;
  ended: boolean;
};
export type Scorecard = { game: number; seq: number; innings: InningsCard[] };
