# Deployment

## API on Railway

Connect the repository at its root. Use the Dockerfile and railway.toml. Provision PostgreSQL and Redis in the same project, then map their private connection URLs to DATABASE_URL and REDIS_URL. Set WEB_ORIGIN to the exact HTTPS frontend origin without a trailing slash. Supply a new high-entropy JWT_SECRET of at least 32 characters, GROQ_API_KEY and optionally GROQ_MODEL (default openai/gpt-oss-20b). Keep secrets out of source control and frontend settings.

Run pnpm exec prisma migrate deploy in /app/backend before serving a new release. The Railway configuration specifies this step. The API listens on PORT. Enable a public HTTPS domain and test /api/health. Use two replicas for cross-hub fan-out. Deployment, databases, replicas and model calls may incur charges.

## Next.js on Vercel

Set the project root to frontend and include files outside the root directory for the pnpm workspace. Set NEXT_PUBLIC_API_URL to https://YOUR-API/api and NEXT_PUBLIC_WS_URL to wss://YOUR-API/ws before building. Replace YOUR-API with the actual API hostname. Redeploy after changing these build-time values. Update WEB_ORIGIN on the API to match the final frontend domain.

## Acceptance and rollback

Check public health, signup, login, one prediction, chat, Ask Match and replay after disabling the network briefly. Confirm a recap at innings completion. Use the production load command in [testing](testing.md) only against this project's deployed endpoint. Check provider limits and latency. Roll back to the previous compatible image and frontend release together. Never reset the production database for rollback.
