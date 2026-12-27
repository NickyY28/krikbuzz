# Multiple hubs

Run the same API image on each instance against one PostgreSQL database and one dedicated Redis service. All instances must use the same JWT secret. Each instance checks for a short-lived Redis tick key every 150 ms. One winner simulates a ball. The 2.8 second key expiry allows another hub to take over. Scheduling delays and service outages can lengthen a gap.

Redis Pub/Sub distributes committed balls, commentary, leaderboard updates, chat and recaps. A sender ID suppresses echoes. Hubs recover missing balls from PostgreSQL before applying a newer event and reconcile every five seconds. Chat and rankings refresh on reconnect. Redis outages pause scheduled ticks.

The two-hub test exercises five live deliveries. Larger deployments should monitor fan-out bandwidth, socket memory, replay queries and event loop delay. The complete scorecard travels with live deliveries. Historical replay currently loads the whole requested range into memory. Bound and paginate long replays before high-volume public use.
