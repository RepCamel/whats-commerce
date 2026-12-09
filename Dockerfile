FROM oven/bun:1.4 AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN bun install --frozen-lockfile
COPY . .
RUN bun run --filter web build

FROM oven/bun:1.4
WORKDIR /app
ENV NODE_ENV=production PORT=3100
COPY --from=build /app /app
EXPOSE 3100
CMD ["bun", "apps/api/src/main.ts"]
