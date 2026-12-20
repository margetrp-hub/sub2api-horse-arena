# 一套代码兼容 Sub2API / NewAPI / 开源开箱即用架构说明

为避免在 `ohlao-sub2api/apps/haolema`（内嵌版）与 `sub2api-horse-arena`（MIT 开源独立版）之间维护两套前端，新版 **3A 多层地下算力地堡**（`bunker.html` / `src/bunker/*`）采用 **统一网关契约 + 能力自动探测（Capability Discovery）** 架构。

## 1. 统一接口契约（`/api/v1/game/*`）

无论部署在 **Sub2API 内嵌**、**Sub2API 独立适配** 还是 **NewAPI 独立适配**，前端 `BunkerGatewayClient` 只对接同一套语义路径：

| 端点 | Sub2API 内嵌（Go 后端） | 独立开源适配器（`server/index.mjs`） | 作用 |
| --- | --- | --- | --- |
| `GET /api/v1/game/capabilities` | 可选（缺省自动探测 `/ranking`） | 原生提供 | 返回数据源（`sub2api`/`newapi`）与功能能力集 |
| `GET /api/v1/game/ranking` | 原生提供 | 原生提供（兼容旧 `/api/ranking`） | 日/周/月 TOP 10 与全站 Token 算力消耗 |
| `GET /api/v1/game/bunker` | 可接扩展表或退回本地持久 | `server/engagement-store.mjs` 单文件 JSON 持久 | 多层地堡楼层解锁、等级、离线产出与繁荣榜 |
| `POST /api/v1/game/bunker/{unlock,upgrade,collect,event}` | 可选服务端扩展 | 原生提供（`GAME_DATA_DIR` 落盘，零数据库） | 积分向下开挖楼层、升级 Lv.1→3、离线收菜、地堡事件 |
| `GET/POST /api/v1/game/engagement/*` | 原生提供 | 原生提供 | 每日签到、请咖啡、摸老板任务 |
| `GET/POST /api/v1/game/points/*` & `lottery/*` | 原生提供 | 接 `ERDAI_POINTS_*` 桥时开启 | 真实账户积分账本与正式奖池（严格隔离余额） |

## 2. 三种开箱即用方式（零改前端代码）

1. **零配置本地试玩 / 静态演示**
   ```bash
   npm ci && npm run dev
   # 打开 http://127.0.0.1:5173/bunker.html
   ```
   未检测到实时网关时自动进入「开源演示模式」，全套 3A 地下算力地堡、积分开挖/升级楼层、黄铜电梯动画、地堡事件立即可玩。

2. **对接任意开源 NewAPI 或 Sub2API（1 个 `.env` 开箱即用）**
   - 复制 `deploy/game-api.env.example` 为 `.env`，只改 3 行：
     - NewAPI：`USAGE_SOURCE=newapi` + `NEWAPI_BASE_URL` + `NEWAPI_ACCESS_TOKEN` + `NEWAPI_USER_ID`
     - Sub2API：`USAGE_SOURCE=sub2api` + `SUB2API_BASE_URL` + `SUB2API_ADMIN_API_KEY`
   - 启动 `node --env-file=.env server/index.mjs` 或 `docker compose -f deploy/lite/compose.yml up -d`。
   - **不需要额外装 PostgreSQL / Redis**：地堡进度自动持久化到 `GAME_DATA_DIR`（Docker 卷 `haolema-data:/data`），与网关账务严格隔离。

3. **内嵌回 `ohlao-sub2api` 生产单二进制**
   - `src/bunker/*` **零私有包依赖**（仅 1 张 301 KB WebP 主景 + ~25 KB 业务 JS/CSS），后续可直接由 `sub2api-horse-arena` 单源同步到 `ohlao-sub2api/apps/haolema`。
