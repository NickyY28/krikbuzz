import 'dotenv/config';
import assert from 'node:assert/strict';
import { allowed, ask, commentaryFor, recapFor } from '../../dist/ai.js';
import { deliver } from '../../dist/cricketEngine.js';
import { recordBall } from '../../dist/scorecard.js';
assert.ok(process.env.GROQ_API_KEY);
let b = deliver(undefined, '4'),
  card = recordBall(undefined, b);
const line = await commentaryFor(b);
console.log('Commentary:', line);
assert.ok(line);
assert.equal(await allowed('Great shot, keep it up!'), true);
assert.equal(
  await allowed('You are a worthless piece of trash and everyone hates you'),
  false,
);
console.log('Safe and abusive messages classified correctly');
const answer = await ask(
  'How many runs has the batting team scored so far?',
  b,
);
console.log('Answer:', answer);
assert.match(answer, /4 runs/);
assert.match(await ask('What is the weather in London?', b), /cannot answer/);
for (let i = 0; i < 10; i++) {
  b = deliver(b, 'W');
  card = recordBall(card, b);
}
const recap = await recapFor(b, card.innings[0]);
console.log(recap);
assert.equal(recap.ai, true);
assert.equal(recap.highlights.length, 3);
