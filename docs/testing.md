# Local match checks

Run pnpm test for engine, scorecard, API and UI tests. Start the API and Docker services before the following checks.

```powershell
node backend/tests/realtime/smoke.mjs
Get-Content tests/load/live.js -Raw | docker run --rm -i grafana/k6:1.4.2 run --quiet --no-usage-report -
```

The first command checks replay, HTTP history and five live deliveries per client. Each of the 50 clients must receive each delivery within one second of the server starting its broadcast. Keep this test on the server host so both timestamps use the same clock.

The Docker Desktop k6 scenario checks 50 concurrent sockets, ordered sequences and batting totals including extras. Its container clock may drift from the Windows host. Run both commands for coverage. Neither test measures public internet latency or rendering time.

## Integration checks

After building, run these from backend with the local API and Docker services running.

- node tests/realtime/hubs.mjs starts a temporary second hub on port 4011 and compares five live balls.
- node tests/integration/groq.mjs sends synthetic data to the configured provider and consumes API quota.
- node tests/integration/accounts.mjs creates a temporary fan, verifies permissions and triggers an extra delivery.

## Production k6 run

Replace YOUR-API with the deployed API domain. Use a clock-synchronized load generator and server for the strict timing check.

```powershell
k6 run -e WS_URL=wss://YOUR-API/ws -e SYNC_CLOCK=1 tests/load/live.js
```

All 50 sessions must receive five ordered live deliveries with matching batting totals. The optional timing threshold requires every sample to be nonnegative and below 1000 ms. Do not infer production latency from local measurements.
