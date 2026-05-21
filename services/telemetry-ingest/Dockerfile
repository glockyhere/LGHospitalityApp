FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm@9.7.1
COPY pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages ./packages
COPY services/telemetry-ingest ./services/telemetry-ingest
RUN pnpm install --filter @procentric/telemetry-ingest...
RUN pnpm --filter @procentric/telemetry-ingest build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/services/telemetry-ingest/dist ./dist
COPY --from=builder /app/services/telemetry-ingest/node_modules ./node_modules
EXPOSE 7303
CMD ["node", "dist/server.js"]
