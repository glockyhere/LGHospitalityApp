FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm@9.7.1
COPY pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages ./packages
COPY services/ota-orchestrator ./services/ota-orchestrator
RUN pnpm install --filter @procentric/ota-orchestrator...
RUN pnpm --filter @procentric/ota-orchestrator build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/services/ota-orchestrator/dist ./dist
COPY --from=builder /app/services/ota-orchestrator/node_modules ./node_modules
COPY --from=builder /app/services/ota-orchestrator/migrations ./migrations
EXPOSE 7301
CMD ["node", "dist/server.js"]
