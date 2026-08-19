# API-only image for Railway. SPA stays on Vercel.
FROM node:24-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json

# Production deps only (Express, mongo, redis, sharp, etc.). Skip Vite/dev tooling.
RUN npm ci --omit=dev

COPY backend ./backend
COPY prisma ./prisma

ENV NODE_ENV=production
ENV LISTEN_HOST=0.0.0.0

EXPOSE 3001

CMD ["node", "backend/server.js"]
