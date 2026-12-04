# Build context: the repository root.

FROM node:26.14.0-alpine AS deps
RUN npm install --global pnpm@12.26.0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY backend/package.json backend/
COPY common/package.json common/
COPY frontend/package.json frontend/
# --ignore-scripts skips the root `prepare` (lefthook install), which needs git.
RUN pnpm install --frozen-lockfile --prod --ignore-scripts --filter @alexandria/backend...

FROM node:26.14.0-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules node_modules
COPY --from=deps /app/backend/node_modules backend/node_modules
COPY --from=deps /app/common/node_modules common/node_modules
COPY package.json ./
COPY backend/package.json backend/
COPY backend/src backend/src
COPY common/package.json common/
COPY common/src common/src
# Node strips types only outside node_modules. The workspace symlink to `common`
# resolves to /app/common, so the TypeScript sources run as they do in the repo.
USER node
EXPOSE 3000
CMD ["node", "backend/src/main.ts"]
