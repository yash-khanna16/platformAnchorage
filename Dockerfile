# Two steps: the website is put together with its tools, and only the result goes live.
FROM node:20-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY . .
RUN node build.mjs

FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=production TZ=UTC
COPY --from=build /app/dist ./dist
COPY scripts/smoke-website.mjs ./scripts/
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
