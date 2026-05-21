FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm@9.7.1
COPY pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/console ./apps/console
RUN pnpm install --filter @procentric/console...
RUN pnpm --filter @procentric/console build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/apps/console/.next ./.next
COPY --from=builder /app/apps/console/node_modules ./node_modules
COPY --from=builder /app/apps/console/package.json ./package.json
EXPOSE 4100
CMD ["node_modules/.bin/next", "start", "--port", "4100"]
