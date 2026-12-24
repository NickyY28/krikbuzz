import { tick, scorecard } from './live.js';
import { narrate, saveRecap } from './ai.js';
export async function simulate() {
  const ball = await tick();
  void narrate(ball).catch(() => console.warn('Using local commentary'));
  const innings = scorecard()?.innings[ball.innings - 1];
  if (ball.ended && innings)
    void saveRecap(ball, innings).catch(() =>
      console.warn('Recap unavailable'),
    );
  return ball;
}
