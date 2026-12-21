FROM node:22-alpine AS web-build
WORKDIR /app
ARG GAME_BASE_PATH=/
ENV GAME_BASE_PATH=${GAME_BASE_PATH}
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html bunker.html tsconfig.json vite.config.ts ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM nginx:1.27-alpine AS web
COPY --from=web-build /app/dist /usr/share/nginx/html
COPY deploy/lite/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 deploy/lite/runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
ENV USAGE_SOURCE=sub2api BRAND_EMBLEM="OH!" BRAND_TITLE="薅乐马算力地堡" BRAND_POINTS_LABEL="积分"

FROM node:22-alpine AS api
WORKDIR /app
COPY server ./server
RUN mkdir -p /app/data && chown -R node:node /app/data
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8788 GAME_DATA_DIR=/app/data
USER node
CMD ["node", "server/index.mjs"]
