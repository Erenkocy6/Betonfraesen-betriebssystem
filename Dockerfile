# ARD Betriebssystem – App-Container (Node.js)
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY server/package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY server/server.js server/adduser.js server/schema.sql ./
COPY strahltechnik-prototyp.html ./public/index.html
COPY design-auswahl.html ./public/design-auswahl.html

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]
