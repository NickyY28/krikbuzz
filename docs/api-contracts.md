# HTTP contract

Use a Bearer JWT for predictions, chat and manual simulation. Signup creates a fan. GET /api/auth/me returns the current user. Only admins can simulate an extra delivery. Include game from the next prediction window to avoid stale picks.

| Method | Path                               | Contract                                                      |
| ------ | ---------------------------------- | ------------------------------------------------------------- |
| GET    | /api/health                        | {"status":"ok"}                                               |
| POST   | /api/auth/signup                   | {email,password,name} returns {token,user}                    |
| POST   | /api/auth/login                    | {email,password} returns {token,user}                         |
| GET    | /api/matches                       | includes demo                                                 |
| GET    | /api/matches/:id/recap             | Latest innings recap or null                                  |
| GET    | /api/matches/:id/scorecard         | Current game, latest sequence and both innings when available |
| GET    | /api/matches/:id/balls?since=<seq> | {balls:[...]} with every subsequent delivery in order         |
| POST   | /api/matches/:id/predictions       | {innings,over,bucket} where bucket is 0-5, 6-10 or 11+        |
| GET    | /api/matches/:id/leaderboard       | live rankings                                                 |
| POST   | /api/matches/:id/chat              | {text}, 5 per 10 seconds, HTTP 422 for abuse                  |
| POST   | /api/matches/:id/ask               | {question} returns {answer}                                   |
| POST   | /api/matches/:id/simulate          | admin only                                                    |
