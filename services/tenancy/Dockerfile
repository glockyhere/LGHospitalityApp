FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm@9.7.1
COPY pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages ./packages
COPY services/tenancy ./services/tenancy
RUN pnpm install --filter @procentric/tenancy...
RUN pnpm --filter @procentric/tenancy build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/services/tenancy/dist ./dist
COPY --from=builder /app/services/tenancy/node_modules ./node_modules
EXPOSE 7302
CMD ["node", "dist/server.js"]
