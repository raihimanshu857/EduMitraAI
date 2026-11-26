FROM node:24-bookworm-slim AS development
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build
CMD ["node", "dist/apps/api/src/server.js"]

FROM development AS pruned
RUN pnpm prune --prod --ignore-scripts

FROM node:24-bookworm-slim AS production
ENV NODE_ENV=production
WORKDIR /app
COPY --from=pruned --chown=node:node /app/node_modules ./node_modules
COPY --from=development --chown=node:node /app/package.json ./package.json
COPY --from=development --chown=node:node /app/dist ./dist
USER node
CMD ["node", "dist/apps/api/src/server.js"]

FROM nginxinc/nginx-unprivileged:stable-alpine AS web
COPY infrastructure/web.conf /etc/nginx/conf.d/default.conf
COPY --from=development /app/apps/web/dist /usr/share/nginx/html

