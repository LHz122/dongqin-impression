# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS base
WORKDIR /app
COPY package.json package-lock.json ./

FROM base AS build
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY frontend/ ./frontend/
COPY shared/ ./shared/
RUN npm run build

FROM base AS runtime
ENV NODE_ENV=production LISTEN_HOST=0.0.0.0 PORT=3210
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --no-audit --no-fund \
    && mkdir -p /app/data && chown node:node /app/data
COPY backend/ ./backend/
COPY shared/ ./shared/
COPY --from=build /app/dist/ ./dist/
USER node
EXPOSE 3210
CMD ["node", "backend/index.js"]
