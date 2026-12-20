FROM node:22-alpine

WORKDIR /app
COPY server ./server
RUN mkdir -p /app/data && chown -R node:node /app/data

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8788
ENV GAME_DATA_DIR=/app/data

EXPOSE 8788
USER node

CMD ["node", "server/index.mjs"]
