FROM node:24-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY database ./database

RUN mkdir -p /app/logs /app/uploads/mobile/inspections \
      /app/uploads/mobile/bypassMedia /app/uploads/mobile/cooprationalMedia \
    && chown -R node:node /app/logs /app/uploads

ENV NODE_ENV=production \
    PORT=4000 \
    INSPECTION_UPLOAD_DIR=/app/uploads/mobile/inspections \
    BYPASS_MEDIA_UPLOAD_DIR=/app/uploads/mobile/bypassMedia \
    COOPRATIONAL_MEDIA_UPLOAD_DIR=/app/uploads/mobile/cooprationalMedia

USER node
EXPOSE 4000

CMD ["sh", "-ec", "if [ \"${RUN_MIGRATE:-false}\" = true ]; then node database/migrate.js; fi; exec node src/server.js"]
