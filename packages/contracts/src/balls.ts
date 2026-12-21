export type Ball = {
  seq: number;
  game: number;
  innings: number;
  over: number;
  legal: number;
  runs: number;
  wickets: number;
  target: number;
  overRuns: number;
  outcome: string;
  ended: boolean;
  commentary: string;
};
export type BallsResponse = { balls: Ball[] };
