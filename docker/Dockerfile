# NetScaler Inventory: web page and API in one small image (Alpine, Node.js).
# Listens on port 8080 without TLS; put a reverse proxy with HTTPS in front.
#
# Build from the repository root:
#   docker build -f docker/Dockerfile -t netscaler-inventory .
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# ssh2 only; its optional native add-ons are skipped (pure JavaScript is enough)
RUN npm ci --omit=dev --omit=optional --ignore-scripts --no-audit --no-fund

FROM node:24-alpine

ARG VERSION=dev
ARG REVISION=unknown
ARG CREATED=unknown
LABEL org.opencontainers.image.title="NetScaler Inventory" \
      org.opencontainers.image.description="Search an ns.conf, check it and plan changes with rollback; fetch via NITRO, run via SSH" \
      org.opencontainers.image.url="https://www.r33net.de/projekte/netscaler-inventar/" \
      org.opencontainers.image.source="https://github.com/r33net/netscaler-inventory" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${REVISION}" \
      org.opencontainers.image.created="${CREATED}"

# Security fixes newer than the base image; npm is not needed at runtime.
RUN apk upgrade --no-cache \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /opt/yarn* /usr/local/bin/yarn /usr/local/bin/yarnpkg \
 && install -d -o node -g node -m 700 /data \
 && install -d -m 755 /config

WORKDIR /app
COPY package.json ./
COPY --from=deps /app/node_modules/ ./node_modules/
COPY server/ ./server/
COPY web/ ./web/

ENV NODE_ENV=production \
    NSI_PORT=8080 \
    NSI_DATA=/data \
    NSI_CONFIG=/config/config.json
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "server/server.js"]
