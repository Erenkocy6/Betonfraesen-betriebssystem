# ARD Betriebssystem – App-Container (Node.js)
# 1. Oberfläche (React) bauen
FROM node:22-alpine AS ui
WORKDIR /ui
COPY app/package.json app/package-lock.json* ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund
COPY app/ ./
RUN npm run build

# 2. Server
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY server/package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY server/*.js server/schema.sql ./
COPY --from=ui /ui/dist ./public
COPY strahltechnik-prototyp.html ./public/klassisch.html
COPY einladung.html ./public/einladung.html
COPY vendor ./public/vendor

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]
