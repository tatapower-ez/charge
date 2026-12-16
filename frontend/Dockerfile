FROM oven/bun:1.2.22 AS dependencies

WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM node:22-bookworm-slim AS build

WORKDIR /app
ARG VITE_TOMTOM_API_KEY
ARG VITE_SITE_URL
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY . .
RUN VITE_TOMTOM_API_KEY="$VITE_TOMTOM_API_KEY" VITE_SITE_URL="$VITE_SITE_URL" npm run build

FROM node:22-bookworm-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
COPY --from=build /app/.output ./
EXPOSE 3000
CMD ["node", "server/index.mjs"]
