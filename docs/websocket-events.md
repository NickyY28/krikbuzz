# WebSocket protocol

Connect to /ws?matchId=demo&since=recent for up to 30 recent deliveries. Reconnect with since set to the last contiguous integer sequence. A cursor of zero requests full history. An invalid cursor closes the socket with 1008.

The server buffers events while reading history, sends subsequent balls in ascending sequence order, drops duplicates and drains the queue. The ready event contains the scorecard and next prediction window. The browser retries after 1.2 seconds.

Only ball advances the cursor. Live ball messages include sentAt in Unix milliseconds, the scorecard and the next prediction window. The commentary event updates an existing sequence. Other events are chat, ranking and recap. GET /api/matches/demo/recap returns the last completed innings summary with three highlights, or null.
