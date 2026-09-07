# Lean API image for Railway — only Express backend deps (not the full Vite monorepo).
FROM node:24-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY backend/package.railway.json ./package.json
RUN npm install --omit=dev

COPY backend ./

ENV NODE_ENV=production
ENV LISTEN_HOST=0.0.0.0

EXPOSE 3001

CMD ["node", "server.js"]
