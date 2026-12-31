# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS base
WORKDIR /app
COPY package.json package-lock.json ./

FROM base AS build
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY index.html vite.config.js shared.js ./
COPY src/ ./src/
COPY public/ ./public/
RUN npm run build

FROM base AS runtime
ENV NODE_ENV=production LISTEN_HOST=0.0.0.0 PORT=3210
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --no-audit --no-fund \
    && mkdir -p /app/data && chown node:node /app/data
COPY server/ ./server/
COPY shared.js ./
COPY --from=build /app/dist/ ./dist/
USER node
EXPOSE 3210
CMD ["node", "server/index.js"]
