# Build context is the repo root.
FROM node:22-alpine AS build
WORKDIR /app
# prisma.config.ts needs this variable to exist; `prisma generate` never connects.
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
COPY backend/package.json backend/package-lock.json backend/prisma.config.ts ./
COPY backend/prisma ./prisma
RUN npm ci
COPY backend/ ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
# Dev dependencies stay: the entrypoint needs the Prisma CLI to run migrations.
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY backend/package.json backend/prisma.config.ts ./
COPY backend/prisma ./prisma
COPY --chmod=755 docker/api-entrypoint.sh /usr/local/bin/api-entrypoint.sh
USER node
EXPOSE 3000
CMD ["api-entrypoint.sh"]
