FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* && npm install -g pnpm@10.34.10
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/contracts ./packages/contracts
COPY backend/package.json ./backend/
COPY backend/prisma ./backend/prisma
RUN pnpm --filter @krikbuzz/backend... --filter krikbuzz-live install --frozen-lockfile
COPY backend/tsconfig.json ./backend/
COPY backend/src ./backend/src
WORKDIR /app/backend
RUN pnpm generate && pnpm build
ENV NODE_ENV=production
USER node
EXPOSE 4000
CMD ["node","dist/server.js"]
