# Krikbuzz Live architecture

The Next.js client renders a single looping demo match. Each innings lasts at most 30 legal deliveries. A chase ends when the target is reached. The global delivery sequence never resets. Game and innings numbers scope each prediction. PostgreSQL stores the score and outcome in Delivery.data. On startup, each hub reconstructs player statistics from the current game's deliveries. The two squads and bowling order are fictional and deterministic.

## Write path

Redis coordinates simulator ticks. PostgreSQL serializes the delivery transaction and prediction submissions using the same transaction-scoped advisory lock. A submission reads the committed head under that lock. The compound primary key prevents duplicates. Wides and no-balls lock the over without consuming a legal ball. A completed over awards 10, 3 or 0 points for exact, adjacent or other predictions. The leaderboard sums settled points across games.

## Fan interactions

Public reads serve the match, scorecard, chat history, recap and standings. Signup always creates a fan. The API verifies a signed bearer token, reloads the user and checks the current role for manual simulation. A Redis sliding window counts chat attempts across hubs. The word filter runs before Groq moderation. A provider error prevents publication.

## AI behavior

The simulator commits and broadcasts before calling Groq. Commentary selects from outcome-specific lines and caches each choice for 90 seconds. Without a key or on failure, the original delivery label remains. The latest recap is cached for 24 hours. The model chooses an additional verified fact for the recap. The three highlights come directly from batting and bowling statistics.

Ask Match classifies the question and renders stored facts. Unsupported intents receive a refusal. The model can misclassify questions. With no key, a small set of English questions is matched locally. The app sends chat text, questions and synthetic match facts to Groq when enabled.

See [HTTP](api-contracts.md), [WebSocket](websocket-events.md), [scaling](scaling.md), [testing](testing.md) and [deployment](deployment.md).
