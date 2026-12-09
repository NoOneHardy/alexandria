# Build context: the repository root.

FROM node:26.14.0-alpine AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install --global "$(node --print "require('./package.json').packageManager")"
COPY backend/package.json backend/
COPY common/package.json common/
COPY frontend/package.json frontend/
# --ignore-scripts skips the root `prepare` (lefthook install), which needs git.
RUN pnpm install --frozen-lockfile --ignore-scripts --filter @alexandria/frontend...
COPY tsconfig.base.json ./
COPY common common
COPY frontend frontend
RUN pnpm --filter @alexandria/frontend build

FROM caddy:2.11.9-alpine
LABEL org.opencontainers.image.source=https://github.com/NoOneHardy/alexandria
COPY frontend/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/frontend/dist/frontend/browser /srv
