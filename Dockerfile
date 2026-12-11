FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY server/support/package.json server/support/package-lock.json ./server/support/
RUN npm ci && npm --prefix server/support ci --omit=dev
COPY . .
RUN npm run check

FROM node:24-bookworm-slim
WORKDIR /app
ARG BUILD_REVISION=local
ENV SSP_RELEASE=${BUILD_REVISION}
COPY --from=build /app/dist/server/index.js ./dist/server/index.mjs
COPY drizzle ./drizzle
COPY --from=build /app/server ./server
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8080
CMD ["node", "server/start.mjs"]
